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

There were no follow-up requests on the picture. Choices left to the agent: a tank as the player, buggies and tanks as enemies, five waves, the three item types, the roundabout and fountain at the centre, playing the level with a game simulation rather than animating it by hand, "Level 3" as the level shown, the 150 BPM chiptune-style score, and the three formats with their panel layouts.

## How it works

The level is a small deterministic game, not a hand-animated script. `sim.ts` runs it once when it loads:

- Enemies spawn on a schedule. They drive along a graph of the road centrelines towards the player, then stop in range and fire.
- The player is AI-driven. It goes for any item on the map, otherwise closes on the nearest enemy. Its turret aims ahead of moving targets.
- Every tick is recorded as a snapshot, along with a log of shots, hits, kills and items. Frames are drawn from the snapshots, blending neighbouring ticks for motion blur, and the soundtrack is built from the same log.
- The level ends when the last enemy dies (frame 876), and the video runs five seconds more. If the run stops working (for example, enemies survive), `sim.ts` throws an error rather than rendering a broken video.

To change the action, edit `WAVES`, the item schedule or `SPEC` in `sim.ts`. The picture, HUD and sound follow automatically, but the end time moves, so check that the clear still lands sensibly against the music.

## Files

| File | Role |
|---|---|
| `video.tsx` | Entry point: formats, length (from the simulation), frame, soundtrack |
| `timeline.ts` | Frame rate, tempo (150 BPM, 12 frames per beat), intro and outro lengths |
| `town.ts` | The map: road grid with a roundabout, the road graph and shortest paths, and the seeded blocks (buildings, parks, car parks, plaza) |
| `sim.ts` | The game: waves, items, AI, projectiles, scoring; snapshots and event log |
| `art/Town.tsx` | The town from above (serialized to SVG once and reused) and the fountain |
| `art/Units.tsx` | Player tank, enemy buggies and tanks, wrecks, projectiles |
| `art/Effects.tsx` | Explosions, scorch marks, sparks, items, score pop-ups, incoming-enemy warnings |
| `Hud.tsx` | Per-format layout, score and status panels, level intro, wave banners, level-clear tally |
| `Scene.tsx` | Composes one frame |
| `audio.ts` | Sound effects, the score and the mix |

## Shared code

Uses `lib/` for the renderer, animation helpers, seeded randomness, audio building blocks and instruments. This video added or promoted:

- `lib/text.tsx`, the font stack and shadowed label (promoted from the battle video)
- `lib/audio/sfx.ts`, the explosion sound (promoted from the battle video)
- `pulse()` in `lib/audio/dsp.ts`, a band-limited pulse wave for chiptune sounds
- the note in `lib/video.ts` about sampling counters on whole frames under motion blur

The road graph and game simulation are the next likely candidates for `lib/`, if another game video needs them.

## Assets and licenses

No external assets. All art is drawn in code and all sound and music is synthesized. The rendered video and its images are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the code is [MIT](../../LICENSE).
