extends Node
## Plays back Command Seat 3D and saves the frames as PNGs.
##
## The scene JSON (written by export.ts) holds everything that moves: each
## unit's pose and the camera for every frame, and the events (shots, blasts,
## dust, orders). Every effect is computed from its age with the same seeded
## hash as the 2D video, with no particles or physics, so any frame renders
## the same on its own as in a full run.
##
## User arguments (after `--`):
##   --scene=<scene.json> --assets=<dir of .glb> --out=<dir for PNGs>
##   --frames=120-1499 | 180,600 | 300-360    --size=1920x1080
##   --sheet=<png>   instead of frames, one picture of every model side by side

var scene: Dictionary
var S := 0.05
var pal := {}
var vp: SubViewport
var world: Node3D
var cam: Camera3D
var out_dir := ""
var size := Vector2i(1920, 1080)
var assets := ""

var first := 0
var frames: Array = []
var grid: Dictionary
var grid_h: Array

var toon_shader: Shader
var cutout_shader: Shader
var toon_mats := {}
var glow_mats := {}
var bb_mat: ShaderMaterial  ## camera-facing effects
var flat_mat: ShaderMaterial  ## effects lying flat
var dots_mat: ShaderMaterial  ## halftone dots only, lying flat
var track_mat: ShaderMaterial
var disc: ArrayMesh
var ring_mesh: TorusMesh
var thin_ring: TorusMesh  ## for the big rings (beacon, shock waves)

var units := {}
var shells: Array = []
var blasts: Array = []
var dust_pool: Array = []
var orders: Array = []
var order_lines: ImmediateMesh
var crystals: Array = []
var base := {}
var beacon := {}
var landing := {}
var templates := {}

const BEACON_SCALE := 1.7
const PERIOD := 8.0  ## halftone dot spacing in pixels at 1080p
const MUZZLE := {"player": 88.0, "scout": 64.0, "tank": 106.0, "enemy": 94.0}
const GLB := {"player": "player", "scout": "scout", "tank": "tank", "harvester": "harvester", "enemy": "enemy"}

## Shade partner for each palette colour: the poster's darker tone.
func shade_of(key: String) -> Color:
	match key:
		"cream": return pal["creamDark"].lerp(pal["dust"], 0.5)
		"creamLight": return pal["creamDark"]
		"creamDark": return pal["dust"]
		"dust": return pal["dust"].lerp(pal["ink"], 0.3)
		"teal": return pal["tealDark"]
		"tealDark": return pal["tealDark"].lerp(pal["ink"], 0.45)
		"tealLight": return pal["teal"]
		"red": return pal["redDark"]
		"redDark": return pal["redDark"].lerp(pal["ink"], 0.45)
		"redLight": return pal["red"]
		"navy": return pal["navyDeep"]
		"navyDeep": return pal["ink"]
		"navyLight": return pal["navy"]
		"amber": return pal["amber"].lerp(pal["red"], 0.45)
		"amberLight": return pal["amber"]
		"white": return pal["creamDark"]
	return pal["ink"]


func _ready() -> void:
	var args := {}
	for a in OS.get_cmdline_user_args():
		var kv := a.trim_prefix("--").split("=", true, 1)
		args[kv[0]] = kv[1] if kv.size() > 1 else ""
	scene = JSON.parse_string(FileAccess.get_file_as_string(args["scene"]))
	S = scene["S"]
	for k in scene["palette"]:
		pal[k] = Color(scene["palette"][k])
	first = int(scene["first"])
	frames = scene["frames"]
	grid = scene["grid"]
	grid_h = grid["h"]
	assets = args["assets"]
	if args.has("size"):
		var wh: PackedStringArray = args["size"].split("x")
		size = Vector2i(int(wh[0]), int(wh[1]))

	vp = SubViewport.new()
	vp.size = size
	vp.own_world_3d = true
	vp.msaa_3d = Viewport.MSAA_8X
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(vp)
	var preview := TextureRect.new()
	preview.texture = vp.get_texture()
	preview.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	preview.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	preview.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(preview)
	world = Node3D.new()
	vp.add_child(world)

	build_materials()
	build_environment()

	if args.has("sheet"):
		build_sheet()
		for i in 3:
			await RenderingServer.frame_post_draw
		vp.get_texture().get_image().save_png(args["sheet"])
		print("wrote ", args["sheet"])
		cleanup()
		get_tree().quit()
		return

	out_dir = args["out"]
	DirAccess.make_dir_recursive_absolute(out_dir)
	build_scene()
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
	cleanup()
	get_tree().quit()


func cleanup() -> void:
	for t in templates.values():
		t.free()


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

## A world point (x east, y south, h up; world units) in Godot's space.
func G(x: float, y: float, h := 0.0) -> Vector3:
	return Vector3(x * S, h * S, y * S)


## The 2D video's hash: the same seeds give the same shapes.
func hash3(a: float, b := 0.0, c := 0.0) -> float:
	var s := sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453123
	return s - floor(s)


func ease_out(u: float) -> float:
	u = clamp(u, 0.0, 1.0)
	return 1.0 - pow(1.0 - u, 3.0)


func interp(x: float, xs: Array, ys: Array) -> float:
	if x <= xs[0]:
		return ys[0]
	for i in xs.size() - 1:
		if x <= xs[i + 1]:
			var u: float = (x - xs[i]) / (xs[i + 1] - xs[i])
			return lerp(float(ys[i]), float(ys[i + 1]), u)
	return ys[ys.size() - 1]


