# Wheels Up

Status: **reviewed** (2026-12-02): "looks good to me".

Code-rendered. An inspiration previs: an original sandbox game abstracted from one we love, shown in 2D (see [the inspiration previs guide](../../guides/inspiration-previs.md)). 50 seconds, wide (1920x1080).

![Contact sheet](preview.jpg)

```sh
npm run render -- wheels-up
npm run frame -- wheels-up 600,940,1236 wide
npx tsx videos/2026-12-02-wheels-up/summary.ts   # the script, with checks
```

## Inspiration

**Inspired by *Grand Theft Auto* (DMA Design, published by BMG Interactive, 1997)** and its top-down sequel *Grand Theft Auto 2* (DMA Design, Rockstar Games, 1999). Its core idea, abstracted: a city sandbox where anything with an engine is yours if you can reach it, and every crime raises the response that comes after you.

- **Kept:** the top-down view of a city from straight above, taking vehicles, and a wanted level that escalates. Here it escalates from police to military police, which a chase into an air base calls for.
- **Left behind and renamed:** the title, cities, characters, missions, vehicles, interface, art and music. In their place: Port Calloway and Halberd Field, the Bruiser 440 muscle car and the JF-7 Strix jet, a heat meter of siren domes, and the Town sweep art style. The video shows nothing from the original.
- **What this video is about:** per the brief, the chase is the backdrop and the thrill is flying the jet. You don't see the flight for long, but it's the payoff.

