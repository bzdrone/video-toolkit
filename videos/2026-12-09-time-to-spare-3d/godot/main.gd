extends "res://lib/frame_player.gd"
## Plays back Time to Spare in 3D. The frame loop is lib/3d/godot/frame_player.gd.
##
## The car, the camera and the spray come from the scene JSON written by
## export.ts, frame by frame. The tyre tracks, the truck's hazard lights and the
## explosion are computed from their age, with seeded randomness. There are no
## particles or physics, so any frame can be rendered on its own and renders
## always match.
##
## User arguments (after `--`): --scene=<scene.json>, --assets=<model dir>, and the frame loop's.

var scene: Dictionary
var frames: Array
var clips: Array
var first := 0
var S := 0.11
var cam: Camera3D
var sun: DirectionalLight3D
var env: Environment
var sky_mat: ProceduralSkyMaterial

var stages := {}  ## surface -> {node, floor}
var car: Node3D
var car_tilt: Node3D
var wheels := {}  ## name -> {node, rest}
var car_mats := {}
var paint_color: Color
var snow_mound: MeshInstance3D
var fuel_truck: Node3D
var truck_mats := {}
var track_mat: ShaderMaterial
var puffs: Array = []
var puff_used := 0
var blast_fx := {}
var charred: StandardMaterial3D
var fire_mat: ShaderMaterial
var smoke_mat: ShaderMaterial

## The tyre model shown for each tyre type (mud tyres are never fitted on screen).
const TYRE_NODE := {"street": "Street", "gravel": "Gravel", "mud": "Gravel", "spiked": "Spiked"}

## How each surface looks: the colour of the ground past the stage, the sky and the exposure.
const LOOKS := {
	"tarmac": {"floor": "#6d8f45", "top": "#4f86c8", "horizon": "#c9dced", "fog": "#c9d8e8", "exposure": 1.0},
	"gravel": {"floor": "#56703a", "top": "#5a88c0", "horizon": "#cfdbe4", "fog": "#c6d3dc", "exposure": 1.0},
	"ice": {"floor": "#eef3f7", "top": "#6d95c8", "horizon": "#dfe8f0", "fog": "#e2eaf2", "exposure": 0.82},
}


func prepare() -> void:
	scene = JSON.parse_string(FileAccess.get_file_as_string(args["scene"]))
	frames = scene["frames"]
	clips = scene["clips"]
	first = int(scene["first"])
	S = float(scene["S"])
	build_environment()


func build() -> void:
	build_scene(args["assets"])


func frame_range() -> String:
	return "%d-%d" % [first, int(scene["last"])]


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


## Gives an instance its own copy of each named material, so it can be changed per frame.
func own_materials(node: Node, names: Array) -> Dictionary:
	var out := {}
	for mi in meshes_in(node):
		for i in mi.mesh.get_surface_count():
			var m: Material = mi.mesh.surface_get_material(i)
			if m and names.has(m.resource_name):
				var copy: Material = out.get(m.resource_name, m.duplicate())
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
	env = Environment.new()
	var sky := Sky.new()
	sky_mat = ProceduralSkyMaterial.new()
	sky_mat.sun_angle_max = 20.0
	sky.sky_material = sky_mat
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.6
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.tonemap_white = 4.0
	env.ssao_enabled = true
	env.ssao_radius = 1.2
	env.ssao_intensity = 1.4
	env.glow_enabled = true
	env.glow_intensity = 0.6
	env.glow_bloom = 0.0
	env.glow_hdr_threshold = 1.2
	# Haze, so the far ground fades into the sky.
	env.fog_enabled = true
	env.fog_density = 0.0016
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
	sun.directional_shadow_max_distance = 220.0
	sun.directional_shadow_blend_splits = true
	sun.shadow_blur = 1.0
	world.add_child(sun)

	cam = Camera3D.new()
	cam.near = 0.2
	cam.far = 4000.0
	world.add_child(cam)
	cam.make_current()


