# Boy Band Brawl: Pick Your Persona

**Code-rendered · 62 seconds · 1920×1080 · 30 fps**

> This is good. I don't want to throw it away. But I want a version that includes a character builder where you select your attributes: sporty, quiet, wise, prankster, even when it's not clear what gameplay implications they bring. And then I want a kill feed that includes context on the attributes of who killed and who got shot. You can make the video longer if needed to convey it.
>
> You can include the other attributes found in research, including the ones in the first video like dance lead and producer.

The commands below write the video to `renders/2026-12-21-boy-band-builder/wide.mp4`. See also the [original 30-second cut](../2026-12-21-boy-band-brawl/).

![Build Latch, meet Zip, then see the two tags and their different punchlines](preview.jpg)

Reusable exports: [sprite sheets](../../stills/2026-12-21-afterparty-sprites/README.md) · [effects](../../sounds/2026-12-21-afterparty-sfx/README.md) · [music](../../sounds/2026-12-21-afterparty-music/README.md).

## The idea

Give the player something to choose even when both leads carry the same foam popper. Can someone recognize their choices in the match commentary? The cursor, menu and match are scripted. No perks, penalties or numerical promises appear in the builder. The attributes change the member card and the story told by the feed, not the trajectory of a shot.

- **0–5 s:** Preview Dance lead and choose Producer. Main vocal, rapper, leader and frontman are also on the menu.
- **5–14 s:** Choose two traits from Sporty, Quiet, Wise, Prankster, Foodie and Perfectionist. Hover lines describe behavior, not abilities. Latch takes Quiet and Wise.
- **14–26 s:** Choose “Labels every cable” over soup duty, knitting and tour snack reviews. Lock in. Zip is a sporty prankster and dance lead who freezes during toasts.
- **26–34 s:** The House Kites lead 2–1. Zip feints, then tags Latch at 29 s to tie. “Even the wise one fell for that fake-out.”
- **34–53 s:** Reset for match point. Latch dodges Zip's first shot and lands the winner at 47 s. “The quiet producer put the prankster on mute.”
- **53–62 s:** Latch's cable label returns on the MVP card. Zip wants an encore.

## Implementation and checks

`plan.ts` holds the choices, profile updates, opening movement, contacts and cue times. `Builder.tsx` draws the menu and cards. `Feed.tsx` always puts the shooter on the left and the target on the right, with both roles and trait pairs. A profile-dependent line follows the literal result. `video.tsx` maps the new scenes and original rally onto the longer timeline. `summary.ts` checks the selected profile, character spacing, case clearance and both contacts at the displayed frame rate.

The angled sprites, backdrop, arena, match-point timeline and synth arrangement are shared through [lib/boy-band/](../../lib/boy-band/). The original cut uses the original defaults. Ten sampled frames and the complete WAV were rerendered and hash-matched; the original MP4 and both preview images were also unchanged. The builder and feed stay local to this cut. Shared toolkit pieces include `lib/video.ts`, `lib/anim.ts`, `lib/audio/` and the render CLI.

Check the menu at handheld size and try reading each feed entry before the next cut. Does the second joke make the choices feel worthwhile? The encoded audio measured −19.2 LUFS integrated and −2.0 dB true peak; listening and pacing review remain with the viewer.

## Rebuild

From the repository root in Git Bash:

```sh
w=videos/2026-12-21-boy-band-builder
out2=renders/2026-12-21-boy-band-builder
mkdir -p "$out2/tmp"
export TEMP="$(cygpath -aw "$out2/tmp")"
export TMP="$TEMP" TMPDIR="$TEMP"
node_modules/.bin/tsx "$w/summary.ts"
npm run typecheck
npm run frame -- boy-band-builder 105,380,553,650,860,910,1130,1270,1405,1460,1665,1815 wide --scale .25
npm run render -- boy-band-builder wide --blur 1
ffmpeg -loglevel error -y -i "$out2/wide.mp4" -vf "select='eq(n,105)+eq(n,380)+eq(n,553)+eq(n,650)+eq(n,860)+eq(n,910)+eq(n,1130)+eq(n,1270)+eq(n,1405)+eq(n,1460)+eq(n,1665)+eq(n,1815)',scale=480:270,tile=2x6" -frames:v 1 -q:v 2 "$w/preview.jpg"
ffmpeg -loglevel error -y -i "$out2/wide.mp4" -vf "select='eq(n,380)',scale=480:270" -frames:v 1 -q:v 2 "$w/thumb.jpg"
npm run site -- --out out/2026-12-21-boy-band-builder/site
```

## Assets and licenses

Original fictional cast, vector art, synthesized music and effects under the [repository license](../../LICENSE). No real performers, borrowed recordings, external art or bundled fonts. The renderer uses locally installed Arial Black and Arial.