## Ground height (world units) from the exported grid, bilinear.
func ground_h(x: float, y: float) -> float:
	var nx: int = grid["nx"]
	var ny: int = grid["ny"]
	var fx: float = (x - grid["x0"]) / grid["step"]
	var fy: float = (y - grid["y0"]) / grid["step"]
	if fx < 0 or fy < 0 or fx >= nx - 1 or fy >= ny - 1:
		return 0.0
	var i := int(fx)
	var j := int(fy)
	var u := fx - i
	var v := fy - j
	var a: float = grid_h[j * nx + i]
	var b: float = grid_h[j * nx + i + 1]
	var c: float = grid_h[(j + 1) * nx + i]
	var d: float = grid_h[(j + 1) * nx + i + 1]
	return lerp(lerp(a, b, u), lerp(c, d, u), v)


func load_glb(name: String) -> Node3D:
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	var err := doc.append_from_file(assets.path_join(name + ".glb"), state)
	assert(err == OK, "could not load " + name)
	var n := doc.generate_scene(state)
	palette(n)
	return n


func meshes_in(n: Node) -> Array:
	var out: Array = []
	if n is MeshInstance3D:
		out.append(n)
	for c in n.get_children():
		out.append_array(meshes_in(c))
	return out


## Swaps the imported materials for the toon or glow material of their palette colour.
func palette(n: Node) -> void:
	for mi in meshes_in(n):
		var mesh: Mesh = mi.mesh
		for i in mesh.get_surface_count():
			var m := mesh.surface_get_material(i)
			if m == null:
				continue
			var name := m.resource_name.split(".")[0]
			if name.begins_with("pal_"):
				mi.set_surface_override_material(i, toon(name.trim_prefix("pal_")))
			elif name.begins_with("glow_"):
				mi.set_surface_override_material(i, glow(name.trim_prefix("glow_")))


func toon(key: String) -> ShaderMaterial:
	if not toon_mats.has(key):
		var m := ShaderMaterial.new()
		m.shader = toon_shader
		m.set_shader_parameter("lit", pal[key])
		m.set_shader_parameter("shade", shade_of(key))
		m.set_shader_parameter("burnt", pal["navyDeep"])
		m.set_shader_parameter("burnt_shade", pal["ink"])
		m.set_shader_parameter("period", PERIOD * size.y / 1080.0)
		toon_mats[key] = m
	return toon_mats[key]


func glow(key: String) -> StandardMaterial3D:
	if not glow_mats.has(key):
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.albedo_color = pal[key]
		glow_mats[key] = m
	return glow_mats[key]


func node_with(mesh: Mesh, mat: Material, parent: Node = null) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.visible = false
	(parent if parent else world).add_child(mi)
	return mi


## A cut-out effect shape: colour, optional halftone dots over it.
func effect(mesh: Mesh, mat: Material, color: Color, parent: Node = null) -> MeshInstance3D:
	var mi := node_with(mesh, mat, parent)
	mi.set_instance_shader_parameter("color", color)
	return mi


## A poster star like the 2D explosions: n points between radii r0 and r1, in the XY plane.
func star_mesh(n: int, r0: float, r1: float, seed: float) -> ArrayMesh:
	var pts: Array = []
	for k in n * 2:
		var a := float(k) / (n * 2) * TAU + hash3(seed, k) * 0.25
		var r: float = r0 * (0.8 + hash3(seed, k, 1) * 0.3) if k % 2 == 1 else r1 * (0.75 + hash3(seed, k, 2) * 0.45)
		pts.append(Vector3(cos(a) * r, -sin(a) * r, 0))
	return fan(pts)


func fan(pts: Array) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in pts.size():
		st.set_normal(Vector3(0, 0, 1))
		st.add_vertex(Vector3.ZERO)
		st.add_vertex(pts[(i + 1) % pts.size()])
		st.add_vertex(pts[i])
	return st.commit()


func circle_mesh(n := 32) -> ArrayMesh:
	var pts: Array = []
	for k in n:
		pts.append(Vector3(cos(TAU * k / n), sin(TAU * k / n), 0))
	return fan(pts)


# --------------------------------------------------------------- Environment

func build_materials() -> void:
	toon_shader = load("res://toon.gdshader")
	cutout_shader = load("res://cutout.gdshader")
	var period := PERIOD * size.y / 1080.0
	bb_mat = ShaderMaterial.new()
	bb_mat.shader = cutout_shader
	bb_mat.set_shader_parameter("billboard", true)
	bb_mat.set_shader_parameter("period", period)
	flat_mat = ShaderMaterial.new()
	flat_mat.shader = cutout_shader
	flat_mat.set_shader_parameter("billboard", false)
	flat_mat.set_shader_parameter("period", period)
	dots_mat = ShaderMaterial.new()
	dots_mat.shader = cutout_shader
	dots_mat.set_shader_parameter("billboard", false)
	dots_mat.set_shader_parameter("dots_only", true)
	dots_mat.set_shader_parameter("period", period)
	track_mat = ShaderMaterial.new()
	track_mat.shader = load("res://track.gdshader")
	track_mat.set_shader_parameter("color", pal["dust"])
	track_mat.set_shader_parameter("period", period)
	disc = circle_mesh()
	ring_mesh = TorusMesh.new()
	ring_mesh.inner_radius = 0.86
	ring_mesh.outer_radius = 1.0
	ring_mesh.rings = 48
	ring_mesh.ring_segments = 4
	thin_ring = TorusMesh.new()
	thin_ring.inner_radius = 0.95
	thin_ring.outer_radius = 1.0
	thin_ring.rings = 96
	thin_ring.ring_segments = 4


