extends Node
## Plays back Wheels Up in 3D and saves the frames as PNGs.
##
## Everything that moves (vehicles, the jet, the driver, the camera) comes from
## the scene JSON written by export.ts. Every effect (light bars, the gate
## boom, sparks, skid marks, smoke, the jet's dust, the explosion, beacons) is
## computed from its age, with seeded randomness. There are no particles or
## physics, so any frame can be rendered on its own and renders always match.
##
## User arguments (after `--`):
##   --scene=<scene.json> --assets=<dir of .glb> --out=<dir for PNGs>
##   --frames=106-1274 | 330,600 | 300-360    --size=1920x1080

var scene: Dictionary
var frames: Array
var first := 0
var S := 0.11
var out_dir := ""
var vp: SubViewport
var world: Node3D
var cam: Camera3D
var sun: DirectionalLight3D

var templates := {}
var movers := {}  ## id -> {node, kind, mats, light}
var jet: Node3D
var jet_parts := {}
var jet_light: OmniLight3D
var flame_mat: StandardMaterial3D
var driver: Node3D
var limbs := {}
var car_door: Node3D
var fuel_truck: Node3D
var fuel_meshes: Array = []
var boom_in: Node3D
var boom_stub: Node3D
var boom_tip: Node3D
var sparks: Array = []
var beacons: Array = []
var skid_mat: ShaderMaterial
var puffs: Array = []  ## pooled dust and smoke puffs
var puff_used := 0
var blast_fx := {}
var charred: StandardMaterial3D
var fire_mat: ShaderMaterial
var smoke_mat: ShaderMaterial


func _ready() -> void:
	var args := {}
	for a in OS.get_cmdline_user_args():
		var kv := a.trim_prefix("--").split("=", true, 1)
		args[kv[0]] = kv[1] if kv.size() > 1 else ""
	scene = JSON.parse_string(FileAccess.get_file_as_string(args["scene"]))
	frames = scene["frames"]
	first = int(scene["first"])
	S = float(scene["S"])
	out_dir = args["out"]
	DirAccess.make_dir_recursive_absolute(out_dir)
	var size := Vector2i(1920, 1080)
	if args.has("size"):
		var wh: PackedStringArray = args["size"].split("x")
		size = Vector2i(int(wh[0]), int(wh[1]))

	vp = SubViewport.new()
	vp.size = size
	vp.own_world_3d = true
	vp.msaa_3d = Viewport.MSAA_8X
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	vp.positional_shadow_atlas_size = 4096
	add_child(vp)
	var preview := TextureRect.new()
	preview.texture = vp.get_texture()
	preview.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	preview.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	preview.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(preview)

	world = Node3D.new()
	vp.add_child(world)
	build_environment()
	build_scene(args["assets"])

	var list := parse_frames(args.get("frames", "%d-%d" % [first, int(scene["last"])]))
	print("rendering %d frames at %dx%d" % [list.size(), size.x, size.y])
	# Draw the first frame twice so shaders are compiled before anything is saved.
	apply(list[0])
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	var tasks: Array = []
	var started := Time.get_ticks_msec()
	var done := 0
	for f in list:
		apply(f)
		await RenderingServer.frame_post_draw
		var img := vp.get_texture().get_image()
		var path := out_dir.path_join("f%04d.png" % f)
		tasks.append(WorkerThreadPool.add_task(func(): img.save_png(path)))
		if tasks.size() > 24:
			WorkerThreadPool.wait_for_task_completion(tasks.pop_front())
		done += 1
		if f % 100 == 0:
			print("frame %d (%.0f ms/frame)" % [f, float(Time.get_ticks_msec() - started) / done])
	for t in tasks:
		WorkerThreadPool.wait_for_task_completion(t)
	print("done in %.1fs" % ((Time.get_ticks_msec() - started) / 1000.0))
	for t in templates.values():
		t.free()
	get_tree().quit()


func parse_frames(spec: String) -> Array:
	var out: Array = []
	if spec.contains("-"):
		var ab := spec.split("-")
		for f in range(int(ab[0]), int(ab[1]) + 1):
			out.append(f)
	else:
		for s in spec.split(","):
			out.append(int(s))
	return out


# ------------------------------------------------------------------- Helpers

func W(x: float, y: float, h := 0.0) -> Vector3:
	return Vector3(x * S, h * S, y * S)


## A small deterministic hash in 0..1, so effects are the same however frames are rendered.
func hsh(a: float, b: float) -> float:
	var v := sin(a * 12.9898 + b * 78.233) * 43758.5453
	return v - floor(v)


