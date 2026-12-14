# Wheels Up effects

## Brief

Export reusable vehicle, pursuit, boarding and interface sounds from the [Wheels Up previs](https://github.com/bzdrone/video-toolkit/tree/main/videos/2026-12-02-wheels-up). Both the 2D and 3D versions use `lib/wheels-up/audio.ts`.

## Format

Run `npm run sfx -- wheels-up-sfx` to write 44.1 kHz, 16-bit mono PCM WAVs to `renders/2026-12-13-wheels-up-sfx/`. Play `preview.wav` to hear the table in order at the suggested relative gains, with 350 ms gaps. The individual files are peak normalized. Apply the gain once on playback.

## Clips

| Filename | Kind | Seconds | Gain | Use |
|---|---|---:|---:|---|
| `engine-idle.wav` | loop | 2.00 | 0.09 | Low growl while stopped. |
| `engine-drive.wav` | loop | 2.00 | 0.13 | Mid-gear growl for driving. |
| `engine-rev.wav` | loop | 2.00 | 0.16 | Top of a gear before shifting. |
| `police-siren.wav` | loop | 2.40 | 0.07 | One full rise and fall of the cruiser wail. |
| `skid.wav` | shot | 0.80 | 0.22 | Tyres sliding through a turn. |
| `gate-crash.wav` | shot | 1.60 | 0.80 | Barrier impact, splinters and metal ring. |
| `base-alarm.wav` | loop | 1.00 | 0.06 | Rising alarm with a short quiet gap. |
| `mp-siren.wav` | loop | 3.60 | 0.05 | Five high-low cycles for the jeep. |
| `door.wav` | shot | 0.20 | 0.44 | Car door closing. |
| `step-a.wav` | shot | 0.08 | 0.35 | First footfall on concrete. |
| `step-b.wav` | shot | 0.08 | 0.35 | Alternate footfall on concrete. |
| `canopy.wav` | shot | 1.00 | 0.70 | Canopy motor and latch. |
| `spool.wav` | shot | 2.10 | 0.28 | Turbine start before taxi. |
| `taxi.wav` | loop | 3.00 | 0.18 | Steady turbine and ground rumble. |
| `ignition.wav` | shot | 1.20 | 0.65 | Low boom as the afterburner lights. |
| `burner.wav` | loop | 4.00 | 0.34 | Full-power runway roar. |
| `blast.wav` | shot | 4.50 | 0.57 | In-game explosion with debris. |
| `cruise.wav` | loop | 6.00 | 0.23 | Wind and distant turbine at altitude. |
| `boost.wav` | loop | 6.00 | 0.29 | Airborne full power with wind. |
| `wipe.wav` | shot | 0.80 | 0.50 | Transition into the chase or route map. |
| `route-tick.wav` | shot | 0.05 | 0.12 | Short tick as the route is traced. |
| `chime.wav` | shot | 2.50 | 0.35 | Three-tone destination reveal. |

## Choices

The engine loops hold the video's motor at 38, 60 and 84 Hz. Blend neighboring speeds as the revs rise. The two footfalls use consecutive seeds from the on-foot sequence. The canopy includes the motor and latch. Start the spool at boarding, crossfade into taxi, then play ignition once over the runway roar. Blend toward cruise or boost during the climb. Each jet loop already contains the turbine, so use one steady state at a time.

The wail completes one sweep. Five high-low pairs return the jeep oscillator to its starting phase. Continuous sounds use 80 ms of extra material folded over the start with a raised cosine. Fade loops in and out when starting or stopping playback.

The video mix provides the starting gains, including 0.80 for the gate and 0.35 for steps. Engine, alarm and jet gains account for normalization and the absence of camera attenuation. The two sirens can be attenuated further with distance.

## Verification

Both companion soundtracks matched their pre-export SHA-256 byte for byte after the refactor.

`3e7185c124dd0e29c4448a66ed158931980e4b5d525a6c9c223c7fbe9bd4e49c`

All 22 clips peak at about −1 dBFS. The final 10 ms of every one-shot peak below −30 dBFS. For each loop, the sample step across the join is smaller than the largest internal step. Listen for tone, balance and repeated joins before settling playback levels.

## Assets and licenses

Synthesized in code with deterministic oscillators, filters and seeded noise. No external recordings or generative audio models. WAVs are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit bzdrone, link [video-toolkit](https://github.com/bzdrone/video-toolkit) and the license, and indicate changes. Source code is [MIT](https://github.com/bzdrone/video-toolkit/blob/main/LICENSE).
