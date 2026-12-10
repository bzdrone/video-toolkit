# Time to Spare 3D (2026-12-09)

Status: **reviewed** (2026-12-09): watched, "the sound was fine".

Code-rendered. [Time to Spare](../2026-12-09-time-to-spare/)'s game again, built in 3D and seen from a chase camera. The same 50 seconds play out beat for beat: tarmac through the village, gravel through the woods, the ice stage on the wrong tyres ending nose-first in a snowbank, the service park and spiked tyres, and the same corners on spikes past the fuel truck going up. The models are built in Blender and the scene is rendered in Godot with the toy-town look of Town sweep 3D and Wheels Up 3D. The 2D video's HUD, title card, shops, wipes, end card and soundtrack sit over the frames. A 3D previs (see [the 3D previs guide](../../guides/3d-previs.md)). Format: `wide` (1920x1080).

![Frames from Time to Spare 3D](preview.jpg)

```sh
npx tsx videos/2026-12-09-time-to-spare-3d/summary.ts   # check the camera framing first (a few seconds)
npx tsx videos/2026-12-09-time-to-spare-3d/build.ts     # scene data, models (Blender) and frames (Godot), about 25 s
npm run render -- time-to-spare-3d                      # HUD, shops, cards and soundtrack over the frames
```

`build.ts 180,600,1150` or `build.ts 1100-1200` renders only some frames (the 3D picture runs from frame 108 to 1332), and `--no-models` reuses the models already built. Follow it with `npm run frame -- time-to-spare-3d 600`.

## Brief

> Now do the 3D previs version.

Then, asked about the camera and the look:

- **Camera:** a chase camera, low behind the car as in Wheels Up 3D, with set pieces where the action needs them.
- **Look:** toy-town, as [Town sweep 3D](../2026-11-23-town-sweep-3d/) and [Wheels Up 3D](../2026-12-02-wheels-up-3d/): low-poly models in flat palette colours, a warm sun, soft shadows and a stylized explosion.

A note carried over from Wheels Up 3D, given while this was being built:

> When the camera is straight behind, you can't see the tires very well or the effect of having spikes. Can you have the camera not tie quite so tightly to directly behind so that you see the tires sometimes. And can you make sure the tire models have a bit of spike.

So the camera drifts from side to side, the spiked run opens beside the rear wheels, and each tyre type has its own model (below).

## Inspiration

