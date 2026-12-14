# Sprite sheets

How to turn a video's code-drawn art into sprite sheets that games can load: PNG images of units, items and effects, laid out on a grid of equal cells. The process was worked out on the [Town sweep sprite sheets](../stills/2026-11-30-town-sweep-sprites/), and is refined with each new set.

The art is drawn in code for a video first, usually an [inspiration previs](inspiration-previs.md). A sprite sheet reuses the same code, so the game and the video look alike, and a change to the art changes both.

## Where the art comes from

From the video's own components, never redrawn. A still set may not import from a video's folder, so the parts it needs move to `lib/` first, as the [contributing guide](../CONTRIBUTING.md#sharing-code-between-videos) describes: the sprite sheet is that art's second user.

1. Move the parts the sheet needs (vehicle bodies, turrets, items) into a `lib/` module, drawn facing +x around their centre in world units. Town sweep's are in `lib/topdown/`.
2. Leave video-only behaviour in the video: positions, recoil, flashes, health bars.
3. Prove the video didn't change. Before moving anything, render a few of its frames (`npm run frame`) and copy them aside; after, render the same frames and compare hashes. Rendering is deterministic, so they must match exactly.

## The still set

A sprite sheet is a still set, `stills/<date>-<slug>-sprites/`, with the usual `still.tsx` and README.

- **Pages:** `sheet`, the file games load, on a transparent background; and `preview`, the same cells over a background from the video, with the cell grid drawn, for judging. Add pages if one sheet gets too large, or if parts differ so much in size that one cell would waste most of a sheet. Pages can then differ in size within a format: give the still a `pageSize` (see `lib/still.ts`). Use one target scale per format, and document the actual scale on each page if rounding cell sizes changes it.
- **Formats:** one per size being compared, named after something a person can picture (`tank48`: the tank is 48 pixels long). Compare sizes at the game's own pixel density, not the video's.
- **Rendered sheets aren't committed here,** as with every still set. They're rebuilt from the code.

## Layout

- **Equal square cells,** with the sprite's pivot at the cell's centre. Make the cell even, so the pivot is a pixel corner.
- **Size the cell from the largest part,** shadow included. Compute the radius every part fits within, in world units, and scale it; don't guess.
- **Columns are headings** for parts that turn: a fixed count (16 to start), column 0 facing right, turning clockwise (screen coordinates, y down). Write the formula from heading to column in the README.
- **Rows are parts.** Parts that turn independently, such as a tank's hull and turret, get separate rows and share a pivot, so the game draws both at the vehicle's position.
- **Wrap large parts.** When a row of every heading would be too wide, a part's headings can wrap over several rows. Then describe the layout as frames: frame *n* is state `floor(n / frames)`, at column `n mod columns`, row `floor(n / columns)`, which is also the frame number Godot uses.
- **Upright items** (pickups, icons) fill one column each and don't turn.
- **Transparent background.** The toolkit's renderer leaves anything undrawn transparent and writes RGBA PNGs, so no green screen or keying is needed.

## Lighting

**Rotate the shape, not the light.** A drop shadow should fall the same way in every column. Offset it in world space and rotate the offset into the part's local frame, as `shadowOffset` in `lib/topdown/vehicles.tsx` does. Painted highlights may turn with the part if the video already does that; say which in the README.

## Checks

1. `npm run typecheck`, then render every page and format.
2. Look at each `preview`: every heading reads as the same object, the shadow stays put, and small sizes still show what matters (a gun, a direction).
3. Check the `sheet` pixels: the background is transparent, and nothing is drawn on a cell's edge pixels (which means a sprite is clipped and the cell is too small). A short script that decodes the PNG is enough.
4. Check the pivot: a part rendered in every column should turn about the cell's centre, not wobble.

## Handing a sheet to a game

The game keeps its own copy of the rendered sheet, since the toolkit doesn't commit renders.

- Copy the chosen `sheet-<format>.png` into the game's assets.
- Next to it, record where it came from: the toolkit commit, still set, page and format, SHA-256 checksum, that it's code-rendered, and its license ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with attribution to `bzdrone` and a link to this repository and the license).
- Read the layout (cell size, columns, rows, heading order) from the still set's README. In Godot terms the grid is `hframes` × `vframes`.
- When the art changes, re-render, copy again, and update the record.

## The still set's README

- **Brief:** quoted, as for videos.
- **Pages and formats.**
- **Layout:** sheet sizes and cell size per format, what each row holds, the heading formula, and where each pivot is.
- **Lighting:** what turns with the part and what doesn't.
- **Choices made,** including what's left out (animation frames, effects).
- **Feedback,** quoted, round by round.
- **Assets and licenses:** external assets (if any), and the license of the rendered sheets ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) and source code ([MIT](../LICENSE)).

## Lessons so far

From the Town sweep sheets:

- Measure the largest part with its shadow before choosing a cell. The tank hull and shadow reach about 34.5 world units from the pivot.
- At 32 pixels the tank still reads, but the treads blur and the buggy's gun shrinks to a stub. Detail needs about 48 pixels for a vehicle drawn at this level of detail.
- Moving the art to `lib/` changed nothing in the video: the reference frames' hashes matched.

From the Wheels Up sheets:

- A jet beside cars needs a cell five times larger, so the jet has its own sheet, wrapped to 16 columns.
- Let a script measure the reach: render each state in every heading at a large scale and find the farthest drawn pixel. The jet reached 66.2 world units, and a cell sized at 67 still showed antialiased pixels on its edges at two sizes; leave a pixel or so to spare.
- Parts with no shadow or lit side (an afterburner flame) can be drawn once facing right and turned by the game, which saves a very wide sheet.
- An effect drawn for a video can be too big to be a sprite: the explosion's shock ring alone spans about 16 car lengths. Sheets of effects need designing for the game.

## Still open

- **Animation frames** (recoil, muzzle flash, explosions): a row per animation, or a sheet each.
- **Sprites from 3D renders,** as an alternative source if games move to pre-rendered 3D art.
- **A machine-readable layout file** beside the sheet, if reading the README by hand gets error-prone.
