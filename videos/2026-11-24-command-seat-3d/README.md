# Command Seat 3D (2026-11-24)

Status: **reviewed** (2026-12-02): watched, "looks good".

[Command Seat](../2026-11-23-command-seat/)'s game again, built in 3D and seen from a chase camera behind the player's vehicle. The same 56 seconds play out beat for beat: the drop, sending the scout to the ridge and the harvester to the ore, the tank built and sent round the flank, the fight, and the beacon on the ridge. The models are built in Blender and the scene is rendered in Godot with a toon look that keeps the 2D video's 1960s space-race poster style. The 2D video's HUD, title and end posters, and score sit over the frames. Format: `wide` (1920x1080).

![Frames from Command Seat 3D](preview.jpg)

```sh
npx tsx videos/2026-11-24-command-seat-3d/summary.ts   # check the camera framing first (instant)
npx tsx videos/2026-11-24-command-seat-3d/build.ts     # scene data, models (Blender) and frames (Godot), about 20 s
npm run render -- command-seat-3d                      # HUD, posters and soundtrack over the frames, about 50 s
```

`build.ts 180,600,1300` or `build.ts 300-360` renders only some frames (the 3D picture runs from frame 120 to 1499), and `--no-models` reuses the models already built. Follow it with `npm run frame -- command-seat-3d 600`.

## Brief

> I think another 3d render is next. Probably the space one.

Then, asked about the look, the camera and the formats:

> keep the look. lets try a chase camera. wide only.

And during the build:

> create and save distinct models when possible even if you intend to merge them later.

Choices left to the agent:

- **The same game, not a new one.** The 3D version replays Command Seat's script exactly: every path, order, shot and blast, the ore count and the soundtrack (byte for byte the same).
- **The poster look in 3D:** every surface takes its colour from the 2D palette, with a darker partner for shade and cast shadows, and halftone dots at 30° in between, as the 2D art's patterns. Ink outlines are drawn where depth jumps or surfaces turn sharply. Explosions, smoke and dust are flat poster cut-outs facing the camera, with the same spiky star shapes (the same seeds) as the 2D blasts.
- **The chase camera turns with the aim, not the hull.** The player points at units to give orders, so the camera follows the reticle. It swings round to a unit behind the vehicle, then back to where it's sent, with a spring so it never snaps, and a few frames' lead so it arrives with the reticle.
- **It pulls up and back for each order, the build, the fight and the end,** so the unit and its destination are on screen together, as the 2D camera pulled back.
- **Two changes to the choreography for the camera:** while the tank is built, the player looks at the factory door and follows the tank out (in 2D the base was simply in view). The enemy vehicles only appear when they start moving, at frame 900, while the camera faces the base; the 3D camera sees far enough to spot them waiting.
- **The reticle's resting point is further ahead than in 2D,** so it floats above the vehicle rather than sitting on its turret.
- **Earth hangs in the sky,** low and to the right of the way in. The 2D video could only show it on the title poster.
- **A broader ridge** (about 10 m high and 40 m across) that vehicles climb, with halftone on its shaded face, and the plain ringed by two jagged mountain ranges.
- **Hardware drawn 1.3 times life size** as in 2D, and the beacon 1.7 times, so it reads from behind the vehicle.
- **Wide only,** at 1920x1080, as asked.

## Inspiration

