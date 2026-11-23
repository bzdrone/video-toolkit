# The Holt: set and episode flow

A first visual pass at [the Holt](../../shows/the-holt/README.md), the otter host's home set and a repeatable episode format.

## Brief

> Another type of exploration: an episode format that can be used repeatedly.
>
> **Framework:** a playhouse-style home base with cutaways to shorts that fit the episode's topic. Each episode opens with a "what are we building today?" beat. The otter hosts from the Holt, a home set with a topic wheel and a TV that plays the short.
>
> **Recurring episode flow:** cold open naming the episode and topic → warm greeting → "So… what are we building today?" as the topic wheel spins → a notebook-card explanation of one idea → "Let's take a look!" and a zoom into the TV → the related short → zoom back out, react to the short, ask viewers a question, and sign off.

## Pages

Wide (1920x1080) only for now: the format is designed wide first.

| Page | Shows |
|---|---|
| `set` | The Holt with its parts labelled: topic wheel, window onto the river, pebble shelf (one missing), lantern, TV, the host |
| `storyboard` | One panel per beat of the episode flow, for an example episode, "What is a game loop?", whose short is Town sweep |

```sh
npm run still -- holt-set
npm run still -- holt-set storyboard
```

## Choices the brief left open

- The Holt as a riverbank den: an earthy arched room, a wooden floor and a teal rug, a round window onto the river and reeds, and a hanging lantern.
- The topic wheel's eight wedges: loops, randomness, levels, lives, systems, ideas, explosions (in games) and pitching, each a simple icon.
- A chunky TV on a low cabinet. After the short, its screen shows the question for viewers.
- A pebble shelf with one pebble missing, for the host's running gag.
- The example episode's short is Town sweep, a level played by a game simulation, which suits game loops. The storyboard draws a stand-in for it; in an episode the real video plays.
- The host wears the cardigan over the tilted-gunship tee.

## Files

- `still.tsx`: the still set's definition and its pages.
- `Pages.tsx`: the labelled set and the storyboard.
- `Holt.tsx`: the set (room, window, pebble shelf, lantern, topic wheel, TV), the title card, notebook card, speech bubble, the short's stand-in, and a camera for zooms.

## Shared code

Uses `lib/otter/` for the host, and `lib/sheet.tsx` for the storyboard page, promoted from the otter host sheets for this set. `Holt.tsx` is the candidate for `lib/` once the first episode is built.

## Assets and licenses

No external assets: everything is drawn in code. The images are CC BY 4.0, like the videos.
