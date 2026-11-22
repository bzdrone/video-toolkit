# Video Toolkit

A toolkit for making videos with code, and the series of videos made with it.

- **The toolkit** (`lib/`) turns code into finished video: frames drawn as SVG, sound and music synthesized in TypeScript, encoded to MP4 in several aspect ratios.
- **The videos** (`videos/`) are a growing series, each in its own folder, made to be published. Each new video reuses the toolkit and adds to it.

Nothing here is generated from text prompts. Every video is reproducible, editable and versionable: change a line, re-render.

![Frames from the battle victory video](videos/2026-11-22-battle-victory/preview.jpg)

## Videos

| Date | Video | Formats |
|---|---|---|
| 2026-11-22 | [Battle victory](videos/2026-11-22-battle-victory/) — a gunship-and-tanks assault on an enemy base | wide, vertical |
| 2026-11-22 | [Town sweep](videos/2026-11-22-town-sweep/) — a top-down arcade level played by a small game simulation | square, wide, vertical |

## Getting started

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

## How it works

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

```
lib/                     the toolkit, shared by every video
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

To make a new video, or to change the toolkit, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Assets and licenses

Each video's README records the source and license of any asset it uses. So far no video uses external assets: art is drawn in code and sound is synthesized.

Text uses Arial Black and Arial, which are not bundled. `lib/render/rasterize.tsx` looks for them where Windows and macOS install them, and where Debian/Ubuntu's `ttf-mscorefonts-installer` package puts them. If they aren't found, resvg uses the installed system fonts and titles render in a substitute bold sans-serif (Liberation Sans or DejaVu Sans), so they will look different from the previews.

## Where this is going

- **Publishing the series:** the videos are meant to be published online, in the formats each platform needs.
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

[MIT](LICENSE)