func set_look(surface: String) -> void:
	var l: Dictionary = LOOKS[surface]
	sky_mat.sky_top_color = Color(l["top"])
	sky_mat.sky_horizon_color = Color(l["horizon"])
	sky_mat.ground_horizon_color = Color(l["horizon"])
	sky_mat.ground_bottom_color = Color(l["floor"])
	env.fog_light_color = Color(l["fog"])
	env.tonemap_exposure = float(l["exposure"])


# --------------------------------------------------------------------- Scene

func build_scene(assets: String) -> void:
	# The stages, each with a wide floor in its ground colour beyond its edges, all hidden until shown.
	for surface in ["tarmac", "gravel", "ice"]:
		var node := load_glb(assets.path_join(surface + ".glb"))
		node.visible = false
		world.add_child(node)
		for mi in meshes_in(node):
			for i in mi.mesh.get_surface_count():
				var m: Material = mi.mesh.surface_get_material(i)
				if m and m.resource_name == "ground":
					var g: StandardMaterial3D = m.duplicate()
					g.vertex_color_use_as_albedo = true
					g.albedo_color = Color.WHITE
					mi.set_surface_override_material(i, g)
		var floor_mat := StandardMaterial3D.new()
		floor_mat.albedo_color = Color(LOOKS[surface]["floor"])
		floor_mat.roughness = 0.95
		var plane := PlaneMesh.new()
		plane.size = Vector2(12000, 12000)
		var fl := MeshInstance3D.new()
		fl.mesh = plane
		fl.material_override = floor_mat
		fl.position = Vector3(0, -0.05, 0)
		fl.visible = false
		world.add_child(fl)
		stages[surface] = {"node": node, "floor": fl}

	fire_mat = ShaderMaterial.new()
	fire_mat.shader = load("res://lib/fire.gdshader")
	smoke_mat = ShaderMaterial.new()
	smoke_mat.shader = load("res://lib/smoke.gdshader")
	charred = StandardMaterial3D.new()
	charred.albedo_color = Color("#2b2725")
	charred.roughness = 1.0

	# The rally car: a holder that turns, a tilt node that rolls and pitches, and the model.
	car = Node3D.new()
	world.add_child(car)
	car_tilt = Node3D.new()
	car.add_child(car_tilt)
	var model := load_glb(assets.path_join("rally.glb"))
	car_tilt.add_child(model)
	car_mats = own_materials(model, ["paint", "brake", "pod"])
	paint_color = car_mats["paint"].albedo_color
	for n in ["WheelFL", "WheelFR", "WheelRL", "WheelRR"]:
		var w: Node3D = model.find_child(n, true, false)
		wheels[n] = {"node": w, "rest": w.transform}
	var snow := StandardMaterial3D.new()
	snow.albedo_color = Color("#f4f8fb")
	snow.roughness = 0.8
	snow_mound = MeshInstance3D.new()
	snow_mound.mesh = sphere(14)
	snow_mound.material_override = snow
	car.add_child(snow_mound)

	# The fuel truck, in the snow by the ice stage's checkpoint.
	var tr: Dictionary = scene["truck"]
	fuel_truck = load_glb(assets.path_join("fuel_truck.glb"))
	fuel_truck.position = W(tr["x"], tr["y"])
	fuel_truck.rotation.y = -float(tr["heading"])
	world.add_child(fuel_truck)
	truck_mats = own_materials(fuel_truck, ["hazard"])

	build_tracks()
	build_blast()

	# A pool of puffs for the spray and the explosion's smoke.
	var ball := sphere(14)
	for i in 420:
		puffs.append(mesh_node(ball, smoke_mat))


func build_tracks() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var styles: Array = scene["tracks"]["styles"]
	for s in scene["tracks"]["segs"]:
		var k := int(s[0])
		var style: Dictionary = styles[k]
		var a := Vector2(s[2], s[3])
		var b := Vector2(s[4], s[5])
		var d := b - a
		if d.length() < 0.01:
			continue
		var n := Vector2(-d.y, d.x).normalized() * float(style["width"]) / 2.0
		var pts := [a + n, b + n, b - n, a - n]
		var col := Color(style["color"], float(style["alpha"]))
		for i in [0, 1, 2, 0, 2, 3]:
			st.set_uv(Vector2(float(s[1]), k))
			st.set_color(col)
			st.add_vertex(W(pts[i].x, pts[i].y, 0.95))
	track_mat = ShaderMaterial.new()
	track_mat.shader = load("res://track.gdshader")
	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	mi.material_override = track_mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	world.add_child(mi)


