# Video Toolkit

A toolkit for rendering videos, music, and still images from code, and a collection of work made with it.

- **The toolkit** (`lib/`) draws frames and mixes audio from code. It can render MP4 videos in several aspect ratios and export standalone soundtracks as WAV.
- **The videos** (`videos/`) are a growing series, each in its own folder, made to be published. Each new video reuses the toolkit and adds to it.
- **Music** (`music/`) is rendered from a score written in code. Instruments are synthesized or played using licensed samples of individual notes and drum hits. The code performs and mixes the arrangement locally; no generative audio model is used. See the [music guide](guides/music.md) and [how to build Toccata, Thrashed](music/2026-11-28-toccata-thrashed/README.md#build-and-listen).
- **Stills** (`stills/`) are still images drawn the same way, such as character sheets, storyboards, slides and sprite sheets for games, rendered to PNG.
- **Characters and shows** (`characters/`, `shows/`) are written briefs for recurring hosts and reusable episode formats. They're explored in stills before videos use them (see [Exploring characters and formats](#exploring-characters-and-formats)).

The series has two kinds of video, and each video says which it is:

- **Code-rendered:** the video is ordinary code, usually written by an AI coding agent from a short brief and reviewed by a person, and the toolkit draws every frame and produces the audio from synthesis or credited instrument samples (see [How videos are made](#how-videos-are-made)). No model generates the pictures or sound. Because the result is code, the video is reproducible, editable and versionable: change a line, re-render.
- **Model-generated:** a video generation model produces the footage from prompts or reference images. These videos are not reproducible from code. A video can also be *mixed*: code-rendered, with model-generated parts.

So far every video is code-rendered. See [AI-ASSISTANCE.md](AI-ASSISTANCE.md) for the shared AI notice, and the supplemental notices for [music](AI-ASSISTANCE-MUSIC.md) and [video generation](AI-ASSISTANCE-VIDEO.md) for this project's details.

## Videos

| | Video | Kind | Formats |
|---|---|---|---|
| <a href="videos/2026-12-02-wheels-up-3d/"><img src="videos/2026-12-02-wheels-up-3d/thumb.jpg" width="240" alt="Wheels Up 3D: seen from the side, a fuel truck explodes beside the runway as the jet rolls for takeoff, with the speedometer and minimap"></a> | **[Wheels Up 3D](videos/2026-12-02-wheels-up-3d/)** (2026-12-02)<br>Wheels Up replayed in 3D from a chase camera: models built in Blender, a toy-town look rendered in Godot | Code-rendered | wide |
| <a href="videos/2026-12-02-wheels-up/"><img src="videos/2026-12-02-wheels-up/thumb.jpg" width="240" alt="Wheels Up: a jet fighter flying over a top-down city between clouds, with the speed and altitude readout and minimap"></a> | **[Wheels Up](videos/2026-12-02-wheels-up/)** (2026-12-02)<br>A previs for a sandbox game inspired by <i>Grand Theft Auto</i> (1997): a stolen muscle car crashes an air base gate, and the driver takes off in a jet | Code-rendered | wide |
| <a href="videos/2026-11-24-command-seat-3d/"><img src="videos/2026-11-24-command-seat-3d/thumb.jpg" width="240" alt="Command Seat 3D: the player's teal vehicle seen from behind on a lunar ridge, with explosions ahead and the HUD and radar"></a> | **[Command Seat 3D](videos/2026-11-24-command-seat-3d/)** (2026-11-24)<br>Command Seat replayed in 3D from a chase camera: models built in Blender, a poster-style toon look rendered in Godot | Code-rendered | wide |
| <a href="videos/2026-11-23-town-sweep-3d/"><img src="videos/2026-11-23-town-sweep-3d/thumb.jpg" width="240" alt="Town sweep 3D: a 3D town of low-poly buildings seen from above at an angle, with an explosion and the score panels"></a> | **[Town sweep 3D](videos/2026-11-23-town-sweep-3d/)** (2026-11-23)<br>Town sweep's level replayed in 3D: models built in Blender, the town lit and rendered in Godot | Code-rendered | wide |
| <a href="videos/2026-11-23-command-seat/"><img src="videos/2026-11-23-command-seat/thumb.jpg" width="240" alt="Command Seat: teal vehicles fighting red ones across a lunar ridge, with the HUD and radar"></a> | **[Command Seat](videos/2026-11-23-command-seat/)** (2026-11-23)<br>A previs for a drive-and-command game style inspired by <i>Battlezone</i> (1998): a Cold War on the Moon, drawn like a space-race poster | Code-rendered | wide |
| <a href="videos/2026-11-22-navier-stokes/"><img src="videos/2026-11-22-navier-stokes/thumb.jpg" width="240" alt="Did an AI crack Navier-Stokes: the otter host shrugging beside a tangled chalkboard"></a> | **[Did an AI crack Navier-Stokes?](videos/2026-11-22-navier-stokes/)** (2026-11-22)<br>An unverified AI-assisted explainer experiment about a Navier–Stokes priority dispute | Code-rendered | wide, vertical |
| <a href="videos/2026-11-22-battle-victory/"><img src="videos/2026-11-22-battle-victory/thumb.jpg" width="240" alt="Battle victory: a gunship over a burning enemy base at dusk"></a> | **[Battle victory](videos/2026-11-22-battle-victory/)** (2026-11-22)<br>A gunship-and-tanks assault on an enemy base, from base building to the final explosion | Code-rendered | wide, vertical |
| <a href="videos/2026-11-22-town-sweep/"><img src="videos/2026-11-22-town-sweep/thumb.jpg" width="240" alt="Town sweep: a top-down town map with the score panel"></a> | **[Town sweep](videos/2026-11-22-town-sweep/)** (2026-11-22)<br>A top-down arcade level, played by a small game simulation | Code-rendered | square, wide, vertical |

## Getting started

### Try it

Rendering a single frame needs only Node 24+ (no ffmpeg) and takes a few seconds:

```sh
npm ci
npm run frame -- town-sweep 330 wide
```

Open `renders/2026-11-22-town-sweep/frames/wide-330.png`: a frame from the middle of the town sweep level. Try other frame numbers, comma-separated, or `vertical` and `square` instead of `wide`.

### Full setup

Rendering whole videos also needs ffmpeg on `PATH`. A full 2D render takes about a minute per format on a desktop. Start with a named 2D video such as Battle victory: `npm run render` without a name selects the newest video, which is currently a 3D project and needs its Blender/Godot frames built first. See the [3D previs guide](guides/3d-previs.md) and the selected video's README for that setup.

| Platform | Install ffmpeg |
|---|---|
| Windows | `winget install Gyan.FFmpeg` |
| macOS | `brew install ffmpeg` |
| Debian/Ubuntu | `sudo apt install ffmpeg` |

Set `FFMPEG` to the executable's path if it isn't on `PATH`.

```sh
npm ci
npm run videos                                   # list videos
npm run render -- battle-victory wide            # first full render: 2D, one format
npm run render -- battle-victory                 # all formats; use the folder name or its ending
npm run render -- battle-victory wide --scale 0.5 # half-resolution draft
npm run render -- battle-victory wide --blur 1    # no motion blur (faster)
npm run frame -- battle-victory 360,780 vertical # PNGs of single frames
npm run audio -- battle-victory                  # soundtrack from a video in videos/
npm run audio -- toccata-thrashed                # standalone piece from music/
npm run samples                                  # download recorded samples some music needs (~630 MB on disk)
npm run stills                                   # list still sets
npm run still -- otter-host-sheets poses wide    # a still set's pages as PNGs (all pages and formats by default)
npm run site                                     # build the video log -> out/site/
npm run site:serve                               # local preview at http://127.0.0.1:4173/
npm run typecheck
npm run test:ignore                             # check Git's output-ignore rules
npm run test:samples                            # test sample download helpers offline
```

Music and video share the same output directories: WAVs go to `out/<name>/soundtrack.wav`, and MP4s (including optional music title-card videos) go to `renders/<name>/<format>.mp4`. Frames go to `renders/<name>/frames/`, still images to `renders/<still>/<page>-<format>.png`, and the video log to `out/site/`. Rendered output is not committed, except for the documented review images.

`npm run samples` downloads and extracts third-party archives using `curl`, `tar`, and `unzip`, then prepares the drum samples using ffmpeg. It gives each download a fresh scratch directory under `samples/` and cleans that directory up afterward. Run it only if you trust the sources and tools, in a working directory you control; do not use symlinks in the sample tree. The guitar and bass archives have SHA-256 checks; the drum kit is pinned to a Git commit but its downloaded archive has no checksum check. Existing sample directories are reused without rechecking their contents. Extraction and decoding are not sandboxed.

## How it works

No video framework. Each frame is a pure function of the frame number:

```
React components ──renderToStaticMarkup──▶ SVG ──resvg──▶ RGBA pixels ──pipe──▶ ffmpeg ──▶ MP4
                                                          synthesized WAV ──────┘
```

- **React** (MIT) is used only as a templating language for SVG; nothing runs in a browser.
- **resvg** (`@resvg/resvg-js`, MPL-2.0) rasterizes each frame in-process.
- **ffmpeg** (installed system-wide; LGPL/GPL) encodes H.264 + AAC.
- **Audio** is rendered in TypeScript from synthetic instruments, effects, and licensed instrument samples. A soundtrack can use the same event data as the picture, or be rendered as a standalone WAV.
- **tsx** runs the TypeScript scripts.
- **marked** (MIT, with a separate Markdown notice in its license file) turns the video summaries' Markdown into HTML for the video log.

Code-rendered frames are designed to be deterministic for the same inputs and environment; installed fonts, tool versions and 3D rendering environments can affect results across machines. Frames render in parallel on worker threads, and each frame averages 4 sub-frames across half a frame interval for motion blur.

**3D videos** add two tools before that pipeline: **Blender** builds the models from Python, and **Godot** renders the scene to PNG frames, which the video's frame component then draws as an image with the HUD over it. Both are driven from code, so the 3D videos stay reproducible, and the pipeline that drives them is shared in [`lib/3d/`](lib/3d/README.md). The [3D previs guide](guides/3d-previs.md) describes the process, and each video's README says how to build its frames. [Town sweep 3D](videos/2026-11-23-town-sweep-3d/) was the first; [Command Seat 3D](videos/2026-11-24-command-seat-3d/) adds a chase camera and a toon look (palette colours, halftone shading and ink outlines) that keeps a 2D video's art style; [Wheels Up 3D](videos/2026-12-02-wheels-up-3d/) follows a car down roads and a jet into the air.

```
lib/                     the toolkit, shared by every video
  video.ts               the Video contract and common formats
  still.ts               the Still contract: named pages of still images
  anim.ts path.ts        easing, interpolation, springs, smooth keyframe paths
  random.ts              seeded hash noise and PRNG
  tags.ts                the curated tags videos can carry
  videos.ts              finding and loading the videos in videos/
  audio/dsp.ts           oscillators (sine, saw, pulse), noise, filters, reverb, mixing, limiter, WAV
  audio/instruments.ts   synthesized drums, bass, pad, brass
  audio/sfx.ts           sound effects used by several videos (explosion)
  audio/guitar.ts        plucked-string electric guitar, power chords, amp distortion
  audio/kit.ts           a recorded acoustic drum kit (samples fetched by `npm run samples`)
  audio/sampler.ts       plays recorded pitched instruments: nearest key re-pitched, dynamics, alternate takes
  audio/sampled-guitar.ts  a recorded electric guitar, played clean into the amp in guitar.ts
  audio/sampled-bass.ts  a recorded electric bass
  audio/samples.ts       where sample libraries live, and download and decode helpers
  color.ts               colour helpers (shade)
  text.tsx               font stack and shadowed text label
  sheet.tsx              sheet pages for stills: notebook-paper background, heading, grid, captions
  otter/                 the otter host (characters/otter-host): figure, outfits, expressions, poses, props, tee prints
  explainer/             the host explaining at a chalkboard: script format, scene and soundtrack
  topdown/               top-down art for sandbox games in the Town sweep look: vehicles, items, cars, a jet, people, buildings and trees
  render/                CLIs (videos and stills), worker pool, SVG cleanup and rasterizing
  town-sweep/            Town sweep's game (simulation, town, HUD, soundtrack), shared by its 2D and 3D videos
  command-seat/          Command Seat's game (script, terrain layout, HUD, posters, palette, soundtrack), shared by its 2D and 3D videos
characters/<name>/       design briefs for recurring characters, such as hosts
shows/<name>/            episode formats: the structure, set and segments a series repeats
site/                    the video log: a static website built from the videos
videos/
  <date>-<slug>/         one video: video.tsx, its scenes, art, sound, README, preview.jpg
music/
  <date>-<slug>/         one standalone piece: audio.ts, README with prompt and credits, title-card video.tsx
stills/
  <date>-<slug>/         one set of still images: still.tsx, its pages and art, README
guides/                  how-tos for particular kinds of video, and for sprite sheets
renders/                 not committed: what you look at
  <video>/               <format>.mp4, and frames/<format>-<frame>.png
  <still>/               <page>-<format>.png
out/                     not committed: build output
  <video>/               soundtrack.wav
  site/                  the video log, ready to host
samples/                 not committed: recorded instrument samples, fetched by `npm run samples`
local/                   not committed: this machine's settings, such as hosting targets
```

Source lives in `videos/`, `stills/` and `lib/`. Written briefs live in `characters/` and `shows/`. Normal render output goes to ignored `renders/` or `out/` and can be rebuilt from source. The tracked images are each video's `preview.jpg` and `thumb.jpg`, plus the Command Seat 3D `models.jpg` review sheet. Still sets are committed as code only, never as rendered sheets. Git also ignores common rendered audio, video, PNG frames, and generated 3D model formats outside those output folders; ignore rules do not prevent force-adding files.

## Video log

`npm run site` builds a small static website from the videos: no server code, just files that any static host can serve. The optional preview server binds to IPv4 loopback only; it is for trusted local builds, not internet-facing hosting. A video marked `doNotPublish` is left out (see [CONTRIBUTING.md](CONTRIBUTING.md#when-a-video-doesnt-work-out)).

- **Home page:** every video, newest first, with its thumbnail, date, length, short summary and tags, and a search box that filters as you type (titles, summaries and tags).
- **A page per video:** a player that loads nothing until you press play, a switch between the formats (vertical by default on phones), and download links.
- **A page per tag**, an index of tags, and an Atom feed (`feed.xml`) so people can follow new videos.
- **Share previews:** each page has Open Graph tags, so a shared link shows the thumbnail and title.

Render the videos first; the build copies the renders and pulls a poster image for each format at the video's `posterFrame`. Each video's summary (Markdown), tags and poster frame live in its `video.tsx`; tags must come from the curated list in `lib/tags.ts`. Build only source you trust: the builder runs the video definitions as code and does not sanitize the HTML generated from their Markdown summaries. Builds clean their selected output and give media full SHA-256 filenames, so removed videos/formats cannot linger in a new artifact. `--out out/site-candidate` builds a separate review candidate without replacing `out/site/`.

Links between pages are relative and point at `index.html` files directly, so the site works from any folder of a static host. To build for publishing, pass the hosting target: `npm run site -- --target development` takes the site's public address from operator-supplied settings in `local/hosting/development.json` (see [publishing the video log](site/PUBLISHING.md)). `--base-url https://example.com/videos/` sets the address directly instead. Either way, the feed and share previews use absolute links.

This project owns the site content, media and deployable artifact (`out/site/`). Hosting supplies infrastructure and deployment settings, not content. The intended direction is hosting-owned deployment tooling; the existing project-owned publisher remains in place pending migration. `npm run site:publish -- ...` previews the artifact by default and writes a new release manifest; uploads require explicit approval, `--upload` and the approved `--manifest-sha256`. Upload to an enabled public target can publish immediately and requires explicit public-publication approval. `npm run site:test` runs the offline artifact, publisher and player tests. See [publishing the video log](site/PUBLISHING.md) for candidate builds, exact commands, target settings, verification and removal limitations. Production publishing requires CI/CD.

The look is a plain blog style in `site/static/theme.css`. Colours and fonts are variables at the top of that file (with a dark mode), so re-skinning the site means changing them; site-wide settings such as the title are in `site/config.ts`.

## How videos are made

The expected workflow is a person directing an AI coding agent (such as Claude Code) that can edit files, run commands and look at images:

Using AI agents is at your own risk. Agents act with your permissions: they can run commands, change or delete files, expose data, and follow malicious instructions. Run them only in an environment you control and are prepared to lose, such as a container, VM, or disposable account, and review what they do. The author accepts no liability; see the [license's warranty disclaimer](LICENSE).

1. **Brief.** Describe the video in a few sentences: what happens, roughly how long, which formats, the style, and whether it has sound or music. Each video's README starts with the brief it was made from.
2. **Build.** The agent writes the video's code in a new folder under `videos/`, reusing the toolkit in `lib/` and adding to it where that makes sense. It follows the checklist in [AGENTS.md](AGENTS.md).
3. **Check.** The agent renders sample frames in every format, looks at them, fixes what's wrong, then renders the full video and checks frames taken from the finished files.
4. **Review.** You watch and listen to the result and ask for changes: "extend the opening", "the models look too basic", "make the enemies fight back". The agent repeats steps 2–3.
5. **Commit.** When you're happy, commit the code. The rendered videos stay out of Git; anyone can re-render them.

Some kinds of video have a guide in `guides/` with the extra steps and house style they need:

- [Inspiration previs](guides/inspiration-previs.md): an original game abstracted from a game we love (named as the inspiration), shown as a 2D gameplay previs.
- [3D previs](guides/3d-previs.md): a 3D companion to a 2D previs that replays the same game, with models built in Blender, the scene rendered in Godot, and the 2D video's HUD and soundtrack.
- [Music](guides/music.md): a standalone piece in `music/`, such as a public-domain composition arranged with a named style influence and rendered from code and licensed instrument samples. A soundtrack written for a specific video stays with that video.

**Model-generated videos** are made differently: a video generation model (listed in [AI-ASSISTANCE.md](AI-ASSISTANCE.md)) produces the footage from prompts or reference images. Their folders keep the prompts, inputs, the generator and model used, and its settings, so the process is recorded even though the footage can't be re-rendered from code. A mixed video combines both: code-rendered scenes with generated clips, images or sound. Every model-generated or mixed video's README says which parts were generated and by what.

Writing a video by hand works the same way without the agent; the toolkit doesn't depend on one. For the details of adding a video and changing the toolkit, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Exploring characters and formats

Not everything starts as a video. Recurring pieces (a host, a set, an episode format) are worked out first, so that many videos can reuse them:

1. **Write the brief.** A Markdown document describing the character or format, kept in `characters/<name>/` or `shows/<name>/`. It's a living draft: each round of feedback updates it, and Git keeps its history.
2. **Explore in stills.** A still set in `stills/` draws the options as sheets: outfits side by side, expression and pose sheets, a labelled set, a storyboard of an episode. Each round is a new page in the same still set, not a new folder, so earlier rounds stay for comparison, and the still set's README quotes the feedback that led to each one. Each character or show has one still set. The set's folder holds only the code; its sheets render to `renders/<still>/` and aren't committed.
3. **Settle and promote.** Once a design is chosen, its drawing code moves to `lib/`, so videos can use it.
4. **Use it in videos.** Videos then build on the shared pieces, and a video that doesn't work out is kept but marked not to publish (see [CONTRIBUTING.md](CONTRIBUTING.md#when-a-video-doesnt-work-out)).

So far:

| Brief | Explored in | Shared code | Used by |
|---|---|---|---|
| [The otter host](characters/otter-host/README.md): a children's-show-style host for adults who make games | [otter host sheets](stills/2026-11-22-otter-host-sheets/): outfits, prints, accessories and shoes over eight rounds, expressions, poses, tee prints | `lib/otter/`, `lib/explainer/` | [Did an AI crack Navier-Stokes?](videos/2026-11-22-navier-stokes/) |
| [The Holt](shows/the-holt/README.md): a repeatable episode format with a home set, topic wheel and a TV for shorts | [Holt set](stills/2026-11-22-holt-set/): the set, labelled, and a storyboard of the episode flow | not yet | no episodes yet |

## Limitations

These describe the toolkit and its code-rendered videos.

- **Look:** code-rendered 2D videos use illustrated SVG art; 3D previs uses Blender-built models and Godot-rendered frames. The toolkit does not provide photorealism, real footage or photos.
- **Sound:** audio is mixed in mono. It can use synthesis or individual notes and hits from licensed instrument sample libraries. There is no narration yet.
- **No captions or subtitles yet.**
- **The agent can't watch or listen.** It checks still frames and audio levels. Timing, pacing, feel and how the sound actually sounds need a person to watch and listen.
- **Output needs review.** An agent writes a lot of code quickly (the first two videos are about 3,400 and 2,500 lines on top of a 900-line toolkit). It works and renders reproducibly, but it isn't hand-polished; review it like any generated code.
- **Briefs should be original.** Videos can be in a genre or use familiar mechanics, but shouldn't recreate a specific existing game, film or character.
- **Render speed:** CPU only, about a minute per format for a 30-second 1080p video with motion blur on a desktop machine. The videos so far are around 30 seconds; much longer ones are untested.
- **SVG subset:** resvg supports static SVG well but not CSS, scripts or animation tags, and crashes on some degenerate content (see [lib/render/README.md](lib/render/README.md)).
- **Fonts:** text uses Arial Black, which isn't bundled; other systems may render titles in a substitute font (see [Assets and licenses](#assets-and-licenses)).
- **Output formats:** H.264 video with AAC audio in MP4, standalone audio in WAV, and still images in PNG.

## Assets and licenses

Each video's README records the source and license of any asset it uses, and the license of the video itself (CC BY 4.0, see [License](#license)). Art is drawn in code. Sound is synthesized, except where a README credits recorded samples: the music experiments use the MuldjordKit drum samples (CC BY 4.0) and the Black And Green Guitars and Growlybass samples (CC0), which aren't in Git and are fetched by `npm run samples`.

Model-generated footage is governed by the generating service's terms of use. A model-generated or mixed video's README records the generator, the model, the plan or account type it was made on, and what those terms allow (publication, commercial use, required attribution or labeling). Where those terms don't allow it, the generated parts aren't offered under CC BY 4.0, and the README says which license or terms apply instead.

Text uses Arial Black and Arial, which are not bundled. `lib/render/rasterize.tsx` looks for them where Windows and macOS install them, and where Debian/Ubuntu's `ttf-mscorefonts-installer` package puts them. If they aren't found, resvg uses the installed system fonts and titles render in a substitute bold sans-serif (Liberation Sans or DejaVu Sans), so they will look different from the previews.

## Where this is going

- **Publishing the series:** an approved development [video log](#video-log) is hosted; newer local videos and release-tooling changes require separate review and upload. Production CI/CD and external monitoring remain pending. The videos may also be posted elsewhere, in the formats each platform needs.
- **Episodes of the Holt:** the [episode format](shows/the-holt/README.md) built as a reusable scene, with the series' videos as its shorts.
- **Other kinds of video:** explainers for technical concepts, animated diagrams, devlogs and portfolio material from other projects, and previs (camera blockouts, animatics).
- **Audio-only episodes:** podcasts are a possibility. The audio half of the toolkit (synthesized music, effects, mixing and mastering) would carry over; spoken voice would need recording or a text-to-speech service.

Other tools could join the toolkit as real videos call for them:

| Tool | Good for |
|---|---|
| **Motion Canvas** / **Manim** | Clean technical animation, diagrams, step-by-step concepts |
| **ffmpeg** | Cutting, captions, aspect-ratio variants, stitching screen recordings |
| **Blender Python** | Previs: blocking out cameras, simple scenes, animatics |
| **Unreal Sequencer via Python** | Previs inside the engine |
| **Text-to-speech + subtitle files** | Narration and captions |

## License

- **Project code** (including each video's source): [MIT](LICENSE). Third-party dependencies and tools have their own licenses; they are installed separately and are not covered by this repository's MIT license. See the dependency list in [How it works](#how-it-works) and the installed packages' license files.
- **The videos themselves** (rendered video and audio, and the `preview.jpg` and `thumb.jpg` images in this repository): [Creative Commons Attribution 4.0 (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). You can reuse, remix and repost them, including commercially, subject to the license: provide appropriate credit to bzdrone, link to this repository and the license, and indicate changes. Check the individual work's credits for any third-party material and its terms. The current standalone music renders are not offered for publication; see their individual READMEs for their status and third-party sample credits.