func build_environment() -> void:
	var env := Environment.new()
	var sky := Sky.new()
	var sm := ShaderMaterial.new()
	sm.shader = load("res://sky.gdshader")
	for k in [["navy", "navy"], ["navy_light", "navyLight"], ["navy_deep", "navyDeep"], ["cream", "cream"], ["cream_light", "creamLight"], ["teal", "teal"], ["teal_light", "tealLight"]]:
		sm.set_shader_parameter(k[0], pal[k[1]])
	# Earth hangs a little right of the way in, low over the plain.
	var yaw := -0.25
	var el := 0.2
	sm.set_shader_parameter("earth_dir", Vector3(cos(el) * cos(yaw), sin(el), cos(el) * sin(yaw)))
	sm.set_shader_parameter("earth_radius", 0.075)
	sm.set_shader_parameter("resolution", Vector2(size))
	sm.set_shader_parameter("period", PERIOD * size.y / 1080.0)
	# The sun is low in the north-west (the 2D art's upper left), so shadows fall south-east.
	var sun_el := deg_to_rad(30.0)
	var travel := Vector3(cos(sun_el) * 0.7071, -sin(sun_el), cos(sun_el) * 0.7071)
	sm.set_shader_parameter("to_sun", -travel)
	sky.sky_material = sm
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_DISABLED
	env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	env.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	env.tonemap_exposure = 1.0
	env.glow_enabled = false
	env.ssao_enabled = false
	env.fog_enabled = false
	var we := WorldEnvironment.new()
	we.environment = env
	world.add_child(we)

	var sun := DirectionalLight3D.new()
	sun.transform = Transform3D(Basis.looking_at(travel, Vector3.UP), Vector3.ZERO)
	sun.light_energy = 1.0
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
	sun.directional_shadow_max_distance = 260.0
	sun.directional_shadow_blend_splits = true
	sun.shadow_bias = 0.03
	sun.shadow_normal_bias = 1.0
	world.add_child(sun)

	cam = Camera3D.new()
	cam.fov = 50.0
	cam.near = 0.5
	cam.far = 4000.0
	world.add_child(cam)
	cam.make_current()

	# Ink outlines over everything opaque.
	var quad := QuadMesh.new()
	quad.size = Vector2(2, 2)
	quad.flip_faces = true
	var outline := MeshInstance3D.new()
	outline.mesh = quad
	outline.extra_cull_margin = 16384.0
	outline.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var om := ShaderMaterial.new()
	om.shader = load("res://outline.gdshader")
	om.set_shader_parameter("ink", pal["ink"])
	om.set_shader_parameter("width", 1.6 * size.y / 1080.0)
	om.render_priority = -128
	outline.material_override = om
	world.add_child(outline)


func ground_material() -> ShaderMaterial:
	var gm := ShaderMaterial.new()
	gm.shader = load("res://ground.gdshader")
	gm.set_shader_parameter("cream", pal["cream"])
	gm.set_shader_parameter("cream_dark", pal["creamDark"])
	gm.set_shader_parameter("dust", pal["dust"])
	gm.set_shader_parameter("amber", pal["amber"])
	gm.set_shader_parameter("shadow", pal["ink"])
	gm.set_shader_parameter("period", PERIOD * size.y / 1080.0)
	return gm


# --------------------------------------------------------------------- Scene

func build_scene() -> void:
	var terrain := load_glb("terrain")
	var gm := ground_material()
	var plain := ground_material()
	plain.set_shader_parameter("tones", false)
	for mi in meshes_in(terrain):
		for i in mi.mesh.get_surface_count():
			mi.set_surface_override_material(i, gm if mi.name == "Terrain" else plain)
	world.add_child(terrain)
	world.add_child(load_glb("horizon"))

	build_base()
	var p: Dictionary = scene["pad"]
	var padn := load_glb("pad")
	padn.position = G(p["x"], p["y"], p["h"])
	world.add_child(padn)

	for k in 4:
		templates["rock_%d" % k] = load_glb("rock_%d" % k)
	for r in scene["rocks"]:
		var seed: int = r["seed"]
		var n: Node3D = templates["rock_%d" % posmod(seed, 4)].duplicate()
		n.position = G(r["x"], r["y"], r["h"])
		n.rotation.y = hash3(seed, 3) * TAU
		n.scale = Vector3.ONE * float(r["r"]) * 1.8
		world.add_child(n)

	templates["crystal"] = load_glb("crystal")
	for c in scene["crystals"]:
		var n: Node3D = templates["crystal"].duplicate()
		n.position = G(c["x"], c["y"], c["h"] - 6)
		n.rotation = Vector3(0.25 * (hash3(c["k"], 94) - 0.5), hash3(c["k"], 95) * TAU, 0.3 * (hash3(c["k"], 96) - 0.5))
		n.scale = Vector3.ONE * float(c["s"]) * 1.7
		world.add_child(n)
		crystals.append({"node": n, "gone": int(c["gone"])})

	build_units()
	build_tracks()
	build_effects()
	build_orders()
	build_beacon()


