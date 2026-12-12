# Town sweep sound effects

Synthesized arcade sound effects exported directly from `lib/town-sweep/audio.ts`, matching the sound of the [Town sweep](../../videos/2026-11-22-town-sweep/) previs.

## Format

- **Sample rate:** `44100 Hz`
- **Format:** `16-bit signed PCM WAV`, `mono`
- **Render command:** `npm run sfx -- town-sweep-sfx` (writes to `renders/2026-12-08-town-sweep-sfx/`, plus `preview.wav`)

## Clips

| Clip | Kind | Length | Suggested gain | Description |
|---|---|---:|---:|---|
| `player-shot.wav` | shot | 0.30 s | 0.30 | Player cannon firing: bright zap over a short thump |
| `enemy-shot.wav` | shot | 0.45 s | 0.40 | Enemy shell firing: lower, rounder pop |
| `armour-hit.wav` | shot | 0.35 s | 0.25 | Round hitting enemy armour: metallic ping |
| `shield-hit.wav` | shot | 0.40 s | 0.45 | Player taking a hit: falling electric zap |
| `item-get.wav` | shot | 0.70 s | 0.55 | Collecting an item or powerup: quick rising arpeggio |
| `item-spawn.wav` | shot | 0.60 s | 0.30 | Item appearing: shimmering upward glide |
| `warning.wav` | shot | 0.50 s | 0.35 | Incoming wave warning: two short two-tone beeps |
| `boom.wav` | shot | 1.80 s | 0.70 | Light vehicle explosion (buggy) |
| `big-boom.wav` | shot | 2.40 s | 0.85 | Heavy vehicle explosion with raining debris (tank) |
| `engine-loop.wav` | loop | 1.00 s | 0.22 | Seamless 1 s tank engine rumble (0.10–0.22 gain, 0.85–1.20× rate in the previs) |

## Verification

- `npm run audio -- town-sweep` produced identical `out/2026-11-22-town-sweep/soundtrack.wav` SHA-256 (`5E04A5A4ED5D7E0675BAA3289DE6310FB0D9277518FE897C6D6C6AA5C438B495`) before and after exporting the SFX functions from `lib/town-sweep/audio.ts`.

## Choices made

- Suggested gains carry straight over from `lib/town-sweep/audio.ts` (`soundtrack()`).
- `boom` and `big-boom` keep the exact fixed seeds (`410` and `420`) and scales (`1.8, 0.8` and `2.4, 1.15`) from the previs mixdown.
- `engine-loop.wav` is exported alongside the one-shots for completeness; looping playback and pitch modulation are straightforward to wire when a game adds engine audio.

## Assets and licenses

No external samples or generative audio models: all sound effects are synthesized in code. The exported WAV clips are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (credit `bzdrone`, link to this repository and the license, and indicate changes); the source code is [MIT](../../LICENSE).
