# Town sweep music

Town Sweep's synth score loop and victory fanfare exported directly from `lib/town-sweep/audio.ts`, matching the [Town sweep](../../videos/2026-11-22-town-sweep/) previs.

## Format

- **Sample rate:** `44100 Hz`
- **Format:** `16-bit signed PCM WAV`, `mono`
- **Render command:** `npm run sfx -- town-sweep-music` (writes to `renders/2026-12-08-town-sweep-music/`, plus `preview.wav`)

## Clips

| Clip | Kind | Length | Suggested gain | Description |
|---|---|---:|---:|---|
| `town-sweep-loop.wav` | loop | 25.60 s | 0.35 | Seamless 16-bar 150 BPM Em-C-G-D groove (8 bars main + 8 bars high-energy) |
| `town-sweep-win.wav` | shot | 5.20 s | 0.55 | G-major victory fanfare with sparkle tail |

## Verification

- `npm run audio -- town-sweep` produced identical `out/2026-11-22-town-sweep/soundtrack.wav` SHA-256 (`5E04A5A4ED5D7E0675BAA3289DE6310FB0D9277518FE897C6D6C6AA5C438B495`) before and after adding `musicLoop()` and `winFanfare()` to `lib/town-sweep/audio.ts`.

## Choices made

- `musicLoop()` tiles 16 bars twice (`51.20 s`), applies `reverb()`, and slices out the second 16-bar half so reverb and note tails carry seamlessly across the bar-15 → bar-0 loop seam.
- The previs intro bars (`0..1`) were omitted from the gameplay loop so looping back to beat 0 stays locked to the main beat; the G-major fanfare (`winFanfare()`) stays a separate `5.20 s` one-shot cue triggered on clearing the level.
- Default `gain` (`0.35` for the loop, `0.55` for the fanfare) is balanced below the `0.30..0.85` SFX range so shots and explosions cut cleanly above the music.

## Assets and licenses

No external samples or generative audio models: all cues are synthesized in code. The exported WAV clips are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (credit `bzdrone`, link to this repository and the license, and indicate changes); the source code is [MIT](../../LICENSE).