func build_base() -> void:
	var b: Dictionary = scene["base"]
	var at := func(dx: float, dy: float, dh := 0.0) -> Vector3: return G(b["x"] + dx, b["y"] + dy, b["h"] + dh)
	var factory := load_glb("base_factory")
	factory.position = at.call(0, 0)
	world.add_child(factory)
	var dome := load_glb("base_dome")
	dome.position = at.call(-150, -170)
	world.add_child(dome)
	var gh := load_glb("base_greenhouse")
	gh.position = at.call(-250, 70)
	world.add_child(gh)
	# Walkway tubes: one west to the greenhouse, one north to the dome.
	var t1 := load_glb("base_tube")
	t1.position = at.call(-250, 68)
	t1.scale = Vector3(110, 1, 1)
	world.add_child(t1)
	var t2 := load_glb("base_tube")
	t2.position = at.call(-150, -90)
	t2.rotation.y = PI / 2
	t2.scale = Vector3(100, 1, 1)
	world.add_child(t2)
	var mast := load_glb("base_mast")
	mast.position = at.call(40, -160)
	world.add_child(mast)
	var lamp := load_glb("base_lamp")
	lamp.position = at.call(-150, -170, 82)
	world.add_child(lamp)
	var lamp_mesh: MeshInstance3D = meshes_in(lamp)[0]
	# Door panels on the east face: the north one anchored at its north edge, the south one mirrored.
	var north := load_glb("base_door")
	north.position = at.call(166, -58)
	world.add_child(north)
	var south := load_glb("base_door")
	south.position = at.call(166, 58)
	world.add_child(south)
	base = {
		"north": north,
		"south": south,
		"door_meshes": meshes_in(north) + meshes_in(south),
		"dish": mast.find_child("Dish", true, false),
		"lamp": lamp_mesh,
	}


func build_units() -> void:
	var star_outer := star_mesh(6, 0.45, 1.0, 11)
	var star_inner := star_mesh(5, 0.3, 0.6, 12)
	for u in scene["units"]:
		var id: String = u["id"]
		var kind: String = u["kind"]
		var n := load_glb(GLB[kind])
		n.visible = false
		world.add_child(n)
		var meshes := meshes_in(n)
		for mi in meshes:
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		var barrel: Node3D = n.find_child("Barrel", true, false)
		var flash: Array = []
		if barrel and MUZZLE.has(kind):
			for layer in [[star_outer, "amber", 0.0], [star_inner, "amberLight", 2.0]]:
				var fl := effect(layer[0], bb_mat, pal[layer[1]], barrel)
				fl.position = Vector3(MUZZLE[kind] + 14.0 + layer[2], 0, 0)
				flash.append(fl)
		units[id] = {
			"id": id,
			"kind": kind,
			"node": n,
			"meshes": meshes,
			"turret": n.find_child("Turret", true, false),
			"barrel": barrel,
			"dish": n.find_child("Dish", true, false),
			"ore": n.find_child("Ore", true, false),
			"scoop": n.find_child("Scoop", true, false),
			"flash": flash,
			"dies": u["dies"],
		}
		# Scorch marks under the enemy wrecks.
		if u["dies"] != null:
			var sc := node_with(disc, dots_mat)
			sc.set_instance_shader_parameter("dots", pal["ink"])
			sc.set_instance_shader_parameter("coverage", 0.5)
			units[id]["scorch"] = sc
	# Where each enemy died, for its wreck.
	for id in units:
		var d: Dictionary = units[id]
		if d["dies"] == null:
			continue
		var f: int = int(d["dies"]) - 1
		d["wreck"] = frames[f - first]["u"][id]


func build_tracks() -> void:
	for id in scene["tracks"]:
		var pts: Array = scene["tracks"][id]
		if pts.size() < 2:
			continue
		var kind: String = units[id]["kind"]
		var half := (36.0 if kind == "scout" else 40.0) * float(scene["unitScale"])
		var w := 9.0 * float(scene["unitScale"])
		for side in [-1.0, 1.0]:
			var st := SurfaceTool.new()
			st.begin(Mesh.PRIMITIVE_TRIANGLES)
			for i in pts.size() - 1:
				var a: Array = pts[i]
				var b: Array = pts[i + 1]
				var quad: Array = []
				for p in [a, b]:
					var hd: float = p[3]
					var nx := -sin(hd)
					var ny := cos(hd)
					for o in [-w, w]:
						var x: float = p[1] + nx * (side * half + o)
						var y: float = p[2] + ny * (side * half + o)
						quad.append([G(x, y, ground_h(x, y) + 2.5), float(p[0])])
				for k in [0, 1, 3, 0, 3, 2]:
					st.set_uv(Vector2(quad[k][1], 0))
					st.set_normal(Vector3.UP)
					st.add_vertex(quad[k][0])
			var mi := MeshInstance3D.new()
			mi.mesh = st.commit()
			mi.material_override = track_mat
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			world.add_child(mi)


