extends Node
## Plays back Town sweep's simulation in 3D and saves the frames as PNGs.
##
## Every frame is a pure function of the frame number: the units come from the
## recorded simulation ticks and every effect (explosions, smoke, sparks,
## pickups) is computed from its age, with seeded randomness. There are no
## particles or physics, so any frame can be rendered on its own and renders
## always match.
##
## User arguments (after `--`):
##   --level=<level.json> --assets=<dir of .glb> --out=<dir for PNGs>
##   --frames=all | 0,330,900 | 100-200    --size=1920x1080

const S := 0.1  ## metres per world unit

# The fixed game camera: it looks north over the town from above its south edge.
const CAM_PITCH := 58.0  ## degrees below the horizon
const CAM_FOV := 34.0  ## vertical, degrees
const CAM_DIST := 172.0  ## metres from the target
const CAM_TARGET := Vector3(50.0, 0.0, 47.0)

const MUZZLE := {0: 32.0, 1: 15.0, 2: 28.0}  ## barrel length per kind, art units
const KIND_NAMES := ["player", "buggy", "tank"]
const ITEM_SCALE := 1.8  ## pickups are drawn larger than life so they read at a glance

var level: Dictionary
var ticks: Array
var out_dir := ""
var vp: SubViewport
var world: Node3D
var cam: Camera3D

var units := {}  ## id -> Dictionary describing the unit's nodes
var kills_by_id := {}
var kill_fx: Array = []
var bullet_pool: Array = []
var shell_pool: Array = []
var spark_pool: Array = []
var item_fx: Array = []
var warn_fx: Array = []
var aura: MeshInstance3D
var aura_mat: StandardMaterial3D
var aura_light: OmniLight3D
var jet: Node3D
var charred: StandardMaterial3D
var popup_font: SystemFont
var templates := {}
var fire_mat: ShaderMaterial
var smoke_shader_mat: ShaderMaterial


func _ready() -> void:
	var args := {}
	for a in OS.get_cmdline_user_args():
		var kv := a.trim_prefix("--").split("=", true, 1)
		args[kv[0]] = kv[1] if kv.size() > 1 else ""
	level = JSON.parse_string(FileAccess.get_file_as_string(args["level"]))
	ticks = level["ticks"]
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

	var frames := parse_frames(args.get("frames", "all"))
	print("rendering %d frames at %dx%d" % [frames.size(), size.x, size.y])
	# Draw the first frame twice so shaders are compiled before anything is saved.
	apply(frames[0])
	await RenderingServer.frame_post_draw
	var tasks: Array = []
	var started := Time.get_ticks_msec()
	var done := 0
	for f in frames:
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
	if spec == "all":
		for f in range(int(level["duration"])):
			out.append(f)
	elif spec.contains("-"):
		var ab := spec.split("-")
		for f in range(int(ab[0]), int(ab[1]) + 1):
			out.append(f)
	else:
		for s in spec.split(","):
			out.append(int(s))
	return out


# ------------------------------------------------------------------- Helpers

func W(x: float, y: float, h := 0.0) -> Vector3:
	return Vector3(x * S, h, y * S)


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


func mesh_node(mesh: Mesh, mat: Material, shadow := false) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.visible = false
	world.add_child(mi)
	return mi


func sphere(segments := 16) -> SphereMesh:
	var s := SphereMesh.new()
	s.radius = 1.0
	s.height = 2.0
	s.radial_segments = segments
	s.rings = segments / 2
	return s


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


func ease_out(u: float) -> float:
	u = clamp(u, 0.0, 1.0)
	return 1.0 - (1.0 - u) * (1.0 - u)


func smoothstep01(u: float) -> float:
	u = clamp(u, 0.0, 1.0)
	return u * u * (3.0 - 2.0 * u)


## A soft round shadow-like disc (scorch marks, ground glows): opaque centre, clear rim.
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


func label(text: String, color: Color, size: int) -> Label3D:
	var l := Label3D.new()
	l.text = text
	l.font = popup_font
	l.font_size = size
	l.outline_size = size / 6
	l.outline_modulate = Color(0.1, 0.07, 0.0, 0.85)
	l.modulate = color
	l.pixel_size = 0.03
	l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	l.no_depth_test = true
	l.visible = false
	world.add_child(l)
	return l


