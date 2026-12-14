# Wheels Up sprite sheets

Sprite sheets of [Wheels Up](../../videos/2026-12-02-wheels-up/)'s vehicles and driver, for a playable version: the muscle car, traffic, the police cruiser, the MP jeep, the driver on foot, the jet and its shadow, the fuel truck and the afterburner. Code-rendered from `lib/topdown/` and `lib/wheels-up/looks.ts` following the [sprite-sheet guide](../../guides/sprite-sheets.md).

```sh
npm run still -- wheels-up-sprites                    # every page, all three sizes
npm run still -- wheels-up-sprites vehicles car40     # one sheet
npx tsx stills/2026-12-12-wheels-up-sprites/check.tsx # measure reaches, check edges and pivots
```

## Brief

> review the wheels up 2d previs. Then generate sprite sheets for a playable version.

## Pages and formats

Three sheets, each with a preview. The sheets differ in cell size, so each page has its own size in a format (`pageSize` in `still.tsx`).

| Page | Shows |
|---|---|
| `vehicles` | Road vehicles and the driver, on a transparent background |
| `large` | The jet, its shadow and the fuel truck, on a transparent background |
| `burner` | The afterburner flame, on a transparent background |
| `vehicles-preview`, `large-preview`, `burner-preview` | The same cells over the video's asphalt, apron concrete or runway, with the cell grid drawn, for judging sizes |

Each page renders in three formats named after the target muscle car length in pixels: `car32`, `car40` and `car48`. The car is 46 world units long. The renderer rounds each sheet's cell size up to an even number, then draws at `cell / (2 × reach)` pixels per world unit using the values below. The jet and afterburner use the same scale in each format. The ground vehicles render about 2% larger by comparison in `car32` and `car48`, and about 0.16% larger in `car40`. The jet is about 2.6 car lengths in world units.

## Layout

Every cell is square, with the sprite's pivot at its centre; cells are even, so the pivot is a pixel corner. A sheet holds **states** (a car with its red light lit, a wreck), each a run of **frames**. Frame *n* of a sheet is state `floor(n / frames)`, frame `n mod frames`, and sits at column `n mod columns`, row `floor(n / columns)`. In Godot terms, the sheet is `hframes` × `vframes` and `frame = n`.

**Headings.** On `vehicles` and `large`, a state's 32 frames are headings: frame *i* faces *i* × 11.25° clockwise from facing right (`+x`), so 0 faces right, 8 down, 16 left and 24 up. For a heading *h* in radians (clockwise, 0 facing right), `i = round(h / (2π / 32)) mod 32`.

| Sheet | Cell (`car32` / `car40` / `car48`) | Sheet size (`car32` / `car40` / `car48`) | Grid | Frames per state | Reach |
|---|---|---|---|---|---|
| `vehicles` | 44 / 54 / 66 | 1408×880 / 1728×1080 / 2112×1320 | 32 × 20 | 32 headings | 31 |
| `large` | 96 / 120 / 144 | 1536×1536 / 1920×1920 / 2304×2304 | 16 × 16 | 32 headings | 69 |
| `burner` | 160 / 200 / 240 | 640×320 / 800×400 / 960×480 | 4 × 2 | 4 flicker frames | 115 |

Reach is the radius, in world units, that every state fits inside with a pixel or so to spare. `check.tsx` measures it: the farthest drawn pixel is 28.6 on `vehicles`, 66.2 on `large` and 113.6 on `burner`.

### `vehicles`: one state per row

| Row | State | Notes |
|---|---|---|
| 0 | Muscle car | The Bruiser 440. Includes its drop shadow, as every vehicle does |
| 1 | Muscle car braking | Tail lights lit |
| 2 | Muscle car wreck | |
| 3–9 | Sedan in colours 0–6 | `#d8d4cc`, `#2f3640`, `#c43b32`, `#3b6fb6`, `#e0b33a`, `#6c7a3c`, `#a0a4aa`: the town's traffic and parked-car colours |
| 10 | Police cruiser, red light lit | Alternate rows 10 and 11 every 4 frames at 30 fps (7.5 times a second) to flash the light bar |
| 11 | Police cruiser, blue light lit | |
| 12 | Police cruiser, lights off | |
| 13 | MP jeep, red light lit | Alternate rows 13 and 14 like the cruiser's |
| 14 | MP jeep, amber light lit | |
| 15 | MP jeep, lights off | |
| 16 | MP jeep wreck | |
| 17 | Driver, standing | The driver on foot. Run cycle: rows 17, 18, 17, 19, one about every 2 frames at 30 fps |
| 18 | Driver, left stride | |
| 19 | Driver, right stride | |

