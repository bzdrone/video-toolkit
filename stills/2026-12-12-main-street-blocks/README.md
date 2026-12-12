# Main Street USA city block sprite sheet

Sprite sheet of eight Main Street USA blocks in [Town sweep: World Tour](../../videos/2026-12-12-town-sweep-tour/)'s Level 5 style (baseball diamond, brick schoolhouse with yellow buses, water tower & firehouse, retro diner, red-brick Main Street storefronts with striped awnings, suburban homes with turquoise pools, and the Courthouse Town Square gazebo), following the [sprite-sheet guide](../../guides/sprite-sheets.md). Code-rendered directly from `lib/topdown/town.tsx` and `lib/topdown/main-street.tsx`.

```sh
npm run still -- main-street-blocks
npm run still -- main-street-blocks sheet block88
```

## Brief

> Let's create sprite sheets for the new towns.

## Pages and formats

| Page | Shows |
|---|---|
| `sheet` | The sprite sheet on a transparent background, for games |
| `preview` | The same cells over Main Street USA's asphalt (`#454952`), with the cell grid drawn |

| Format | Sheet size | Cell | Block footprint |
|---|---|---|---|
| `block88` | 480 × 240 | 120 × 120 | 88 × 72 px |

## Layout

4 columns × 2 rows (`hframes = 4`, `vframes = 2`), with each block's 88 × 72 footprint centred on the cell's centre `(60, 60)` and transparent margin around it so cast shadows never clip. Matches [town-sweep-blocks](../2026-12-08-town-sweep-blocks/README.md) so a game can swap block sheets directly.

| Frame | Row, Col | Variant |
|---|---|---|
| 0 | 0, 0 | Little League baseball diamond with dugouts |
| 1 | 0, 1 | Red-brick schoolhouse, basketball court & two yellow school buses |
| 2 | 0, 2 | White municipal water tower & red-brick firehouse with fire engine |
| 3 | 0, 3 | Retro teal diner, checkered patio & angled drive-in parking |
| 4 | 1, 0 | Main Street storefronts (east-facing, striped awnings) |
| 5 | 1, 1 | Main Street storefronts (west-facing, striped awnings) |
| 6 | 1, 2 | Suburban houses, white picket fences & turquoise swimming pools |
| 7 | 1, 3 | Courthouse Town Square with X-paths, white octagonal gazebo & oak trees |

## Lighting

Light comes from the top left (`SUN = {0.55, 0.75}`), matching the unit sprite sheet and the 2D previs, so roof, tree, awning, gazebo, and water-tower shadows fall to the bottom right.

## Choices made

- **Same `block88` grid as `town-sweep-blocks`:** `480 × 240` (`120 × 120` cells, `88 × 72` footprint), so the two sheets are interchangeable: anything sized for one block fits the other.
- **Iconic Americana landmarks in one sheet:** all four corner landmarks plus Main Street storefronts, suburban pools, and the Courthouse Town Square fit cleanly in one 8-variant texture.

## Feedback

None yet.

## Assets and licenses

No external assets: everything is drawn in code. The rendered sprite sheets are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (credit `bzdrone`, link to this repository and the license, and indicate changes); the source code is [MIT](../../LICENSE).
