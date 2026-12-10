# Time to Spare

Status: **reviewed** (2026-12-09): watched, "the sound was fine".

Code-rendered. An inspiration previs: an original rally game abstracted from one the person played and loved, shown in 2D (see [the inspiration previs guide](../../guides/inspiration-previs.md)). 50 seconds, wide (1920x1080).

![Contact sheet](preview.jpg)

```sh
npm run render -- time-to-spare
npm run frame -- time-to-spare 350,620,840,1160 wide
npx tsx videos/2026-12-09-time-to-spare/summary.ts   # the script, with checks
```

## Inspiration

**Inspired by a late-1980s single-player arcade racing game whose name the person doesn't remember.** It is described here from memory, not from research, because the game hasn't been identified. It isn't *Turbo OutRun* or *Super Off Road*. Its core idea, abstracted: a race against the clock where every stage has a different surface, and the time you have left over buys the equipment for the next one.

- **Kept:** a top-down view with the camera following the car on a track bigger than the screen; one car against the clock rather than other racers; the surface changing from race to race (street, then dirt, then mud, then ice); and buying the right equipment between races with what you earned by finishing with time to spare. The person's clearest memory is that ice needed spiked tyres, so that is what the video is about.
- **Left behind and renamed:** whatever the original's title, car, stages, interface, art and music were. In their place: the *Time to Spare* title, a white rally car with blue and red stripes and the number 7, four tyre types priced in banked seconds, a service park between stages, and the Town sweep / Wheels Up top-down art style.
- **What this video is about:** the wrong tyres on ice. The car slides, spins into a snowbank and runs out of time; after CONTINUE? it goes back to the service park, buys spiked tyres, and the same corners on spikes go clean.

## Brief

> It was an arcade game I played in the late 80s. I don't remember the name. Single player. Mostly about trying to finish a race before the time ran out. The thing that made it interesting was that the track characteristics would change from race to race, and you had to purchase the right equipment for the upcoming race. Let's assume it was a general rally car but it started with normal street, next race was more dirt, next might be more mud, then one with ice. I think you could purchase better equipment if you finished the races with time to spare.

Settled before building:

- **View:** "Top down, but I think maybe the camera followed the car. The track did not fit on one screen, I don't think."
- **The thrill:** "The main point I remember was the ice needing spiked tires".
- **The plan** (agreed with "Yes, start building"): working title *Time to Spare*; the Town sweep / Wheels Up top-down art, shared through `lib/topdown/`; a following camera; wide only, about 50 seconds, no captions. A quick tarmac and gravel montage with fast shop cuts, then the ice run on the wrong tyres ending in TIME UP and CONTINUE?, the shop buying spiked tyres, the same ice on spikes past an in-game explosion, and an end card with the route and "Next: Stage 4 · Mud". The HUD has the countdown, the stage and surface, speed, a tyre badge with a grip meter, a minimap and the time bank. A synthesized score with surface-dependent tyre sounds, timer beeps and shop chimes.

## Choices left open by the brief

- **The shop sells tyres only:** STREET 0:04, GRAVEL 0:08, MUD 0:10 and SPIKED 0:16, priced in banked seconds. Each card shows its grip on all four surfaces, with the next stage's row picked out. The next-stage panel says "READY", "IT WILL DO" or "WRONG TIRES FOR THIS".
- **The time bank** starts at 0:05 and goes +14 (tarmac), −8 (gravel tyres), +6 (gravel), −16 (spiked tyres, leaving 0:01), +9 (ice), ending at 0:10.
- **The failed ice run is skipped ahead:** it picks up with 8 seconds left, so it runs out on screen. On gravel tyres the car slides wide at the first bend and brushes the snowbank, crawls out, then can't turn at the second and ploughs nose-first into the bank. The wheels spin, the clock runs out, TIME UP, and the arcade's CONTINUE? 9, 8, PRESS START goes back to the service park.
- **The spiked run** starts earlier on the same stage, so the two switchbacks are the same corners taken at speed (172 km/h at the top), with studded tracks behind. Past the checkpoint a fuel truck that slid off the road goes up as the car passes (the in-game explosion), and the stage finishes across a frozen lake with 9.6 s to spare.
- **Wipes** are a chequered flag that covers the screen and then uncovers the next scene.
- **End card:** a route map across village, woods, mountains with a lake and the mud marshes, with each stage's bonus and stage 4 lighting up as what's next.
- **Score:** 120 BPM in A minor (Am–F–C–G), with the band dropping out once the car is stuck. The service park is a half-time groove, and the lake run lifts to C major with a brass melody.

## What happens

| Time | Moment |
|---|---|
| 0–4 s | Title: the rally car crosses tarmac, gravel, mud and ice, leaving different tracks on each. |
| 4–7 s | Stage 1, tarmac, on street tyres: a fast bend into the village and over the line. +0:14 to the bank. |
| 8–10 s | Service park: gravel tyres for stage 2, bought for 0:08. |
| 10–13 s | Stage 2, gravel: an S-bend in a cloud of dust, over the line. +0:06. |
| 14–20 s | Stage 3, ice, still on gravel tyres, 8 seconds left, LOW GRIP. A slide wide at the first bend, a brush with the snowbank, a crawl back onto the road. |
| 20–22 s | No grip at the second bend: nose-first into the snowbank. The wheels spin, the clock runs down. TIME UP. |
| 22–24 s | CONTINUE? 9, 8, PRESS START: back to the service park. |
| 24–30 s | The service park again, WRONG TIRES FOR THIS. The cursor moves to SPIKED, 0:16 from the bank, and the tyre fills the screen while its 20 studs go in. FITTED. |
| 30–38 s | Stage 3 again, on spikes. The same two switchbacks, taken clean and fast. |
| 38 s | Past the checkpoint, the fuel truck in the snow goes up. |
| 38–42 s | Out across the frozen lake and over the line. +0:09. |
| 44–50 s | End card: the route traced through the first three stages, the time bank at 0:10, and *Next: Stage 4 · Mud*. |