# --------------------------------------------------------------- Environment

func build_environment() -> void:
	var env := Environment.new()
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	sm.sky_top_color = Color("#5f8fcf")
	sm.sky_horizon_color = Color("#cfe0ef")
	sm.ground_horizon_color = Color("#cfe0ef")
	sm.ground_bottom_color = Color("#6b7a5a")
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
	env.ssao_intensity = 1.6
	env.glow_enabled = true
	env.glow_intensity = 0.7
	env.glow_bloom = 0.0
	env.glow_hdr_threshold = 1.2
	env.fog_enabled = true
	env.fog_light_color = Color("#c6d4e4")
	env.fog_density = 0.0005
	env.fog_sky_affect = 0.0
	env.adjustment_enabled = true
	env.adjustment_saturation = 1.15
	env.adjustment_contrast = 1.08
	var we := WorldEnvironment.new()
	we.environment = env
	world.add_child(we)

	# Sun from the top left of the screen, so shadows fall to the bottom right as in the 2D video.
	var sun := DirectionalLight3D.new()
	sun.transform = Transform3D(Basis.looking_at(Vector3(0.55, -1.15, 0.62).normalized(), Vector3.UP), Vector3.ZERO)
	sun.light_color = Color("#fff0d8")
	sun.light_energy = 1.35
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 320.0
	sun.directional_shadow_blend_splits = true
	sun.shadow_blur = 1.2
	world.add_child(sun)

	cam = Camera3D.new()
	cam.fov = CAM_FOV
	cam.near = 1.0
	cam.far = 1500.0
	world.add_child(cam)
	cam.make_current()

	# Dim the town outside the play area, judged per pixel from the depth buffer.
	var outside := MeshInstance3D.new()
	var quad := QuadMesh.new()
	quad.size = Vector2(2, 2)
	quad.flip_faces = true
	outside.mesh = quad
	outside.extra_cull_margin = 16384.0
	outside.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var sm2 := ShaderMaterial.new()
	sm2.shader = load("res://outside.gdshader")
	sm2.set_shader_parameter("map_size", float(level["town"]["world"]) * S)
	sm2.render_priority = -128
	outside.material_override = sm2
	world.add_child(outside)


# --------------------------------------------------------------------- Scene

