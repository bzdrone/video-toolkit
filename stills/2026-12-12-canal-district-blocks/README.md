# Canal District city block sprite sheet

Sprite sheet of eight European Canal City blocks in [Town sweep: World Tour](../../videos/2026-12-12-town-sweep-tour/)'s Level 4 style (gable rowhouses, inner courtyards, canal quays with moored barges, arched stone bridge, café terrace, and market square monument), following the [sprite-sheet guide](../../guides/sprite-sheets.md). Code-rendered directly from `lib/topdown/town.tsx` and `lib/topdown/canal-town.tsx`.

```sh
npm run still -- canal-district-blocks
npm run still -- canal-district-blocks sheet block88
```

## Brief

> Let's create sprite sheets for the new towns.

## Pages and formats

| Page | Shows |
|---|---|
| `sheet` | The sprite sheet on a transparent background, for games |
| `preview` | The same cells over Canal District's cobblestone (`#8a8379`), with the cell grid drawn |

| Format | Sheet size | Cell | Block footprint |
|---|---|---|---|
| `block88` | 480 × 240 | 120 × 120 | 88 × 72 px |

## Layout

4 columns × 2 rows (`hframes = 4`, `vframes = 2`), with each block's 88 × 72 footprint centred on the cell's centre `(60, 60)` and transparent margin around it so cast shadows never clip. Matches [town-sweep-blocks](../2026-12-08-town-sweep-blocks/README.md) so a game can swap block sheets directly.

| Frame | Row, Col | Variant |
|---|---|---|
| 0 | 0, 0 | Terracotta & brick gable rowhouses with courtyard tree |
| 1 | 0, 1 | Slate-blue & ochre merchant rowhouses with courtyard tree |
| 2 | 0, 2 | Crimson gable hall & ochre/slate townhouses |
| 3 | 0, 3 | East canal quay with moored red barge & rowhouses |
| 4 | 1, 0 | West canal quay with moored navy barge & rowhouses |
| 5 | 1, 1 | Arched stone canal bridge over turquoise water |
| 6 | 1, 2 | Cobbled café terrace with striped umbrellas & corner hall |
| 7 | 1, 3 | Market square monument with compass rose & four café umbrellas |

## Lighting

Light comes from the top left (`SUN = {0.55, 0.75}`), matching the unit sprite sheet and the 2D previs, so roof, tree, umbrella, and bridge shadows fall to the bottom right.

## Choices made

- **Same `block88` grid as `town-sweep-blocks`:** `480 × 240` (`120 × 120` cells, `88 × 72` footprint), so the two sheets are interchangeable: anything sized for one block fits the other.
- **Canal and bridge tiles included:** frames 3–5 provide waterside quays and a bridge tile alongside rowhouse and plaza blocks.

## Feedback

None yet.

## Assets and licenses

No external assets: everything is drawn in code. The rendered sprite sheets are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (credit `bzdrone`, link to this repository and the license, and indicate changes); the source code is [MIT](../../LICENSE).
