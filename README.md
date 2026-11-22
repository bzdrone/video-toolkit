# Video Toolkit

A growing collection of videos built from code. Each video lives in its own folder under `videos/`; code that more than one video needs lives in `lib/`.

Videos here are built from code, not generated from text prompts. That makes them reproducible, editable, and versionable: change a line, re-render.

![Frames from the battle victory video](videos/2026-11-22-battle-victory/preview.jpg)

## Videos

| Date | Video | Formats |
|---|---|---|
| 2026-11-22 | [Battle victory](videos/2026-11-22-battle-victory/) — a gunship-and-tanks assault on an enemy base | wide, vertical |
| 2026-11-22 | [Town sweep](videos/2026-11-22-town-sweep/) — a top-down arcade level played by a small game simulation | square, wide, vertical |

## Layout

```
lib/                     shared by every video
  video.ts               the Video contract and common formats
  anim.ts path.ts        easing, interpolation, springs, smooth keyframe paths
  random.ts              seeded hash noise and PRNG
  audio/dsp.ts           oscillators (sine, saw, pulse), noise, filters, reverb, mixing, limiter, WAV
  audio/instruments.ts   synthesized drums, bass, pad, brass
  audio/sfx.ts           sound effects used by several videos (explosion)
  text.tsx               font stack and shadowed text label
  render/                CLI, worker pool, SVG cleanup and rasterizing
videos/
  <date>-<slug>/         one video: video.tsx, its scenes, art, sound, README, preview.jpg
```

### Adding a video

1. Create `videos/<date>-<slug>/`, dated the day the video is started (e.g. `2026-12-03-orbit-explainer`). The date keeps folders in order; the CLI also accepts just the slug.
2. Add `video.tsx` whose default export is `defineVideo({...})` from `lib/video.ts`: title, fps, length, formats, a `Frame` component that returns one `<svg>` frame, and optionally a `soundtrack()` returning a mono buffer.
3. Render, check the output, then add a `README.md` (what it shows, its files, assets and licenses) and a `preview.jpg`, and add a row to the table above.

### Sharing code between videos

- Each new video should look for ways to grow the shared code and assets: reuse what's in `lib/`, extend it where the new video needs a bit more, and promote pieces from earlier videos that it can use. Don't force it. A video that shares nothing is fine, and an abstraction made to share one thing is worse than a little duplication.
- Code starts in the video that needs it. Move it to `lib/` when a second video wants it, generalizing only as far as both need.
- Each video's README lists what it took from, added to or promoted into `lib/`, and names likely candidates for promotion.
- Shared code is used by finished videos. After changing anything in `lib/`, run `npm run typecheck` and re-render the affected older videos (or at least key frames with `npm run frame`) to check they still work. If a change would alter how a finished video looks or sounds, prefer an option with the old behaviour as the default.
- A video never imports from another video's folder. Copy it, or promote it to `lib/`.

## The pipeline

No video framework. Each frame is a pure function of the frame number:

```
React components ──renderToStaticMarkup──▶ SVG ──resvg──▶ RGBA pixels ──pipe──▶ ffmpeg ──▶ MP4
                                                          synthesized WAV ──────┘
```

- **React** (MIT) is used only as a templating language for SVG; nothing runs in a browser.
- **resvg** (`@resvg/resvg-js`, MPL-2.0) rasterizes each frame in-process.
- **ffmpeg** (installed system-wide; LGPL/GPL) encodes H.264 + AAC.
- **Audio** is synthesized in TypeScript (oscillators and seeded noise) and mixed from the same event data that drives the picture, so sound and image stay in sync.
- **tsx** runs the TypeScript scripts.

Everything is deterministic: rendering the same frame twice gives the same pixels. Frames render in parallel on worker threads, and each frame averages 4 sub-frames across half a frame interval for motion blur.

### Setup

Requires Node 24+ and ffmpeg on `PATH`:

| Platform | Install ffmpeg |
|---|---|
| Windows | `winget install Gyan.FFmpeg` |
| macOS | `brew install ffmpeg` |
| Debian/Ubuntu | `sudo apt install ffmpeg` |

Set `FFMPEG` to the executable's path if it isn't on `PATH`.

```sh
npm install
npm run videos                                   # list videos
npm run render                                   # newest video, every format
npm run render -- battle-victory                 # a video by folder name or its ending
npm run render -- battle-victory wide            # one format
npm run render -- --scale 0.5                    # half-resolution draft
npm run render -- --blur 1                       # no motion blur (faster)
npm run frame -- battle-victory 360,780 vertical # PNGs of single frames
npm run audio -- battle-victory                  # soundtrack only
npm run typecheck
```

Output goes to `renders/<video>/<format>.mp4`, frames to `renders/<video>/frames/`, and soundtracks to `out/<video>/soundtrack.wav`. Rendered output is not committed.

### resvg caveat

resvg 2.6 panics instead of skipping some degenerate content:

- an element with `opacity` that lies entirely outside the frame,
- a zero-size transform such as `scale(1 0)`,
- a blur filter inside a group whose opacity is close to zero.

`lib/render/rasterize.tsx` rewrites shape `opacity` as `fill-opacity`/`stroke-opacity`, drops empty rects, and gives every group with `opacity` an oversized, all-but-invisible first child so its bounds overlap the frame. When writing components, prefer inherited `fillOpacity`/`strokeOpacity` on groups, skip drawing at zero scale, and fade filtered shapes individually. If a render panics, render the failing frame with `npm run frame` and remove elements until it stops.

## Assets and licenses

Each video's README records the source and license of any asset it uses. So far no video uses external assets: art is drawn in code and sound is synthesized.

Text uses Arial Black and Arial, which are not bundled. `lib/render/rasterize.tsx` looks for them where Windows and macOS install them, and where Debian/Ubuntu's `ttf-mscorefonts-installer` package puts them. If they aren't found, resvg uses the installed system fonts and titles render in a substitute bold sans-serif (Liberation Sans or DejaVu Sans), so they will look different from the previews.

## Other tools to consider

| Tool | Good for |
|---|---|
| **Motion Canvas** / **Manim** | Clean technical animation, diagrams, step-by-step concepts |
| **ffmpeg** | Cutting, captions, aspect-ratio variants, stitching screen recordings |
| **Blender Python** | Previs: blocking out cameras, simple scenes, animatics |
| **Unreal Sequencer via Python** | Previs inside the engine |
| **Text-to-speech + subtitle files** | Narration and captions |

Not every tool needs to be adopted. Pick them as real videos call for them.

## Intended uses

- Social media posts in multiple aspect ratios from one source
- Clips and animated diagrams for work presentations
- Explainers for technical concepts
- Previs: camera blockouts, animatics, storyboard frames
- Devlogs and portfolio material from other projects

## License

[MIT](LICENSE)
