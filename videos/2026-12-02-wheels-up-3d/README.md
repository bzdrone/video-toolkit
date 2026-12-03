# Wheels Up 3D (2026-12-02)

Status: **reviewed** (2026-12-02): watched, "looks good".

Code-rendered. [Wheels Up](../2026-12-02-wheels-up/)'s game again, built in 3D and seen from a chase camera. The same 50 seconds play out beat for beat: the stolen muscle car's run through Port Calloway, the gate at Halberd Field, the sprint to the jet, the afterburner throwing an MP jeep into the fuel truck, and the climb out over the coast. The models are built in Blender and the scene is rendered in Godot with Town sweep 3D's toy-town look. The 2D video's HUD, title and end cards, and soundtrack sit over the frames. A 3D previs (see [the 3D previs guide](../../guides/3d-previs.md)). Format: `wide` (1920x1080).

![Frames from Wheels Up 3D](preview.jpg)

```sh
npx tsx videos/2026-12-02-wheels-up-3d/summary.ts   # check the camera framing first (instant)
npx tsx videos/2026-12-02-wheels-up-3d/build.ts     # scene data, models (Blender) and frames (Godot), about 20 s
npm run render -- wheels-up-3d                      # HUD, cards and soundtrack over the frames
```

`build.ts 330,600,934` or `build.ts 300-360` renders only some frames (the 3D picture runs from frame 106 to 1274), and `--no-models` reuses the models already built. Follow it with `npm run frame -- wheels-up-3d 600`.

## Brief

> make a 3d version of wheels up

Then, asked about the camera and the look:

- **Camera:** a chase camera, behind the car and then the jet.
- **Look:** toy-town, as [Town sweep 3D](../2026-11-23-town-sweep-3d/): low-poly models in flat palette colours, a warm sun from the top left, soft shadows and stylized explosions.

## Inspiration