Like Command Seat, this is inspired by **Battlezone** (Activision, 1998): you drive a combat vehicle yourself and command other vehicles from the same seat. What was kept and left behind, and the sources, are in [Command Seat's README](../2026-11-23-command-seat/README.md#inspiration). The 3D version is closer to the original's view, from just behind the vehicle, but its world, units and look are still Command Seat's own.

## What happens

The same moments as Command Seat. After the title poster, the player's vehicle drops onto the landing pad on retro flames, with Earth over the plain. "You drive." The reticle swings to the scout, the order menu opens, and the scout is sent to the ridge. "You command." The harvester goes to the ore crater, the counter ticks up, and the factory spends 300 on a tank that rolls out of its door. Red blips appear on the radar beyond the ridge; the player sends the tank round the left and the scout round the right, and drives in. All three enemy vehicles go up in in-game explosions and are left as burnt-out wrecks; the player takes one hit. The beacon goes up on the ridge and the camera swings round it before the end poster.

## How it works

TypeScript computes everything that moves, Blender builds the models, and Godot only plays the scene back:

1. **The world** (`world.ts`), from the shared script in `lib/command-seat/`:
   - **Terrain heights:** the 2D video's craters (less those on a vehicle's path) as bowls with raised rims, the ore crater, the ridge, and a gentle swell, flat under the base and the pad. Tones (the 2D art's darker patches, crater floors, the ore) are kept as vertex colours.
   - **Poses:** each vehicle sits on the ground, pitched and rolled from the heights under its corners.
   - **The aim:** the 2D video's aim keys, turned through angles rather than glided in a straight line, so the reticle stays in view when the target is behind.
   - **The camera:** a chase camera whose yaw follows the aim on a spring, pulled up and back by keyframed amounts, with the 2D video's screen shake.
   - **Projection:** the same maths as Godot's `Camera3D`, so the HUD lines up with the 3D picture.
2. **Export** (`export.ts`): the terrain grid, rocks and crystals, every unit's pose and the camera for each frame, and the events (shots, blasts, dust, tracks, orders) go to `renders/2026-11-24-command-seat-3d/data/scene.json`, with the poster palette.
3. **Blender** (`blender/build_assets.py`, run headless): builds each model from code in an empty scene and saves it twice, as `<name>.glb` for Godot and `<name>.blend` to open in Blender. Materials are named after palette colours (`pal_teal`, `glow_amber`). There are 22 models:
   - **Vehicles:** `player`, `scout`, `tank`, `harvester` and `enemy`, with separate `Turret` and `Barrel` nodes, the scout's turning `Dish`, and the harvester's `Ore` load and `Scoop`.
   - **The base, in parts:** `base_factory`, `base_door` (one sliding panel, used twice), `base_dome`, `base_greenhouse`, `base_tube` (used twice), `base_mast` with its turning `Dish`, and `base_lamp`. Godot assembles them.
   - **Ground and props:** `terrain` (with the flat plain beyond), `horizon` (the mountain ranges), `pad`, `beacon` (with `Mast`, `Flag` and `Lamp` nodes), `marker` (the order pin), `crystal`, and `rock_0` to `rock_3`.
4. **Godot** (`godot/`, Godot 4.6): `main.gd` loads the models, swaps each palette material for the toon shader in that colour, assembles the base, and sets every unit, effect and the camera for each frame from the scene data. Every frame is a pure function of the frame number: effects are computed from their age with the 2D video's seeded hash, with no particles or physics. `--sheet=<png>` renders every model side by side instead ([models.jpg](models.jpg)).
   - `toon.gdshader` and `ground.gdshader` shade with palette colours, halftone dots and the sun's shadows (light bands in `toon.gdshaderinc`). Ambient light is off and the tonemapper linear, so colours come out exactly as the palette.
   - `outline.gdshader` draws the ink outlines from the depth and normal buffers. Depth edges use the Laplacian of 1/z, which is zero across flat ground however steeply it's seen. Outlines thin with distance, so far-off rocks don't become specks.
   - `cutout.gdshader` draws the flat effects (stars, smoke, dust, glows and scorch marks as halftone dots); `track.gdshader` the tread tracks; `sky.gdshader` the navy sky, stars and Earth.

Then `npm run render` treats it like any other video. `video.tsx` shows the title poster, then each Godot frame with the selection brackets and the shared HUD projected over it, then the end poster, with the shared wipes and soundtrack.

The scale is 1 world unit = 5 cm, so the player's vehicle is about 9 m long (drawn 1.3 times life size) and the ridge is about 100 m from the landing pad.

## Checks

`summary.ts` prints the checks the camera has to pass, from the same functions the video uses:

- every unit and destination the player points at is on screen and clear of the HUD panels;
- the reticle stays on screen while the HUD is up;
- the camera stays above the ground;
- the enemy vehicles arrive out of shot;
- and the fastest turn (11° a frame, when the reticle swings from the scout behind the vehicle to the ridge ahead).

`build.ts` fails if Blender or Godot reports a script or shader error.

## Files

| File | Role |
|---|---|
| `video.tsx` | Entry point: title poster, Godot frames with the brackets and HUD projected over them, end poster |
| `world.ts` | Terrain heights and tones, unit poses, the 3D aim, the chase camera |
| `summary.ts` | Checks the camera's framing (see above) |
| `export.ts` | Writes the scene JSON |
| `build.ts` | Runs the shared pipeline (`lib/3d/`): export, Blender, Godot; checks for errors and that every frame arrived |
| `paths.ts` | Where generated files go |
| `blender/build_assets.py` | Builds and saves every model, one file each |
| `godot/project.godot`, `godot/main.tscn` | The Godot project |
| `godot/main.gd` | Loads and assembles the models, sets each frame (the frame loop is shared); `--sheet` for the model sheet |
| `godot/toon.gdshaderinc`, `godot/toon.gdshader`, `godot/ground.gdshader` | Poster shading: palette colours, halftone, shadows |
| `godot/outline.gdshader` | Ink outlines |
| `godot/cutout.gdshader`, `godot/track.gdshader`, `godot/sky.gdshader` | Effects, tread tracks, the sky and Earth |
| `models.jpg` | Every model side by side, from `--sheet` |

## Shared code

To share Command Seat's game with this video, this video moved from Command Seat into `lib/command-seat/`:

- `timeline.ts` (the script), `audio.ts` (the soundtrack), `Hud.tsx` (the HUD), `palette.tsx` (the poster palette and halftones) and `Posters.tsx` (title and end posters, and the wipe);
- `terrain.ts`, new: the lunar plain's layout (seeded craters and rocks, the clear areas, the darker patches and the ore crystals), split out of the 2D video's terrain art;
- `SelectBrackets`, moved from the 2D video's effects into `Hud.tsx`.

Small additions, with the 2D video's behaviour as the default: `timeline.ts` exports its aim keys (`AIM`, `AIM_GLIDE`, `resolveAim`), and the HUD takes an optional `scaleAt` to place order menus by a 3D camera's scale instead of the 2D zoom.

Command Seat renders exactly as before. Eleven key frames across the video and its soundtrack were hashed before and after the move, and all match.

The 3D pipeline is shared with the other 3D videos in [`lib/3d/`](../../lib/3d/README.md): the build runner, the Blender helpers (the mesh builder's core, `save()`), the Godot frame loop and the projection. This video renders exactly as before: key frames, the model sheet and every model but the terrain were hashed before and after the move and match (the terrain's file differs from run to run even on the old code, and its frames match).

Still only in this video, for `lib/3d/` when another needs them: the toon, outline and cut-out shaders, and the palette-named materials.

## Tools

Blender 3.6 and Godot 4.6 (standard build, Forward+ renderer on Vulkan), both already installed. [`lib/3d/pipeline.ts`](../../lib/3d/pipeline.ts) looks for `blender` and `godot` on `PATH`; set `BLENDER` and `GODOT` to use others. Godot needs a GPU and opens a small preview window while it renders. Rendering on another GPU or driver may differ slightly in the last bits.

## Assets and licenses

No external assets. Every model is built by code in Blender, with no textures; the sky, Earth and effects are drawn by the shaders here. Text on the posters and HUD uses the system's Arial Black (as the 2D video). All sound and music is synthesized. The rendered video and its images are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the code is [MIT](../../LICENSE).