func ease_out(u: float) -> float:
	u = clamp(u, 0.0, 1.0)
	return 1.0 - (1.0 - u) * (1.0 - u)


func smoothstep01(u: float) -> float:
	u = clamp(u, 0.0, 1.0)
	return u * u * (3.0 - 2.0 * u)


func glow_mat(color: Color, energy: float, alpha := 1.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(color, alpha)
	m.emission_enabled = true
	m.emission = color
	m.emission_energy_multiplier = energy
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	if alpha < 1.0:
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	return m


func sphere(segments := 16) -> SphereMesh:
	var s := SphereMesh.new()
	s.radius = 1.0
	s.height = 2.0
	s.radial_segments = segments
	s.rings = segments / 2
	return s


func mesh_node(mesh: Mesh, mat: Material, shadow := false) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.visible = false
	world.add_child(mi)
	return mi


func load_glb(path: String) -> Node3D:
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	var err := doc.append_from_file(path, state)
	assert(err == OK, "could not load " + path)
	return doc.generate_scene(state)


func meshes_in(n: Node) -> Array:
	var out: Array = []
	if n is MeshInstance3D:
		out.append(n)
	for c in n.get_children():
		out.append_array(meshes_in(c))
	return out


## Gives an instance its own copy of each named material, so it can be changed per vehicle.
func own_materials(node: Node, names: Array) -> Dictionary:
	var out := {}
	for mi in meshes_in(node):
		for i in mi.mesh.get_surface_count():
			var m: Material = mi.mesh.surface_get_material(i)
			if m and names.has(m.resource_name):
				var copy: Material = m.duplicate()
				mi.set_surface_override_material(i, copy)
				out[m.resource_name] = copy
	return out


func soft_disc(color: Color) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var n := 32
	for i in n:
		var a0 := TAU * i / n
		var a1 := TAU * (i + 1) / n
		st.set_color(Color(color, color.a))
		st.add_vertex(Vector3.ZERO)
		st.set_color(Color(color, 0.0))
		st.add_vertex(Vector3(cos(a1), 0, sin(a1)))
		st.set_color(Color(color, 0.0))
		st.add_vertex(Vector3(cos(a0), 0, sin(a0)))
	return st.commit()


# --------------------------------------------------------------- Environment

func build_environment() -> void:
	var env := Environment.new()
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	sm.sky_top_color = Color("#4f86c8")
	sm.sky_horizon_color = Color("#c9dced")
	sm.ground_horizon_color = Color("#c9dced")
	sm.ground_bottom_color = Color("#8a8656")
	sm.sun_angle_max = 20.0
	sky.sky_material = sm
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.6
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure = 1.0
	env.tonemap_white = 4.0
	env.ssao_enabled = true
	env.ssao_radius = 1.2
	env.ssao_intensity = 1.4
	env.glow_enabled = true
	env.glow_intensity = 0.6
	env.glow_bloom = 0.0
	env.glow_hdr_threshold = 1.2
	# Light haze, so the far ground fades into the sky from the air.
	env.fog_enabled = true
	env.fog_light_color = Color("#c9d8e8")
	env.fog_density = 0.00022
	env.fog_aerial_perspective = 0.4
	env.fog_sky_affect = 0.0
	env.adjustment_enabled = true
	env.adjustment_saturation = 1.12
	env.adjustment_contrast = 1.06
	var we := WorldEnvironment.new()
	we.environment = env
	world.add_child(we)

	# Sun from the top left of the map, so shadows fall to the south-east as in the 2D video.
	sun = DirectionalLight3D.new()
	sun.transform = Transform3D(Basis.looking_at(Vector3(0.55, -1.15, 0.62).normalized(), Vector3.UP), Vector3.ZERO)
	sun.light_color = Color("#fff0d8")
	sun.light_energy = 1.35
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
	sun.directional_shadow_max_distance = 300.0
	sun.directional_shadow_blend_splits = true
	sun.shadow_blur = 1.0
	world.add_child(sun)

	cam = Camera3D.new()
	cam.near = 0.3
	cam.far = 9000.0
	world.add_child(cam)
	cam.make_current()


# --------------------------------------------------------------------- Scene

func build_scene(assets: String) -> void:
	for n in ["city", "country", "base"]:
		var m := load_glb(assets.path_join(n + ".glb"))
		world.add_child(m)
	for k in ["muscle", "sedan", "police", "jeep", "fuel_truck", "jet", "person", "boom", "beacon"]:
		templates[k] = load_glb(assets.path_join(k + ".glb"))

	fire_mat = ShaderMaterial.new()
	fire_mat.shader = load("res://fire.gdshader")
	smoke_mat = ShaderMaterial.new()
	smoke_mat.shader = load("res://smoke.gdshader")
	charred = StandardMaterial3D.new()
	charred.albedo_color = Color("#2b2725")
	charred.roughness = 1.0

	# Road vehicles: one instance each, with their own paint, brake lights and light bars.
	var looks: Dictionary = scene["looks"]
	for m in scene["movers"]:
		var kind: String = m["kind"]
		var node: Node3D = templates[kind].duplicate()
		node.visible = false
		world.add_child(node)
		var mats := own_materials(node, ["paint", "brake", "bar_l", "bar_r"])
		if m["color"] != null and mats.has("paint"):
			mats["paint"].albedo_color = Color(m["color"])
		var d := {"node": node, "kind": kind, "mats": mats, "meshes": meshes_in(node)}
		if kind == "police" or kind == "jeep":
			var light := OmniLight3D.new()
			light.omni_range = 11.0
			light.light_energy = 0.0
			light.shadow_enabled = false
			world.add_child(light)
			d["light"] = light
			d["colors"] = looks["policeLights"] if kind == "police" else looks["mpLights"]
		if m["id"] == "car":
			car_door = node.find_child("Door", true, false)
		movers[m["id"]] = d

	# The fuel truck by the runway.
	var ft: Dictionary = scene["base"]["fuelTruck"]
	fuel_truck = templates["fuel_truck"].duplicate()
	fuel_truck.position = W(ft["x"], ft["y"])
	fuel_truck.rotation = Vector3(0, -float(ft["heading"]), 0)
	world.add_child(fuel_truck)
	fuel_meshes = meshes_in(fuel_truck)

	# The jet.
	jet = templates["jet"].duplicate()
	world.add_child(jet)
	for n in ["Canopy", "Pilot", "Gear", "Flame", "NavL", "NavR"]:
		jet_parts[n] = jet.find_child(n, true, false)
	var fm := own_materials(jet, ["flame", "nav_l", "nav_r"])
	flame_mat = fm.get("flame")
	if flame_mat:
		flame_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		flame_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	jet_parts["nav"] = fm
	jet_light = OmniLight3D.new()
	jet_light.light_color = Color("#ffa040")
	jet_light.omni_range = 14.0
	jet_light.shadow_enabled = false
	world.add_child(jet_light)

	# The driver.
	driver = templates["person"].duplicate()
	driver.visible = false
	world.add_child(driver)
	for n in ["LegL", "LegR", "ArmL", "ArmR"]:
		limbs[n] = driver.find_child(n, true, false)

	# The gate's booms: the inbound one the car smashes, and the outbound one that stays down.
	var boom: Dictionary = scene["base"]["boom"]
	var gate: Dictionary = scene["base"]["gate"]
	boom_in = templates["boom"].duplicate()
	boom_in.position = W(boom["x"], boom["y"], 1.5)
	world.add_child(boom_in)
	boom_stub = boom_in.find_child("Stub", true, false)
	boom_tip = boom_in.find_child("Tip", true, false)
	var boom_out: Node3D = templates["boom"].duplicate()
	boom_out.position = W(float(gate["x"]) + 10, float(gate["y"]) - 12, 1.5)
	boom_out.rotation = Vector3(0, PI / 2, 0)
	world.add_child(boom_out)
	var spark_mesh := CapsuleMesh.new()
	spark_mesh.radius = 0.05
	spark_mesh.height = 0.6
	for k in 16:
		var m := glow_mat(Color("#ffffff") if k % 3 == 0 else Color("#ffd25a"), 6.0, 1.0)
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		sparks.append({"node": mesh_node(spark_mesh, m), "mat": m})

	# Beacons on their posts, each with a turning red beam.
	for bc in scene["base"]["beacons"]:
		var node: Node3D = templates["beacon"].duplicate()
		node.position = W(bc["x"], bc["y"], 30.0)
		world.add_child(node)
		var mats := own_materials(node, ["dome"])
		var beams: Array = []
		for k in 2:
			var sp := SpotLight3D.new()
			sp.light_color = Color("#ff3a2a")
			sp.spot_range = 40.0
			sp.spot_angle = 18.0
			sp.light_energy = 0.0
			sp.shadow_enabled = false
			sp.position = node.position + Vector3(0, 0.5, 0)
			world.add_child(sp)
			beams.append(sp)
		beacons.append({"node": node, "dome": mats.get("dome"), "beams": beams})

	build_skids()

	# A pool of puffs for tyre smoke, the jet's dust, the jeep's trail and the explosion's smoke.
	var ball := sphere(14)
	for i in 260:
		puffs.append(mesh_node(ball, smoke_mat))

	build_blast()
	build_clouds()


## Every skid mark as one mesh: a strip per wheel per frame, shown from the frame it was laid.
func build_skids() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var half := 1.6
	for s in scene["skids"]:
		var f := float(s[0])
		var a := Vector2(s[1], s[2])
		var b := Vector2(s[3], s[4])
		var d := (b - a)
		if d.length() < 0.01:
			continue
		var n := Vector2(-d.y, d.x).normalized() * half
		var pts := [a + n, b + n, b - n, a - n]
		var h := 0.18
		for i in [0, 1, 2, 0, 2, 3]:
			st.set_uv(Vector2(f, 0))
			st.add_vertex(W(pts[i].x, pts[i].y, h))
	skid_mat = ShaderMaterial.new()
	skid_mat.shader = load("res://skid.gdshader")
	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	mi.material_override = skid_mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	world.add_child(mi)


func build_blast() -> void:
	var b: Dictionary = scene["blast"]["at"]
	var big: float = float(b["size"]) * 1.4
	var at := W(b["x"], b["y"])
	var rng := RandomNumberGenerator.new()
	rng.seed = 934
	var fx := {"f": int(b["f"]), "big": big, "at": at, "fire": [], "debris": [], "flames": []}
	var light := OmniLight3D.new()
	light.light_color = Color("#ffb050")
	light.omni_range = 60.0
	light.shadow_enabled = false
	light.visible = false
	light.position = at + Vector3(0, 4.0, 0)
	world.add_child(light)
	fx["light"] = light
	var ball := sphere(16)
	for i in 14:
		var dir := Vector3(rng.randf_range(-1, 1), rng.randf_range(0.1, 0.9), rng.randf_range(-1, 1)).normalized()
		var spread := rng.randf_range(0.8, 1.7) if i > 0 else 0.0
		fx["fire"].append({"node": mesh_node(ball, fire_mat), "dir": dir * spread, "delay": rng.randi_range(0, 6) if i > 0 else 0, "r": (rng.randf_range(1.2, 2.2) if i > 0 else 2.6) * big})
	# Flames that keep burning on the wreck.
	for i in 5:
		fx["flames"].append({"node": mesh_node(ball, fire_mat), "off": Vector3(rng.randf_range(-3, 3), 0, rng.randf_range(-1.5, 1.5)), "k": i})
	var chunk := BoxMesh.new()
	var yellow := StandardMaterial3D.new()
	yellow.albedo_color = Color("#d8b032")
	for i in 12:
		var a := rng.randf() * TAU
		var speed := rng.randf_range(6.0, 13.0) * big
		var d := mesh_node(chunk, yellow if i % 3 == 0 else charred, true)
		var sz := rng.randf_range(0.3, 0.8) * big
		fx["debris"].append({"node": d, "v": Vector3(cos(a) * speed, rng.randf_range(10.0, 20.0), sin(a) * speed), "spin": Vector3(rng.randf_range(-12, 12), rng.randf_range(-12, 12), rng.randf_range(-12, 12)), "size": Vector3(sz, sz * 0.6, sz * 1.3)})
	var ring := TorusMesh.new()
	ring.inner_radius = 0.9
	ring.outer_radius = 1.0
	ring.rings = 48
	ring.ring_segments = 6
	var ring_mat := glow_mat(Color("#ffd39a"), 4.0, 1.0)
	fx["ring"] = mesh_node(ring, ring_mat)
	fx["ring_mat"] = ring_mat
	var flash_mat := glow_mat(Color("#fffdf0"), 6.0, 1.0)
	fx["flash"] = mesh_node(ball, flash_mat)
	fx["flash_mat"] = flash_mat
	var scorch_mat := StandardMaterial3D.new()
	scorch_mat.vertex_color_use_as_albedo = true
	scorch_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	scorch_mat.roughness = 1.0
	scorch_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	var scorch := mesh_node(soft_disc(Color(0.05, 0.045, 0.04, 0.85)), scorch_mat)
	scorch.position = at + Vector3(0, 0.03, 0)
	scorch.scale = Vector3(11.0, 1, 9.0) * big * 0.8
	fx["scorch"] = scorch
	blast_fx = fx


func build_clouds() -> void:
	var m := ShaderMaterial.new()
	m.shader = load("res://cloud.gdshader")
	var ball := sphere(16)
	for c in scene["clouds"]:
		var rng := RandomNumberGenerator.new()
		rng.seed = int(c["seed"])
		var r: float = c["r"]
		for k in 7:
			var dx := (rng.randf() - 0.5) * r * 1.6
			var dy := (rng.randf() - 0.5) * r * 0.8
			var rr := r * (0.4 + rng.randf() * 0.35)
			var n := mesh_node(ball, m)
			n.visible = true
			n.position = W(float(c["x"]) + dx, float(c["y"]) + dy, float(c["h"]) + (rng.randf() - 0.3) * rr * 0.4)
			n.scale = Vector3(rr, rr * 0.55, rr) * S * 1.2


# --------------------------------------------------------------- Per frame

func apply(f: int) -> void:
	var fd: Dictionary = frames[clamp(f - first, 0, frames.size() - 1)]
	puff_used = 0
	apply_camera(fd)
	apply_movers(f, fd)
	apply_jet(f, fd)
	apply_driver(fd)
	apply_gate(f)
	apply_beacons(f)
	skid_mat.set_shader_parameter("now", float(f) - 0.5)
	apply_tyre_smoke(f)
	apply_jet_dust(f)
	apply_blast(f)
	for i in range(puff_used, puffs.size()):
		puffs[i].visible = false


func apply_camera(fd: Dictionary) -> void:
	var c: Array = fd["c"]
	var pos := W(c[0], c[1], c[2])
	var look := W(c[3], c[4], c[5])
	cam.fov = float(c[6])
	cam.transform = Transform3D(Basis.looking_at(look - pos, Vector3.UP), pos)
	# Shadows reach further from the air.
	sun.directional_shadow_max_distance = clamp(float(c[2]) * S * 4.0, 220.0, 1600.0)


func apply_movers(f: int, fd: Dictionary) -> void:
	for d in movers.values():
		d["node"].visible = false
		if d.has("light"):
			d["light"].light_energy = 0.0
	for m in fd["m"]:
		var d: Dictionary = movers[m[0]]
		var node: Node3D = d["node"]
		node.visible = true
		node.position = W(m[1], m[2])
		node.rotation = Vector3(0, -float(m[3]), 0)
		var mats: Dictionary = d["mats"]
		if mats.has("brake"):
			mats["brake"].emission_energy_multiplier = 3.5 if int(m[4]) == 1 else 0.5
		var wreck := int(m[6]) == 1
		for mi in d["meshes"]:
			mi.material_override = charred if wreck else null
		if d.has("light"):
			var on: float = float(m[5]) if not wreck else 0.0
			var phase := (f / 4) % 4
			var left := on > 0 and (phase == 0 or phase == 2)
			var right := on > 0 and (phase == 1 or phase == 3)
			var cols: Array = d["colors"]
			mats["bar_l"].emission_energy_multiplier = 6.0 if left else 0.15
			mats["bar_r"].emission_energy_multiplier = 6.0 if right else 0.15
			mats["bar_l"].albedo_color = Color(cols[0]) if left else Color(cols[0]).darkened(0.55)
			mats["bar_r"].albedo_color = Color(cols[1]) if right else Color(cols[1]).darkened(0.55)
			var light: OmniLight3D = d["light"]
			if on > 0:
				var heading := float(m[3])
				var side := -1.0 if phase % 2 == 0 else 1.0
				light.light_color = Color(cols[0] if phase % 2 == 0 else cols[1])
				light.light_energy = 3.0 * on
				# The left half is on the car's left (north of its heading when it faces east).
				light.position = node.position + Vector3(sin(heading) * side * 0.8, 2.2, -cos(heading) * side * 0.8)
	if car_door:
		car_door.rotation = Vector3(0, -0.96 * float(fd["door"]), 0)
	var hit := f >= int(scene["blast"]["hit"])
	for mi in fuel_meshes:
		mi.material_override = charred if hit else null


func apply_jet(f: int, fd: Dictionary) -> void:
	var j: Array = fd["j"]
	jet.position = W(j[0], j[1], j[2])
	jet.basis = Basis(Vector3.UP, -float(j[3])) * Basis(Vector3(0, 0, 1), float(j[4])) * Basis(Vector3(1, 0, 0), float(j[5]))
	var burner := float(j[6])
	var canopy := float(j[7])
	jet_parts["Canopy"].position = Vector3(-canopy * 13.0, canopy * 1.2, 0)
	jet_parts["Pilot"].visible = int(j[8]) == 1
	var gear := float(j[9])
	jet_parts["Gear"].visible = gear > 0.02
	jet_parts["Gear"].scale = Vector3(1, max(0.02, gear), 1)
	jet_parts["Gear"].position = Vector3(0, (1.0 - gear) * 9.0, 0)
	var flick := 0.85 + 0.15 * sin(f * 2.9) + 0.08 * sin(f * 7.3)
	var fl: Node3D = jet_parts["Flame"]
	fl.visible = burner > 0.01
	fl.scale = Vector3(max(0.05, burner * flick * 1.1), 0.55 + 0.45 * burner, 0.55 + 0.45 * burner)
	if flame_mat:
		flame_mat.albedo_color = Color(1.0, 0.72, 0.38, clamp(0.35 + burner * 0.6, 0.0, 1.0))
		flame_mat.emission_energy_multiplier = 3.0 + 5.0 * burner * flick
	jet_light.visible = burner > 0.3
	jet_light.position = jet.position - Vector3(cos(float(j[3])), 0, sin(float(j[3]))) * 9.0 + Vector3(0, 1.5, 0)
	jet_light.light_energy = 4.0 * burner * flick
	var blink := (f / 12) % 3 == 0
	var nav: Dictionary = jet_parts["nav"]
	for k in ["nav_l", "nav_r"]:
		if nav.has(k):
			nav[k].emission_energy_multiplier = 5.0 if blink else 0.6


func apply_driver(fd: Dictionary) -> void:
	var d = fd["d"]
	driver.visible = d != null
	if d == null:
		return
	driver.position = W(d[0], d[1], 1.7)
	driver.rotation = Vector3(0, -float(d[2]), 0)
	var swing := sin(float(d[3]) * TAU) * 0.75
	limbs["LegL"].rotation = Vector3(0, 0, swing)
	limbs["LegR"].rotation = Vector3(0, 0, -swing)
	limbs["ArmL"].rotation = Vector3(0, 0, -swing * 0.9)
	limbs["ArmR"].rotation = Vector3(0, 0, swing * 0.9)


## The inbound boom: down until the car hits it, then the stub kicks up on its
## pivot and the outer piece cartwheels away down the road.
func apply_gate(f: int) -> void:
	var gate_f: int = int(scene["T"]["gate"])
	var boom: Dictionary = scene["base"]["boom"]
	var age := f - gate_f
	# The arm points south across the inbound lane.
	boom_in.rotation = Vector3(0, -PI / 2, 0)
	if age < 0:
		boom_stub.rotation = Vector3.ZERO
		boom_tip.position = Vector3(38, 11, 0)
		boom_tip.rotation = Vector3.ZERO
	else:
		var kick: float = min(1.0, age / 4.0) * 1.15 - sin(min(age, 40) * 0.6) * 0.14 * max(0.0, 1.0 - age / 40.0)
		# Raise the stub about its pivot end: rotate about the arm's sideways axis.
		boom_stub.position = Vector3(cos(kick) * 10.0, 11.0 + sin(kick) * 10.0, 0)
		boom_stub.rotation = Vector3(0, 0, kick)
		var fly: float = min(age, 30)
		var u: float = 1.0 - pow(1.0 - fly / 30.0, 2.0)
		# Thrown east, the way the car is going, in an arc, landing by the roadside.
		var local := Vector3(30.0 + u * 40.0, 11.0 + 45.0 * sin(PI * min(1.0, fly / 26.0)) * (1.0 - u * 0.4), -(u * 150.0))
		boom_tip.position = Vector3(local.x, max(2.0, local.y), local.z)
		boom_tip.rotation = Vector3(u * 9.0, u * 2.0, u * 4.0)
	# Sparks where the car meets the boom.
	var spark_age := age
	var rng := RandomNumberGenerator.new()
	rng.seed = 600
	for k in sparks.size():
		var a := -0.9 + rng.randf() * 1.8
		var v := 6.0 + rng.randf() * 10.0
		var up := 2.0 + rng.randf() * 6.0
		var s: Dictionary = sparks[k]
		var n: MeshInstance3D = s["node"]
		n.visible = spark_age >= 0 and spark_age <= 14
		if not n.visible:
			continue
		var t := float(spark_age)
		var dir := Vector3(cos(a), 0, sin(a))
		var p := W(float(boom["x"]) + 6, float(boom["y"]) + 26, 10.0) + (dir * v * t + Vector3(0, up * t - 0.35 * t * t, 0)) * S
		n.position = Vector3(p.x, max(0.05, p.y), p.z)
		var vel := (dir * v + Vector3(0, up - 0.7 * t, 0)).normalized()
		n.basis = Basis(Quaternion(Vector3.UP, vel))
		s["mat"].albedo_color.a = 1.0 - t / 14.0


func apply_beacons(f: int) -> void:
	var on := f >= int(scene["T"]["alarm"])
	for i in beacons.size():
		var b: Dictionary = beacons[i]
		var dome: StandardMaterial3D = b["dome"]
		if dome:
			dome.emission_energy_multiplier = (6.0 if (f / 3) % 2 == 0 else 2.5) if on else 0.2
		var a := deg_to_rad(f * 14.0 + i * 50.0)
		for k in 2:
			var sp: SpotLight3D = b["beams"][k]
			sp.light_energy = 6.0 if on else 0.0
			var dir := Vector3(cos(a + k * PI), -0.35, sin(a + k * PI)).normalized()
			sp.basis = Basis.looking_at(dir, Vector3.UP)


func take_puff() -> MeshInstance3D:
	if puff_used >= puffs.size():
		return null
	var n: MeshInstance3D = puffs[puff_used]
	puff_used += 1
	n.visible = true
	return n


## Tyre smoke: a puff from every fourth skid sample, growing and fading.
func apply_tyre_smoke(f: int) -> void:
	var skids: Array = scene["skids"]
	for i in range(0, skids.size(), 4):
		var s: Array = skids[i]
		var age := f - int(s[0])
		if age < 0 or age >= 26:
			continue
		var n := take_puff()
		if n == null:
			return
		var u := age / 26.0
		n.position = W(float(s[3]) + age * 0.6, float(s[4]) - age * 0.4, 4.0 + age * 0.35)
		n.scale = Vector3.ONE * (4.0 + u * 13.0) * S
		n.set_instance_shader_parameter("color", Color(0.86, 0.84, 0.8))
		n.set_instance_shader_parameter("alpha", 0.55 * (1.0 - u))


## Dust kicked up behind the nozzle while the afterburner is lit on the ground, and the jeep's trail as it's thrown.
func apply_jet_dust(f: int) -> void:
	var burner: int = int(scene["T"]["burner"])
	var liftoff: int = int(scene["T"]["liftoff"])
	for s in range(max(burner, f - 24), min(f, liftoff + 10) + 1, 2):
		var age := f - s
		var js: Array = frames[clamp(s - first, 0, frames.size() - 1)]["j"]
		var back := float(js[3]) + PI
		var spread := (hsh(s, 3) - 0.5) * 0.7
		var d := 70.0 + age * (9.0 + hsh(s, 4) * 6.0)
		var n := take_puff()
		if n == null:
			return
		var u := age / 24.0
		n.position = W(float(js[0]) + cos(back + spread) * d, float(js[1]) + sin(back + spread) * d, 6.0 + u * 14.0)
		n.scale = Vector3.ONE * (8.0 + u * 32.0) * S
		n.set_instance_shader_parameter("color", Color(0.78, 0.74, 0.62))
		n.set_instance_shader_parameter("alpha", 0.7 * (1.0 - u))
	var start: int = int(scene["blast"]["start"])
	var hit: int = int(scene["blast"]["hit"])
	for s in range(start, min(f, hit) + 1, 2):
		var age := f - s
		if age > 30:
			continue
		var fdm: Array = frames[clamp(s - first, 0, frames.size() - 1)]["m"]
		for m in fdm:
			if m[0] != "mp1":
				continue
			var n := take_puff()
			if n == null:
				return
			n.position = W(m[1], m[2], 5.0 + age * 0.3)
			n.scale = Vector3.ONE * (5.0 + age * 0.8) * S
			n.set_instance_shader_parameter("color", Color(0.75, 0.72, 0.62))
			n.set_instance_shader_parameter("alpha", 0.75 * (1.0 - age / 30.0))


## The fuel truck going up: a flash, fireballs, a shock ring and debris, then fire and a smoke column that drifts.
func apply_blast(f: int) -> void:
	var fx := blast_fx
	var age := f - int(fx["f"])
	var big: float = fx["big"]
	var at: Vector3 = fx["at"]
	var active := age >= 0
	fx["scorch"].visible = active
	var light: OmniLight3D = fx["light"]
	light.visible = active
	if active:
		var e: float = 1.0 - min(1.0, age / 24.0)
		var fl := 0.6 + 0.4 * sin(f * 0.9)
		light.light_energy = 30.0 * e * e + (3.0 * fl if age > 10 else 0.0)
	# The white flash.
	var flash: MeshInstance3D = fx["flash"]
	flash.visible = active and age < 5
	if flash.visible:
		flash.position = at + Vector3(0, 3, 0)
		flash.scale = Vector3.ONE * (8.0 + age * 5.0) * big * 0.5
		fx["flash_mat"].albedo_color.a = 0.9 * (1.0 - age / 5.0)
	# Fireballs that swell, cool and fade.
	for p in fx["fire"]:
		var a: int = age - p["delay"]
		var n: MeshInstance3D = p["node"]
		n.visible = active and a >= 0 and a < 30
		if not n.visible:
			continue
		var u := a / 30.0
		var r: float = p["r"] * (0.5 + 1.1 * ease_out(a / 9.0))
		n.position = at + p["dir"] * (0.6 + 2.6 * ease_out(u)) * big + Vector3(0, 1.6 + 5.0 * u, 0)
		n.scale = Vector3.ONE * r
		var core := Color("#fff4c0").lerp(Color("#ffb040"), smoothstep01(u * 2.5)).lerp(Color("#c0441a"), smoothstep01((u - 0.35) * 2.0))
		var rim := Color("#ff8a2a").lerp(Color("#d0401a"), smoothstep01(u * 2.0)).lerp(Color("#3a1a10"), smoothstep01((u - 0.3) * 1.6))
		n.set_instance_shader_parameter("core", core)
		n.set_instance_shader_parameter("rim", rim)
		n.set_instance_shader_parameter("energy", 1.0 + 2.5 * (1.0 - u) * (1.0 - u))
		n.set_instance_shader_parameter("alpha", 1.0 - smoothstep01((u - 0.5) / 0.5))
	# Flames that keep burning on the wreck.
	for p in fx["flames"]:
		var n: MeshInstance3D = p["node"]
		n.visible = active and age > 10
		if not n.visible:
			continue
		var k: int = p["k"]
		var fl := 0.6 + 0.4 * sin(f * 0.9 + k * 2.1)
		n.position = at + p["off"] + Vector3(0, 1.2 + fl * 0.8, 0)
		n.scale = Vector3(1.0, 1.5, 1.0) * (1.0 + 0.7 * fl) * big * 0.7
		n.set_instance_shader_parameter("core", Color("#ffe08a"))
		n.set_instance_shader_parameter("rim", Color("#ff6a1a"))
		n.set_instance_shader_parameter("energy", 2.2)
		n.set_instance_shader_parameter("alpha", 0.9)
	# Debris flung out, landing and staying.
	for p in fx["debris"]:
		var n: MeshInstance3D = p["node"]
		n.visible = active
		if not active:
			continue
		var v: Vector3 = p["v"]
		var t := age / 30.0
		var land := 2.0 * v.y / 30.0
		var tt: float = min(t, land)
		var pos := at + Vector3(v.x * tt, 1.0 + v.y * tt - 15.0 * tt * tt, v.z * tt)
		pos.y = max(pos.y, 0.15)
		n.position = pos
		n.rotation = p["spin"] * tt
		n.scale = p["size"]
	# Shock ring.
	var ring: MeshInstance3D = fx["ring"]
	ring.visible = active and age < 14
	if ring.visible:
		var u := age / 14.0
		ring.position = at + Vector3(0, 0.4, 0)
		ring.scale = Vector3(1, 0.15, 1) * (2.0 + 9.0 * ease_out(u)) * big
		fx["ring_mat"].albedo_color.a = 0.6 * (1.0 - u)
	# The smoke column: puffs every four frames, rising and drifting with the wind.
	if not active:
		return
	var e0: int = max(0, age - 120)
	e0 -= e0 % 4
	for e in range(e0, age + 1, 4):
		var pa := age - e
		var u := pa / 120.0
		var n := take_puff()
		if n == null:
			return
		var jx := (hsh(e, 934) - 0.5) * 3.0
		n.position = at + Vector3(jx + pa * 0.22, 3.0 + pa * 0.32, -pa * 0.12)
		n.scale = Vector3.ONE * (2.5 + u * 9.0) * big * 0.8
		var g := 0.16 + 0.1 * u
		n.set_instance_shader_parameter("color", Color(g, g * 0.97, g * 0.95))
		n.set_instance_shader_parameter("alpha", 0.8 * (1.0 - u) * min(1.0, pa / 6.0))