func build_scene(assets: String) -> void:
	popup_font = SystemFont.new()
	popup_font.font_names = PackedStringArray(["Arial Black", "Arial", "Liberation Sans", "DejaVu Sans"])
	popup_font.font_weight = 900

	world.add_child(load_glb(assets.path_join("town.glb")))
	var fountain := load_glb(assets.path_join("fountain.glb"))
	world.add_child(fountain)
	jet = fountain.find_child("Jet", true, false)

	fire_mat = ShaderMaterial.new()
	fire_mat.shader = load("res://fire.gdshader")
	smoke_shader_mat = ShaderMaterial.new()
	smoke_shader_mat.shader = load("res://smoke.gdshader")

	charred = StandardMaterial3D.new()
	charred.albedo_color = Color("#2b2725")
	charred.roughness = 1.0

	for k in KIND_NAMES:
		templates[k] = load_glb(assets.path_join(k + ".glb"))

	# One set of nodes per unit that ever appears.
	var flash_mesh := sphere(10)
	for tick in ticks:
		for u in tick["u"]:
			var id := int(u[0])
			if units.has(id):
				continue
			var kind := int(u[1])
			var node: Node3D = templates[KIND_NAMES[kind]].duplicate()
			node.visible = false
			world.add_child(node)
			var barrel: Node3D = node.find_child("Barrel", true, false)
			var flash := MeshInstance3D.new()
			flash.mesh = flash_mesh
			flash.material_override = glow_mat(Color("#fff0a0"), 7.0)
			flash.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			flash.position = Vector3(MUZZLE[kind] + 3.0, 0, 0)
			flash.scale = Vector3(6, 3, 3)
			barrel.add_child(flash)
			var light := OmniLight3D.new()
			light.light_color = Color("#ffd27a")
			light.omni_range = 9.0
			light.visible = false
			world.add_child(light)
			var overlay := StandardMaterial3D.new()
			overlay.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			overlay.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			overlay.albedo_color = Color(1, 1, 1, 0)
			units[id] = {
				"kind": kind,
				"node": node,
				"turret": node.find_child("Turret", true, false),
				"barrel": barrel,
				"flash": flash,
				"light": light,
				"meshes": meshes_in(node),
				"overlay": overlay,
			}

	for k in level["kills"]:
		kills_by_id[int(k["id"])] = k
		kill_fx.append(build_kill_fx(k))

	# Projectiles.
	var bullet := CapsuleMesh.new()
	bullet.radius = 0.13
	bullet.height = 1.9
	var bullet_mat := glow_mat(Color("#fff3b0"), 6.0)
	var power_mat := glow_mat(Color("#e2c4ff"), 7.0)
	for i in 40:
		var b := mesh_node(bullet, bullet_mat)
		bullet_pool.append({"node": b, "normal": bullet_mat, "power": power_mat})
	var shell := sphere(12)
	var shell_mat := glow_mat(Color("#ff7a3a"), 6.0)
	var tail := CapsuleMesh.new()
	tail.radius = 0.2
	tail.height = 2.2
	var tail_mat := glow_mat(Color("#ff5b2a"), 3.0, 0.55)
	for i in 30:
		var s := mesh_node(shell, shell_mat)
		var t := mesh_node(tail, tail_mat)
		shell_pool.append({"node": s, "tail": t})
	var spark_mat_proto := glow_mat(Color("#fff3b0"), 8.0, 1.0)
	for i in 12:
		var m: StandardMaterial3D = spark_mat_proto.duplicate()
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		spark_pool.append({"node": mesh_node(sphere(10), m), "mat": m})

	for item in level["items"]:
		item_fx.append(build_item_fx(item, assets))
	for a in level["arrivals"]:
		warn_fx.append(build_warning(a))

	aura_mat = glow_mat(Color("#ff9a2e"), 3.0, 0.6)
	var ring := TorusMesh.new()
	ring.inner_radius = 0.92
	ring.outer_radius = 1.0
	ring.rings = 48
	ring.ring_segments = 6
	aura = mesh_node(ring, aura_mat)
	aura_light = OmniLight3D.new()
	aura_light.omni_range = 8.0
	aura_light.visible = false
	world.add_child(aura_light)


