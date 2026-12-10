# 3D previs

How to make a 3D companion to a 2D previs video. The 3D version replays the same game, with its models built in Blender, its scene rendered in Godot, and the 2D video's HUD and soundtrack over the frames. The process was worked out on [Town sweep 3D](../videos/2026-11-23-town-sweep-3d/), which shows the pipeline, and [Command Seat 3D](../videos/2026-11-24-command-seat-3d/), which adds a chase camera and a toon look. It is refined with each new one. These videos carry the `3d` tag along with the 2D video's tags.

A 3D version is a new view of a game that has already been designed, so it doesn't repeat the [inspiration previs](inspiration-previs.md) steps. Its README points to the 2D video's Inspiration section and adds only what changes.

## Before building

Settle these with the person. The two conversions so far set the defaults:

| Question | Default | Town sweep 3D | Command Seat 3D |
|---|---|---|---|
| **Same game or new?** | The same game, beat for beat: same action, timing and soundtrack | Same | Same |
| **Camera** | Keep the 2D video's camera idea: a fixed camera stays fixed, and a follow camera follows | Fixed, tilted 58° to show the buildings' sides | A chase camera, at the person's request |
| **Look** | Keep the 2D art style and palette | A toy-town look: low-poly, flat colours, the 2D palette | The poster look in 3D: palette colours, halftones and ink outlines |
| **Formats** | Wide only | Wide | Wide |

Ask only about the camera and the look. The answers change the video, and the person gave one in both cases ("keep the look. lets try a chase camera. wide only."). Decide the rest, and list the choices in the README.

If the 3D camera can't show something the way the 2D view did, change the choreography only where the camera needs it, and say so in the README. Command Seat 3D has the player look at the factory during the build, and keeps the enemies hidden until they move.

## Steps