Facts checked 2026-12-02 against Wikipedia: [Grand Theft Auto (video game)](https://en.wikipedia.org/wiki/Grand_Theft_Auto_(video_game)) (developed by DMA Design, published by BMG Interactive; MS-DOS and Windows in November 1997; "presented from a top-down perspective"; a wanted level where "the higher the level, the tougher the response") and [Grand Theft Auto 2](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2) (DMA Design, Rockstar Games; PlayStation and Windows, 22 October 1999; "higher wanted levels increasing the level of response used"). Neither article mentions aircraft the player can fly in those games. A jet to steal from an air base is this game's own idea.

## Brief

> lets make a new previs video. gta inspired. you are driving around in a stolen muscle car and you run through the gates of a military base where you hop into a jet and take off alarms blaring, MP giving chase.

Settled before building:

- **View:** top-down, like the first two games.
- **Core idea:** "Its not so much about heat and chase. thats an exciting backdrop for this previs but the real thrill is flying the jet. Not that you see flying the jet for very long but that is the payoff."
- **Art style:** "I would like most of my games to be able to share assets. Its meant to be a sandbox. Not cute but probably also not that realistic. I suspect the crossfire inspired game is a pretty good center for art style." So it's drawn in [Town sweep](../2026-11-22-town-sweep/)'s style, and its new vehicles and town pieces live in `lib/topdown/` for later sandbox games.

## Choices left open by the brief

- **Names:** the game *Wheels Up*, the city Port Calloway, the base Halberd Field, the Bruiser 440 (orange, black stripes) and the JF-7 Strix (an original twin-tailed fighter).
- **The police stop at the gate,** and the military police take over: the heat meter jumps from 2 domes ("POLICE") to 4 ("MILITARY POLICE") and a BASE ALERT banner flashes. It goes to 5 ("AIRSPACE ALERT") once the jet is up.
- **Three MP jeeps,** each with a job: one follows the jet onto the runway and is thrown by the afterburner into a fuel truck (the in-game explosion); one races the jet down the runway and falls behind; one slews across the runway to block it, and the jet clears it by a few metres.
- **A short flight** (about 9 seconds): a climb out, a banked turn above the clouds, and back over the city the car came through, at 685 km/h.
- **One caption,** "Anything with an engine.", when the canopy shuts. A "GET IN" key prompt appears over the jet when the car stops.
- **End card:** the game's map with the run traced on it, and the harbour lighting up as what's next.
- **Score:** 120 BPM in E minor (Em–C–D chase riff, tenser Em–C–Am–B from the gate), lifting to G major half-time with a brass melody once the jet is in the air.
- **Wide only,** 50 seconds.

## What happens

| Time | Moment |
|---|---|
| 0–4 s | Title on runway asphalt; a jet's shadow sweeps over. A hazard-stripe wipe into the game. |
| 4–11 s | The Bruiser 440 tears down the avenue with a police cruiser behind it. It overtakes on the wrong side and cuts in front of cross traffic. |
| 11–13 s | A drift left and a drift right, leaving skid marks, onto the road out of town. |
| 13–20 s | Out through the scrub towards the fence and the gate. |
| 20 s | Through the barrier on the downbeat. The boom snaps and sparks fly. The cruiser brakes and stops short of the base, the beacons spin and the klaxon starts. |
| 20–24 s | Across the apron as MP jeeps pour out of the post, a hangar and the tower. The car slides to a stop by the parked jet. |
| 24–26 s | GET IN. The driver runs to the cockpit, and the canopy shuts. *"Anything with an engine."* |
| 26–30 s | The jet taxis to the runway and lines up. A jeep pulls up right behind it. |
| 30–32 s | Afterburner. The jeep is thrown backwards into the fuel truck, which goes up. The jet rolls, a jeep racing alongside. |
| 32 s | Liftoff, just over the jeep blocking the runway. Its shadow drops away. |
| 32–42 s | The climb above the clouds, a banked turn, and back west over the base and the city. |
| 42–50 s | End card: the map, the route traced, *Next: The Harbour*. |

## How it works

The action is choreographed by hand, as with Command Seat, but vehicles follow roads rather than free paths:

- **Routes** (`lib/route.ts`) are polylines with rounded corners, sampled by distance.
- **Timing** is keyed by distance (`keyed()`), with landmarks on chosen frames: the turns at 330 and 396, the boom at 600 on the downbeat, the car's stop, the jet's line-up and the jeep behind it. `stop` keys bring a vehicle to rest. The jet's roll comes from a speed profile (`motion()`), and liftoff is when it reaches flying speed.
- **The car drifts** through corners: its nose turns into the bend by an amount from curvature and speed. Skid marks, tyre smoke and screech are laid wherever a vehicle slides or brakes hard.
- **The jet's height** scales it up and pulls its shadow away from it. Clouds and their shadows appear once it is high, with parallax.
- **The camera** follows the car, the driver on foot, then the jet. It leads in the direction of travel and pulls back with speed and height, framing the apron and the blast on purpose. A spring smooths it, run once over every frame.
- **The world** is drawn in cells serialized to SVG once (`art/World.tsx`, on `lib/topdown/cells.tsx`), so a frame only includes the cells in view.
- **Sound** comes from the same script. Engine pitch follows speed and gear. The sirens, klaxon and tyres fade with their distance from the camera. The jet spools, roars and gives way to wind as it climbs.

`summary.ts` prints the moments, the car's path and speeds, and the jet's climb. It checks that the car meets the boom on the beat, that cornering is believable, that the police stop outside the fence, that no two vehicles overlap (oriented boxes) and that the jet clears every jeep. Run it after changing the timeline.

## Files

| File | Role |
|---|---|
| `video.tsx` | Entry point |
| `summary.ts` | Prints the script with checks (see above) |
| `Scene.tsx` | Composes a frame |
| `art/World.tsx` | The static world, built in a cell world |
| `art/Vehicles.tsx` | Vehicles placed in the world, the jet with height, the driver |
| `art/Effects.tsx` | Gate boom and sparks, beacons, siren glows, skids and smoke, jet blast, clouds; the explosion and scorch from `lib/topdown/explosion.tsx` |

The game itself lives in `lib/wheels-up/`, shared with [Wheels Up 3D](../2026-12-02-wheels-up-3d/):

| File | Role |
|---|---|
| `world.ts` | The map: city grid and blocks, the coast and harbour, the base (fence, gate, apron, taxiway, runway, buildings), fields, scrub, clouds |
| `timeline.ts` | The script: moments, the car, police, traffic, MP jeeps, the jet, the driver, the blast |
| `skids.ts` | Where and when tyres leave skid marks |
| `camera.ts` | The following camera and screen shake (the sound's distances use it too) |
| `palette.ts` | The ground, base and coast colours |
| `looks.ts` | How the jet is drawn at height (its scale and its shadow's offset) and the driver's look |
| `Hud.tsx` | Name plate, heat meter, alert banner, speed and altitude, minimap, GET IN prompt, caption; the map drawing |
| `Cards.tsx` | Title and end cards, hazard-stripe wipes |
| `audio.ts` | The score, the effects and the mix |

## Shared code

Uses `lib/` for the renderer, `smoothPath`, `interpolate`, seeded randomness, the font stack, the audio building blocks, the instruments and the explosion sound.

Added to `lib/topdown/`, for sandbox games in the Town sweep look:

- `cars.tsx`: the muscle car, a sedan in any colour, a police cruiser and an MP jeep with flashing light bars, and a fuel truck, with shadows and sizes.
- `aircraft.tsx`: the jet, with afterburner, canopy, bank and nav lights, and its shadow.
- `people.tsx`: a person seen from above, running.
- `town.tsx`: promoted from Town sweep's `art/Town.tsx`. It holds the ground and road colours, buildings with their shadows, trees, parked cars, and the roof and car palettes. Town sweep now imports them. Its frames were hashed before and after the move (wide 0, 120, 330, 900 and square 330) and are byte-identical.

Moved to `lib/wheels-up/` when [Wheels Up 3D](../2026-12-02-wheels-up-3d/) replayed the game: the map, routes, script, camera, sound, HUD and cards, plus the skid marks (from `art/Effects.tsx`) and the palette (from `art/World.tsx`). This video renders exactly as before: 15 key frames (0 to 1400) and the soundtrack were hashed before and after, and all match.

Moved to `lib/` when the [Wheels Up sprite sheets](../../stills/2026-12-12-wheels-up-sprites/) drew this video's vehicles: the jet's height and the driver's look (from `art/Vehicles.tsx`, now `lib/wheels-up/looks.ts`), the jet's largest bank (`MAX_BANK` in `timeline.ts`), and the afterburner, split out of the jet as `Afterburner` in `lib/topdown/aircraft.tsx`. Before-and-after hashes matched for all 18 sampled key frames (0 to 1440) and for the soundtrack.

Promoted when [Time to Spare](../2026-12-09-time-to-spare/) needed them: the routes (now `lib/route.ts`), the cell-cached world (`lib/topdown/cells.tsx`) and the explosion (`lib/topdown/explosion.tsx`). This video renders exactly as before: 15 key frames (0 to 1400) and the soundtrack were hashed before and after, and all match.

## Sound packs

The [effects pack](../../sounds/2026-12-13-wheels-up-sfx/) exports the engine, pursuit, boarding, jet and card sounds. The [music pack](../../sounds/2026-12-13-wheels-up-music/) includes the score without effects, three 120 BPM loops and title, escape and retry cues.

## Assets and licenses

No external assets. All art is drawn in code and all sound and music is synthesized. The rendered video and its images are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the code is [MIT](../../LICENSE).
