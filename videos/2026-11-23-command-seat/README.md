# Command Seat

Status: **reviewed**. Watched and listened to with sound, and approved as is.

An inspiration previs: an original game abstracted from one we love, shown in 2D. The first of its kind; the approach is written up in [the inspiration previs guide](../../guides/inspiration-previs.md).

## Inspiration

**Inspired by *Battlezone* (Activision, 1998),** an RTS/FPS hybrid. Its core idea, abstracted: you drive a combat vehicle yourself, and you also command other vehicles, from the same seat.

- **Kept:** driving and commanding at once, with point-and-select orders given from the vehicle; a Cold War fought in space, inside our solar system.
- **Left behind and renamed:** the 3D first-person view, the factions, units, resource, missions, art, music and interface. In their place: a top-down 2D game, two unnamed blocs (teal and red, with their own emblems), ore as the resource, and a 1960s space-race poster style. The video shows nothing from the original.

Facts checked 2026-11-23 against [Wikipedia: Battlezone (1998 video game)](https://en.wikipedia.org/wiki/Battlezone_(1998_video_game)): a first-person shooter and real-time strategy game developed and published by Activision for Windows in 1998, in which units are built and directed by selecting them on screen with the mouse or with number keys, set in an alternative 1970s where the Space Race covers a US–Soviet war across the Solar System. Wikipedia gives the North American release as March 11, 1998; other sites give different dates in early 1998. Battlezone's campaigns also visit the Moon, Mars and Io. Command Seat's Io target was chosen independently of that and kept on purpose.

## Brief

Worked out in conversation, from a starting idea of a short video about *Battlezone*, a late-90s game the person is influenced by: an RTS/FPS hybrid where "you directly control your vehicle but you can also select and direct other vehicles". The person asked for the game to be abstracted rather than recreated: "The idea is not that I want to dig into the specifics of this game. I want to abstract the game. Then the video shows a few key moments in the game." The brief as agreed:

> A previs for a game style I love and want to draw inspiration from: you drive a combat vehicle yourself, and you also command other vehicles, all from the driver's seat. Don't recreate any specific game. Abstract the idea into an original game and show it in a few key moments. It should look good and make sense to people who don't make games.
>
> **Setting:** an alternate Cold War fought in space, inside our solar system. Two rival blocs (invented, no real flags or emblems) race for ground on the Moon, Mars and the moons of Jupiter.
>
> **Art style:** 1960s space-age poster. Flat colour shapes, halftone shading and bold outlines on chunky, rounded hardware. Limited palette: cream lunar dust, navy space, signal red and teal for the blocs, amber HUD. Title and end cards are Cold War propaganda posters. All original, drawn in code.
>
> **How it plays (shown, not told):** 2D and top-down, with the camera following your vehicle. The HUD has armour, ammo, a resource counter and a radar showing allies, enemy blips and the fog of war. You command by pointing: aim at an ally to select it, pick an order from a small menu, and aim at the ground to set a destination. One unit at a time, never leaving the driver's seat.
>
> **Key moments:**
> 1. **Drop.** Title poster. Your vehicle lands on the lunar plain, the radar sweeps, and Earth hangs at the edge of the frame.
> 2. **Command.** You point at your wingman and send it to the ridge. It drives off while you keep moving, and the fog clears on the radar.
> 3. **Build.** You send the harvester to a crater. The resource counter ticks up, the base builds a tank, and it rolls out.
> 4. **Contact.** Red blips on the radar. You point-select the tank and the wingman one at a time and send them around the flank, then drive straight in yourself.
> 5. **Hold.** The ridge is taken. End poster: a solar-system map where the next target (Io) lights up.
>
> **Units:** your vehicle, a scout (the wingman), a tank, a harvester and a base, each with a distinct silhouette and radar icon.
>
> **Captions:** as few as possible. At most two, *"You drive."* and *"You command."*, once the idea needs them. Otherwise the game speaks for itself.
>
> **Length and format:** about 45–60 seconds, landscape.
>
> **Sound:** synth music, radio beeps and effects. No narration.

Points settled along the way: 2D, "at least at first"; selection is point and select, not box select; there is no separate commander view; the video is a standalone short that a Holt episode can splice in, so it knows nothing about the show; it should have a real art style that lands with people who don't make games; captions are kept to a minimum.

## Choices left open by the brief

- **The title**, "Command Seat", and the title poster's kicker, "The Lunar Front". The two blocs have no names: the player's is teal with a circle-and-orbit emblem, the rival bloc red with a cream triangle.
- **Earth is on the title poster, not in the drop.** The game is seen from straight above, so there's no horizon for Earth to hang over.
- **Four orders, not two:** the scout to the ridge, the harvester to the crater, then in the fight the tank round the flank and the scout to attack. Each is the same three steps (point at the unit, pick from its menu, point at the ground), so the second half shows them faster.
- **The resource is ore,** amber crystals in a crater. It costs 300 to build a tank.
- **A 120 BPM score in D minor** (i–VI–iv–V, with brass stabs) that gets busier when the enemy shows up and turns to D major when the beacon goes up.
- **Wide only,** at 1920x1080, 56 seconds.

## What happens

| Time | Moment |
|---|---|
| 0–4 s | Title poster: Earth over the lunar horizon, the player's vehicle on the skyline. A striped wipe into the game. |
| 4–6 s | **Drop.** The vehicle comes down on its retro rockets onto the landing pad beside the base, and lands on the downbeat. |
| 6–12 s | The HUD slides in: armour and ammo, ore, radar. The player drives. *"You drive."* |
| 12–20 s | **Command.** The reticle settles on the scout, its menu opens, *Go to* is chosen, and the player points at the ridge. The camera pulls back to show the order, and the scout drives off while the player keeps moving. The fog clears on the radar along its route. *"You command."* |
| 20–32 s | **Build.** The player sends the harvester to the ore crater. The counter ticks up, the factory spends 300 on a tank, and the tank rolls out of the door. |
| 32–41 s | **Contact.** Red blips on the radar beyond the ridge. The player points the new tank round the left flank and drives in. On the way, they point the scout down the right flank. |
| 41–46 s | The fight across the ridge. All three enemy vehicles go up in in-game explosions; the player takes one hit. |
| 46–50 s | **Hold.** The beacon goes up on the ridge with the D major fanfare. |
| 50–56 s | End poster: a map of the inner solar system. The Moon carries the teal flag and Mars the red mark. A route draws from the Moon to Io, Io lights up: *"Next: Io"*. |

## How it works

This is a previs, so the action is choreographed by hand, not simulated. `lib/command-seat/timeline.ts` holds the whole script (it's shared with [Command Seat 3D](../2026-11-24-command-seat-3d/)):

- **Paths.** Each unit has waypoints on frames. They're joined by smooth curves that come to rest at `stop` waypoints. Headings follow the direction of travel and hold when a unit stops.
- **Commands.** Each order is a list of frames (select, menu, choose, destination, arrival). The HUD, the selection brackets, the order line and marker, and the radio sounds are all drawn from it.
- **The reticle** glides between "ahead of the vehicle", a unit and a point on the ground, tracking moving units. The player's turret follows it.
- **The fight** is a list of shots. Shell flights, impacts, muzzle flashes, turret aim, armour, ammo and the blasts all come from it.
- **The camera** has its own keyframes (position and zoom). It follows the player, but frames what each moment needs.

`npx tsx videos/2026-11-23-command-seat/summary.ts` prints the script as a list of events with checks. It shows whether each unit and destination the player points at is on screen, along with top speeds, the ore at the moment the tank is bought, and any vehicles that drive through each other. Run it after changing the timeline.

## Files

| File | Role |
|---|---|
| `video.tsx` | Entry point |
| `summary.ts` | Prints the script with checks (see above) |
| `Scene.tsx` | Composes a frame: posters, the world under the camera, units with cast shadows, dust, tracks, effects, wipes |
| `art/Terrain.tsx` | The lunar plain from above: craters, rocks, the ore crater, the ridge |
| `art/Units.tsx` | The player's vehicle, scout, tank, harvester, enemy vehicles, wrecks, the base and the landing pad |
| `art/Effects.tsx` | In-game explosions, shells, dust, the landing burn, order markers, the beacon |

In `lib/command-seat/`, shared with Command Seat 3D:

| File | Role |
|---|---|
| `timeline.ts` | The script: moments, unit paths, commands, reticle, shots and blasts, ore, camera |
| `terrain.ts` | The lunar plain's layout: seeded craters and rocks, the clear areas, the darker patches, the ore crystals |
| `Hud.tsx` | Reticle, selection brackets, order menus, armour and ammo, ore counter and build queue, radar with fog of war, captions |
| `palette.tsx` | The poster palette and halftone dot patterns |
| `Posters.tsx` | Title and end posters, and the striped wipe |
| `audio.ts` | The score, the effects and the mix |

## Shared code

Uses `lib/` for the renderer, animation helpers (`interpolate`, `ease`, `spring`), seeded randomness, the font stack, the audio building blocks, the instruments (kick, snare, hat, tom, crash, riser, bass, pad, brass) and the explosion sound.

It added two tags to `lib/tags.ts`, `inspiration` and `previs`. That changes no other video.

Its script, soundtrack, HUD, palette, posters and terrain layout moved to `lib/command-seat/` when [Command Seat 3D](../2026-11-24-command-seat-3d/) needed them. Key frames and the soundtrack were hashed before and after the move, and match.

Candidates for `lib/` if another video needs them: the waypoint track with stops (`track()` in `lib/command-seat/timeline.ts`), the poster palette and halftone patterns, and the poster headline and wipe.

## Assets and licenses

No external assets. All art is drawn in code and all sound and music is synthesized. The rendered video and its images are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the code is [MIT](../../LICENSE).

## Preview

![Contact sheet](preview.jpg)

Render it with:

```sh
npm run render -- command-seat
npm run frame -- command-seat 1300 wide
```
