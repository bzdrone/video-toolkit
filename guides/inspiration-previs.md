# Inspiration previs

How to make one kind of video: a 2D gameplay previs of an original game abstracted from a game we love. The approach was worked out on [Command Seat](../videos/2026-11-23-command-seat/), and is refined with each new one. These videos carry the `inspiration` and `previs` tags.

## The idea

Take a game we love and say clearly which one it is. Find the idea that makes it special, and build an original game around that idea. Then show a short 2D gameplay previs of the new game: a few key moments of it being played. It should look good and make sense to people who don't make games.

The video is a previs: it shows how a game in that style would look and feel to play, as inspiration for making one. It isn't a tribute, a review or a remake.

## Naming the inspiration

Every video of this kind names the game that inspired it, in its README and in its video log summary. The README has an Inspiration section saying what was kept from that game and what was left behind.

The video itself shows only the new game: its own name, setting, factions, units and look.

## Abstracting a game

Work through these with the person before writing the brief. Each answer goes into the brief.

1. **The core idea.** What do you do in this game that no other game quite does? One sentence. For Command Seat: *you drive a combat vehicle yourself, and you also command other vehicles, from the same seat.*
2. **How it actually works.** The details that make the idea what it is. Ask; don't assume genre conventions. For Command Seat, the answers were point and select (not box select) and no separate commander view, and both changed the video.
3. **What carries over.** The mood or setting that's part of why the game sticks, at the level of a genre: "a Cold War fought in space", not the original's factions or story.
4. **What's left behind, and renamed.** The original's title, factions, characters, units, resources, missions, levels, art, music and interface look. Everything is redesigned and renamed. If something still reads as the original, change it.
5. **The new game's identity.** A name, two sides or a cast, an art style that suits the setting, and a resource or goal if the idea needs one.

## The brief