### `large`: two rows per state

State *s* fills rows 2*s* (headings 0–15) and 2*s* + 1 (headings 16–31).

| State | Rows | Contents | Notes |
|---|---|---|---|
| 0 | 0–1 | Jet parked: canopy open, cockpit empty | The JF-7 Strix as the driver finds it. No shadow: draw state 4 under it |
| 1 | 2–3 | Jet, canopy shut, pilot in | |
| 2 | 4–5 | Jet banking left | Bank −0.65, the most it banks in the video: the wings narrow and the left wing is in shade |
| 3 | 6–7 | Jet banking right | Bank +0.65 |
| 4 | 8–9 | Jet shadow | Black at 32% opacity, as on the ground |
| 5 | 10–11 | Jet shadow, banked | The same, squashed across the wings to match states 2 and 3 |
| 6 | 12–13 | Fuel truck | Includes its drop shadow |
| 7 | 14–15 | Fuel truck wreck | |

The jet's height is the game's to draw, as in the video (`lib/wheels-up/looks.ts`). At altitude *a* (0 on the ground, 1 at cruising height):

- Scale the jet by `1 + 1.15a`.
- Draw the shadow at the jet's heading, offset from the jet by `(0.55, 0.75) × (6 + 420a)` world units (bottom right, the buildings' sun), unscaled, with its opacity multiplied by `1 − 0.55a`.

### `burner`: the afterburner

| Row | State |
|---|---|
| 0 | Afterburner at full, four flicker frames from shortest flame to longest |
| 1 | Afterburner at half, for spooling up |

The flame faces right and is drawn in the jet's frame: its pivot is the jet's pivot, and the flame starts at the nozzle, 60 world units behind it. Draw it under the jet at the jet's position, turned to the jet's heading and scaled with it, and pick a flicker frame at random each frame or two. Its length varies by about ±5%, as in the video.

## Lighting

- Vehicle shadows fall to the bottom right in every heading, as the light in the video comes from the top left. They are offset in world space and turned into the vehicle's frame (`CarShadow`).
- Painted highlights (the body's lit edge, the canopy's glint) turn with the vehicle, as they do in the video.
- The driver's small shadow is painted under the figure and turns with them, as in the video. At this size it reads as being under them.
- The jet's shadow is a state of its own, offset by the game by height. The fuel truck's shadow falls bottom right at every heading; the video draws it at a fixed offset for its one parked heading.
- The afterburner has no shadow or lit side, so it is drawn once facing right and turned by the game rather than pre-rotated.

## Choices made

- **32 headings,** as in the Time to Spare sheets: the muscle car drifts through corners, and the jet's turns are slow and large, where 16 headings would visibly snap.
- **The `large` sheet wraps** each state over two rows of 16, keeping it at most 2304 pixels square. A single row of 32 jet cells would be 3840 pixels wide at `car40`.
- **The jet's shadow and afterburner are separate** from the jet, as in the video: the shadow moves away with height, and the burner comes and goes.
- **The afterburner turns at runtime.** Pre-rotated, its 230-unit cell would make a sheet over 6000 pixels wide for no visible gain.
- **Light bars are whole-vehicle states** (red lit, other lit, off) rather than overlays, so a game swaps rows to flash them.
- **Seven sedan colours,** the town's traffic palette, rather than one tintable sedan: the sedan's windows and lights would tint with the body.
- **Only the muscle car has a braking row,** as the player's car. At `car32` its tail lights are about two pixels, so braking barely shows; it reads at `car40` and up.
- **Wrecks** where the shared art has them: the muscle car, the MP jeep and the fuel truck.
- **Nav lights** on the jet are lit in every cell.
- **Left out for now:**
  - The explosion. `lib/topdown/explosion.tsx` was drawn for a video: at the size of a car its shock ring reaches about 370 world units from the center (about 8 car lengths, or 16 across) and its smoke drifts further, so as sprites it would need its own sheet, with the flash and ring left to the game.
  - Effects the video draws in code: light-bar glows, skid marks, tyre smoke, the jet's blast trail, sparks, beacons and clouds.
  - Steering front wheels, and the world itself (roads, buildings, the runway and the gate boom).
  - Larger jet frames for flight. The jet is scaled up to 2.15× at cruising height, so it softens there; use the next format up for the jet if that shows.

## Feedback

None yet.

## Assets and licenses

No external assets: everything is drawn in code. The rendered sprite sheets are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (credit `bzdrone`, link to this repository and the license, and indicate changes); the source code is [MIT](../../LICENSE).