Like Time to Spare, this is inspired by a late-1980s single-player arcade racer whose name the person doesn't remember. What was kept and left behind is in [Time to Spare's README](../2026-12-09-time-to-spare/README.md#inspiration). The 3D version leaves the top-down view behind for a chase camera; the car, stages and look are still Time to Spare's own.

## Choices left to the agent

- **The same game, not a new one.** Every route, speed, slide, track, purchase and blast comes from `lib/time-to-spare/`, and the soundtrack is byte for byte the same.
- **The shops and cards stay 2D.** The service park, title and end cards are screens in the game, so they are drawn as in the 2D video, over the last 3D frame.
- **The colours are the 2D palette:** grass, verge, asphalt, gravel and ruts, snow, packed snow, glaze, clear ice and the lake come from `lib/time-to-spare/palette.ts`. The ground under each stage takes the 2D video's patches and fields as vertex colours, and a wide floor in the stage's colour runs out to the horizon.
- **Heights the 2D video only implied:** houses `30 + 1.6 × height` world units (about 4 to 12 m), broadleaf trees 2.25 times their 2D radius, pines 4 times, the checkpoint hut 3 m, spectators 1.8 m, marker poles 1.5 m.
- **Tyres you can see:** every wheel holds three tyre models, and Godot shows the ones fitted for the clip. Street tyres are smooth, gravel tyres have two staggered rows of knobbly blocks, and spiked tyres have 32 steel studs standing about 9 cm out of the tread, far longer than real studs, so they read from the chase camera as the 2D video's do. The wheels stand out from the body under flared arches.
- **The camera drifts from side to side** in a slow swing (about seven seconds across and back), up to the verge, so for over half the frames the car is seen more than 15° off straight behind, with its wheels showing.
- **Set pieces:**
  - Each stage opens high and far back, and the camera comes down behind the car in the first two seconds.
  - The spiked run opens instead low beside the car's right rear wheel, inside the snowbanks, so the studs show as the car pulls away. Then it drops back into the chase.
  - Stuck in the bank, the camera swings round to the road side so the nose in the snow and the spinning wheels show.
  - At the blast it drops back and rises and turns partway towards the truck, so the truck goes up in shot as the car passes.
- **The car rolls and pitches** with cornering and braking, its front wheels steer, all four spin with distance, and the bonnet pod lights up on the ice. Its white paint picks up dirt on gravel.
- **Wide only,** the guide's default.

## What happens

The same moments as Time to Spare. After the title card, the camera comes down over the village onto the rally car, which takes the bend between spectators and kerbs and crosses the line under the FINISH banner. The service park sells gravel tyres. In the woods, the car throws a dust cloud through the S-bend. On the ice, still on gravel tyres, it slides wide at the first switchback and brushes the snowbank in a burst of snow, then can't turn at the second and ploughs nose-first into the bank. The camera swings round to the road side as the wheels spin and the clock runs out: TIME UP, CONTINUE?. Back at the service park the spiked tyres go on. The retry opens beside the rear wheels, with the studs turning, and pulls back as the car takes the same switchbacks clean, leaving dotted stud marks. Past the checkpoint, the fuel truck in the snow goes up in an in-game explosion with fire and a smoke column, and the car runs out across the frozen lake to the finish. Then the end card.

## How it works

TypeScript computes everything that moves, Blender builds the models, and Godot only plays the scene back:

1. **The world** (`world.ts`), from the shared game in `lib/time-to-spare/`:
   - **The car in 3D:** pose, steering, wheel spin, body roll from cornering and pitch from braking, the brake lights, the snow over its nose in the bank.
   - **The camera:** rides along the road behind the car, near its centre line, so it doesn't cut through the trees or the village on a bend. Its distance, side drift, height and lead follow the car's speed, each on a critically damped spring run over every frame of a clip. Keyed windows bring it down at the start of each stage, set it by the wheels at the start of the spiked run, swing it to the road side when the car is stuck, and lift it for the blast. It adds the 2D video's screen shake and stays above 2 m (1 m for the wheel shot).
   - **Spray:** dust on the gravel and snow on the ice as puffs with a height, and the bursts where the car meets the bank.
   - **Tracks:** each clip's tyre tracks as segments, from `lib/time-to-spare/tracks.ts`, with a colour, opacity and width per kind (skid, rut, snow smear, studs).
2. **Export** (`export.ts`): each stage's road and scenery, the colours, the truck, the blast and the tracks, and for every frame the clip on screen, the camera, the car and its spray, go to `renders/2026-12-09-time-to-spare-3d/data/scene.json` (about 2 MB).
3. **Blender** (`blender/build_assets.py`, run headless): builds each model from code in an empty scene and saves it twice, as `<name>.glb` for Godot and `<name>.blend` to open in Blender. There are 5 models:
   - **The stages:** `tarmac` (the ground and fields, verges, the road with its edge lines and centre dashes, red and white kerbs, houses with windows and roofs, trees, the crowd behind tape), `gravel` (the gravel road with its ruts, stones, pines, rocks, the crowd) and `ice` (the packed-snow road with its glaze, the snowbanks, marker poles, snow-capped pines and rocks, the frozen lake with its cracks and clear-ice road, the checkpoint hut, CP board and warning triangle, the truck's slide into the bank, the crowd). Each has a finish gantry with a chequered line and a FINISH banner.
   - **Vehicles:** `rally` (with `WheelFL`, `WheelFR`, `WheelRL` and `WheelRR` nodes, each holding `Street`, `Gravel` and `Spiked` tyres), and `fuel_truck` (as Wheels Up 3D's, with hazard lights).
4. **Godot** (`godot/`, Godot 4.6): `main.gd` shows the stage of the clip on screen, with its sky, haze and exposure (lower on the snow), and sets the car, its tyres, the spray, the truck and the camera for each frame. Every frame is a pure function of the frame number: effects are computed from their age with seeded randomness, with no particles or physics.
   - The light: a procedural sky, a warm sun from the top left with four shadow cascades, ambient occlusion, glow and haze.
   - Effects: brake lights, the lamp pod, the truck's blinking hazards, and the explosion as Wheels Up 3D's (flash, fireballs, shock ring, debris, scorch mark, lingering fire and smoke), with the truck charred black after.
   - `track.gdshader` draws every tyre track as one mesh and shows each mark from the frame it was laid, in its own clip only. The shared `smoke.gdshader` draws the dust, snow and the smoke column, and `fire.gdshader` the fireballs.

Then `npm run render` treats it like any other video. `video.tsx` uses the shared run of scenes and wipes (`lib/time-to-spare/Sequence.tsx`) and draws each stage clip as the Godot frame with the shared HUD over it.

The scale is 1 world unit = 0.11 m, so the rally car is about 4.4 m long and the ice road about 7.5 m wide.

## Checks

`summary.ts` prints the checks the camera has to pass, from the same functions the video uses, on every frame a stage is on screen:

- the camera stays above the ground (2 m, or 1 m for the wheel shot);
- the car is on screen and clear of the HUD panels;
- the camera is outside the houses, trees, pines, snowbanks and the hut, and none of them stands between it and the car (ploughing into the bank, the car counts as hidden only if its roof is hidden too);
- the fuel truck is in shot as it goes up;
- how often the car is seen off straight behind (60% of frames more than 15°), and the fastest turn (3.4° a frame, swinging round to the stuck car).

`build.ts` fails if Blender or Godot reports a script or shader error, or a frame is missing. Two frames rendered on their own (625 and 1152) match the full run byte for byte.

## Files

| File | Role |
|---|---|
| `video.tsx` | Entry point: the shared scenes and wipes, with each stage as the Godot frame and the HUD |
| `world.ts` | The car in 3D, the chase camera and its set pieces, spray, tracks |
| `summary.ts` | Checks the camera's framing (see above) |
| `export.ts` | Writes the scene JSON; the 3D heights of houses, trees and pines |
| `build.ts` | Runs the shared pipeline (`lib/3d/`): export, Blender, Godot; checks for errors and that every frame arrived |
| `paths.ts` | Where generated files go |
| `blender/build_assets.py` | Builds and saves every model, one file each |
| `godot/project.godot`, `godot/main.tscn` | The Godot project |
| `godot/main.gd` | Loads the models, sets each frame (the frame loop is shared) |
| `godot/track.gdshader` | Tyre tracks |

## Shared code

To share Time to Spare's game with this video, it moved from Time to Spare into [`lib/time-to-spare/`](../../lib/time-to-spare/):

- `stages.ts`, `timeline.ts`, `camera.ts`, `palette.ts`, `audio.ts`, `Hud.tsx`, `Shop.tsx`, `Cards.tsx`, `ui.tsx` and `Tyre.tsx`, as they were;
- `world.ts`, new: what stands where on each stage, as data, split out of the 2D video's world art (it drew and placed things in one);
- `tracks.ts`, new: where and when each wheel leaves a track, split out of the 2D video's effects art;
- `Sequence.tsx`, new: the run of scenes and the wipes, split out of the 2D video's frame component, which now only draws a stage clip.

Time to Spare renders exactly as before. Twenty key frames across the video and its soundtrack were hashed before and after the move, and all match.

Also from `lib/`: the rally car's livery and size (`lib/topdown/rally.tsx`), the fuel truck's size, and the 3D pipeline in [`lib/3d/`](../../lib/3d/README.md) (the build runner, the Blender helpers, the Godot frame loop, the projection, and the fire and smoke shaders). The fuel truck model, the house builder and the explosion are copied from Wheels Up 3D rather than shared; they would move to `lib/3d/` if a third video needs them.

## Tools

Built with Blender 3.6 and Godot 4.6 (standard build, Forward+ renderer on Vulkan). Put `blender` and `godot` on `PATH`, or set `BLENDER` and `GODOT` to the executable paths. See the [3D previs guide](../../guides/3d-previs.md#tools).

## Assets and licenses

No external assets. Every model is built by code in Blender, with no textures; text on the models uses Blender's built-in font. The sky and effects are drawn by Godot and the shaders here. Text on the cards, shops and HUD uses the system fonts the 2D video uses. All sound and music is synthesized. The rendered video and its images are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the code is [MIT](../../LICENSE).
