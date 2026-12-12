# lib/3d

The pipeline shared by the 3D videos ([Town sweep 3D](../../videos/2026-11-23-town-sweep-3d/), [Command Seat 3D](../../videos/2026-11-24-command-seat-3d/), [Wheels Up 3D](../../videos/2026-12-02-wheels-up-3d/), [Time to Spare 3D](../../videos/2026-12-09-time-to-spare-3d/)). TypeScript writes the scene as JSON, Blender builds the models from Python, and Godot plays the scene back to PNG frames, which the video's frame component draws with its HUD over them. How to make a 3D video is in the [3D previs guide](../../guides/3d-previs.md).

| File | Role |
|---|---|
| `pipeline.ts` | Where generated files go (`paths3d`), the Blender and Godot executables, the build runner (`build3d`) and the cached frame loader for `video.tsx` (`godotFrame`) |
| `projection.ts` | World points to screen pixels with the same maths as Godot's `Camera3D`, so world-anchored HUD pieces line up |
| `blender/kit.py` | Model-building helpers: materials, a mesh builder (prisms, boxes, cylinders, profiles, blobs, ellipsoids, lofts), empties, text, `save()` and `clear_scene()` |
| `godot/frame_player.gd` | The Godot frame loop: arguments, the viewport, rendering and saving frames on worker threads, and the model sheet |
| `godot/fire.gdshader`, `godot/smoke.gdshader` | Fireball and smoke puffs, set per puff with instance uniforms |

## How a video uses it

- **`paths.ts`:** `export const PATHS = paths3d('<slug>')`. Generated files go under `renders/<slug>/` (`data/scene.json`, `assets/`, `godot/f0000.png`), which Git ignores.
- **`build.ts`:** `build3d({dir, paths: PATHS, first, last, exportScene})`. It writes the scene, runs Blender (`blender/build_assets.py -- <scene.json> <assets dir>`) and Godot, and fails if either prints an error line (both report script and shader errors without failing) or a frame is missing. It takes a frame spec (`all`, `300-360`, `180,600,1300`) and `--no-models`.
- **`video.tsx`:** `godotFrame(framePath(f), 'videos/<slug>/build.ts')` gives the frame as a data URI.
- **`blender/build_assets.py`:** puts `lib/3d/blender` on `sys.path` and imports `kit`. Subclass `kit.Builder` for the video's own shapes; set `merge_distance` and `recalc_normals` there if the defaults don't suit. `kit.save(OUT_DIR, name)` saves one model as `<name>.glb` and `<name>.blend`.
- **`godot/main.gd`:** `extends "res://lib/frame_player.gd"` and fills in `prepare()` (read the scene, build the environment), `build()` (the scene), `apply(f)` (everything for frame `f`, a pure function of `f`) and `frame_range()`, and optionally `build_sheet()` for `--sheet=<png>`. Shared shaders load from `res://lib/`.

Godot only loads scripts from inside its project, so `build3d` copies `lib/3d/godot/` into the video's project as `godot/lib/` before each run. That copy is ignored by Git; edit the files here, not the copy.

## Changing it

Check all four 3D videos: rebuild representative Godot frames and the `.glb` models before and after, then compare hashes on the same machine. Render the matching finished frames with `npm run frame` and compare those too. The editable `.blend` files and Command Seat 3D's `terrain.glb` can differ across unchanged builds, so use the rendered frame comparison for those cases.

What stays in each video: its `world.ts` (heights, poses, the camera and its springs), `export.ts`, the models themselves, its effects, and shaders only it uses (Command Seat 3D's toon, outline and cut-out shaders, Wheels Up 3D's skid and cloud shaders).