func build_kill_fx(k: Dictionary) -> Dictionary:
	var rng := RandomNumberGenerator.new()
	rng.seed = int(k["id"]) * 7919 + 17
	var big := 1.3 if k["kind"] == "tank" else 1.0
	var at := W(k["x"], k["y"])
	var fx := {"k": k, "big": big, "at": at, "fire": [], "smoke": [], "wisps": [], "debris": []}
	var light := OmniLight3D.new()
	light.light_color = Color("#ffb050")
	light.omni_range = 26.0 * big
	light.shadow_enabled = false
	light.visible = false
	light.position = at + Vector3(0, 2.5, 0)
	world.add_child(light)
	fx["light"] = light
	var ball := sphere(16)
	for i in 10:
		var dir := Vector3(rng.randf_range(-1, 1), rng.randf_range(0.1, 0.9), rng.randf_range(-1, 1)).normalized()
		var spread := rng.randf_range(0.8, 1.6) if i > 0 else 0.0
		fx["fire"].append({"node": mesh_node(ball, fire_mat), "dir": dir * spread, "delay": rng.randi_range(0, 5) if i > 0 else 0, "r": rng.randf_range(1.1, 2.0) * big if i > 0 else 2.4 * big})
	for i in 14:
		var dir := Vector3(rng.randf_range(-1, 1), 0, rng.randf_range(-1, 1)).normalized()
		var grey := rng.randf_range(0.16, 0.3)
		var n := mesh_node(ball, smoke_shader_mat, false)
		n.set_instance_shader_parameter("color", Color(grey, grey * 0.96, grey * 0.93))
		fx["smoke"].append({"node": n, "dir": dir, "start": 3 + i * 2, "r": rng.randf_range(1.1, 2.0) * big, "drift": rng.randf_range(0.6, 1.4), "lift": rng.randf_range(0.7, 1.3)})
	for i in 3:
		var n := mesh_node(ball, smoke_shader_mat)
		n.set_instance_shader_parameter("color", Color(0.3, 0.29, 0.28))
		fx["wisps"].append({"node": n, "phase": i * 30})
	var chunk := BoxMesh.new()
	for i in 8:
		var a := rng.randf() * TAU
		var speed := rng.randf_range(5.0, 11.0) * big
		var d := mesh_node(chunk, charred, true)
		var sz := rng.randf_range(0.25, 0.6) * big
		fx["debris"].append({"node": d, "v": Vector3(cos(a) * speed, rng.randf_range(9.0, 16.0), sin(a) * speed), "spin": Vector3(rng.randf_range(-12, 12), rng.randf_range(-12, 12), rng.randf_range(-12, 12)), "size": Vector3(sz, sz * 0.6, sz * 1.3)})
	var ring := TorusMesh.new()
	ring.inner_radius = 0.9
	ring.outer_radius = 1.0
	ring.rings = 48
	ring.ring_segments = 6
	var ring_mat := glow_mat(Color("#ffd39a"), 4.0, 1.0)
	fx["ring"] = mesh_node(ring, ring_mat)
	fx["ring_mat"] = ring_mat
	var scorch_mat := StandardMaterial3D.new()
	scorch_mat.vertex_color_use_as_albedo = true
	scorch_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	scorch_mat.roughness = 1.0
	scorch_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	var scorch := mesh_node(soft_disc(Color(0.05, 0.045, 0.04, 0.85)), scorch_mat)
	scorch.position = at + Vector3(0, 0.03, 0)
	scorch.scale = Vector3.ONE * 4.2 * big
	fx["scorch"] = scorch
	fx["popup"] = label("+%d" % int(k["score"]), Color("#fff3b0"), 96)
	return fx


func build_item_fx(item: Dictionary, assets: String) -> Dictionary:
	var colors := {"rapid": Color("#ff9a2e"), "triple": Color("#b56cff"), "star": Color("#ffcf2e")}
	var names := {"rapid": "RAPID FIRE", "triple": "TRIPLE SHOT", "star": "BONUS STAR"}
	var scores := {"rapid": 500, "triple": 500, "star": 1500}
	var kind: String = item["kind"]
	var c: Color = colors[kind]
	var node := load_glb(assets.path_join("item_%s.glb" % kind))
	node.visible = false
	world.add_child(node)
	var glow_m := StandardMaterial3D.new()
	glow_m.vertex_color_use_as_albedo = true
	glow_m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	glow_m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	glow_m.emission_enabled = true
	glow_m.emission = c
	glow_m.emission_energy_multiplier = 1.5
	glow_m.cull_mode = BaseMaterial3D.CULL_DISABLED
	var glow := mesh_node(soft_disc(Color(c, 0.6)), glow_m)
	var ring := TorusMesh.new()
	ring.inner_radius = 0.92
	ring.outer_radius = 1.0
	ring.rings = 48
	ring.ring_segments = 6
	var ring_mat := glow_mat(c.lightened(0.4), 4.0, 1.0)
	var light := OmniLight3D.new()
	light.light_color = c
	light.omni_range = 9.0
	light.visible = false
	world.add_child(light)
	var popup := label("+%d\n%s" % [scores[kind], names[kind]], c.lightened(0.45), 80)
	return {"item": item, "node": node, "glow": glow, "ring": mesh_node(ring, ring_mat), "ring_mat": ring_mat, "light": light, "popup": popup, "color": c}


