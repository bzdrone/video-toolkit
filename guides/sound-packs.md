# Sound packs

How to turn a video's synthesized sound effects and soundtrack-derived cues into WAV clips that games can load: mono 44.1 kHz 16-bit PCM WAV files built directly from the toolkit's DSP code. The process follows the same model as [sprite sheets](sprite-sheets.md), worked out on the [Town sweep sound pack](../sounds/2026-12-08-town-sweep-sfx/).

The sounds are synthesized in code for a video first, usually an [inspiration previs](inspiration-previs.md). A sound pack reuses those generators; a gameplay loop or stinger can adapt the video's existing score. Record the adaptation in the pack README and keep unrelated standalone music outside this project.

## Where the sounds come from

From the video's own audio module, never copied and edited separately. A sound pack may not import from a video's folder, so the builders it needs live in `lib/`, as the [contributing guide](../CONTRIBUTING.md#sharing-code-between-videos) describes: the sound pack is that audio module's second user.

1. Move or export the sound builders the pack needs from a `lib/` module (for example `lib/town-sweep/audio.ts`). A game cue may arrange the video's existing material for looping or a stinger.
2. Leave the video's soundtrack arrangement, music mixdown, and per-event placement in its soundtrack function.
3. Prove the video didn't change. Before moving or exporting anything, render the video's soundtrack (`npm run audio -- <video>`) and record its SHA-256 hash; after, render it again and verify the hashes match bit-for-bit. Synthesis is deterministic, so they must match identically.

## The sound pack

A sound pack lives in `sounds/<date>-<slug>/`, with a `pack.ts` and a `README.md`:

- **Clips (`pack.ts`):** uses `defineSoundPack` from `lib/sound-pack.ts`. Each entry in `clips` gives:
  - `render`: calls the shared builder and returns a normalized mono `Buf` at `44100` Hz.
  - `gain`: default playback gain taken from the companion video's mixdown, so a game has a balanced starting level for each clip.
  - `loop` (optional): `true` if the clip is authored as a seamless loop (periods dividing the clip length, wrap-safe filtering); omit or `false` for one-shot effects.
  - `description`: short description of what triggers the sound.
- **Preview:** `npm run sfx` also renders `preview.wav` concatenating the selected clips with short silence gaps so a person can listen through the pack at once (`--no-preview` skips it).
- **Rendered WAVs aren't committed here,** just like rendered sprite sheets. They write to `renders/<pack>/` and are rebuilt from code.

## Checks

1. `npm run typecheck` and `npm run test:ignore`.
2. Verify `npm run audio -- <video>` produces the exact same SHA-256 hash as before the export refactor.
3. Run `npm run sfx -- <pack>` and inspect the printed report:
   - Peak amplitude `<= 0 dB` (no clipping) and non-silent (`peak > 0`).
   - Reasonable RMS loudness and consistent perceived balance in `preview.wav`.
   - For non-looping one-shots, tail level over the final 10 ms below `-30 dBFS` so clips end cleanly without clicks.
4. Listen to `preview.wav` (agents cannot hear audio, so a person reviews timing, tone, and seamlessness of any loop).

## Handing a pack to a game

The game keeps its own copy of the rendered WAVs, since the toolkit doesn't commit renders.

- Copy the needed `<clip>.wav` files into the game's audio asset directory.
- Next to them, record where they came from: the toolkit commit, sound pack folder, command (`npm run sfx -- <pack>`), format (`44.1 kHz, 16-bit mono PCM WAV`), per-file SHA-256 checksums, suggested gains, and license ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with attribution to `bzdrone` and a link to this repository and the license).
- When an effect changes, re-render, copy again, and update the checksums.

## The sound pack's README

- **Brief:** what video or game the pack serves.
- **Format:** sample rate, bit depth, channels, container (`44.1 kHz, 16-bit mono PCM WAV`).
- **Clips table:** filename, role (`shot` or `loop`), duration, suggested gain, and description.
- **Verification:** companion video soundtrack SHA-256 match and any level/tail notes.
- **Choices made:** gains carried over, any variations split or deferred.
- **Assets and licenses:** synthesis provenance and the license of the exported WAVs ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) and source code ([MIT](../LICENSE)).
