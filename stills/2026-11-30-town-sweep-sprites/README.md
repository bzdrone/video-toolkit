# Town sweep sprite sheets

Sprite sheets of [Town sweep](../../videos/2026-11-22-town-sweep/)'s tanks, buggy and items, for use in games. The first sprite sheets made with the [sprite-sheet guide](../../guides/sprite-sheets.md), and its worked example. Code-rendered: drawn from the same code as the video's units (`lib/topdown/`).

```sh
npm run still -- town-sweep-sprites                  # both pages, all three sizes
npm run still -- town-sweep-sprites sheet tank48     # one sheet
```

## Brief

> I want sprite sheets to be a documented process, I assume within the video toolkit project.

Follow-up: "Go ahead, write the guide and the Town sweep example. I assume you can do a green screen like background and then extract if needed." No green screen was needed: the renderer leaves the background transparent.

The sizes were chosen for a top-down game drawn at 720×480.

## Pages

Each page renders in three formats, one per size being compared: `tank32`, `tank48` and `tank64`, named after the length of the tank hull in pixels.

| Page | Shows |
|---|---|
| `sheet` | The sprite sheet itself, on a transparent background: the file a game loads |
| `preview` | The same cells over Town sweep's asphalt, with the cell grid drawn, for judging sizes |

## Layout

Every cell is square, with the sprite's pivot at its centre. A game can read the sheet as a grid of 16 columns by 7 rows (in Godot terms, `hframes = 16`, `vframes = 7`).

| Format | Sheet size | Cell | Tank hull length |
|---|---|---|---|
| `tank32` | 800 × 350 | 50 | 32 px |
| `tank48` | 1184 × 518 | 74 | 48 px |
| `tank64` | 1568 × 686 | 98 | 64 px |

**Columns are headings.** Column *i* faces *i* × 22.5° clockwise from facing right: column 0 faces right, 4 faces down, 8 left, 12 up. For a heading *h* in radians (clockwise, with 0 facing right), the column is `round(h / (2π / 16)) mod 16`.

**Rows are parts:**

| Row | Part | Notes |
|---|---|---|
| 0 | Player tank hull | Includes its drop shadow |
| 1 | Player tank turret | Pivot is the hull's centre: draw it at the hull's position, at the turret's own heading |
| 2 | Enemy tank hull | Includes its drop shadow |
| 3 | Enemy tank turret | As row 1 |
| 4 | Buggy body | Includes its drop shadow |
| 5 | Buggy gun | As row 1 |
| 6 | Items | Columns 0–3 only: rapid fire, triple shot, bonus star, repair. Upright, with their shadow; no headings |

**Lighting:** hull shadows fall to the bottom right in every column, as the light in Town sweep comes from the top left. The highlights painted on the hulls and turrets turn with them, as they do in the video.

## Choices made

- **16 headings,** a common count for top-down vehicles: smooth enough for steering, small sheets.
- **Three sizes** to compare at the game's own pixel density. At 32 pixels the tank reads but its treads blur and the buggy's gun is a stub; 48 and 64 keep the detail.
- **One sheet for all parts,** rows by part, so a game loads one texture. Turrets and guns are separate rows so they can turn on their own.
- **Not included yet:** recoil and muzzle-flash frames, hit flashes, wrecks, bullets and explosions. Town sweep draws these as effects; a game that wants them as sprites needs more rows.

## Feedback

- Chose `tank48` (74 × 74 cells, 48 px tank hull) for 720×480 top-down play; `tank32` blurred the treads and shrank the buggy's gun to a stub.
- Later added the `repair` icon in row 6, column 3 (`0732161`).

## Assets and licenses

No external assets: everything is drawn in code. The rendered sprite sheets are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (credit `bzdrone`, link to this repository and the license, and indicate changes); the source code is [MIT](../../LICENSE).
