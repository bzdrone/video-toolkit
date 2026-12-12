# Town sweep city block sprite sheet

Sprite sheet of eight city blocks in [Town sweep](../../videos/2026-11-22-town-sweep/)'s style (sidewalk, kerb, roofs with cast shadows, parking lot, and park), following the [sprite-sheet guide](../../guides/sprite-sheets.md). Code-rendered directly from the shared art in `lib/topdown/town.tsx`.

```sh
npm run still -- town-sweep-blocks
npm run still -- town-sweep-blocks sheet block88
```

## Brief

> Match Town sweep's 2D previs buildings using the same code-rendered sprite-sheet process.

## Pages and formats

| Page | Shows |
|---|---|
| `sheet` | The sprite sheet on a transparent background, for games |
| `preview` | The same cells over Town sweep's asphalt (`#474b53`), with the cell grid drawn |

| Format | Sheet size | Cell | Block footprint |
|---|---|---|---|
| `block88` | 480 × 240 | 120 × 120 | 88 × 72 px |

## Layout

4 columns × 2 rows (`hframes = 4`, `vframes = 2`), with each block's 88 × 72 footprint centred on the cell's centre `(60, 60)` and transparent margin around it so shadows never clip.

| Frame | Row, Col | Variant |
|---|---|---|
| 0 | 0, 0 | Terracotta hip-roof hall |
| 1 | 0, 1 | Commercial flat-roof pair (with AC units and skylight) |
| 2 | 0, 2 | Twin ochre gable houses |
| 3 | 0, 3 | Parking lot with painted bays and parked cars |
| 4 | 1, 0 | Town park with footpath and trees |
| 5 | 1, 1 | Slate flat-roof shop, orange gable building, and courtyard tree |
| 6 | 1, 2 | Crimson gable building and olive flat-roof shop |
| 7 | 1, 3 | Steel-blue flat-roof depot and tan gable annex |

## Lighting

Light comes from the top left (`SUN = {0.55, 0.75}`), matching the unit sprite sheet and the 2D previs, so roof and tree shadows fall to the bottom right.

## Choices made

- **Whole-block tiles** (88 × 72 footprint inside a 120 × 120 cell) rather than individual building pieces, so a game can place one sprite on each city-block collider and get the sidewalk, yard, buildings, and cast shadows in one draw.
- **Native world proportions:** each block is drawn in `lib/topdown/town.tsx`'s world units (`144 × 117.8`) and scaled by `88 / 144`, keeping sidewalks, AC units, cars, and trees proportional to the previs.

## Feedback

None yet.

## Assets and licenses

No external assets: everything is drawn in code. The rendered sprite sheets are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (credit `bzdrone`, link to this repository and the license, and indicate changes); the source code is [MIT](../../LICENSE).