A brief for this kind of video has these parts. [Command Seat's README](../videos/2026-11-23-command-seat/README.md) has a worked example.

- **Inspiration:** the game, and its core idea in one sentence.
- **The new game:** what you do, said without the original's terms.
- **Setting.**
- **Art style:** one clear style, with a palette.
- **How it plays (shown, not told):** the view, the controls as the viewer will see them, and what the HUD shows.
- **Key moments:** four to six beats that show the core idea, in the order they happen in play.
- **Units or cast:** each one with a distinct silhouette.
- **Captions:** as few as possible. The game should explain itself.
- **Length and format.**
- **Sound.**

## House style

- **2D,** with one art style that suits the setting and holds up at a glance. Previs doesn't mean blockout: it should look like a game people would want to play.
- **The HUD carries the mechanics.** Menus, markers, counters and the radar or map show what the player is doing, so captions can stay at two or fewer.
- **Title and end cards** in the art style. The end card points to "what's next" in the new game's world.
- **In-game explosions** where the action calls for them.
- **Standalone.** Each video is a self-contained short in `videos/`. It can be spliced into an episode of [The Holt](../shows/the-holt/README.md), but it knows nothing about the show.
- **Wide first,** at about 45–60 seconds.

## How it's built

- **The action is scripted, not simulated.** A `timeline.ts` holds the moments, unit waypoints, commands, shots and camera keyframes, all keyed to the music's beat grid.
- **Check the script before drawing it.** A `summary.ts` prints the events and checks the things that go wrong:
  - whatever the player points at is on screen;
  - vehicles don't drive through each other;
  - counters such as resources make sense;
  - top speeds are believable.
- **The camera** follows the player, but frames what each moment needs, pulling back when an order goes off screen.
- **Sound comes from the same event lists** as the picture: commands, shots and blasts.
- **Shared code:** if a second video needs pieces of the first (the waypoint track, the poster palette, the HUD widgets), move them to `lib/`, as the [contributing guide](../CONTRIBUTING.md#sharing-code-between-videos) describes.

## 3D versions

A previs video can get a 3D companion that replays the same game: models built in Blender, the scene rendered in Godot, the HUD and soundtrack from the 2D video. [Town sweep 3D](../videos/2026-11-23-town-sweep-3d/) was the first and shows the pipeline; [Command Seat 3D](../videos/2026-11-24-command-seat-3d/) adds a chase camera and a toon look that keeps the 2D art style.

- **Same game, same timing.** Promote the 2D video's simulation or timeline, HUD and soundtrack to `lib/<game>/` so both videos read them, and check the 2D video renders byte for byte the same afterwards.
- **Export, then build.** A script writes the level and every tick as JSON. Blender builds the models from Python, headless. Godot loads them at runtime and sets each frame from the ticks.
- **Every frame a pure function of the frame number:** effects computed from their age with seeded randomness, no particles or physics, so any frame can be rendered alone and matches a full run.
- **Keep the 2D video's camera idea** (a fixed camera stays fixed), the palette, and the HUD, unless the person asks for a different view (Command Seat 3D uses a chase camera). The HUD is drawn by the toolkit over Godot's frames.
- **Compute what moves in TypeScript and let Godot play it back:** poses, the camera and the events go into the exported JSON. When the camera moves, project world-anchored HUD pieces (reticle, brackets, menus) with the same maths as Godot's camera, at the same whole frame.
- **Save each model as its own file** (`.glb` and `.blend`), even parts Godot assembles into one thing, such as a base.
- **Draw small things larger than life** (items, vehicles), as in 2D.

## Lessons so far

From Command Seat:

- Ask exactly how the core idea works before drafting. Selection and views were both wrong in the first draft of the brief.
- Captions at the bottom of the screen covered the action. They sit at the top centre, between the HUD panels.
- Units drawn at their true size next to the base were too small to read. Draw hardware a little larger than its footprint.
- Check for vehicles crossing each other's paths; the first render had the scout drive through the player.

From Town sweep 3D:

- A tilted 3D camera sees past the map. Build filler scenery beyond it, and dim what's outside the play area (by world position, from the depth buffer) so the board still reads.
- Godot's glow bloom and fog made the whole first render milky. Keep bloom off and fog light.
- Unshaded spheres draw as flat discs. Fire and smoke puffs need a core-to-rim shader with a soft edge.
- An effect that keys off an end frame (such as an item's "about to expire" blink) also fires when the end comes early (the item is collected). Check what the end frame means.
- Render a few frames alone and compare them with the same frames from a full run, to prove the frame loop saves the frame it just set.

From Command Seat 3D:

- A chase camera can't see everything a 2D overview did. Check that whatever the player points at is on screen (a `summary.ts` that projects through the camera) before building, and adjust the aim or camera where it isn't: here the player looks at the factory during the build.
- A camera that follows the aim through a straight-line glide flips when the target is behind. Turn the aim through angles instead, and give the camera a spring with a few frames' lead so it arrives with the reticle.
- The 3D camera sees further than the 2D frame. Units that waited off screen in 2D need hiding until they move.
- Effects sized for a top-down view balloon near a low camera (dust, touchdown puffs). Shrink them, and check frames where they pass close to the lens.
- Something planted straight ahead of the player is hidden by the player's own vehicle from a chase camera. Swing the camera round for the closing shot.
- In a toon shader, mesh outlines from the depth buffer need the Laplacian of 1/z (flat at any angle) rather than of depth, or the ground fills with lines. Fade outlines with distance, or small far objects turn into specks.

From Wheels Up:

- Ask what the thrill of the game is, not just its mechanics. Here the chase was the backdrop and the jet the payoff, and the first cut spent too long flying. The flight was cut to about 9 seconds.
- At the camera's first zoom the cars read as map pins. Frame a top-down driving game so a car is about a twentieth of the screen width (around 90 px at 1080p).
- Road vehicles need routes along the streets, not free curves: rounded corners, with distance keyed to frames at landmarks (corners, the gate on the beat). The summary checks cornering force, overlaps as oriented boxes, and that the jet clears the jeeps.
- A large world has to be cut into cells serialized once, or resvg draws thousands of off-screen shapes every frame.
- When the person asks for shared assets across games, draw new vehicles and scenery straight into `lib/topdown/` in the established style, rather than in the video.

## Still open

- **Vertical versions.** Command Seat is wide only.
- **Whether every video shares a HUD language,** or each new game designs its own.