func build_effects() -> void:
	# Shells in flight.
	var ball := SphereMesh.new()
	ball.radius = 1.0
	ball.height = 2.0
	ball.radial_segments = 12
	ball.rings = 6
	for s in scene["shots"]:
		var head := effect(ball, flat_mat, pal["redLight"] if s["enemy"] else pal["amberLight"])
		var tail := effect(ball, flat_mat, pal["red"] if s["enemy"] else pal["amber"])
		shells.append({"s": s, "head": head, "tail": tail})
	# Explosions: poster stars (red, amber, light amber, a white core), smoke, debris and a shock ring.
	var chunk := BoxMesh.new()
	var i := 0
	for b in scene["blasts"]:
		var seed := float(i * 7 + 3)
		var size: float = b["size"]
		var R := 90.0 * size
		var fx := {"b": b, "seed": seed, "R": R, "stars": [], "smoke": [], "debris": []}
		var layers := [[9, 0.55, 1.05, 0.0, "red"], [8, 0.42, 0.78, 1.0, "amber"], [7, 0.25, 0.5, 2.0, "amberLight"]]
		for L in layers:
			var m := star_mesh(L[0], R * L[1] * S, R * L[2] * S, seed + L[3])
			fx["stars"].append(effect(m, bb_mat, pal[L[4]]))
		fx["core"] = effect(disc, bb_mat, pal["white"])
		for k in 7:
			var sm := effect(disc, bb_mat, pal["navy"])
			sm.set_instance_shader_parameter("dots", pal["creamLight"])
			fx["smoke"].append(sm)
		if size > 1.0:
			for k in 9:
				var d := node_with(chunk, toon("ink"))
				d.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
				fx["debris"].append(d)
		var ring := effect(thin_ring, flat_mat, pal["creamLight"])
		fx["ring"] = ring
		blasts.append(fx)
		i += 1
	# Dust behind moving vehicles.
	for k in 140:
		dust_pool.append(effect(disc, bb_mat, pal["creamLight"]))
	# The drop: retro flames, a glow on the ground, the touchdown dust.
	var cone := CylinderMesh.new()
	cone.top_radius = 1.0
	cone.bottom_radius = 0.0
	cone.height = 1.0
	cone.radial_segments = 12
	landing["flames"] = [effect(cone, flat_mat, pal["amber"]), effect(cone, flat_mat, pal["amber"])]
	landing["cores"] = [effect(cone, flat_mat, pal["amberLight"]), effect(cone, flat_mat, pal["amberLight"])]
	var glowd := node_with(disc, dots_mat)
	glowd.set_instance_shader_parameter("dots", pal["amber"])
	landing["glow"] = glowd
	landing["puffs"] = []
	for k in 14:
		landing["puffs"].append(effect(disc, bb_mat, pal["creamLight"]))
	landing["ring"] = effect(thin_ring, flat_mat, pal["creamLight"])


func build_orders() -> void:
	order_lines = ImmediateMesh.new()
	var lines := MeshInstance3D.new()
	lines.mesh = order_lines
	var lm := StandardMaterial3D.new()
	lm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	lm.vertex_color_use_as_albedo = true
	lm.cull_mode = BaseMaterial3D.CULL_DISABLED
	lines.material_override = lm
	lines.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	world.add_child(lines)
	templates["marker"] = load_glb("marker")
	for c in scene["commands"]:
		var pin: Node3D = templates["marker"].duplicate()
		pin.visible = false
		world.add_child(pin)
		orders.append({"c": c, "pin": pin, "rings": [effect(ring_mesh, flat_mat, pal["amber"]), effect(ring_mesh, flat_mat, pal["amber"])]})


func build_beacon() -> void:
	var b: Dictionary = scene["beacon"]
	var n := load_glb("beacon")
	n.position = G(b["x"], b["y"], b["h"])
	# Larger than life, like the vehicles, so it reads from the chase camera.
	n.scale = Vector3.ONE * BEACON_SCALE
	n.visible = false
	world.add_child(n)
	var lamp: Node3D = n.find_child("Lamp", true, false)
	beacon = {
		"node": n,
		"mast": n.find_child("Mast", true, false),
		"flag": n.find_child("Flag", true, false),
		"lamp": meshes_in(lamp)[0],
		"rings": [effect(thin_ring, flat_mat, pal["teal"]), effect(thin_ring, flat_mat, pal["teal"])],
	}


# --------------------------------------------------------------- Per frame

func apply(f: int) -> void:
	var fd: Dictionary = frames[f - first]
	var c: Array = fd["cam"]
	cam.fov = c[6]
	cam.look_at_from_position(G(c[0], c[1], c[2]), G(c[3], c[4], c[5]), Vector3.UP)
	track_mat.set_shader_parameter("now", float(f))
	apply_units(f, fd)
	apply_base(f, fd)
	for cr in crystals:
		cr["node"].visible = f < cr["gone"]
	apply_shells(f)
	for fx in blasts:
		apply_blast(fx, f)
	apply_dust(f)
	apply_landing(f, fd)
	apply_orders(f, fd)
	apply_beacon(f)


func unit_basis(heading: float, pitch: float, roll: float) -> Basis:
	return Basis(Vector3.UP, -heading) * Basis(Vector3(0, 0, 1), pitch) * Basis(Vector3(1, 0, 0), -roll)


