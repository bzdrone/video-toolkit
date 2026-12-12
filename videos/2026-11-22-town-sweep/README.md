# Town sweep (2026-11-22)

A 34-second top-down arcade level with a fixed camera. The player's tank starts at the bottom of a town laid out on a grid of roads. Five waves of enemy buggies and tanks drive in from the left, right and top. The player wins by destroying all 16, and scores extra by grabbing items that appear on the roads near the middle of town. Formats: `square` (1080x1080, compact HUD over the map), `wide` (1920x1080, panels left and right) and `vertical` (1080x1920, panels above and below).

![Frames from the town sweep video](preview.jpg)

```sh
npm run render -- town-sweep
npm run frame -- town-sweep 330,900 wide
```

## Brief

Made with an AI coding agent, as a second video to test sharing code through the toolkit. The original brief (lightly edited for typos):

> A top-down game with a camera that doesn't move. The player starts each level at the bottom. Enemies come in from the left, right and top. The level looks like a town with a grid of roads. You win by killing every enemy, and you score more by grabbing special items that spawn at random spots near the middle of town.

There were no follow-up requests on the picture. Later the person noted the inspiration: the Apple II game Crossfire. Choices left to the agent: a tank as the player, buggies and tanks as enemies, five waves, the three item types, the roundabout and fountain at the centre, playing the level with a game simulation rather than animating it by hand, "Level 3" as the level shown, the 150 BPM chiptune-style score, and the three formats with their panel layouts.

## Inspiration

The brief is drawn from **Crossfire**, a multidirectional shooter written by Jay Sullivan for the Apple II and published by On-Line Systems (later Sierra On-Line) in 1981, with later ports to the Atari 8-bit, VIC-20, Commodore 64 and IBM PC and PCjr. Its key points match the brief: the player moves along streets in an evenly spaced grid of city blocks; enemies come out of openings along the left, right and top of the screen; bonus items appear from blocks near the middle of the playfield; and the player clears a level by destroying every enemy.

Kept from Crossfire: the fixed top-down view of a street grid, enemies coming in from three sides, bonus items near the centre, and clearing a level by destroying every enemy.

Left behind: the title, the spaceship and alien enemies, the four-way shooting along the streets, limited ammunition with refills, extra lives, the scoring values and the original's look and sound. Town sweep's tank, buggies, roundabout and fountain, waves, items, HUD and music are its own.

Facts checked 2026-11-23 against [Wikipedia: Crossfire (1981 video game)](https://en.wikipedia.org/wiki/Crossfire_(1981_video_game)) (its gameplay section has no citations), [The Data Driven Gamer: Game 99, Crossfire](https://datadrivengamer.blogspot.com/2019/10/game-99-crossfire.html) and [Retro365: Crossfire, Jay Sullivan & Dick Sunderland](https://retro365.blog/2021/11/06/bits-from-my-personal-collection-crossfire-jay-sullivan-dick-sunderland/). The sources agree on the author, publisher, 1981 and the grid of streets; only Wikipedia names the three sides enemies come from (the others say the toughest come from the top, or that they attack from all sides). They disagree on which ports came out in 1981.

## How it works

The level is a small deterministic game, not a hand-animated script. `lib/town-sweep/sim.ts` runs it once when it loads:

- Enemies spawn on a schedule. They drive along a graph of the road centrelines towards the player, then stop in range and fire.
- The player is AI-driven. It goes for any item on the map, otherwise closes on the nearest enemy. Its turret aims ahead of moving targets.
- Every tick is recorded as a snapshot, along with a log of shots, hits, kills and items. Frames are drawn from the snapshots, blending neighbouring ticks for motion blur, and the soundtrack is built from the same log.
- The level ends when the last enemy dies (frame 876), and the video runs five seconds more. If the run stops working (for example, enemies survive), `sim.ts` throws an error rather than rendering a broken video.

The game, its HUD and its soundtrack live in `lib/town-sweep/` because [Town sweep 3D](../2026-11-23-town-sweep-3d/) replays the same level. To change the action, edit `WAVES`, the item schedule or `SPEC` in `lib/town-sweep/sim.ts`. The picture, HUD and sound of both videos follow automatically, but the end time moves, so check that the clear still lands sensibly against the music, and re-render both.

## Files

| File | Role |
|---|---|
| `video.tsx` | Entry point: formats, length (from the simulation), frame, soundtrack |
| `art/Town.tsx` | The town from above (serialized to SVG once and reused) and the fountain; its buildings, trees and parked cars come from `lib/topdown/town.tsx` |
| `Scene.tsx` | Composes one frame |

Shared with Town sweep 3D, in `lib/town-sweep/`:

| File | Role |
|---|---|
| `timeline.ts` | Frame rate, tempo (150 BPM, 12 frames per beat), intro and outro lengths |
| `town.ts` | The map: road grid with a roundabout, the road graph and shortest paths, and the seeded blocks (buildings, parks, car parks, plaza) |
| `sim.ts` | The game: waves, items, AI, projectiles, scoring; snapshots and event log; item colours and names; reusable `simulateLevel()` |
| `Units.tsx` | Player tank, enemy buggies and tanks, wrecks and projectiles (promoted when Town sweep: World Tour needed them) |
| `Effects.tsx` | Explosions, scorch marks, sparks, items, score pop-ups and incoming warnings (promoted alongside `Units.tsx`) |
| `Hud.tsx` | Per-format layout, score and status panels, level intro, wave banners, level-clear tally |
| `audio.ts` | Sound effects, the score and the mix |

## Shared code

Uses `lib/` for the renderer, animation helpers, seeded randomness, audio building blocks and instruments. This video added or promoted:

- `lib/text.tsx`, the font stack and shadowed label (promoted from the battle video)
- `lib/audio/sfx.ts`, the explosion sound (promoted from the battle video)
- `pulse()` in `lib/audio/dsp.ts`, a band-limited pulse wave for chiptune sounds
- the note in `lib/video.ts` about sampling counters on whole frames under motion blur

Its buildings, trees, parked cars, ground and road colours and roof and car palettes moved to `lib/topdown/town.tsx` when [Wheels Up](../2026-12-02-wheels-up/) needed them; key frames were hashed before and after and are byte-identical.

The game itself (timeline, town, simulation, HUD and soundtrack) is shared with Town sweep 3D in `lib/town-sweep/`.

## Assets and licenses

No external assets. All art is drawn in code and all sound and music is synthesized. The rendered video and its images are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the code is [MIT](../../LICENSE).