## Red chevrons on the road where an enemy is about to drive in.
func build_warning(a: Dictionary) -> Dictionary:
	var side: String = a["side"]
	var holder := Node3D.new()
	holder.visible = false
	world.add_child(holder)
	var x: float = 4.0 if side == "left" else (996.0 if side == "right" else float(a["x"]))
	var y: float = 4.0 if side == "top" else float(a["y"])
	holder.position = W(x, y, 0.08)
	holder.rotation.y = 0.0 if side == "left" else (PI if side == "right" else -PI / 2)
	var mats: Array = []
	var bar := BoxMesh.new()
	bar.size = Vector3(2.6, 0.08, 0.55)
	for k in 2:
		var m := glow_mat(Color("#ff3b30"), 4.0, 1.0)
		mats.append(m)
		for s in [-1, 1]:
			var arm := MeshInstance3D.new()
			arm.mesh = bar
			arm.material_override = m
			arm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			arm.position = Vector3(1.6 + k * 2.4, 0, s * 0.85)
			arm.rotation.y = s * PI / 4
			holder.add_child(arm)
	var stripe_m := glow_mat(Color("#ff3b30"), 2.0, 0.35)
	var stripe := MeshInstance3D.new()
	var sb := BoxMesh.new()
	sb.size = Vector3(1.0, 0.05, 5.6)
	stripe.mesh = sb
	stripe.material_override = stripe_m
	holder.add_child(stripe)
	return {"a": a, "node": holder, "mats": mats, "stripe": stripe_m}


# --------------------------------------------------------------- Per frame

func apply(f: int) -> void:
	var tick: Dictionary = ticks[clamp(f, 0, ticks.size() - 1)]
	apply_camera(f)
	apply_units(f, tick)
	apply_projectiles(tick)
	apply_hits(f)
	for fx in kill_fx:
		apply_kill(fx, f)
	for fx in item_fx:
		apply_item(fx, f)
	for fx in warn_fx:
		apply_warning(fx, f)
	if jet:
		var pulse := 1.0 + 0.12 * sin(f * 0.5) + 0.06 * sin(f * 1.3)
		jet.scale = Vector3(1.0, pulse, 1.0)


func apply_camera(f: int) -> void:
	var intro: float = level["introFrames"]
	var u := smoothstep01(float(f) / (intro - 12.0))
	var pitch := deg_to_rad(CAM_PITCH + (1.0 - u) * 10.0)
	var yaw := (1.0 - u) * -0.32
	var dist := CAM_DIST * (1.0 + (1.0 - u) * 0.18)
	var dir := Vector3(0, sin(pitch), cos(pitch)).rotated(Vector3.UP, yaw)
	var pos := CAM_TARGET + dir * dist
	# Shake after big explosions, as in the 2D video.
	var amp := 0.0
	for k in level["kills"]:
		var age := f - int(k["frame"])
		if age >= 0 and age < 14:
			amp = max(amp, (0.7 if k["kind"] == "tank" else 0.4) * (1.0 - age / 14.0))
	var jolt := Vector3(sin(f * 2.7), cos(f * 3.3) * 0.6, 0) * amp
	cam.transform = Transform3D(Basis.looking_at(CAM_TARGET - pos, Vector3.UP), pos + jolt)