func apply_units(f: int, fd: Dictionary) -> void:
	var live: Dictionary = fd["u"]
	for id in units:
		var d: Dictionary = units[id]
		var n: Node3D = d["node"]
		for fl in d["flash"]:
			fl.visible = false
		if live.has(id):
			var u: Array = live[id]
			n.visible = true
			n.transform = Transform3D(unit_basis(u[3], u[4], u[5]), G(u[0], u[1], u[2]))
			if d["turret"]:
				d["turret"].rotation = Vector3(0, -float(u[6]), 0)
			var flash: float = u[7]
			if d["barrel"]:
				d["barrel"].position.x = -6.0 * flash
			for fl in d["flash"]:
				fl.visible = flash > 0.05
				fl.scale = Vector3.ONE * 26.0 * (0.5 + flash)
				fl.set_instance_shader_parameter("spin", f * 0.9)
			var whiten: float = fd["hit"] if id == "player" else 0.0
			for mi in d["meshes"]:
				mi.set_instance_shader_parameter("flash", whiten)
				mi.set_instance_shader_parameter("charred", 0.0)
			if d["dish"]:
				d["dish"].rotation.y = deg_to_rad(f * 9.0)
			if d["ore"]:
				d["ore"].scale = Vector3(1, max(0.02, float(fd["load"])), 1)
				d["ore"].visible = float(fd["load"]) > 0.02
			if d["scoop"]:
				d["scoop"].position.x = 82.0 + sin(float(fd["dig"])) * 6.0
		elif d["dies"] != null and f >= int(d["dies"]):
			# A burnt-out wreck where it died, slumped, its turret knocked askew.
			var w: Array = d["wreck"]
			n.visible = true
			n.transform = Transform3D(unit_basis(w[3], w[4] + 0.06, w[5] - 0.05), G(w[0], w[1], w[2] - 4.0))
			d["turret"].rotation = Vector3(0.1, -float(w[6]) + 0.6, 0.12)
			for mi in d["meshes"]:
				mi.set_instance_shader_parameter("charred", 1.0)
				mi.set_instance_shader_parameter("flash", 0.0)
		else:
			n.visible = false
		if d.has("scorch"):
			var sc: MeshInstance3D = d["scorch"]
			sc.visible = d["dies"] != null and f >= int(d["dies"])
			if sc.visible:
				var w: Array = d["wreck"]
				sc.transform = Transform3D(Basis(Vector3(1, 0, 0), -PI / 2).scaled(Vector3.ONE * 110.0 * S), G(w[0], w[1], ground_h(w[0], w[1]) + 1.5))


func apply_base(f: int, fd: Dictionary) -> void:
	var door: float = fd["door"]
	var build: float = fd["build"]
	base["north"].scale = Vector3(1, 1, max(0.001, 1.0 - door))
	base["south"].scale = Vector3(1, 1, -max(0.001, 1.0 - door))
	var pulse: float = (0.25 + 0.2 * sin(f * 0.6)) if build > 0.0 and build < 1.0 else 0.0
	for mi in base["door_meshes"]:
		mi.set_instance_shader_parameter("flash", pulse)
	if base["dish"]:
		base["dish"].rotation.y = deg_to_rad(f * 2.0)
	base["lamp"].material_override = glow("red") if (f / 15) % 2 == 1 else glow("redDark")


func apply_shells(f: int) -> void:
	for sh in shells:
		var s: Dictionary = sh["s"]
		var age := f - int(s["f"])
		var on: bool = age >= 0 and age < int(s["frames"])
		sh["head"].visible = on
		sh["tail"].visible = on
		if not on:
			continue
		var u := float(age) / float(s["frames"])
		var a: Array = s["from"]
		var b: Array = s["to"]
		var p := G(lerp(float(a[0]), float(b[0]), u), lerp(float(a[1]), float(b[1]), u), lerp(float(a[2]), float(b[2]), u) + sin(PI * u) * 30.0)
		var back := G(lerp(float(a[0]), float(b[0]), max(0.0, u - 0.12)), lerp(float(a[1]), float(b[1]), max(0.0, u - 0.12)), lerp(float(a[2]), float(b[2]), max(0.0, u - 0.12)) + sin(PI * max(0.0, u - 0.12)) * 30.0)
		sh["head"].position = p
		sh["head"].scale = Vector3.ONE * 10.0 * S
		sh["tail"].position = back
		sh["tail"].scale = Vector3.ONE * 7.0 * S


func apply_blast(fx: Dictionary, f: int) -> void:
	var b: Dictionary = fx["b"]
	var age := float(f - int(b["f"]))
	var size: float = b["size"]
	var life := 26.0 + 26.0 * size
	var on := age >= 0.0 and age <= life
	var R: float = fx["R"]
	var seed: float = fx["seed"]
	var at := G(b["x"], b["y"], b["h"])
	var up := Vector3(0, R * 0.55 * S, 0)
	var fire := 0.0
	if on:
		fire = interp(age, [0.0, 4.0, 10.0 + 6.0 * size, 18.0 + 10.0 * size], [0.35, 1.05, 1.0, 0.0])
	var spin := deg_to_rad(hash3(seed) * 360.0 + age * 2.0)
	var k := 0
	for st in fx["stars"]:
		st.visible = on and fire > 0.02
		if st.visible:
			st.position = at + up
			st.scale = Vector3.ONE * fire
			st.set_instance_shader_parameter("spin", spin)
			# Nudge each layer towards the camera so they stack.
			st.position += (cam.global_position - st.position).normalized() * (0.05 + k * 0.05)
		k += 1
	var core: MeshInstance3D = fx["core"]
	core.visible = on and age < 5.0
	if core.visible:
		core.position = at + up + (cam.global_position - at).normalized() * 0.2
		core.scale = Vector3.ONE * R * 0.28 * S * fire
	# Smoke billows out and up, then shrinks away.
	var u: float = min(1.0, age / life)
	for j in fx["smoke"].size():
		var sm: MeshInstance3D = fx["smoke"][j]
		var o := interp(age, [4.0, 10.0, life], [0.0, 0.9, 0.0]) if on else 0.0
		sm.visible = o > 0.05
		if not sm.visible:
			continue
		var a := hash3(seed, j, 3) * TAU
		var d := R * (0.3 + 0.9 * ease_out(u)) * (0.6 + hash3(seed, j, 4) * 0.5)
		var r := R * (0.25 + 0.45 * u) * (0.7 + hash3(seed, j, 5) * 0.5)
		sm.position = at + Vector3(cos(a) * d, R * 0.5 + age * 2.0 + sin(a) * d * 0.4, sin(a) * d) * S
		sm.scale = Vector3.ONE * r * S * min(1.0, o / 0.5)
		sm.set_instance_shader_parameter("coverage", 0.3)
	# Debris thrown out, landing and staying a while.
	for j in fx["debris"].size():
		var dn: MeshInstance3D = fx["debris"][j]
		dn.visible = on and age < 40.0
		if not dn.visible:
			continue
		var a := hash3(seed, j, 6) * TAU
		var speed := R * 0.09 * (0.5 + hash3(seed, j, 7))
		var vy := 9.0 + 6.0 * hash3(seed, j, 8)
		var t: float = min(age, 2.0 * vy / 0.9)
		var h: float = max(4.0, vy * t - 0.45 * t * t)
		dn.position = at + Vector3(cos(a) * speed * t, h, sin(a) * speed * t) * S
		dn.rotation = Vector3(t * 0.4 + j, t * 0.3, t * 0.5)
		dn.scale = Vector3(14, 10, 12) * S
	var ring: MeshInstance3D = fx["ring"]
	var rr := ease_out(min(1.0, age / (12.0 + 6.0 * size)))
	var fade: float = 1.0 - min(1.0, age / (14.0 + 6.0 * size))
	ring.visible = on and fade > 0.05
	if ring.visible:
		ring.position = at + Vector3(0, 3.0 * S, 0)
		var radius := R * (0.4 + 1.6 * rr) * S
		# The ring thins as it fades.
		ring.scale = Vector3(radius, 3.0 * S * fade + 0.01, radius)


