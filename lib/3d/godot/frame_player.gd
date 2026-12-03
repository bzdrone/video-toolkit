extends Node
## The frame loop shared by the 3D videos: renders a video's scene in a
## SubViewport and saves each frame as a PNG, on a pool of worker threads.
##
## A video's godot/main.gd extends this file, which build.ts copies into the
## video's project as res://lib/ (Godot only loads scripts from inside the
## project). It fills in:
##   prepare()       read the scene (args["scene"] or another argument) and
##                   build the environment and shared materials
##   build()         build the scene for rendering frames
##   build_sheet()   optional: build a sheet of every model, for --sheet=<png>
##   apply(f)        set everything for frame f; a pure function of f
##   frame_range()   the frames to render when --frames isn't given, "106-1274"
##
## User arguments (after `--`):
##   --assets=<dir of .glb> --out=<dir for PNGs> --frames=106-1274 | 330,600
##   --size=1920x1080 --sheet=<png>, plus the scene's path for prepare().

var args := {}
var size := Vector2i(1920, 1080)
var vp: SubViewport
var world: Node3D
## Loaded models that instances are copied from; freed when the render ends.
var templates := {}


func prepare() -> void:
	pass


func build() -> void:
	pass


func build_sheet() -> void:
	push_error("this video has no model sheet")


func apply(_f: int) -> void:
	pass


func frame_range() -> String:
	return "0-0"


func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		var kv := a.trim_prefix("--").split("=", true, 1)
		args[kv[0]] = kv[1] if kv.size() > 1 else ""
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

	prepare()

	if args.has("sheet"):
		build_sheet()
		for i in 3:
			await RenderingServer.frame_post_draw
		vp.get_texture().get_image().save_png(args["sheet"])
		print("wrote ", args["sheet"])
		finish()
		return

	var out_dir: String = args["out"]
	DirAccess.make_dir_recursive_absolute(out_dir)
	build()
	var list := parse_frames(args.get("frames", frame_range()))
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
	finish()


func finish() -> void:
	for t in templates.values():
		t.free()
	get_tree().quit()


## Frames from a spec: "300-360" or "180,600,1300".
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