func apply_units(f: int, tick: Dictionary) -> void:
	var live := {}
	for u in tick["u"]:
		live[int(u[0])] = u
	var player_pos := Vector3.ZERO
	for id in units:
		var d: Dictionary = units[id]
		var node: Node3D = d["node"]
		var light: OmniLight3D = d["light"]
		var flash: MeshInstance3D = d["flash"]
		light.visible = false
		flash.visible = false
		if live.has(id):
			var u: Array = live[id]
			node.visible = true
			node.position = W(u[2], u[3])
			node.rotation = Vector3(0, -float(u[4]), 0)
			d["turret"].rotation = Vector3(0, -(float(u[5]) - float(u[4])), 0)
			var shot_age := f - int(u[8])
			var recoil: float = 4.0 * (1.0 - shot_age / 6.0) if shot_age >= 0 and shot_age < 6 else 0.0
			d["barrel"].position.x = -recoil
			if shot_age >= 0 and shot_age < 3:
				flash.visible = true
				var s := 1.0 - shot_age / 3.0
				flash.scale = Vector3(6, 3, 3) * (0.5 + 0.5 * s)
				light.visible = true
				light.light_energy = 5.0 * s
				light.global_position = flash.global_position + Vector3(0, 0.5, 0)
			var hit_age := f - int(u[7])
			var overlay: StandardMaterial3D = d["overlay"]
			var hit: float = 1.0 - hit_age / 5.0 if hit_age >= 0 and hit_age < 5 else 0.0
			overlay.albedo_color = Color(1, 1, 1, 0.75 * hit)
			for mi in d["meshes"]:
				mi.material_override = null
				mi.material_overlay = overlay if hit > 0 else null
			if int(u[1]) == 0:
				player_pos = node.position
		elif kills_by_id.has(id) and f >= int(kills_by_id[id]["frame"]):
			# A burnt-out wreck where the unit died.
			var k: Dictionary = kills_by_id[id]
			node.visible = true
			node.position = W(k["x"], k["y"], -0.05)
			node.rotation = Vector3(0.05, -float(k["heading"]), -0.04)
			d["turret"].rotation = Vector3(0.12, -(float(k["turret"]) - float(k["heading"])) + 0.5, 0.08)
			d["barrel"].position.x = 0.0
			for mi in d["meshes"]:
				mi.material_override = charred
				mi.material_overlay = null
		else:
			node.visible = false

	# A glowing ring round the player while a power-up lasts.
	var power := ""
	if int(tick["triple"]) > 0:
		power = "triple"
	elif int(tick["rapid"]) > 0:
		power = "rapid"
	aura.visible = power != ""
	aura_light.visible = power != ""
	if power != "":
		var c := Color("#b56cff") if power == "triple" else Color("#ff9a2e")
		var left := int(tick[power])
		var blink := 0.35 if left < 45 and (f / 4) % 2 == 0 else 1.0
		aura_mat.albedo_color = Color(c, 0.75 * blink)
		aura_mat.emission = c
		aura.position = player_pos + Vector3(0, 0.12, 0)
		aura.scale = Vector3(1, 0.4, 1) * (4.3 + 0.25 * sin(f * 0.4))
		aura_light.light_color = c
		aura_light.light_energy = 1.6 * blink
		aura_light.position = player_pos + Vector3(0, 2.0, 0)


func apply_projectiles(tick: Dictionary) -> void:
	var bi := 0
	var si := 0
	for p in bullet_pool:
		p["node"].visible = false
	for p in shell_pool:
		p["node"].visible = false
		p["tail"].visible = false
	for b in tick["b"]:
		var angle := float(b[4])
		var at := W(b[2], b[3], 1.65)
		var flat := Basis(Vector3.UP, -angle) * Basis(Vector3(0, 0, 1), -PI / 2)
		if int(b[1]) == 0 and bi < bullet_pool.size():
			var p: Dictionary = bullet_pool[bi]
			bi += 1
			var n: MeshInstance3D = p["node"]
			n.visible = true
			n.material_override = p["power"] if int(b[5]) == 1 else p["normal"]
			n.transform = Transform3D(flat, at)
		elif int(b[1]) == 1 and si < shell_pool.size():
			var p: Dictionary = shell_pool[si]
			si += 1
			var n: MeshInstance3D = p["node"]
			n.visible = true
			n.position = at
			n.scale = Vector3.ONE * 0.42
			var t: MeshInstance3D = p["tail"]
			t.visible = true
			t.transform = Transform3D(flat, at - Vector3(cos(angle), 0, sin(angle)) * 1.1)


func apply_hits(f: int) -> void:
	var i := 0
	for p in spark_pool:
		p["node"].visible = false
	for h in level["hits"]:
		var age := f - int(h["frame"])
		if age < 0 or age > 8 or i >= spark_pool.size():
			continue
		var p: Dictionary = spark_pool[i]
		i += 1
		var n: MeshInstance3D = p["node"]
		n.visible = true
		n.position = W(h["x"], h["y"], 1.6)
		n.scale = Vector3.ONE * (0.4 + age * 0.18)
		var m: StandardMaterial3D = p["mat"]
		var c := Color("#9fd0ff") if h["target"] == "player" else Color("#fff3b0")
		m.albedo_color = Color(c, 1.0 - age / 9.0)
		m.emission = c


