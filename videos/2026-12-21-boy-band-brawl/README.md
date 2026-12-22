# Boy Band Brawl: Afterparty Tag

**Code-rendered · wide · 1920×1080 · 30 fps · 30 seconds**

> Now let's take what we've learned about angled sprites and use it in a previs for Boy Band Brawl. I think the notes should be available.

The commands below write the video to `renders/2026-12-21-boy-band-brawl/wide.mp4` and a handheld-size comparison to `review.png` beside it.

![Cards, opening positions, crossing, dodge, return shot, tag, MVP and encore](preview.jpg)

Also available: [Pick Your Persona](../2026-12-21-boy-band-builder/), a separate 62-second cut with a character builder and two contextual kill-feed entries. This original cut keeps its shorter opening and literal feed.

Reusable exports: [sprite sheets](../../stills/2026-12-21-afterparty-sprites/README.md) · [effects](../../sounds/2026-12-21-afterparty-sfx/README.md) · [music](../../sounds/2026-12-21-afterparty-music/README.md).

## Brief and choices

Can a spectator recognize two band members in a six-person match even when they use identical gear? This is an original scripted arena concept, not an adaptation of an existing game or a playable build. The floor is seen from straight above and the characters at an angle, with a new cast and new artwork for this stage. No real band or performer is depicted.

- **0–5 s:** Producer Latch labels every cable. Dance lead Zip freezes during toasts. Their cards give both the same foam popper. Look for square headphones against a spiked, lightning-streaked fringe.
- **5–12 s:** First to three, tied 2–2. The House Kites (Latch, Kettle, Purl) wear mint and stand on rings. The Static Comets (Zip, Fizz, Noon) have amber and chevrons. A white pointer marks Latch. The leads pass opposite sides of a wheeled road case while the two fan and two baton carriers stay in the outside lanes.
- **12–20.5 s:** Zip shoots at 12.5 s. Latch steps clear, then returns fire at 17.5 s. The hit, reaction, score, sound and literal tag feed coincide at 18 s. The player's nameplate clears the missed shot. The joke stays off the scoreboard.
- **20.5–30 s:** Latch gets the 3–2 win, an MVP card and a newly labeled mic cable. Zip wants an encore.

## How it works

- `video.tsx` defines the wide format and local log entry. `Scene.tsx` composes the shots with [shared stage art](../../lib/boy-band/StageArt.tsx). The shared `Cast.tsx` draws the same heads at both scales. The eight-way upper body can aim independently of the stride. Accumulated distance drives gait, not the chosen facing. The short jacket, tucked collar, crown and abbreviated limbs belong to the sprite, not the map.
- `timeline.ts` puts the performers and foam shots on a 480×270 floor. `Arena.tsx` paints in foot-depth order; the case and the projected characters don't redefine contact. A ball is drawn above its floor point, with a shadow. `summary.ts` checks every displayed arena frame through the tag: stage bounds, spacing, case clearance, a miss, exactly one scoring contact within 12 floor units and the score change. This checks the scripted blocking, not general gameplay physics.
- `sound.ts` uses a 120 BPM synth groove with a short break before the point. Shot, impact and card cues use the picture timeline. No samples or voices. `review.tsx` compares the cards, crossing and two versions of the feed at 480×270 per panel. The cut uses the plain version and moves the extra line to the MVP card.
- Shared code: `lib/video.ts`, `lib/anim.ts`, `lib/render/` and `lib/audio/{dsp,instruments}.ts`. [lib/boy-band/](../../lib/boy-band/) now owns the timeline, cast, arena, stage art and music shared with the builder cut. Ten sampled frames and the full WAV matched their pre-move hashes.

## Rebuild from the repository root

```sh
v=videos/2026-12-21-boy-band-brawl
out=renders/2026-12-21-boy-band-brawl
mkdir -p "$out/tmp"
# Git Bash on Windows
export TEMP="$(cygpath -aw "$out/tmp")"
export TMP="$TEMP" TMPDIR="$TEMP"
node_modules/.bin/tsx "$v/summary.ts"
node_modules/.bin/tsx "$v/review.tsx"
npm run frame -- boy-band-brawl 60,174,253,397,533,541,690,850 wide --scale .25
npm run typecheck
npm run render -- boy-band-brawl wide --blur 1
ffmpeg -y -i "$out/wide.mp4" -vf "select='eq(n,60)+eq(n,174)+eq(n,253)+eq(n,397)+eq(n,533)+eq(n,541)+eq(n,690)+eq(n,850)',scale=480:270,tile=2x4" -frames:v 1 -q:v 2 "$v/preview.jpg"
ffmpeg -y -ss 2 -i "$out/wide.mp4" -vf scale=480:270 -frames:v 1 -q:v 2 "$v/thumb.jpg"
npm run site -- --out out/2026-12-21-boy-band-brawl/site
```

Review the MP4 first without sound: can you follow both leads when they swap sides, tell who dodged and name the scorer? Then listen for the pop and score accent. The encoded first cut measured −19.1 LUFS integrated and −1.9 dB true peak. Listening and viewer judgment of pacing are still needed.

## Assets and licenses

Original SVG art, stage, characters, music and effects made in code for this repository, under the [repository license](../../LICENSE). Text uses installed Arial Black / Arial through the toolkit renderer; no font files distributed. No external pictures, footage or recordings.
