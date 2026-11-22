# Contributing

How to add a video to the series and how to change the shared toolkit. For setup and commands, see the [README](README.md).

## Adding a video

1. Create `videos/<date>-<slug>/`, dated the day the video is started (e.g. `2026-12-03-orbit-explainer`). The date keeps folders in order; the CLI also accepts just the slug.
2. Add `video.tsx` whose default export is `defineVideo({...})` from `lib/video.ts`: title, fps, length, formats, a `Frame` component that returns one `<svg>` frame, and optionally a `soundtrack()` returning a mono buffer.
3. Render, check the output, then add a `README.md` (what it shows, its files, the shared code it uses or adds, assets and licenses) and a `preview.jpg`, and add a row to the videos table in the [README](README.md).

## Sharing code between videos

- Each new video should look for ways to grow the shared code and assets: reuse what's in `lib/`, extend it where the new video needs a bit more, and promote pieces from earlier videos that it can use. Don't force it. A video that shares nothing is fine, and an abstraction made to share one thing is worse than a little duplication.
- Code starts in the video that needs it. Move it to `lib/` when a second video wants it, generalizing only as far as both need.
- Each video's README lists what it took from, added to or promoted into `lib/`, and names likely candidates for promotion.
- Shared code is used by finished videos. After changing anything in `lib/`, run `npm run typecheck` and re-render the affected older videos (or at least key frames with `npm run frame`) to check they still work. If a change would alter how a finished video looks or sounds, prefer an option with the old behaviour as the default.
- A video never imports from another video's folder. Copy it, or promote it to `lib/`.

## Writing frame components

- Frames are rendered by resvg, which crashes on some unusual SVG. Read the rules in [lib/render/README.md](lib/render/README.md) before writing components that fade or scale things.
- `frame` can be fractional, because motion blur averages sub-frames. Sample discrete things such as counters and on-screen numbers at `Math.round(frame)`, or they ghost.

## Assets

Don't use external assets (footage, music, fonts, images) without a license that allows it. Record the source and license of any asset in the video's README.