func apply_kill(fx: Dictionary, f: int) -> void:
	var k: Dictionary = fx["k"]
	var age := f - int(k["frame"])
	var big: float = fx["big"]
	var at: Vector3 = fx["at"]
	var active := age >= 0
	fx["scorch"].visible = active
	# Flash.
	var light: OmniLight3D = fx["light"]
	light.visible = active and age < 18
	if light.visible:
		var e := 1.0 - age / 18.0
		light.light_energy = 14.0 * e * e * big
	# Fireball: overlapping glowing spheres that swell, cool and fade.
	for p in fx["fire"]:
		var a: int = age - p["delay"]
		var n: MeshInstance3D = p["node"]
		n.visible = active and a >= 0 and a < 24
		if not n.visible:
			continue
		var u := a / 24.0
		var r: float = p["r"] * (0.5 + 1.1 * ease_out(a / 9.0))
		n.position = at + p["dir"] * (0.6 + 2.2 * ease_out(u)) * big + Vector3(0, 1.4 + 3.0 * u, 0)
		n.scale = Vector3.ONE * r
		var core := Color("#fff4c0").lerp(Color("#ffb040"), smoothstep01(u * 2.5)).lerp(Color("#c0441a"), smoothstep01((u - 0.35) * 2.0))
		var rim := Color("#ff8a2a").lerp(Color("#d0401a"), smoothstep01(u * 2.0)).lerp(Color("#3a1a10"), smoothstep01((u - 0.3) * 1.6))
		n.set_instance_shader_parameter("core", core)
		n.set_instance_shader_parameter("rim", rim)
		n.set_instance_shader_parameter("energy", 1.0 + 2.5 * (1.0 - u) * (1.0 - u))
		n.set_instance_shader_parameter("alpha", 1.0 - smoothstep01((u - 0.5) / 0.5))
	# Smoke rises and drifts with the wind (to the right of the screen).
	for p in fx["smoke"]:
		var a: int = age - p["start"]
		var n: MeshInstance3D = p["node"]
		n.visible = active and a >= 0 and a < 80
		if not n.visible:
			continue
		var u := a / 80.0
		n.position = at + p["dir"] * (1.0 + 2.0 * ease_out(u)) * big + Vector3(4.0 * u * p["drift"], 1.5 + 9.0 * p["lift"] * ease_out(u) * big, -1.0 * u)
		n.scale = Vector3.ONE * p["r"] * (0.6 + 1.6 * ease_out(u))
		n.set_instance_shader_parameter("alpha", 0.75 * min(1.0, a / 6.0) * (1.0 - smoothstep01((u - 0.25) / 0.75)))
	# Then thin smoke keeps rising from the wreck.
	for p in fx["wisps"]:
		var n: MeshInstance3D = p["node"]
		var a: int = age - 50
		n.visible = active and a >= 0
		if not n.visible:
			continue
		var cyc: int = (a + p["phase"]) % 90
		var u := cyc / 90.0
		var fade_in: float = min(1.0, a / 30.0)
		n.position = at + Vector3(0.4 + 3.0 * u, 1.0 + 7.0 * u, -0.6 * u)
		n.scale = Vector3.ONE * (0.6 + 1.6 * u) * big
		n.set_instance_shader_parameter("alpha", 0.55 * fade_in * sin(PI * u))
	# Debris thrown out, landing and staying.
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
		ring.position = at + Vector3(0, 0.3, 0)
		ring.scale = Vector3(1, 0.3, 1) * (1.0 + 10.0 * ease_out(u)) * big
		fx["ring_mat"].albedo_color.a = 1.0 - u
	# Score pop-up.
	var pop: Label3D = fx["popup"]
	apply_popup(pop, at, age)


func apply_popup(pop: Label3D, at: Vector3, age: int) -> void:
	pop.visible = age >= 0 and age <= 45
	if not pop.visible:
		return
	var u := age / 45.0
	var fade := 1.0 if u < 0.7 else 1.0 - (u - 0.7) / 0.3
	var size: float = 0.6 + (age / 6.0) * 0.5 if age < 6 else 1.1 - min(0.1, (age - 6) / 40.0)
	pop.position = at + Vector3(0, 8.0 + 4.0 * ease_out(u), 0)
	pop.scale = Vector3.ONE * size
	pop.modulate.a = fade
	pop.outline_modulate.a = 0.85 * fade