func apply_dust(f: int) -> void:
	var i := 0
	for p in dust_pool:
		p.visible = false
	for d in scene["dust"]:
		var age := f - int(d[0])
		if age <= 0 or age >= 24 or i >= dust_pool.size():
			continue
		var u := age / 24.0
		var r := (6.0 + 10.0 * u * (0.7 + hash3(d[4]) * 0.6)) * float(scene["unitScale"])
		var p: MeshInstance3D = dust_pool[i]
		i += 1
		p.visible = true
		p.position = G(d[1], d[2], float(d[3]) + r * 0.6 + age * 0.5)
		p.scale = Vector3.ONE * r * S * (1.0 - u * u)


func apply_landing(f: int, fd: Dictionary) -> void:
	var me: Array = fd["u"]["player"]
	var ground := ground_h(me[0], me[1])
	var alt: float = float(me[2]) - ground
	var hh: float = clamp(alt / float(scene["dropAlt"]), 0.0, 1.0)
	var burning := alt > 2.0
	var flick := 0.85 + 0.15 * sin(f * 2.3)
	var basis := unit_basis(me[3], me[4], me[5])
	for k in 2:
		var side := -1.0 if k == 0 else 1.0
		var root := G(me[0], me[1], me[2]) + basis * (Vector3(0, 10.0, side * 34.0) * float(scene["unitScale"]) * S)
		for pair in [[landing["flames"][k], 1.0], [landing["cores"][k], 0.55]]:
			var n: MeshInstance3D = pair[0]
			n.visible = burning
			if burning:
				var length: float = (40.0 + 120.0 * hh) * flick * pair[1]
				var radius: float = 16.0 * pair[1] * float(scene["unitScale"])
				n.position = root - Vector3(0, length * 0.5 * S, 0)
				n.scale = Vector3(radius * S, length * S, radius * S)
	var g: MeshInstance3D = landing["glow"]
	g.visible = burning
	if burning:
		g.transform = Transform3D(Basis(Vector3(1, 0, 0), -PI / 2).scaled(Vector3.ONE * (150.0 * hh * flick + 60.0) * S), G(me[0], me[1], ground + 2.0))
		g.set_instance_shader_parameter("coverage", 0.75 * min(1.0, hh * 3.0) * (1.0 - hh * 0.5))
	var age := f - int(scene["t"]["touchdown"])
	var on := age >= 0 and age <= 50
	var u := ease_out(age / 50.0)
	var o := 1.0 - age / 50.0
	for k in 14:
		var p: MeshInstance3D = landing["puffs"][k]
		p.visible = on
		if on:
			var a := float(k) / 14.0 * TAU + hash3(k, 8) * 0.3
			var d := 90.0 + 140.0 * u * (0.8 + hash3(k, 9) * 0.4)
			var r := (9.0 + 13.0 * u) * sqrt(max(0.0, o))
			p.position = G(me[0] + cos(a) * d, me[1] + sin(a) * d, ground_h(me[0] + cos(a) * d, me[1] + sin(a) * d) + r * 0.8)
			p.scale = Vector3.ONE * r * S
	var ring: MeshInstance3D = landing["ring"]
	ring.visible = on and o > 0.05
	if ring.visible:
		var rad := (100.0 + 220.0 * u) * S
		ring.position = G(me[0], me[1], ground + 3.0)
		ring.scale = Vector3(rad, 4.0 * S * o + 0.01, rad)


