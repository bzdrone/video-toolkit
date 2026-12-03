# Render pipeline

| File | Role |
|---|---|
| `cli.tsx` | The `npm run render`, `frame`, `audio` and `videos` commands: finds a video, writes its soundtrack, pipes frames to ffmpeg |
| `frame-worker.tsx` | Worker thread: loads the video module and renders frames, averaging sub-frames for motion blur |
| `rasterize.tsx` | Renders one frame to SVG, cleans it up for resvg, rasterizes it, and loads the fonts |

## resvg caveats

resvg 2.6 panics instead of skipping some degenerate content:

- an element with `opacity` that lies entirely outside the frame,
- a zero-size transform such as `scale(1 0)`,
- a blur filter inside a group whose opacity is close to zero,
- a group with `opacity` below 1 that contains a clip path (Wheels Up's minimap, as it faded in).

`rasterize.tsx` rewrites shape `opacity` as `fill-opacity`/`stroke-opacity`, drops empty rects, and gives every group with `opacity` an oversized, all-but-invisible first child so its bounds overlap the frame.

When writing components:

- Prefer inherited `fillOpacity`/`strokeOpacity` on groups over `opacity`.
- Skip drawing anything at zero scale (return `null`, or clamp the scale to a small positive value).
- Fade filtered shapes individually rather than fading a group that contains a filter.
- Don't fade a group that holds a clip path; slide it in, or fade its parts.

If a render panics, render the failing frame with `npm run frame` and remove elements until it stops.