func apply_item(fx: Dictionary, f: int) -> void:
	var item: Dictionary = fx["item"]
	var node: Node3D = fx["node"]
	var glow: MeshInstance3D = fx["glow"]
	var ring: MeshInstance3D = fx["ring"]
	var light: OmniLight3D = fx["light"]
	var c: Color = fx["color"]
	var age := f - int(item["spawn"])
	var since_end := f - int(item["end"])
	var at := W(item["x"], item["y"])
	node.visible = false
	glow.visible = false
	ring.visible = false
	light.visible = false
	var taken: bool = item["taken"]
	apply_popup(fx["popup"], at, since_end if taken else -1)
	if age < 0:
		return
	if since_end >= 0:
		# Collected: an expanding ring and a burst of light.
		if not taken or since_end > 30:
			return
		var u := since_end / 30.0
		ring.visible = true
		ring.position = at + Vector3(0, 0.4, 0)
		ring.scale = Vector3(1, 0.3, 1) * (2.0 + 8.0 * ease_out(u))
		fx["ring_mat"].albedo_color.a = 1.0 - u
		light.visible = true
		light.position = at + Vector3(0, 2.5, 0)
		light.light_energy = 8.0 * (1.0 - u)
		if since_end < 6:
			node.visible = true
			node.position = at + Vector3(0, 1.45 * ITEM_SCALE + since_end * 0.4, 0)
			node.scale = Vector3.ONE * ITEM_SCALE * (1.0 + since_end * 0.15) * (1.0 - since_end / 6.0)
		return
	var appear := ease_out(age / 14.0)
	var left := int(item["end"]) - f
	# Blink only when the item is about to expire uncollected.
	var expiring := not taken and left < 60
	var blink := 0.35 if expiring and (f / 4) % 2 == 0 else 1.0
	node.visible = blink > 0.5
	node.position = at + Vector3(0, 1.45 * ITEM_SCALE + 0.3 * sin(f * 0.15), 0)
	node.rotation = Vector3(0, f * 0.07, 0)
	node.scale = Vector3.ONE * ITEM_SCALE * max(0.01, appear)
	glow.visible = true
	glow.position = at + Vector3(0, 0.04, 0)
	glow.scale = Vector3.ONE * (4.2 + 0.4 * sin(f * 0.3)) * appear
	glow.material_override.albedo_color = Color(1, 1, 1, blink)
	light.visible = true
	light.position = at + Vector3(0, 2.0, 0)
	light.light_energy = 2.2 * appear * blink
	if age < 20:
		ring.visible = true
		ring.position = at + Vector3(0, 0.4, 0)
		ring.scale = Vector3(1, 0.3, 1) * (1.0 + (age / 20.0) * 5.0)
		fx["ring_mat"].albedo_color.a = 1.0 - age / 20.0


func apply_warning(fx: Dictionary, f: int) -> void:
	var a: Dictionary = fx["a"]
	var age := f - (int(a["frame"]) - 20)
	var node: Node3D = fx["node"]
	node.visible = age >= 0 and age <= 50
	if not node.visible:
		return
	var blink := 1.0 if (age / 5) % 2 == 0 else 0.45
	var fade: float = min(1.0, age / 6.0) * min(1.0, (50 - age) / 10.0)
	var nudge := (age % 15) / 15.0
	var mats: Array = fx["mats"]
	for k in mats.size():
		var m: StandardMaterial3D = mats[k]
		m.albedo_color.a = fade * blink * (1.0 if k == 0 else 0.6)
	var i := 0
	for child in node.get_children():
		if child is MeshInstance3D and child.mesh is BoxMesh and (child.mesh as BoxMesh).size.x > 2.0:
			var k := i / 2
			child.position.x = 1.6 + k * 2.4 + nudge * 1.2
			i += 1
	fx["stripe"].albedo_color.a = 0.35 * fade
