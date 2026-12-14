# Wheels Up music

## Brief

Export the score and playable cues from the [Wheels Up previs](https://github.com/bzdrone/video-toolkit/tree/main/videos/2026-12-02-wheels-up). Both the 2D and 3D versions use `lib/wheels-up/audio.ts`.

## Format

Run `npm run sfx -- wheels-up-music` to write 44.1 kHz, 16-bit mono PCM WAVs to `renders/2026-12-13-wheels-up-music/`. Play `preview.wav` to hear the table in order at the suggested relative gains, with 350 ms gaps. The individual files are peak normalized. Apply the gain once on playback.

## Clips

| Filename | Kind | Seconds | Gain | Use |
|---|---|---:|---:|---|
| `title.wav` | shot | 4.80 | 0.55 | Opening brass call, snare roll and riser. |
| `chase.wav` | loop | 16.00 | 0.55 | Driving bass and brass on the city streets. |
| `base.wav` | loop | 16.00 | 0.55 | Sixteenth-note hats and tense pads from the gate to takeoff. |
| `flight.wav` | loop | 16.00 | 0.40 | Half-time G-major lift with four bars of melody and four of breathing room. |
| `escaped.wav` | shot | 8.40 | 0.55 | C to D to G with the full end-card release. |
| `caught.wav` | shot | 1.80 | 0.55 | Descending brass and toms for a retry. |
| `score.wav` | shot | 50.50 | 0.55 | Complete video score with the last chord allowed to decay. |

## Choices

The loops share a 120 BPM grid in 4/4. Each lasts eight bars, with the final note releases mixed into the first bar. Switch on a two-second bar boundary or crossfade on a beat (0.5 s). The chase and base arrangements save the drum fill for the last bar. Flight opens with the video's octave brass melody and repeats the backing alone for the second four bars.

The title and escape cues use the opening and end-card parts. The retry cue brings the gate brass down to the chase bass with two tom hits. The score plays the original arrangement without effects and gives the last chord half a second beyond picture cut. Fade the title into the chase at 4 s to line up the first downbeat.

Most cues retain the video's 0.55 music gain. The flight loop uses 0.40 to compensate for its more sustained level after normalization.

## Verification

Both companion soundtracks matched their pre-export SHA-256 byte for byte after the refactor.

`3e7185c124dd0e29c4448a66ed158931980e4b5d525a6c9c223c7fbe9bd4e49c`

All 7 clips peak at about −1 dBFS. The final 10 ms of every one-shot peak below −30 dBFS. For each loop, the sample step across the join is smaller than the largest internal step. Listen for tone, balance and repeated joins before settling playback levels.

## Assets and licenses

Synthesized in code with deterministic oscillators, filters and seeded noise. No external recordings or generative audio models. WAVs are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit bzdrone, link [video-toolkit](https://github.com/bzdrone/video-toolkit) and the license, and indicate changes. Source code is [MIT](https://github.com/bzdrone/video-toolkit/blob/main/LICENSE).
