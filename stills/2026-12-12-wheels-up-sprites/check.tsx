// Checks the sprite sheets, as the sprite-sheet guide asks:
//
// 1. Measures how far each sheet's states reach from the pivot (sprite and
//    shadow, in world units, over every frame) and fails if a sheet's `reach`
//    is smaller.
// 2. Renders every sheet in every format and fails if a cell has anything on
//    its edge pixels (a clipped sprite) or a cell is empty.
// 3. Checks the pivot: as a state turns, its drawn centre (alpha-weighted,
//    shadow included) should circle one point at a constant radius, since
//    the sprite turns about the pivot and the shadow's offset is fixed.
//    Reports how much that radius varies, in pixels; a wobble shows up here.
//
//   npx tsx stills/2026-12-12-wheels-up-sprites/check.tsx

import {renderToStaticMarkup} from 'react-dom/server';
import {rasterizeSvg, sanitize} from '../../lib/render/rasterize';
import still from './still';
import {SHEETS, type Sheet} from './Sheets';

/** Pixels per world unit when measuring reach. */
const MEASURE_SCALE = 4;

const alphaAt = (px: Uint8Array | Buffer, w: number, x: number, y: number) => px[(y * w + x) * 4 + 3];

/** The farthest drawn pixel from the pivot, in world units, over every frame of a state. */
const measure = (sheet: Sheet, s: number) => {
  const half = Math.ceil(sheet.reach * 1.6 * MEASURE_SCALE);
  const size = half * 2;
  let far = 0;
  for (let i = 0; i < sheet.frames; i++) {
    const turn = sheet.turns ? ` rotate(${(i * 360) / sheet.frames})` : '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><g transform="translate(${half} ${half}) scale(${MEASURE_SCALE})${turn}">${renderToStaticMarkup(<>{sheet.states[s].draw(i)}</>)}</g></svg>`;
    const img = rasterizeSvg(sanitize(svg));
    const px = img.pixels;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++)
        if (alphaAt(px, size, x, y) > 0) far = Math.max(far, Math.hypot(x + 0.5 - half, y + 0.5 - half));
  }
  return far / MEASURE_SCALE;
};

let failed = false;
const fail = (msg: string) => {
  failed = true;
  console.log(`  FAIL ${msg}`);
};

for (const [name, sheet] of Object.entries(SHEETS)) {
  console.log(`${name}: reach ${sheet.reach}`);
  let most = 0;
  for (let s = 0; s < sheet.states.length; s++) {
    const r = measure(sheet, s);
    most = Math.max(most, r);
    if (r > sheet.reach) fail(`${sheet.states[s].name} reaches ${r.toFixed(2)}`);
  }
  console.log(`  farthest drawn pixel: ${most.toFixed(2)} world units`);

  for (const format of Object.keys(still.formats)) {
    const {width, height} = still.pageSize!(name, format);
    const Page = still.pages[name];
    const svg = sanitize(renderToStaticMarkup(<Page width={width} height={height} />));
    const px = rasterizeSvg(svg).pixels;
    const cell = width / sheet.columns;
    const rows = Math.round(height / cell);
    let edge = 0;
    let empty = 0;
    let wobble = 0;
    for (let n = 0; n < sheet.states.length * sheet.frames; n++) {
      const cx = (n % sheet.columns) * cell;
      const cy = Math.floor(n / sheet.columns) * cell;
      let any = false;
      for (let k = 0; k < cell; k++) {
        for (const [x, y] of [
          [cx + k, cy],
          [cx + k, cy + cell - 1],
          [cx, cy + k],
          [cx + cell - 1, cy + k],
        ])
          if (alphaAt(px, width, x, y) > 0) edge++;
      }
      for (let y = cy; y < cy + cell && !any; y++) for (let x = cx; x < cx + cell; x++) if (alphaAt(px, width, x, y) > 0) any = true;
      if (!any) empty++;
    }
    if (sheet.turns) {
      for (let s = 0; s < sheet.states.length; s++) {
        const xs: number[] = [];
        const ys: number[] = [];
        for (let i = 0; i < sheet.frames; i++) {
          const n = s * sheet.frames + i;
          const cx = (n % sheet.columns) * cell;
          const cy = Math.floor(n / sheet.columns) * cell;
          let sw = 0;
          let sx = 0;
          let sy = 0;
          for (let y = cy; y < cy + cell; y++)
            for (let x = cx; x < cx + cell; x++) {
              const a = alphaAt(px, width, x, y);
              sw += a;
              sx += a * (x + 0.5 - cx - cell / 2);
              sy += a * (y + 0.5 - cy - cell / 2);
            }
          if (sw > 0) {
            xs.push(sx / sw);
            ys.push(sy / sw);
          }
        }
        const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
        const my = ys.reduce((a, b) => a + b, 0) / ys.length;
        const radii = xs.map((x, k) => Math.hypot(x - mx, ys[k] - my));
        wobble = Math.max(wobble, Math.max(...radii) - Math.min(...radii));
      }
    }
    const transparent = alphaAt(px, width, 0, 0) === 0 && alphaAt(px, width, width - 1, height - 1) === 0;
    console.log(
      `  ${format}: ${width}x${height}, cell ${cell}, ${sheet.columns}x${rows} cells, edge pixels ${edge}, empty cells ${empty}, corners transparent ${transparent}` +
        (sheet.turns ? `, centre circle varies by ${wobble.toFixed(2)} px` : ''),
    );
    if (edge > 0) fail(`${format}: ${edge} drawn pixels on cell edges`);
    if (empty > 0) fail(`${format}: ${empty} empty cells`);
    if (!transparent) fail(`${format}: background not transparent`);
  }
}

if (failed) {
  console.log('Problems found.');
  process.exit(1);
}
console.log('No problems found.');
