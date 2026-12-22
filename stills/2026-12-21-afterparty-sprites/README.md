# Afterparty sprites

> Let's move on to creating the sprite, SFX and music packs for Afterparty.

Six angled performers, their stage equipment, expressions and effects. The PNGs are straight RGBA on transparency. **Use the files without “preview” in the name.** The purple previews show the grid and centres for review. No names, feed text or score overlays are baked into the art.

## Layout

`stage` is one pixel per floor unit (the original 480×270 framing); `double` is two. Use the same scale throughout. All cells are square and even. Anchor each one at **(cell / 2, cell / 2)**, including reactions. Do not auto-trim without preserving the pivot. Frames are zero-based, left to right then top to bottom. `atlas.json` records per-file dimensions, labels, pivots and animation offsets.

| File prefix | Grid | Cell stage / double | Stage pixels | Double pixels | Contents |
|---|---:|---:|---:|---:|---|
| sheet | 8×6 | 88 / 176 | 704×528 | 1408×1056 | Standing, with kit |
| walk | 16×24 | 88 / 176 | 1408×2112 | 2816×4224 | Eight stride phases |
| fire | 8×4 | 88 / 176 | 704×352 | 1408×704 | Popper recoil, Latch and Zip only |
| react | 16×18 | 116 / 232 | 1856×2088 | 3712×4176 | Cheer and tagged poses |
| portraits | 6×3 | 36 / 72 | 216×108 | 432×216 | Faces, not full bodies |
| badges | 6×1 | 24 / 48 | 144×24 | 288×48 | Tintable personality icons |
| props | 6×2 | 88 / 176 | 528×176 | 1056×352 | Floor markers, insignia, kit and road case |
| balls | 2×1 | 80 / 160 | 160×80 | 320×160 | Mint, amber |
| bursts | 6×4 | 96 / 192 | 576×384 | 1152×768 | Hit and miss rings |

For a 4096-pixel texture limit, use `stage` or split the double walk and reaction pages at member boundaries. Avoid filtering across cells. The art is a flat stage with angled bodies, **not** upright characters to rotate in screen space.

## Playing the animations

Member order: **0 Latch, 1 Zip, 2 Kettle, 3 Fizz, 4 Purl, 5 Noon**. Eight headings clockwise: E, SE, S, SW, W, NW, N, NE. For a screen vector (x right, y down), `h = (round(atan2(y,x) * 4 / pi) + 8) % 8`. Keep the previous heading at rest.

- Standing frame = `8 * member + h`.
- Walking frame = `64 * member + 8 * phase + h`. Use `phase = floor(distance / 38 * 8) % 8` in floor units. Continue the phase through turns. Movement and facing are aligned in these baked frames; independent aiming while strafing still needs the procedural source or more views.
- Firing frame = `16 * member + 8 * phase + h`. Start at phase 0, then 1 after 100 ms and back to standing after 200 ms. The kit is already in the hands.
- Reaction frame = `48 * member + 8 * pose + h`. Play poses 0,1,2,1,0 for a cheer or 3,4,5,4,3 for a tag over roughly 0.3 or 0.4 s. The rising sprite and sideways tag lean are intentional. Keep the floor point fixed. The same reactions are available for all six.
- To address a frame, use `column = frame % columns` and `row = floor(frame / columns)`. On a 16-column page the second group of eight is the next pose, not extra directions.

## Details and lighting

- Portrait columns follow member order. Rows: open, blink, tagged. Badges: Sporty, Quiet, Wise, Prankster, Foodie, Perfectionist.
- Props row 0: ring, chevron, thinner ring, thinner chevron, ring emblem, chevron emblem. The first four include the stage contact shadow. Use 0/1 beneath the leads and 2/3 beneath the other four. Never rotate the shadow with a change in facing. Painted hair highlights belong to the head art.
- Props row 1: popper, mint fan, amber fan, mint baton, amber baton, road case. Separate kit icons are for UI or pickups; the character sheets are not unarmed layers.
- Ball centre = pivot. The tail trails to the left; rotate by travel angle. The original staging places the ball 12 floor units above its ground point. Bursts: rows mint hit, amber hit, mint miss, amber miss. Play six columns at 18 fps once at the projected impact.

## Build and verify

From the repository root, run `npm run still -- afterparty-sprites`, then `node_modules/.bin/tsx stills/2026-12-21-afterparty-sprites/check.tsx`. The check uses ffmpeg, measures each independently rendered 3× pose, compares its bounds with the decoded PNG around the cell centre, rejects empty or edge-touching cells, then writes `atlas.json`. Output is under `renders/2026-12-21-afterparty-sprites/`. The overview is `preview-stage.png`; other previews use e.g. `walk-preview-stage.png`.

All 814 cells per scale passed. Largest walk and reaction radii were 42.17 and 53.74 units, inside half-cells of 44 and 58. Seventeen reference frames across the two previs cuts matched before and after extracting art into `lib/boy-band/`.

## Rights

Original code-drawn or synthesized media by **bzdrone**, [Video Toolkit](https://github.com/bzdrone/video-toolkit), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit the creator, link the source and license, and indicate changes. Source code: [MIT](https://github.com/bzdrone/video-toolkit/blob/main/LICENSE). No external samples, artwork or font files.
