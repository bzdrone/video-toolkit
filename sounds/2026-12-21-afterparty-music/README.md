# Afterparty music

> Let's move on to creating the sprite, SFX and music packs for Afterparty.

Mono 44,100 Hz, signed 16-bit PCM WAV. Suggested gains are **linear**, not dB. Each clip is normalized to 0.89 peak. The gains restore the original relative levels before mastering, at half amplitude to leave mixing room. The audition file `preview.wav` plays the table in order with 350 ms gaps; it is not itself a cue.

| File | Role | Seconds | Gain | Use |
|---|---|---:|---:|---|
| spotlight.wav | loop | 8.00 | 0.70 | Full hook with high delayed keys |
| rally.wav | loop | 8.00 | 0.70 | Same four-bar groove without the hook |
| tie.wav | shot | 1.66 | 0.30 | Three descending notes |
| win.wav | shot | 2.03 | 0.45 | Four-note ascending flourish |
| encore.wav | shot | 1.64 | 0.24 | Title-card response |
| score.wav | shot | 30.50 | 0.74 | Short cut’s instrumental bed, including releases |

## Timing and adaptation

Both loops are **120 BPM, 4/4, four bars**. Loop the whole file: start frame 0, end exclusive 352800. No embedded loop tags required. Keep the same transport position when switching, preferably on a bar line (88200 samples) with a short complementary crossfade. Do not stack both grooves. The normalized files have independent gains.

The loops use the original chord progression, drums and syncopated bass. They repeat the progression instead of resolving the final bar, with delayed notes and releases folded over the downbeat, not a silence gap or a shortened beat. The three melodic cues are isolated from the impact drum and transition sounds. The backing track is a single play-through of the original arrangement without gameplay cues, with half a second of release room. No independent new score.

## Build and verify

Run `npm run sfx -- afterparty-music` from the repository root. Output: `renders/2026-12-21-afterparty-music/`. Source: `sounds/2026-12-21-afterparty-music/pack.ts` and `lib/boy-band/{clips,sound}.ts`. The decoded loops were exactly 352800 samples. The wrap steps were 15 and 20 PCM counts respectively. The one-shots ended below −30 dBFS over the last 10 ms. Listen to each loop repeating, not just the audition reel, to judge the join.

The exports use the same generators as both cuts of the Afterparty previs. Both full soundtrack WAVs were byte-identical before and after extraction. For reference, SHA-256 in short / extended order:

- `2ffc60e5301f373f87b91b7882fb87de1d106d0ad141a247c879c694dda547a7`
- `2b273f6e73b3e7cf13bad3fa4f49c9a1b3a89febb0d4c82f003a1125d5dbb6bb`

## Rights

Original code-drawn or synthesized media by **bzdrone**, [Video Toolkit](https://github.com/bzdrone/video-toolkit), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit the creator, link the source and license, and indicate changes. Source code: [MIT](https://github.com/bzdrone/video-toolkit/blob/main/LICENSE). No external samples, artwork or font files.