1. **Share the game.** Move the 2D video's script or simulation, HUD, cards and soundtrack into `lib/<game>/`, as the [contributing guide](../CONTRIBUTING.md#sharing-code-between-videos) describes. Before moving anything, render key frames of the 2D video (several across its length, in every format) and its soundtrack to a separate folder. Afterwards, render them again and compare hashes: they must match byte for byte. Add small options rather than changing behaviour, with the 2D video's behaviour as the default. For example, Command Seat's HUD gained an optional `scaleAt` for a 3D camera.
2. **Create the video folder,** `videos/<date>-<slug>-3d/`, with the layout below. The pipeline itself (the build runner, the Blender helpers, the Godot frame loop, the projection and the fire and smoke shaders) is shared in [`lib/3d/`](../lib/3d/README.md); the video's files fill in its parts.
3. **Compute what moves in TypeScript** (`world.ts`): heights, every unit's pose for each frame, the camera, and the events. Godot only plays them back. If the camera moves, project world points with `lib/3d/projection.ts` (the same maths as Godot's `Camera3D`), so world-anchored HUD pieces (reticle, brackets, menus) can be drawn over the frame.
4. **Check the camera before building** (`summary.ts`). Check what the 2D view showed for free: everything the player points at or the moment is about is on screen and clear of the HUD panels, the camera stays above the ground, units that wait off screen in 2D aren't in view, and the fastest turn. A fixed camera needs less checking than a moving one.
5. **Export** (`export.ts`): the level or terrain, every frame's poses and camera, the events and the palette, written as JSON under `renders/<video>/data/`.
6. **Build the models in Blender** (`blender/build_assets.py`, run headless), with `lib/3d/blender/kit.py`'s builder and `save()`. Save each model as its own `<name>.glb` for Godot and `<name>.blend` to open in Blender. Do this even for parts Godot assembles into one thing, such as a base. Give moving parts their own named nodes (`Turret`, `Barrel`, `Dish`). Name materials after palette colours (`pal_teal`) so Godot can swap them for shaders. Take proportions and colours from the 2D art. Draw small things larger than life, as the 2D video does (both used 1.3× for vehicles, and more for items and beacons).
7. **Play it back in Godot** (`godot/main.gd`, extending the shared frame loop, which renders to an offscreen 1920x1080 viewport and saves PNGs). Load the models at runtime, build the lights and camera, and set every unit and effect for each frame from the JSON. Every frame must be a pure function of the frame number. Compute effects from their age with seeded randomness, with no particles or physics.
8. **Render a few frames first:** `build.ts 180,600,1300`, then `npm run frame -- <video> 600`. Look at them, then render the same frames from a full run and compare them. A frame rendered alone must match its counterpart pixel for pixel, which proves the loop saves the frame it just set.
9. **Draw the HUD over the frames** (`video.tsx`). Draw the Godot frame as an `<image>` and put the shared HUD over it. Take the length and soundtrack from `lib/<game>/`, along with any title and end cards outside the 3D range.
10. **Finish like any video:** `npm run typecheck`, a full `build.ts` and `npm run render`, a contact sheet from the MP4, then `summary`, `tags` and `posterFrame`, `npm run site`, the README, `preview.jpg`, `thumb.jpg` and the videos-table row ([checklist](../AGENTS.md#checklist-for-a-new-video)). If the shared soundtrack is unchanged, say so: it needs no new listening unless the picture changes how it feels.

## Layout

```
videos/<date>-<slug>-3d/
  video.tsx                 Godot frames with the HUD over them; length and soundtrack from lib/<game>/
  world.ts                  heights, poses and the camera (when it moves)
  summary.ts                camera checks (when the camera moves)
  export.ts                 writes the scene JSON
  build.ts                  calls lib/3d's build3d(): export, Blender, Godot; fails on errors and missing frames
  paths.ts                  where generated files go: paths3d('<slug>')
  blender/build_assets.py   builds and saves every model, with lib/3d/blender/kit.py
  godot/                    project.godot, main.tscn, main.gd (extends lib/frame_player.gd), the video's own shaders
                            (build.ts copies lib/3d/godot/ in as godot/lib/, ignored by Git)
```

Everything generated goes under `renders/<video>/` (`data/`, `assets/`, `godot/f0000.png`), which Git ignores, and is rebuilt by `build.ts`.

## Commands

```sh
npx tsx videos/<video>/summary.ts               # camera checks, instant
npx tsx videos/<video>/build.ts                 # scene, models and every frame (about 20 s so far)
npx tsx videos/<video>/build.ts 180,600,1300    # a few frames; 300-360 for a range
npx tsx videos/<video>/build.ts 600 --no-models # reuse the models already built
npm run frame -- <video> 600                    # the HUD over one Godot frame
npm run render -- <video>                       # HUD and soundtrack over every frame
```

`build.ts` fails if Blender or Godot reports a script or shader error, and if any frame is missing. Godot reports script errors without failing.

## Tools

The 3D videos were built with Blender 3.6 and Godot 4.6 (standard build, Forward+ renderer on Vulkan). The builder runs `blender` and `godot` from `PATH` by default. If either is installed somewhere else or under a different name, set its `BLENDER` or `GODOT` environment variable to the full executable path before running the build. Godot needs a GPU and opens a small preview window while it renders. Another GPU or driver may change the last bits of the output, so compare frames on the same machine.

## The README

As for any video, plus:

- **Inspiration:** a pointer to the 2D video's section, and what the 3D view changes, such as being closer to the original's own view.
- **Choices:** camera, look, scale (world units to metres), size multipliers, and any choreography changed for the camera.
- **How it works:** the steps above as this video does them, with each model and shader listed.
- **Checks:** what `summary.ts` and `build.ts` check.
- **Shared code:** what moved to `lib/<game>/`, and the hash comparison that shows the 2D video is unchanged.
- **Tools:** Blender and Godot versions and paths.
- **Assets:** models built by code, with no textures; fonts.

A model sheet (Command Seat 3D's `--sheet` mode, saved as `models.jpg`) helps the person review the models on their own.

## Shared and not shared

[`lib/3d/`](../lib/3d/README.md) holds the build runner, the Blender helpers, the Godot frame loop, the projection, and the fire and smoke shaders. When you change it, prove the three 3D videos unchanged by hashing their key frames and models before and after (its README says how).

Still in the videos, to move when a second video needs them: Command Seat 3D's toon, outline and cut-out shaders and palette-named materials, Wheels Up 3D's skid and cloud shaders, and each video's camera springs (Command Seat 3D's and Wheels Up 3D's are written differently).

## Lessons so far

From Town sweep 3D:

- A tilted 3D camera sees past the edge of the map. Build filler scenery beyond it, and dim what's outside the play area (by world position, from the depth buffer) so the board still reads.
- Godot's glow bloom and fog made the whole first render milky. Keep bloom off and fog light.
- Unshaded spheres draw as flat discs. Fire and smoke puffs need a core-to-rim shader with a soft edge.
- An effect that keys off an end frame (such as an item's "about to expire" blink) also fires when the end comes early (the item is collected). Check what the end frame means.
- The 2D art only used building height for shading. Heights had to be raised and varied (2.6–5.4 m) to read in 3D.

From Command Seat 3D:

- A chase camera can't see everything a 2D overview did. Check that whatever the player points at is on screen before building, and adjust the aim or camera where it isn't.
- A camera that follows the aim through a straight-line glide flips when the target is behind. Turn the aim through angles instead, and give the camera a spring with a few frames' lead so it arrives with the reticle.
- The 3D camera sees further than the 2D frame. Units that waited off screen in 2D need hiding until they move.
- Effects sized for a top-down view balloon near a low camera (dust, touchdown puffs). Shrink them, and check frames where they pass close to the lens.
- Something planted straight ahead of the player is hidden by the player's own vehicle from a chase camera. Swing the camera round for the closing shot.
- In a toon shader, mesh outlines from the depth buffer need the Laplacian of 1/z (flat at any angle) rather than of depth, or the ground fills with lines. Fade outlines with distance, or small far objects turn into specks.
- For palette colours to come out exactly, turn ambient light off and use the linear tonemapper.
- The camera's fastest turns (about 11° a frame) may feel like whip pans. Ask the person to watch those moments.

From Wheels Up 3D:

- A chase camera behind a car on a road needs set pieces of its own: pull back and drop at a gate so the pursuers show, crane up where vehicles converge, and cut to the side for a blast behind the subject. Key them as windows with smooth edges and check them in `summary.ts`.
- Buildings hide a road chase. Model them as boxes in `world.ts` and check the line from the camera to the subject against them, as well as that the camera stays outside them.
- Blender renames a material that already exists (`paint.001`), so Godot can't find it by name. Remove every mesh, curve and material between models, not just the objects.
- Godot reports script errors without failing. `build.ts` captures Blender's and Godot's output and fails on any error line.
- The 2D video's heights don't carry over: scale the jet's altitude for 3D, and lift the clouds above its cruise, or they fill the view.
- Markings painted for a top-down view (road text) can read upside down to the driver. Turn them to face the way traffic comes.

From Time to Spare 3D:

- A camera locked straight behind a car hides what makes it different (here, the tyres). Let it drift slowly from side to side, and give a dedicated shot to the detail the video is about. `summary.ts` can count how often the subject is seen off-axis.
- Model what changes between clips (tyre types) as variants under one node and let Godot show the fitted one, rather than as separate models.
- A camera placed relative to a drifting car lands off the road on a bend. Place it from the road (nearest point, clamped across the road), and model everything beside the road (snowbanks too) as solids in the checks.
- When the 2D video keeps several scenes in one shared world (stages), build each as its own model and show only the one on screen.
- Near-white snow under a strong sun washes out. Lower the exposure for that scene and tint its sky and haze.
- Puffs that fly back from the wheels fog a camera that sits close to them. Thin the spray during low shots.

## Still open

- **Other formats** (square, vertical): every conversion so far is wide only.
- **Sprites from 3D renders,** as an alternative source for [sprite sheets](sprite-sheets.md).
