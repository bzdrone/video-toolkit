// Prints the script as a list of events with checks, to review the action
// before drawing it: `npx tsx videos/2026-11-23-command-seat/summary.ts`.

import {
  BLASTS,
  COMMANDS,
  DURATION_FRAMES,
  FPS,
  SHOTS,
  T,
  UNITS,
  aim,
  alive,
  armour,
  camera,
  ore,
  unit,
  type Vec,
} from '../../lib/command-seat/timeline';

const W = 1920;
const H = 1080;
const sec = (f: number) => (f / FPS).toFixed(1).padStart(5) + 's';

/** Screen position in the wide format, and whether it's inside the HUD-safe area. */
function onScreen(p: Vec, f: number) {
  const c = camera(f);
  const sx = W / 2 + (p.x - c.x) * c.zoom;
  const sy = H / 2 + (p.y - c.y) * c.zoom;
  const ok = sx > 120 && sx < W - 120 && sy > 120 && sy < H - 120;
  return `${ok ? 'on screen ' : 'OFF SCREEN'} (${Math.round(sx)}, ${Math.round(sy)})`;
}

console.log(`Duration ${sec(DURATION_FRAMES)} (${DURATION_FRAMES} frames)\n`);
console.log('Moments');
for (const [k, v] of Object.entries(T)) console.log(`  ${sec(Array.isArray(v) ? v[0] : (v as number))}  ${k}`);

console.log('\nCommands');
for (const c of COMMANDS) {
  console.log(`  ${sec(c.select)}  select ${c.unit.padEnd(9)} ${onScreen(unit(c.unit, c.select), c.select)}`);
  console.log(`  ${sec(c.choose)}  order  ${c.options[c.chosen]}`);
  console.log(`  ${sec(c.dest)}  dest             ${onScreen(c.to, c.dest)}  reticle ${onScreen(aim(c.dest), c.dest)}`);
}

console.log('\nShots');
for (const s of SHOTS) {
  console.log(`  ${sec(s.f)}  ${s.from.padEnd(7)} -> ${s.to.padEnd(7)} ${s.hit ? 'hit ' : 'miss'}  shooter ${onScreen(unit(s.from, s.f), s.f)}`);
}
console.log('\nBlasts');
for (const b of BLASTS) console.log(`  ${sec(b.f)}  size ${b.size}  ${onScreen(b, b.f)}`);

console.log('\nTop speeds (world units per frame)');
for (const u of UNITS) {
  let top = 0;
  let at = 0;
  for (let f = 0; f < DURATION_FRAMES; f++) {
    const s = unit(u.id, f).speed;
    if (s > top) [top, at] = [s, f];
  }
  console.log(`  ${u.id.padEnd(9)} ${top.toFixed(1).padStart(5)} at ${sec(at)}`);
}

console.log('\nPlayer on screen through the video');
let worst = '';
for (let f = T.titleEnd; f < T.endWipe; f += 10) {
  const r = onScreen(unit('player', f), f);
  if (r.startsWith('OFF')) worst += `  ${sec(f)} ${r}\n`;
}
console.log(worst || '  always');

console.log(`\nOre: start ${ore(0)}, at build ${ore(T.build - 1)} -> ${ore(T.build)}, end ${ore(DURATION_FRAMES)}`);
console.log(`Armour at end: ${Math.round(armour(DURATION_FRAMES) * 100)}%`);

console.log('\nClosest approaches between vehicles (under 200 units overlaps)');
const ids = UNITS.map((u) => u.id);
for (let i = 0; i < ids.length; i++) {
  for (let j = i + 1; j < ids.length; j++) {
    let best = Infinity;
    let at = 0;
    for (let f = T.touchdown; f < T.endWipe; f++) {
      if (!alive(ids[i], f) || !alive(ids[j], f)) continue;
      const a = unit(ids[i], f);
      const b = unit(ids[j], f);
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < best) [best, at] = [d, f];
    }
    if (best < 200) console.log(`  ${ids[i]} / ${ids[j]}: ${Math.round(best)} at ${sec(at)}`);
  }
}
