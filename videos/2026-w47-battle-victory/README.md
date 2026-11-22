# Battle victory (2026, week 47)

A 30-second shot of a side-scrolling war game: the player's base builds units, their gunship flies to the front, the enemy base defends itself, and the final assault destroys it. Formats: `wide` (1920x1080) and `vertical` (1080x1920).

![Frames from the battle victory video](preview.jpg)

```sh
npm run render -- battle-victory
npm run frame -- battle-victory 360,780 vertical
```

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

## Assets and licenses

No external assets. All art is drawn in code and all sound and music is synthesized. Text uses Arial Black; see the root README for how fonts are found.
