# Town sweep 3D (2026-11-23)

[Town sweep](../2026-11-22-town-sweep/)'s level again, built in 3D. The same 34-second game plays out move for move: the player's tank clears five waves of buggies and tanks from a gridded town and grabs three items near the fountain. The models are built in Blender and the town is lit and rendered in Godot. The game's HUD floats over the picture. Format: `wide` (1920x1080).

![Frames from Town sweep 3D](preview.jpg)

```sh
npx tsx videos/2026-11-23-town-sweep-3d/build.ts   # models (Blender) and frames (Godot), about 20 s
npm run render -- town-sweep-3d                    # HUD and soundtrack over the frames, about 45 s
```

`build.ts 0,330,876` or `build.ts 300-360` renders only some frames, and `--no-models` reuses the models already built. Follow it with `npm run frame -- town-sweep-3d 330`.

## Brief

> Next up I would like to create a 3D render of each of the game previs videos. Let's start with the town criss-cross game. Build assets in Blender and scenes in Godot.

Choices left to the agent:

- **The same level, not a new one.** The 3D version replays Town sweep's simulation exactly, so its action, timing, score and soundtrack match the 2D video's.
- **A fixed camera looking north over the town at 58°,** in place of the 2D video's straight-down view. It keeps the game's camera that doesn't move, and shows the buildings' sides. During the level title it swoops in from higher up and to one side.
- **The town continues past the map** with filler blocks, dimmed and greyed so the playing area reads as a board.
- **Wide only,** as the inspiration previs guide suggests for a first version.
- **The 2D video's HUD,** floated over the picture as translucent cards, and its level, wave and level-clear cards.
- **A toy-town look:** low-poly models with flat colours, the 2D video's roof and vehicle palette, a warm sun from the top left (as the 2D art's shadows), soft shadows, and stylized explosions.
- **Items are drawn 1.8 times life size** so they read at a glance.

## Inspiration

Like Town sweep, this is drawn from **Crossfire** (Jay Sullivan, On-Line Systems, 1981, Apple II): a fixed view of a street grid, enemies coming in from three sides, bonus items near the centre, and clearing a level by destroying every enemy. What was kept and left behind, and the sources, are in [Town sweep's README](../2026-11-22-town-sweep/README.md#inspiration). This version adds nothing from Crossfire; its models, town and look are its own.

## What happens

The same beats as Town sweep. The level title shows as the camera settles over the town. Enemies drive in from the left, right and top in five waves, each announced by a banner and red chevrons on the road where they'll enter. The player hunts them along the roads. Each kill throws a fireball, debris and smoke and leaves a burnt-out wreck and a scorch mark. The player picks up rapid fire, a bonus star and triple shot, shown by a glowing ring round the tank. The last tank dies at frame 876, then the level-clear tally runs for five seconds.

## How it works

The picture is made in three steps from the same simulation the 2D video uses (`lib/town-sweep/`):

1. **Export** (`export.ts`): the town layout, every simulation tick (unit positions, headings, turrets, shots, hits) and the event log go to `renders/2026-11-23-town-sweep-3d/data/level.json`.
2. **Blender** (`blender/build_assets.py`, run headless): builds the models from code and exports them as glTF binaries:
   - `town.glb`: roads with markings, raised blocks with kerbs, buildings with flat, gable and hip roofs and windows, trees, parked cars, the roundabout, and filler blocks beyond the map. Building footprints and roof colours come from the game's town; heights are raised to 2.6–5.4 m because the 2D art only used height for shading.
   - `player.glb`, `tank.glb`, `buggy.glb`: vehicles with separate `Turret` and `Barrel` nodes, built from the 2D art's proportions and palette.
   - `fountain.glb` and `item_rapid.glb`, `item_triple.glb`, `item_star.glb`.
3. **Godot** (`godot/`, Godot 4.6): `main.gd` loads the models at runtime, builds the lighting and camera, and sets every unit and effect for each frame from the recorded ticks. Every frame is a pure function of the frame number: explosions, smoke, debris, sparks, items and pop-ups are computed from their age with seeded randomness, with no particles or physics. So any frame can be rendered alone, and a frame rendered alone matches the same frame from a full run pixel for pixel. Frames are drawn in an offscreen 1920x1080 viewport and saved as PNGs.
   - `outside.gdshader` rebuilds each pixel's world position from the depth buffer and dims everything outside the map, so a building is dimmed by where it stands.
   - `fire.gdshader` and `smoke.gdshader` (now shared in `lib/3d/godot/`) give the spherical puffs a hot core or a soft edge so they read as billows.

Then `npm run render` treats it like any other video: `video.tsx` draws each Godot frame as an image, puts the shared HUD over it, and adds the shared soundtrack.

The scale is 1 world unit = 0.1 m, so the town is 100 m square and the player's tank is 6 m long. Vehicles use the 2D video's 1.3x size.

## Files

| File | Role |
|---|---|
| `video.tsx` | Entry point: draws each Godot frame with the HUD over it, length and soundtrack from `lib/town-sweep/` |
| `build.ts` | Runs the shared pipeline (`lib/3d/`): export, Blender, Godot; checks for errors and that every frame arrived |
| `export.ts` | Writes the level JSON |
| `paths.ts` | Where generated files go |
| `blender/build_assets.py` | Builds and exports every model |
| `godot/project.godot`, `godot/main.tscn` | The Godot project |
| `godot/main.gd` | Loads the models, builds the scene, sets each frame (the frame loop is shared) |
| `godot/outside.gdshader` | Dims the town outside the play area |

## Shared code

Uses `lib/` for the renderer and video contract. To share Town sweep's game with this video, this video promoted from Town sweep into `lib/town-sweep/`:

- `timeline.ts`, `town.ts`, `sim.ts` (the game simulation) and `audio.ts` (the soundtrack)
- `Hud.tsx` (panels and cards), with a new optional `floating` panel style
- `ITEM_LOOK` (item colours and names), now in `sim.ts`

Town sweep renders exactly as before: key frames in all three formats and its soundtrack were hashed before and after the move and match.

It also added the `3d` tag to `lib/tags.ts`.

The 3D pipeline is shared with the other 3D videos in [`lib/3d/`](../../lib/3d/README.md): the build runner, the Blender helpers (materials, the mesh builder, empties), the Godot frame loop, and the fire and smoke shaders, which moved there from this video. This video renders exactly as before: key frames and every model were hashed before and after the move, and all match.

## Tools

Blender 3.6 and Godot 4.6 (standard build, Forward+ renderer on Vulkan), both already installed. [`lib/3d/pipeline.ts`](../../lib/3d/pipeline.ts) looks for `blender` and `godot` on `PATH`; set `BLENDER` and `GODOT` to use others. Godot needs a GPU and opens a small preview window while it renders. Rendering on another GPU or driver may differ slightly in the last bits.

## Assets and licenses

No external assets. Every model is built by code in Blender, with no textures; the Godot scene uses only built-in meshes, materials and the shaders here. The pop-up font is the system's Arial Black (as the 2D video's text). All sound and music is synthesized. The rendered video and its images are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the code is [MIT](../../LICENSE).
