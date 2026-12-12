# Time to Spare sprite sheets

Sprite sheets of [Time to Spare](../../videos/2026-12-09-time-to-spare/)'s rally car, for use in games. Code-rendered from `lib/topdown/rally.tsx` following the [sprite-sheet guide](../../guides/sprite-sheets.md).

```sh
npm run still -- time-to-spare-sprites                  # both pages, all three sizes
npm run still -- time-to-spare-sprites sheet car40      # one sheet
```

## Brief

> Export a pre-rotated rally car sprite sheet from video-toolkit first, with a code-drawn track

## Pages and formats

Each page renders in three formats, named after the length of the rally car in pixels: `car32`, `car40` (1:1 world-to-pixel scale for 720×480), and `car48`.

| Page | Shows |
|---|---|
| `sheet` | The sprite sheet itself, on a transparent background: the file a game loads |
| `preview` | The same cells over Time to Spare's packed snow (`#d2e1ec`), with the cell grid drawn, for judging sizes |

## Layout

Every cell is square, with the car's pivot at its centre. A game reads the sheet as a grid of 32 columns by 2 rows (`hframes = 32`, `vframes = 2`).

| Format | Sheet size | Cell | Car length |
|---|---|---|---|
| `car32` | 1536 × 96 | 48 | 32 px |
| `car40` | 1920 × 120 | 60 | 40 px |
| `car48` | 2304 × 144 | 72 | 48 px |

**Columns are headings.** Column *i* faces *i* × 11.25° clockwise from facing right (`+x`): column 0 faces right, 8 faces down, 16 left, 24 up. For a heading *h* in radians (clockwise, with 0 facing right), the column is `round(h / (2π / 32)) mod 32`.

**Rows are states:**

| Row | State | Notes |
|---|---|---|
| 0 | Rally car | Bonnet lamps lit, frost dusting `0.25`, includes drop shadow |
| 1 | Rally car braking | Same as row 0 with brake tail lights lit |

## Lighting

Drop shadows fall to the bottom right in every column (light from top-left via `RallyShadow`). Painted highlights on the car body rotate with the car, as in the video.

## Choices made

- **32 headings** instead of 16 so drifting and counter-steering around ice switchbacks read smoothly while keeping `car40` under 2048 px wide (`1920 × 120`) for handheld GPU texture limits.
- **Two rows (normal and braking)** so brake lights respond immediately to player input without extra runtime overlays.
- **Left out for now:** turned front-wheel steer frames and heavy mud/dirt variants.

## Feedback

None yet.

## Assets and licenses

No external assets: everything is drawn in code. The rendered sprite sheets are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (credit `bzdrone`, link to this repository and the license, and indicate changes); the source code is [MIT](../../LICENSE).
