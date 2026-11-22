# Video Toolkit

Reusable building blocks for making videos with code: social posts, work presentations, explainers, previs, and more.

Videos here are built from code, not generated from text prompts. That makes them reproducible, editable, and versionable: change a line, re-render. The goal is a set of templates and workflows that turn a script and a few assets into finished video in the formats each destination needs.

![Frames from the battle victory template](docs/preview.jpg)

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
npm run render                  # both formats -> renders/*.mp4
npm run render -- wide          # one format: wide (1920x1080) or vertical (1080x1920)
npm run render -- --scale 0.5   # half-resolution draft
npm run render -- --blur 1      # no motion blur (faster)
npm run frame -- 360,780 vertical  # PNGs of single frames -> renders/frames/
npm run audio                   # soundtrack only -> out/battle-soundtrack.wav
npm run typecheck
```

Rendered output (`renders/`, `out/`) is not committed.

### resvg caveat

resvg 2.6 panics instead of skipping some degenerate content:

- an element with `opacity` that lies entirely outside the frame,
- a zero-size transform such as `scale(1 0)`,
- a blur filter inside a group whose opacity is close to zero.

`scripts/rasterize.tsx` rewrites shape `opacity` as `fill-opacity`/`stroke-opacity`, drops empty rects, and gives every group with `opacity` an oversized, all-but-invisible first child so its bounds overlap the frame. When writing components, prefer inherited `fillOpacity`/`strokeOpacity` on groups, skip drawing at zero scale, and fade filtered shapes individually. If a render panics, render the failing frame with `npm run frame` and remove elements until it stops.

## Template: battle victory

`src/battle/` is a 30-second shot of a side-scrolling war game:

1. **0–6 s, allied base.** The factory finishes a tank and rolls it out, a rifle squad leaves the barracks, and the gunship spools up and lifts off. The HUD shows the production queue.
2. **6–10 s, to the front.** The camera follows the gunship across the map over the advancing column.
3. **10–16 s, the push.** Flak, rockets on the AA turret, incoming artillery.
4. **16–26 s, the enemy defends.** Bunker guns fire on the column, an enemy tank rolls out and knocks out an allied tank, infantry deploy, and a missile launches at the gunship, which escapes with flares. The gunship and tanks destroy the defences and wear the base down.
5. **26–30 s, victory.** The base explodes in slow motion on the music's big downbeat and the victory card lands with a fanfare.

| File | Role |
|---|---|
| `timeline.ts` | Frame rate, length, tempo, key moments, slow-motion time mapping |
| `world.ts` | The battle as data: camera, unit paths, every shot, impact and explosion |
| `sounds.ts` | Sound cues derived from `world.ts` |
| `art/` | SVG components: backdrop, tanks, soldiers, gunship, base, effects |
| `Overlay.tsx` | HUD, production panel, title, flash, vignette, victory card (screen space) |
| `BattleScene.tsx` | Composes one full frame |
| `scripts/audio.ts` | Synthesizes effects and music, mixes the soundtrack |
| `scripts/render.tsx` | Renders frames on worker threads and pipes them to ffmpeg |
| `scripts/frame-worker.tsx` | Worker: renders one frame, with motion blur |
| `scripts/rasterize.tsx` | SVG cleanup for resvg, then rasterizing |

To retime the action, edit keyframes and event lists in `world.ts`; the sound follows automatically. The music is 120 BPM: the main groove starts as the gunship lifts off (beat 12), the assault starts on bar 8 (beat 32), and the big hit lands on beat 52 (frame 780). Keep those moments in `timeline.ts` on beats if you move them.

### Assets and licenses

No external assets. All art is drawn in code, and all sound and music is synthesized in `scripts/audio.ts`.

Text uses Arial Black, which is not bundled. `scripts/rasterize.tsx` looks for it where Windows and macOS install it, and where Debian/Ubuntu's `ttf-mscorefonts-installer` package puts it. If it isn't found, resvg uses the installed system fonts and the titles render in a substitute bold sans-serif (Liberation Sans or DejaVu Sans), so they will look different from the preview.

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