## The fuel truck's explosion, as Wheels Up 3D's: fireballs, flames on the wreck, debris, a shock ring, a flash and a scorch mark.
func build_blast() -> void:
	var b: Dictionary = scene["blast"]
	var big: float = float(b["size"]) * 1.4
	var at := W(b["x"], b["y"])
	var rng := RandomNumberGenerator.new()
	rng.seed = 1150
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
	for i in 5:
		fx["flames"].append({"node": mesh_node(ball, fire_mat), "off": Vector3(rng.randf_range(-3, 3), 0, rng.randf_range(-1.5, 1.5)), "k": i})
	var chunk := BoxMesh.new()
	var yellow := StandardMaterial3D.new()
	yellow.albedo_color = Color(b["debris"])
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
	var ring_mat := glow_mat(Color("#ffd39a"), 4.0, 0.6)
	fx["ring"] = mesh_node(ring, ring_mat)
	fx["ring_mat"] = ring_mat
	var flash_mat := glow_mat(Color("#fffdf0"), 6.0, 0.9)
	fx["flash"] = mesh_node(ball, flash_mat)
	fx["flash_mat"] = flash_mat
	var scorch_mat := StandardMaterial3D.new()
	scorch_mat.vertex_color_use_as_albedo = true
	scorch_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	scorch_mat.roughness = 1.0
	scorch_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	var scorch := mesh_node(soft_disc(Color(0.05, 0.045, 0.04, 0.85)), scorch_mat)
	scorch.position = at + Vector3(0, 0.12, 0)
	scorch.scale = Vector3(11.0, 1, 9.0) * big * 0.8
	fx["scorch"] = scorch
	blast_fx = fx


# --------------------------------------------------------------- Per frame

func apply(f: int) -> void:
	var fd: Dictionary = frames[clamp(f - first, 0, frames.size() - 1)]
	var k := int(fd["k"])
	var surface: String = clips[k]["surface"]
	for s in stages:
		stages[s]["node"].visible = s == surface
		stages[s]["floor"].visible = s == surface
	set_look(surface)
	puff_used = 0
	apply_camera(fd)
	apply_car(fd)
	track_mat.set_shader_parameter("now", float(f) + 0.5)
	track_mat.set_shader_parameter("clip", float(k))
	apply_spray(fd)
	apply_truck(f, surface == "ice")
	apply_blast(f, surface == "ice" and clips[k]["id"] == "ice2")
	for i in range(puff_used, puffs.size()):
		puffs[i].visible = false


func apply_camera(fd: Dictionary) -> void:
	var c: Array = fd["c"]
	var pos := W(c[0], c[1], c[2])
	var look := W(c[3], c[4], c[5])
	cam.fov = float(c[6])
	cam.transform = Transform3D(Basis.looking_at(look - pos, Vector3.UP), pos)


## [x, y, heading, steer, spin, roll, pitch, braking, buried, lamps, dirt]
func apply_car(fd: Dictionary) -> void:
	var p: Array = fd["car"]
	car.position = W(p[0], p[1])
	car.rotation = Vector3(0, -float(p[2]), 0)
	# Roll about the car's length (+X), pitch about its width; nose down is negative pitch.
	car_tilt.rotation = Vector3(float(p[5]), 0, float(p[6]))
	# The tyres fitted for this clip.
	var fitted: String = TYRE_NODE[clips[int(fd["k"])]["tyre"]]
	for n in wheels:
		for kind in ["Street", "Gravel", "Spiked"]:
			wheels[n]["node"].get_node(n + kind).visible = kind == fitted
	var steer := float(p[3])
	var spin := float(p[4])
	for n in wheels:
		var w: Dictionary = wheels[n]
		var front: bool = n.begins_with("WheelF")
		var r := Basis.from_euler(Vector3(0, steer if front else 0.0, -spin))
		w["node"].transform = Transform3D(w["rest"].basis * r, w["rest"].origin)
	var brake: StandardMaterial3D = car_mats["brake"]
	brake.emission_energy_multiplier = 3.5 if int(p[7]) == 1 else 0.6
	var pod: StandardMaterial3D = car_mats["pod"]
	pod.emission_energy_multiplier = 3.0 if int(p[9]) == 1 else 0.3
	var paint: StandardMaterial3D = car_mats["paint"]
	paint.albedo_color = paint_color.lerp(Color("#9a8460"), float(p[10]) * 0.45)
	var buried := float(p[8])
	snow_mound.visible = buried > 0.01
	if snow_mound.visible:
		snow_mound.position = Vector3(22.0 * S, 0.1, 0)
		snow_mound.scale = Vector3(1.6, 1.3 * buried, 2.0) * (0.5 + 0.5 * buried)


