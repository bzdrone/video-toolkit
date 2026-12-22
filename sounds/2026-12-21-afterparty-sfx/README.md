# Afterparty effects

> Let's move on to creating the sprite, SFX and music packs for Afterparty.

Mono 44,100 Hz, signed 16-bit PCM WAV. Suggested gains are **linear**, not dB. Each clip is normalized to 0.89 peak. The gains restore the original relative levels before mastering, at half amplitude to leave mixing room. The audition file `preview.wav` plays the table in order with 350 ms gaps; it is not itself a cue.

| File | Role | Seconds | Gain | Use |
|---|---|---:|---:|---|
| select.wav | shot | 0.52 | 0.15 | Two bright notes on confirmation |
| pop-a.wav | shot | 0.24 | 0.52 | Foam pop and hat |
| pop-b.wav | shot | 0.24 | 0.54 | Alternate hat seed on the same pitch sweep |
| miss.wav | shot | 0.60 | 0.18 | Low hollow drum |
| impact.wav | shot | 0.60 | 0.28 | Higher contact hit, no score melody |
| rise.wav | shot | 0.48 | 0.09 | Start 480 ms before a transition |
| crash.wav | shot | 2.20 | 0.06 | Cymbal at the transition |

Alternate the two pops rather than layering them. Play impact at the contact point, not at launch. For a scoring hit, start the separate tie or win music cue with impact. The menu click comes from the extended arrangement. These are single events, not loops.

## Build and verify

Run `npm run sfx -- afterparty-sfx` from the repository root. Output: `renders/2026-12-21-afterparty-sfx/`. Source: `sounds/2026-12-21-afterparty-sfx/pack.ts` and `lib/boy-band/{clips,sound}.ts`. Percussion uses the original placement times as noise seeds without exporting the preceding silence. Short tail fades prevent hard cuts. All seven decoded cues were non-silent, unclipped and below −56 dBFS in their final 10 ms. Listen to the preview for balance.

The exports use the same generators as both cuts of the Afterparty previs. Both full soundtrack WAVs were byte-identical before and after extraction. For reference, SHA-256 in short / extended order:

- `2ffc60e5301f373f87b91b7882fb87de1d106d0ad141a247c879c694dda547a7`
- `2b273f6e73b3e7cf13bad3fa4f49c9a1b3a89febb0d4c82f003a1125d5dbb6bb`

## Rights

Original code-drawn or synthesized media by **bzdrone**, [Video Toolkit](https://github.com/bzdrone/video-toolkit), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit the creator, link the source and license, and indicate changes. Source code: [MIT](https://github.com/bzdrone/video-toolkit/blob/main/LICENSE). No external samples, artwork or font files.
