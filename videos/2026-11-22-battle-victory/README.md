# Battle victory (2026-11-22)

A 30-second shot of a side-scrolling war game: the player's base builds units, their gunship flies to the front, the enemy base defends itself, and the final assault destroys it. Formats: `wide` (1920x1080) and `vertical` (1080x1920).

![Frames from the battle victory video](preview.jpg)

```sh
npm run render -- battle-victory
npm run frame -- battle-victory 360,780 vertical
```

## Brief

Made with an AI coding agent. The original brief (lightly edited for typos):

> A side-scrolling game with two bases far apart. The player's team pushes left to right; the base builds tanks and squads of soldiers; the player flies a helicopter. Show the player about to win: tanks on the ground, the gunship in the air, destroying the enemy base.
>
> Include sound and possibly music.

Main follow-up request, after the first 20-second version:

> Up the quality a little and extend the video to include building from your base and the enemy defending itself during the final base assault. All of the models look a bit too basic.

Choices left to the agent: the dusk setting, the camera following the gunship, the slow-motion finish timed to the music, the "Operation Duskfall" title, and both formats.

Later the person noted the inspiration: the Apple II game Rescue Raiders.

## Inspiration

The brief is drawn from **Rescue Raiders**, an Apple II scrolling shooter designed by Arthur Britto and Greg Hale and published by Sir-Tech in 1984. Two sides start at main bases at opposite ends of a side-scrolling battlefield. The player flies a command helicopter, buys ground units as the game goes on, and defends them as they advance on the enemy base.

Kept from Rescue Raiders: the side-scrolling field between two bases, a base that turns out ground units, and the player in a helicopter supporting the push towards the enemy base.

Left behind: the title and its World War II story (futuristic weapons sent back in time), buying units with money earned in battle, the van of explosives that has to reach the enemy base, the balloon-flying bunkers that infantry capture, the enemy's helicopter, the eight battles and the city histories between them, and the original's look. In Battle victory the tanks and the gunship bring down the base themselves. The dusk setting, Operation Duskfall, the units, the base defences, the HUD and the music are its own.

Facts checked 2026-11-23 against [Wikipedia: Rescue Raiders](https://en.wikipedia.org/wiki/Rescue_Raiders) (a short article flagged as needing more references), the COMPUTE! review by James V. Trunzo ([issue 67, December 1985, p. 85](https://www.atarimagazines.com/compute/issue67/319_1_Reviews_Rescue_Raiders_For_Apple.php)) and COMPUTE!'s product announcement ([issue 60, May 1985, p. 120](https://www.atarimagazines.com/compute/issue60/218_5_NEWS_PRODUCTS_Apple_Action_Game.php)). The win condition (escorting the van of explosives) comes from Wikipedia's unreferenced gameplay text; the COMPUTE! pieces confirm the publisher, the World War II setting, the command helicopter, buying men and equipment, and the eight battles.

## Story

1. **0–6 s, allied base.** The factory finishes a tank and rolls it out, a rifle squad leaves the barracks, and the gunship spools up and lifts off. The HUD shows the production queue.
2. **6–10 s, to the front.** The camera follows the gunship across the map over the advancing column.
3. **10–16 s, the push.** Flak, rockets on the AA turret, incoming artillery.
4. **16–26 s, the enemy defends.** Bunker guns fire on the column, an enemy tank rolls out and knocks out an allied tank, infantry deploy, and a missile launches at the gunship, which escapes with flares. The gunship and tanks destroy the defences and wear the base down.
5. **26–30 s, victory.** The base explodes in slow motion on the music's big downbeat and the victory card lands with a fanfare.

## Files

| File | Role |
|---|---|
| `video.tsx` | Entry point for the renderer: formats, length, frame component, soundtrack |
| `timeline.ts` | Frame rate, length, tempo, key moments, slow-motion time mapping |
| `world.ts` | The battle as data: camera, unit paths, every shot, impact and explosion |
| `sounds.ts` | Sound cues derived from `world.ts` |
| `audio.ts` | This video's sound effects, score and mix (built on `lib/audio/`) |
| `art/` | SVG components: backdrop, tanks, soldiers, gunship, base, effects |
| `Overlay.tsx` | HUD, production panel, title, flash, vignette, victory card (screen space) |
| `BattleScene.tsx` | Composes one full frame |

To retime the action, edit keyframes and event lists in `world.ts`; the sound follows automatically. The music is 120 BPM: the main groove starts as the gunship lifts off (beat 12), the assault starts on bar 8 (beat 32), and the big hit lands on beat 52 (frame 780). Keep those moments in `timeline.ts` on beats if you move them.

## Shared code

The first video; the toolkit in `lib/` was split out of it. It uses `lib/` for the renderer, animation helpers and keyframe paths, seeded randomness, audio building blocks (including `mixLoop` for the rotor sound) and instruments.

Promoted from here when the town sweep video needed them:

- `lib/audio/sfx.ts`: the explosion sound
- `lib/text.tsx`: the font stack and shadowed label

Likely candidates for `lib/` if another video needs them:

- the slow-motion time mapping in `timeline.ts`
- the side-view tanks, soldiers and helicopter in `art/`, for another side-scrolling video
- the side-view explosion, smoke and fire effects in `art/Effects.tsx`

## Assets and licenses

No external assets. All art is drawn in code and all sound and music is synthesized. Text uses Arial Black; see the root README for how fonts are found. The rendered video and its images are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the code is [MIT](../../LICENSE).