func take_puff() -> MeshInstance3D:
	if puff_used >= puffs.size():
		return null
	var n: MeshInstance3D = puffs[puff_used]
	puff_used += 1
	n.visible = true
	return n


## Dust on the gravel, snow on the ice: [x, y, h, r, alpha, kind] each.
func apply_spray(fd: Dictionary) -> void:
	var p: Array = fd["p"]
	for i in range(0, p.size(), 6):
		var n := take_puff()
		if n == null:
			return
		n.position = W(p[i], p[i + 1], p[i + 2])
		n.scale = Vector3.ONE * float(p[i + 3]) * S
		var snow := int(p[i + 5]) == 1
		n.set_instance_shader_parameter("color", Color(0.97, 0.98, 1.0) if snow else Color(0.8, 0.7, 0.52))
		n.set_instance_shader_parameter("alpha", float(p[i + 4]))


## The truck in the bank with its hazards blinking, until it goes up and leaves a charred wreck.
func apply_truck(f: int, shown: bool) -> void:
	fuel_truck.visible = shown
	if not shown:
		return
	var age := f - int(blast_fx["f"])
	var haz: StandardMaterial3D = truck_mats["hazard"]
	haz.emission_energy_multiplier = 3.5 if (f / 9) % 2 == 0 and age < 0 else 0.1
	for mi in meshes_in(fuel_truck):
		mi.material_override = charred if age >= 2 else null


## The fuel truck going up: a flash, fireballs, a shock ring and debris, then fire and a smoke column that drifts.
func apply_blast(f: int, shown: bool) -> void:
	var fx := blast_fx
	var age := f - int(fx["f"])
	var big: float = fx["big"]
	var at: Vector3 = fx["at"]
	var active := shown and age >= 0
	fx["scorch"].visible = active
	var light: OmniLight3D = fx["light"]
	light.visible = active
	if active:
		var e: float = 1.0 - min(1.0, age / 24.0)
		var fl := 0.6 + 0.4 * sin(f * 0.9)
		light.light_energy = 30.0 * e * e + (3.0 * fl if age > 10 else 0.0)
	var flash: MeshInstance3D = fx["flash"]
	flash.visible = active and age < 5
	if flash.visible:
		flash.position = at + Vector3(0, 3, 0)
		flash.scale = Vector3.ONE * (3.0 + age * 2.0) * big * 0.5
		fx["flash_mat"].albedo_color.a = 0.9 * (1.0 - age / 5.0)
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
	var ring: MeshInstance3D = fx["ring"]
	ring.visible = active and age < 14
	if ring.visible:
		var u := age / 14.0
		ring.position = at + Vector3(0, 0.4, 0)
		ring.scale = Vector3(1, 0.15, 1) * (2.0 + 9.0 * ease_out(u)) * big
		fx["ring_mat"].albedo_color.a = 0.6 * (1.0 - u)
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
		var jx := (hsh(e, 1150) - 0.5) * 3.0
		n.position = at + Vector3(jx + pa * 0.22, 3.0 + pa * 0.32, -pa * 0.12)
		n.scale = Vector3.ONE * (2.5 + u * 9.0) * big * 0.8
		var g := 0.16 + 0.1 * u
		n.set_instance_shader_parameter("color", Color(g, g * 0.97, g * 0.95))
		n.set_instance_shader_parameter("alpha", 0.8 * (1.0 - u) * min(1.0, pa / 6.0))
