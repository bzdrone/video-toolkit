# Leaf Leap

Status: **not published**. Reviewed with sound; the person didn't care for it, so it's kept as an experiment in rewriting a video from its prompt (`doNotPublish` is set in `video.tsx`).

**Kind:** code-rendered. A previs for a small side-scrolling game made from a one-line prompt. Every frame is drawn in code and all the sound is synthesized.

## Brief

The prompt (2026-11-27, verbatim, typos kept):

> animate a kid climinging up on to the roof of a garage by clming first on to the chicken shed. then running to the other edge of the garage and jumping off into a pile of dirt an dleaves

It was turned into a game previs, agreed in conversation:

> **The game:** a small runner crossing a yard to reach a leaf pile. The fence blocks the ground route; the roofs are the way.
>
> **Setting:** a suburban yard in late-afternoon sun: a chicken coop, a taller garage, a rust fence, a pile of dirt and leaves.
>
> **Art style:** flat storybook. Cream sky, teal roofs, rust fence, amber leaves, bold ink outlines. All original, drawn in code.
>
> **How it plays (shown, not told):** 2D side-scrolling, camera following the kid. The HUD has the score, a leaf counter, lives, and a route-progress strip with the ground route crossed out. One caption at most.
>
> **Key moments:**
> 1. **Title.** Rooftop poster.
> 2. **Climb.** The kid climbs up onto the chicken coop, where a chicken patrols.
> 3. **Hop.** Over the chicken, collecting leaves on the way.
> 4. **Cross.** Coop → garage roof, gathering leaves.
> 5. **Leap.** Off the garage roof, over the blocked fence, into the pile. Score tallies with the win bonus.
> 6. **End poster.** The route map, with the next neighbourhood lighting up.
>
> **Length and format:** about 45–60 seconds, landscape.
>
> **Sound:** synth music, jump chirps, leaf blips, a soft landing. No narration.

Follow-up requests:

- An earlier version of this video was written with a model that can't be used for published work. The person asked for the code to be rewritten from the prompt, with the models they use for the rest of the project, so the rendering code is consistent. This version is a clean-room rewrite: it was written from the brief and agreed choices above, without reading the earlier code.
- Keep the brief and choices, except the hazard: "its supposed to be a chicken. because you are jumping on top of a chicken coop."

## Choices left open by the brief

- **The title**, "Leaf Leap", and the kicker, "A Rooftop Route". The kid is unnamed.
- **Climbing.** The prompt says the kid *climbs*, so both roofs are reached with a jump, a catch on the eave and a pull-up, rather than a single jump.
- **The chicken hop.** The kid waits for the chicken to come close, then hops clean over it. It flaps and sheds a feather or two. Two more hens peck in the run beside the coop.
- **One caption**, "ONLY THE ROOFS GET YOU THERE.", shown once at the start of the run.
- **The edge.** The kid stops at the garage's far edge and looks down (the camera pulls back to show the fence and the pile), then backs up for a run-up and leaps.
- **The score**: 10 points per leaf (6 leaves) plus a 50-point pile bonus, 110 in all; three lives, none lost.
- **A 120 BPM score in C major** (C–G–Am–F) with a pulse-wave tune, brass calls on the title, the landing and the end poster, jump chirps, ledge clacks, footsteps, clucks, leaf blips and a rustling landing.
- **Wide only,** at 1920x1080, 48 seconds.

## What happens

| Time | Moment |
|---|---|
| 0–4 s | Title poster: the whole yard from afar with the route dotted over it and the kid mid-leap. A striped wipe into the game. |
| 4–8.5 s | The camera starts on the pile and the blocked fence and pans back to the kid. The HUD slides in. |
| 8.5–13 s | *Only the roofs get you there.* The kid runs past the chicken run, jumps, catches the coop's eave and pulls up. |
| 13–20 s | On the coop roof: the kid waits for the chicken, hops over it (leaf 1) and runs on (leaf 2). |
| 20–27 s | A jump across the gap, a catch and pull-up onto the garage roof, a hop over the roof vent (leaf 3), and a run to the far edge (leaves 4 and 5). |
| 27–33 s | The kid looks down at the fence and the pile, backs up and takes a run-up. |
| 33–37 s | The leap: over the fence (leaf 6) and a cannonball into the pile. Leaves burst out; the bonus counts the score up to 110. |
| 37–42 s | The kid pops out of the pile and cheers. |
| 42–48 s | End poster: "Route complete", the route map with the ground route crossed out, and "Next: the allotments" lighting up. |

## How it works

This is a previs, so the action is choreographed by hand, not simulated. `timeline.ts` holds the whole script as pure functions of the frame:

- **The kid's route** is a list of segments: runs (linear, with the legs following the distance), jumps (parabolas through a chosen apex), pull-ups, waits and the cheer. Each segment names a pose.
- **The kid** is a small puppet in `art/Characters.tsx`: two-segment limbs whose angles come from the pose, drawn as outlined strokes. Grounded poses plant the feet by working out the legs' height.
- **The chicken** patrols the coop roof as a triangle wave, timed so it walks towards the waiting kid and passes under the hop.
- **Leaves** are listed by the frame they're collected; each one's position is wherever the kid is at that frame, so a pickup can never be missed.
- **The camera** follows an average of the kid's recent positions, leading in the running direction, and blends into set shots for the opening, the edge and the landing.

`npx tsx videos/2026-11-27-leaf-leap/summary.ts` prints the script and checks it: the kid stays on screen after the opening pan, the final score is 110, the kid clears the chicken by at least 20 units (it's 30), the leap clears the fence (by 237), a ground jump couldn't (150 against the fence's 300), and the vent hop clears the vent (by 37). Run it after changing the timeline.

## Files

| File | Role |
|---|---|
| `video.tsx` | Entry point |
| `timeline.ts` | The script: moments, yard layout, the kid's route, the chicken's patrol, leaves, score, camera |
| `summary.ts` | Prints the script with checks (see above) |
| `Scene.tsx` | Composes a frame: title poster, game, end poster, wipes |
| `Hud.tsx` | Score and leaf counter, lives, the route strip with the ground route crossed out, the caption |
| `art/palette.ts` | The flat storybook palette |
| `art/World.tsx` | The yard under a camera, with its layers in order; used by the game and the title poster |
| `art/Yard.tsx` | Sky, the parallax neighbourhood, ground, trees, the chicken run, coop, garage, fence and the pile |
| `art/Characters.tsx` | The kid (posed puppet) and the chickens |
| `art/Effects.tsx` | Leaf pickups with "+10", the leaf burst, dust puffs, feathers |
| `art/Posters.tsx` | Title and end posters, and the striped wipe |
| `audio.ts` | The score, the effects and the mix |

## Shared code

Uses `lib/` for the renderer, `defineVideo`, animation helpers (`interpolate`, `ease`), seeded randomness, the font stack, and the audio building blocks and instruments (kick, snare, hat, tom, crash, riser, bass, pad, brass). It changes nothing in `lib/`, so no other video needed re-checking.

Candidates for `lib/` if another side-scroller needs them: the posed puppet in `art/Characters.tsx`, the parabola-through-an-apex `arc()` and the segment route in `timeline.ts`, and the follow camera with set-shot blending.

## Assets and licenses

No external assets. All art is drawn in code and all sound and music is synthesized. The rendered video and its images are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the code is [MIT](../../LICENSE).

## Preview

![Contact sheet](preview.jpg)

Render it with:

```sh
npx tsx videos/2026-11-27-leaf-leap/summary.ts
npm run render -- leaf-leap
npm run frame -- leaf-leap 478 wide
```