Like Wheels Up, this is inspired by **Grand Theft Auto** (DMA Design, published by BMG Interactive, 1997). What was kept and left behind, and the sources, are in [Wheels Up's README](../2026-12-02-wheels-up/README.md#inspiration). The 3D version leaves the original's top-down view behind for a chase camera; the world, vehicles and look are still Wheels Up's own.

## Choices left to the agent

- **The same game, not a new one.** Every route, speed, drift, skid mark, jeep and blast comes from `lib/wheels-up/`, and the soundtrack is byte for byte the same.
- **The colours are the 2D palette:** roofs, cars, grass, scrub, concrete, the runway and the sea take the 2D video's colours. Each model's materials are named, so Godot can change paint, brake lights, light bars, nav lights and the beacon domes per frame.
- **Buildings are given heights** the 2D video only implied with shadows: `30 + 1.6 × height` world units (about 4 to 12 m), and the tower 1.4 times its 2D height.
- **The jet climbs to 2200 units (about 240 m),** scaled from the 2D altitude curve (`altitude^1.5`, so the climb starts gently). The altimeter in the HUD keeps the 2D video's numbers. The jet rotates on the runway before liftoff and pitches no faster than a real rotation would.
- **The camera does more than follow** where the action needs it:
  - It starts high and wide over the city and comes down behind the car in the first three seconds.
  - At the gate it pulls back and drops, so the police cruiser stopping short shows below the car.
  - Over the apron it cranes up, so the jeeps pouring out of the hangars and the jet are in shot together.
  - For the afterburner it swings to the side, south of the runway looking north, so the jet, the jeep thrown backwards and the fuel truck going up are all in one shot. It swings back behind the jet for liftoff over the jeep blocking the runway.
  - In flight it hangs behind and a little above the jet, looking down at the coast and the city.
- **Clouds sit above the jet's cruise** (2900 to 3600 units up), so they stay on the horizon. At the 2D video's heights they filled the view.
- **One brief occlusion is accepted:** for about 4 frames (0.13 s) just after the gate, a hangar's corner passes in front of the car.
- **The siren bars flash in turn** as the 2D bars do, and each flash lights the road with a coloured light. The base beacons turn red beams from the alarm onwards.
- **Wide only,** the guide's default.

## What happens

The same moments as Wheels Up. After the title card and the hazard-stripe wipe, the camera comes down over Port Calloway's avenue onto the Bruiser 440, a police cruiser behind it. The car weaves through traffic, drifts left and right leaving skid marks and tyre smoke, and runs out of town to Halberd Field. It smashes the gate's boom on the downbeat in a shower of sparks; the cruiser stops short and the beacons start turning. The camera cranes up over the apron as MP jeeps pour out, and the car slides to a stop by the jet. GET IN: the driver's door swings open, the driver runs to the cockpit, and the canopy shuts. The jet taxis and lines up with a jeep behind it. Seen from the side, the afterburner lights, the jeep is thrown backwards into the fuel truck, and the truck goes up in an in-game explosion with fire and a smoke column. Back behind the jet, it rolls, rotates and lifts off just over the jeep blocking the runway, retracts its gear and climbs out over the coast, banks, and comes back over the city. Then the end card.

## How it works

TypeScript computes everything that moves, Blender builds the models, and Godot only plays the scene back:

1. **The world** (`world.ts`), from the shared game in `lib/wheels-up/`:
   - **Heights:** buildings and the tower as boxes (for the camera checks), and the jet's 3D height, pitch and roll from the 2D altitude, climb and bank.
   - **Events:** which vehicles are on the map each frame, braking, and the wrecks after the blast.
   - **The camera:** a chase camera whose yaw, distance, height, lead and tilt follow the car, then blend to the jet once the canopy shuts, each on a critically damped spring. Keyed windows pull it back at the start and the gate, crane it over the apron, and swing it to the side for the blast. It adds the 2D video's screen shake and never drops below 18 units (2 m).
   - **Projection:** the same maths as Godot's `Camera3D`, so the GET IN prompt lines up with the jet.
2. **Export** (`export.ts`): the map, colours, skid marks, clouds and the blast, and for every frame the camera, every vehicle's pose, brake and siren state, the jet, the driver and the car's door, go to `renders/2026-12-02-wheels-up-3d/data/scene.json` (about 640 KB).
3. **Blender** (`blender/build_assets.py`, run headless): builds each model from code in an empty scene and saves it twice, as `<name>.glb` for Godot and `<name>.blend` to open in Blender. There are 12 models:
   - **The world, in three parts:** `city` (streets, kerbed blocks, buildings with windows and roofs, trees, parked cars, zebra crossings), `country` (the ground, fields, scrub, the beach, the sea and the harbour) and `base` (the gate and its signs, the fence, the apron, taxiway and runway with their markings and lamps, hangars, barracks and the tower).
   - **Vehicles:** `muscle` (with a `Door` node), `sedan`, `police`, `jeep` (with the MP badge), `fuel_truck`, and `jet`, with `Canopy`, `Pilot`, `Gear`, `Flame`, `NavL` and `NavR` nodes.
   - **Small parts:** `person` (the driver, with legs and arms that swing), `boom` (the gate's barrier, in a `Stub` and a `Tip`) and `beacon`.
4. **Godot** (`godot/`, Godot 4.6): `main.gd` loads the models and sets every vehicle, effect and the camera for each frame from the scene data. Every frame is a pure function of the frame number: effects are computed from their age with seeded randomness, with no particles or physics.
   - The light: a procedural sky, a warm sun with four shadow cascades that reach further as the camera climbs, ambient occlusion, glow and a light haze.
   - Effects: light bars and their lights, brake lights, the gate boom snapping and cartwheeling away, sparks, beacons, the afterburner flame and its light, the jet's dust on the runway, the jeep's trail, the explosion (flash, fireballs, shock ring, debris, scorch mark, lingering fire and smoke), and wrecks charred black.
   - `skid.gdshader` draws every skid mark as one mesh and shows each mark from the frame it was laid. The shared `smoke.gdshader` draws tyre smoke, dust and the smoke column, and `fire.gdshader` the fireballs; `cloud.gdshader` draws the clouds.

Then `npm run render` treats it like any other video. `video.tsx` shows the title card, then each Godot frame with the shared HUD over it and the GET IN prompt projected onto the jet, then the end card, with the shared wipes and soundtrack.

The scale is 1 world unit = 0.11 m, so the muscle car is about 5 m long and the runway about 340 m.

## Checks

`summary.ts` prints the checks the camera has to pass, from the same functions the video uses:

- the car, the boom, the driver, the GET IN prompt, the jet, the thrown jeep, the fuel truck and the jeep on the runway are on screen when they matter, and clear of the HUD panels;
- no building stands between the camera and the car, the driver or the jet (one brief exception, above);
- the camera stays above the ground and outside the buildings;
- which frames have the police in shot, and the fastest turn (4.5° a frame, at liftoff).

`build.ts` fails if Blender or Godot reports a script or shader error, or a frame is missing.

## Files

| File | Role |
|---|---|
| `video.tsx` | Entry point: title card, Godot frames with the HUD and the projected prompt, end card |
| `world.ts` | Building heights, the jet in 3D, the chase camera |
| `summary.ts` | Checks the camera's framing (see above) |
| `export.ts` | Writes the scene JSON |
| `build.ts` | Runs the shared pipeline (`lib/3d/`): export, Blender, Godot; checks for errors and that every frame arrived |
| `paths.ts` | Where generated files go |
| `blender/build_assets.py` | Builds and saves every model, one file each |
| `godot/project.godot`, `godot/main.tscn` | The Godot project |
| `godot/main.gd` | Loads the models, sets each frame (the frame loop is shared) |
| `godot/cloud.gdshader`, `godot/skid.gdshader` | Clouds, skid marks |

## Shared code

To share Wheels Up's game with this video, this video moved from Wheels Up into `lib/wheels-up/`:

- `world.ts` (the map), `route.ts` (routes and keyed motion), `timeline.ts` (the script), `camera.ts` (the 2D camera, which the sound's distances use), `audio.ts` (the soundtrack), `Hud.tsx` (the HUD and GET IN prompt) and `Cards.tsx` (title and end cards, and the wipes);
- `skids.ts`, new: where and when tyres leave skid marks, split out of the 2D video's effects art;
- `palette.ts`, new: the ground, base and coast colours, split out of the 2D video's world art.

Wheels Up renders exactly as before. Fifteen key frames across the video and its soundtrack were hashed before and after the move, and all match.

Also from `lib/`: the vehicle looks and sizes (`lib/topdown/`), the town's roof and car colours, and the 3D pipeline in [`lib/3d/`](../../lib/3d/README.md) (the build runner, the Blender helpers, the Godot frame loop, the projection, and the fire and smoke shaders).

## Tools

Blender 3.6 and Godot 4.6 (standard build, Forward+ renderer on Vulkan), both already installed. [`lib/3d/pipeline.ts`](../../lib/3d/pipeline.ts) looks for `blender` and `godot` on `PATH`; set `BLENDER` and `GODOT` to use others. Godot needs a GPU and opens a small preview window while it renders. Rendering on another GPU or driver may differ slightly in the last bits.

## Assets and licenses

No external assets. Every model is built by code in Blender, with no textures; text on the models uses Blender's built-in font. The sky and effects are drawn by Godot and the shaders here. Text on the cards and HUD uses the system's Arial Black (as the 2D video). All sound and music is synthesized. The rendered video and its images are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the code is [MIT](../../LICENSE).