func apply_orders(f: int, fd: Dictionary) -> void:
	order_lines.clear_surfaces()
	var any := false
	for od in orders:
		var c: Dictionary = od["c"]
		var t := f - int(c["dest"])
		var on := t >= 0 and f < int(c["arrive"]) + 12
		var pin: Node3D = od["pin"]
		pin.visible = on
		for r in od["rings"]:
			r.visible = false
		if not on:
			continue
		var to: Dictionary = c["to"]
		var drop: float = interp(t, [0.0, 7.0], [80.0, 0.0])
		pin.position = G(to["x"], to["y"], float(to["h"]) + drop)
		pin.rotation.y = f * 0.05
		for k in 2:
			var u := float((t + k * 20) % 40) / 40.0
			var r: MeshInstance3D = od["rings"][k]
			r.visible = u < 0.85
			var rad := (30.0 + 70.0 * u) * S
			r.position = G(to["x"], to["y"], float(to["h"]) + 3.0)
			r.scale = Vector3(rad, 3.0 * S, rad)
		# The order line from the unit to its destination: an ink band with amber dashes marching along it.
		if not fd["u"].has(c["unit"]):
			continue
		var me: Array = fd["u"][c["unit"]]
		var fade: float = 1.0 - max(0.0, float(f - int(c["arrive"])) / 12.0)
		if Vector2(float(to["x"]) - float(me[0]), float(to["y"]) - float(me[1])).length() < 40.0 or fade < 0.05:
			continue
		if not any:
			order_lines.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
			any = true
		ribbon(me[0], me[1], to["x"], to["y"], 9.0 * fade, 4.0, pal["navy"], 0.0, 0.0)
		ribbon(me[0], me[1], to["x"], to["y"], 5.0 * fade, 5.0, pal["amber"], 12.0, -f * 3.0)
	if any:
		order_lines.surface_end()


## A strip along the ground from (x0, y0) to (x1, y1), `half` wide each side; dashed when `dash` > 0.
func ribbon(x0: float, y0: float, x1: float, y1: float, half: float, lift: float, color: Color, dash: float, offset: float) -> void:
	var len := Vector2(x1 - x0, y1 - y0).length()
	if len < 1.0 or half <= 0.2:
		return
	var dx := (x1 - x0) / len
	var dy := (y1 - y0) / len
	var nx := -dy * half
	var ny := dx * half
	var spans: Array = []
	if dash > 0.0:
		var period := dash * 2.4
		var s := fposmod(offset, period) - period
		while s < len:
			spans.append([max(0.0, s), min(len, s + dash)])
			s += period
	else:
		var step := 30.0
		var s := 0.0
		while s < len:
			spans.append([s, min(len, s + step)])
			s += step
	for sp in spans:
		if sp[1] <= sp[0]:
			continue
		var pts: Array = []
		for d in [sp[0], sp[1]]:
			var x: float = x0 + dx * d
			var y: float = y0 + dy * d
			for side in [-1.0, 1.0]:
				var px: float = x + nx * side
				var py: float = y + ny * side
				pts.append(G(px, py, ground_h(px, py) + lift))
		for k in [0, 1, 3, 0, 3, 2]:
			order_lines.surface_set_color(color)
			order_lines.surface_set_normal(Vector3.UP)
			order_lines.surface_add_vertex(pts[k])


func apply_beacon(f: int) -> void:
	var t := f - int(scene["t"]["beacon"])
	var n: Node3D = beacon["node"]
	n.visible = t >= 0
	for r in beacon["rings"]:
		r.visible = false
	if t < 0:
		return
	var rise := ease_out(t / 16.0)
	beacon["mast"].scale = Vector3(1, max(0.02, rise), 1)
	beacon["flag"].rotation.y = 0.18 * sin(t * 0.25)
	beacon["lamp"].material_override = glow("amberLight") if (t / 8) % 2 == 1 else glow("amber")
	var b: Dictionary = scene["beacon"]
	for k in 2:
		var u := float((t + k * 30) % 60) / 60.0
		var r: MeshInstance3D = beacon["rings"][k]
		r.visible = u < 0.9
		var rad := (60.0 + 340.0 * u) * S
		r.position = G(b["x"], b["y"], float(b["h"]) + 4.0)
		r.scale = Vector3(rad, 5.0 * S, rad)


# --------------------------------------------------------------------- Sheet

## Every model side by side on a flat plain, for checking the models.
func build_sheet() -> void:
	var plane := PlaneMesh.new()
	plane.size = Vector2(400, 400)
	var ground := MeshInstance3D.new()
	ground.mesh = plane
	var gm := ground_material()
	gm.set_shader_parameter("tones", false)
	ground.material_override = gm
	world.add_child(ground)
	var row := [["player", 0.0], ["scout", 300.0], ["tank", 560.0], ["harvester", 860.0], ["enemy", 1160.0]]
	for r in row:
		var n := load_glb(r[0])
		n.position = G(r[1], 0, 0)
		n.rotation.y = -0.5
		world.add_child(n)
		for mi in meshes_in(n):
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	var parts := [["base_factory", 300.0, -700.0], ["base_dome", 0.0, -870.0], ["base_greenhouse", -100.0, -630.0], ["base_mast", 340.0, -860.0], ["pad", -350.0, -300.0], ["beacon", 1000.0, -600.0], ["marker", 1200.0, -450.0], ["crystal", 750.0, -350.0], ["rock_0", 820.0, -300.0], ["rock_1", 880.0, -360.0]]
	for p in parts:
		var n := load_glb(p[0])
		n.position = G(p[1], p[2], 0)
		if p[0] == "crystal":
			n.scale = Vector3.ONE * 30.0
		elif p[0].begins_with("rock"):
			n.scale = Vector3.ONE * 18.0
		world.add_child(n)
		for mi in meshes_in(n):
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	cam.look_at_from_position(G(500, 700, 650), G(560, -250, 0), Vector3.UP)
