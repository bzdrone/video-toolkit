# Otter host sheets

Character sheets for the recurring otter host described in [characters/otter-host](../../characters/otter-host/README.md): the first visual pass at the brief.

## Brief

> A recurring host for videos that explain game dev and pitch game ideas. The tone is a mild teacher or professor: a little like a calm TV neighbour, a little like a kids' host who talks to the camera and keeps a notebook, but for older viewers who build and play games. The user likes otters.

Follow-ups: the host should capture the whimsy of a children's show, aimed at adults; write the character design prompt first (saved as the character brief); then "let's see the stills". After round 1: "poses are good, expressions are good. Not the naturalist. Maybe the builder if it's less shop class and more computer lab? The professor is closest but possibly too pretentious. He likes to explain things but he's not an actual professor." After round 2: "no to the badge. The hoodie and phones are potential but they don't read well from the front. Let's try a wider range of options on a page, like 6", and "a cardigan might work if it wasn't quite so uptight with the buttoned up and bow tie." After round 3: I, J and K work, and L might work with the right shirt image. He isn't a hipster, and as a game designer he thinks every game should have (in-game) explosions. After round 4: "consider inspiration from the earlier game pitch videos with the animated explosions." After round 5: I + P2 and J + P2 work; keep those two jackets. "The image works well if it can be recognized under the jacket. The gunship is recognizable, most of the explosions are not." Six image options with either jacket, including the gunship tilted for a sense of motion. After round 6: all work except the controller; keep the others as options to work into different presentations. Then: "I want to consider more clothing options and possibly accessories. Make some sheets for me to review." For round 8: "Show me some shoe options. They probably won't read well from the front but I'd like to see."

## Pages

Each page renders in `wide` (1920x1080) and `vertical` (1080x1920).

| Page | Shows |
|---|---|
| `directions` | Round 1 outfits: A professor, B field naturalist, C workshop |
| `directions-2` | Round 2 outfits: D everyday explainer, E computer lab, F explainer in the lab |
| `directions-3` | Round 3, six casual looks waving: G zip hoodie, H headphones on, I flannel overshirt, J relaxed cardigan, K chore jacket, L tee and beanie |
| `prints` | Round 4, six prints on a plain long-sleeve tee, no beanie: boom, pixel explosion, screen shake, "needs more explosions *in the game", controller, pixel heart |
| `series-prints` | Round 5, prints styled after the battle video's explosions: P1 fireball, P2 gunship at dusk, alone and under the cardigan, flannel and chore jacket |
| `round-6` | Round 6, flannel or cardigan open over six silhouette prints: Q1 gunship tilted, Q2 tank at dusk, Q3 rocket, Q4 space shooter, Q5 controller, Q6 pixel self-portrait |
| `round-7-jackets` | Round 7, six more open layers over the kept prints: R1 denim jacket, R2 cord overshirt, R3 bomber, R4 shawl cardigan, R5 teal flannel, R6 track jacket |
| `round-7-accessories` | Round 7, accessories on the flannel or cardigan: S1 rectangular glasses, S2 pencil behind the ear, S3 enamel pins, S4 digital watch, S5 laptop in place of the notebook, S6 pencil, pins and watch together |
| `round-8-shoes` | Round 8, shoes on the kept jackets: T1 barefoot (as now), T2 canvas low-tops, T3 retro trainers, T4 chukka boots, T5 high-tops, T6 wellies |
| `round-8-shoes-close` | Round 8's six looks cropped from the hem down and drawn larger, so the shoes can be judged |
| `expressions` | Calm, explaining, curious, aha!, thinking, warm, and the deadpan "well." |
| `poses` | Hello, over here, aha!, hmm, noting it down, thinking pebbles (outfit A) |
| `in-use` | The host presenting a "What is a game loop?" slide, with a lower-third name banner and a notebook-scrap doodle that adds "ideally." |

```sh
npm run still -- otter-host-sheets               # every page and format
npm run still -- otter-host-sheets poses wide    # one page, one format
```

## Choices the brief left open

- Expression, pose and in-use sheets still use outfit A (professor) until an outfit is chosen.
- "Otto" on the name banner is a placeholder name.
- Round 2 gives the sweater and hoodie sleeves, so they don't read as another vest.
- Round 3 keeps round glasses on every look so only the clothes change, and shows them in the wave pose so the notebook doesn't hide the chest. The cardigan is an open button cardigan, worn loose over a tee.
- Round 4 shows the tee in a standing pose with the notebook at his side, so the print isn't covered. The explosion prints stay clearly in-game: comic and pixel effects, screen shake, and a footnote on the slogan.
- Round 5 redraws the battle video's explosion look as a still print rather than importing its animated `Explosion` (a still doesn't import from a video). The gunship silhouette copies that video's helicopter body outline. Jackets worn over a print hang wider open so it shows.
- Round 7 keeps the settled charcoal print tee under every new jacket, so only the layer changes, and spreads the five kept prints across them. Accessories go on the two kept jackets. The pins (pixel heart, in-game blast, star) keep to the series' game theme. Hats and scarves are left out, after the beanie and the naturalist's scarf were ruled out.
- Round 8 adds a close-up page, since shoes are small from the front. The high-tops have a teal padded collar and no toe cap or sole stripe, to keep clear of any one well-known sneaker.
- The figure is drawn without outlines except a thin one on the arms, so they read against the body.

## Files

- `still.tsx`: the still set's definition and its pages.
- `Pages.tsx`: the sheets.

## Shared code

Uses `lib/still.ts` and `npm run still` (with `--out`), both added for this set, `lib/sheet.tsx` (the sheet layout, first written here and promoted when the Holt set needed it) and `FONT` from `lib/text.tsx`. The otter was drawn here and then promoted to `lib/otter/` (`Otter.tsx` for the figure, outfits, expressions and poses; `Props.tsx` for the notebook, pencil and pebble; `Prints.tsx` for the tee prints) so videos can use the host.

## Assets and licenses

No external assets: everything is drawn in code. Text uses Arial Black and Arial (see the main README). The images are CC BY 4.0, like the videos.