## How it works

The game itself (stages, script, camera, HUD, shop, cards, sound and the scenery as data) is in [`lib/time-to-spare/`](../../lib/time-to-spare/), shared with [Time to Spare 3D](../2026-12-09-time-to-spare-3d/). This folder draws it from above.

- **Stages** (`stages.ts`) are routes with rounded corners (`lib/route.ts`), each on its own patch of a shared world: a village bend, a gravel S-bend in the woods, and two tight switchbacks on the ice that open onto a frozen lake.
- **Driving:** tarmac and gravel are keyed by distance to frames. The failed ice run is keyed too, with a lateral slide, yaw and a hold on the heading as the car ploughs into the bank. The spiked run is planned (`drive()` in `timeline.ts`). Corner speed comes from curvature and grip in g, and acceleration and braking passes run forward and back from the finish frame. The car drifts in proportion to the cornering force over its grip.
- **The clock and the bank** are functions of the frame. Each finish counts its bonus into the bank a second at a time, each purchase counts it out, and the sound uses the same ticks.
- **The camera** follows the car, leading along the road and pulling back with speed, closing in once the car is stuck, and widening to frame the truck as it goes up. A spring smooths it, run once over every frame. It shakes on the snowbank hits and the blast.
- **The world:** what stands where (patches, fields, houses, trees, pines, rocks, spectators, snowbanks, poles, the checkpoint) is placed with seeded draws in `world.ts`. `art/World.tsx` draws it in cells serialized to SVG once (`lib/topdown/cells.tsx`), so a frame only includes the cells in view.
- **Sound** comes from the same script. Engine pitch follows speed through the gears and screams as the wheels spin in the snow. Each surface has its own tyre noise: tarmac hum and squeal, gravel crunch, the hiss of sliding on ice, and stud chatter on spikes.
- **The renderer:** resvg 2.6 panics on a clip path inside another clip path, and drops faded groups inside a clip path. So the minimap and the shop's surface swatch are cut to shape in code, and the wipes cover the screen rather than splitting it.

`summary.ts` prints the moments, each stage's speeds, cornering force, slip and clock. It checks that cornering stays within each tyre's grip, that the car stays on the road except in the failed run, that the failed run sticks in the bank with time still on the clock, that the blast is near enough to the car to frame but not on it, that the bank can afford each purchase, and that the spiked run starts before the first switchback. Run it after changing the timeline.

## Files

| File | Role |
|---|---|
| `video.tsx` | Entry point |
| `summary.ts` | Prints the script with checks (see above) |
| `Scene.tsx` | Draws a stage clip from above: the world under the camera, tracks, spray, the car, the truck and its blast, and the HUD |
| `art/World.tsx` | The village, the gravel woods and the ice stage, in cells, from `lib/time-to-spare/world.ts` |
| `art/Effects.tsx` | Tyre tracks per surface, dust, snow and ice spray, snowbank hits, the car, the fuel truck and its blast |

In [`lib/time-to-spare/`](../../lib/time-to-spare/):

| File | Role |
|---|---|
| `stages.ts` | The three stages' routes, finish lines, the ice corners and the lake |
| `timeline.ts` | The script: moments, tyres and prices, the shop visits, each run's motion, the clock and time bank, the truck and the blast |
| `world.ts` | The scenery of each stage, as data |
| `tracks.ts` | Where and when each wheel leaves a track, and what kind |
| `camera.ts` | The following camera and screen shake |
| `palette.ts` | Colours for each surface and the HUD |
| `Sequence.tsx` | The run of scenes (title, stages, shops, end card) and the wipes between them |
| `Hud.tsx` | Stage plate, clock, time bank, speedometer, tyre badge, minimap; stage intro, FINISH, TIME UP and CONTINUE? |
| `Shop.tsx` | The service park: next stage, tyre rack, the spiked tyre close-up |
| `Cards.tsx` | Title and end cards |
| `ui.tsx` | Text, digits, surface icons, grip meter, the chequered-flag wipe |
| `Tyre.tsx` | A tyre seen from the side, with tread by type and studs |
| `audio.ts` | The score, the effects and the mix |

## Shared code

The game moved to `lib/time-to-spare/` when [Time to Spare 3D](../2026-12-09-time-to-spare-3d/) needed it (see the table above). Twenty key frames across the video and its soundtrack were hashed before and after the move, and all match.

Uses `lib/` for the renderer, `interpolate`, seeded randomness, the font stack, the audio building blocks, the instruments and the explosion sound.

Moved or promoted from [Wheels Up](../2026-12-02-wheels-up/), whose frames and soundtrack were hashed before and after and are unchanged:

- `lib/route.ts` (from `lib/wheels-up/route.ts`): routes with rounded corners and motion along them.
- `lib/topdown/cells.tsx`: the cell-cached world for large maps (from Wheels Up's `art/World.tsx`).
- `lib/topdown/explosion.tsx`: the top-down in-game explosion and its scorch (from Wheels Up's `art/Effects.tsx`).

Added to `lib/topdown/`, for later games in the same look:

- `rally.tsx`: the rally car, with its shadow, brake lights, lamps, and dirt and frost on the body.
- `country.tsx`: pines (with snow), their shadows, and rocks.

## Assets and licenses

No external assets. All art is drawn in code and all sound and music is synthesized. The rendered video and its images are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the code is [MIT](../../LICENSE).
