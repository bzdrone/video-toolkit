// Checks the chase camera before anything is built: that whatever each moment
// is about is on screen and clear of the HUD panels, that no building stands
// between the camera and the subject, that the camera stays out of buildings
// and above the ground, and how fast it turns.
//
//   npx tsx videos/2026-12-02-wheels-up-3d/summary.ts

import {BLASTS, CAR, JEEPS, POLICE, T, driver, pose} from '../../lib/wheels-up/timeline';
import {BOOM} from '../../lib/wheels-up/world';
import {FIRST, LAST, PROMPT_AT, SOLIDS, camera, jet3, projector, type P3} from './world';

const W = 1920;
const H = 1080;
const problems: string[] = [];

/** HUD panels, in screen pixels: name plate and heat meter at the top, speedo bottom left, minimap bottom right. */
const PANELS = [
  {x0: 0, y0: 0, x1: 520, y1: 130},
  {x0: 1500, y0: 0, x1: 1920, y1: 130},
  {x0: 0, y0: 800, x1: 440, y1: 1080},
  {x0: 1500, y0: 760, x1: 1920, y1: 1080},
];

function onScreen(f: number, what: string, p: P3, margin = 60): void {
  const s = projector(camera(f), W, H)(p);
  if (s.depth <= 0 || s.x < margin || s.x > W - margin || s.y < margin || s.y > H - margin) {
    problems.push(`f ${f}: ${what} off screen (${s.x.toFixed(0)}, ${s.y.toFixed(0)}, depth ${s.depth.toFixed(0)})`);
    return;
  }
  if (PANELS.some((r) => s.x > r.x0 && s.x < r.x1 && s.y > r.y0 && s.y < r.y1)) problems.push(`f ${f}: ${what} under a HUD panel (${s.x.toFixed(0)}, ${s.y.toFixed(0)})`);
}

/** True if the segment from a to b passes through a solid box. */
function blocked(a: P3, b: P3): string | null {
  for (let k = 1; k < 40; k++) {
    const u = k / 40;
    const x = a.x + (b.x - a.x) * u;
    const y = a.y + (b.y - a.y) * u;
    const h = a.h + (b.h - a.h) * u;
    for (const s of SOLIDS) if (x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1 && h < s.h) return `(${s.x0.toFixed(0)}, ${s.y0.toFixed(0)})`;
  }
  return null;
}

function visible(f: number, what: string, p: P3): void {
  onScreen(f, what, p);
  const hit = blocked(camera(f).pos, p);
  if (hit) problems.push(`f ${f}: ${what} hidden behind the building at ${hit}`);
}

const carAt = (f: number): P3 => {
  const p = pose(CAR, f);
  return {x: p.x, y: p.y, h: 8};
};

// The car, all through the chase.
for (let f = FIRST; f <= T.carStop; f += 2) visible(f, 'the car', carAt(f));
// The police behind it, until they stop at the gate.
for (const f of [150, 180, 210, 330, 360, 390, 420, 580, 595, 605, 615]) {
  const p = pose(POLICE, f);
  const s = projector(camera(f), W, H)({x: p.x, y: p.y, h: 8});
  console.log(`  police f ${f}: ${s.depth > 0 && s.x > 0 && s.x < W && s.y > 0 && s.y < H ? 'in shot' : 'out of shot'} (depth ${s.depth.toFixed(0)})`);
}
// The boom as the car hits it.
for (let f = T.gate - 20; f <= T.gate + 6; f += 2) visible(f, 'the boom', {x: BOOM.x, y: BOOM.y + 28, h: 10});
// The driver's run, the jet and the prompt.
for (let f = T.outOfCar; f < T.inJet; f += 2) {
  const d = driver(f)!;
  visible(f, 'the driver', {x: d.x, y: d.y, h: 10});
}
for (let f = T.carStop - 8; f < T.inJet; f += 4) onScreen(f, 'the GET IN prompt', PROMPT_AT, 140);
// The jet from the canopy shutting to the end.
for (let f = T.canopyShut; f <= LAST; f += 2) {
  const j = jet3(f);
  visible(f, 'the jet', {x: j.x, y: j.y, h: j.h + 10});
}
// The blast: the jeep behind the jet, its flight backwards, and the fuel truck going up.
const blast = BLASTS[0];
// The camera swings back behind the jet for the takeoff roll about a third of a second after the blast.
for (let f = T.burner; f <= blast.f + 12; f += 2) {
  if (f <= blast.f) {
    const p = pose(JEEPS[0], f);
    onScreen(f, 'the jeep thrown by the blast', {x: p.x, y: p.y, h: 10});
  }
  onScreen(f, 'the fuel truck', {x: blast.x, y: blast.y, h: 20});
}
// The jeep blocking the runway as the jet climbs over it.
for (let f = 965; f <= 980; f += 5) {
  const p = pose(JEEPS[2], f);
  onScreen(f, 'the jeep on the runway', {x: p.x, y: p.y, h: 10}, 20);
}

// The camera itself: above ground, outside buildings, and how fast it turns.
let fastest = {deg: 0, f: 0};
let lowest = {h: Infinity, f: 0};
for (let f = FIRST; f <= LAST; f++) {
  const c = camera(f);
  if (c.pos.h < lowest.h) lowest = {h: c.pos.h, f};
  for (const s of SOLIDS) if (c.pos.x > s.x0 - 8 && c.pos.x < s.x1 + 8 && c.pos.y > s.y0 - 8 && c.pos.y < s.y1 + 8 && c.pos.h < s.h + 8) problems.push(`f ${f}: camera inside the building at (${s.x0.toFixed(0)}, ${s.y0.toFixed(0)})`);
  const n = camera(f + 1);
  const a0 = Math.atan2(c.look.y - c.pos.y, c.look.x - c.pos.x);
  const a1 = Math.atan2(n.look.y - n.pos.y, n.look.x - n.pos.x);
  const d = Math.abs(Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0))) * (180 / Math.PI);
  if (d > fastest.deg && f < LAST) fastest = {deg: d, f};
}
console.log(`camera: lowest ${lowest.h.toFixed(0)} units (${(lowest.h * 0.11).toFixed(1)} m) at f ${lowest.f}; fastest turn ${fastest.deg.toFixed(1)}° a frame at f ${fastest.f}`);
for (const f of [FIRST, 330, 600, 724, 760, 860, 905, 934, 962, 990, 1100, 1200, LAST]) {
  const c = camera(f);
  console.log(`  f ${String(f).padStart(4)}  pos (${c.pos.x.toFixed(0)}, ${c.pos.y.toFixed(0)}, ${c.pos.h.toFixed(0)})  look (${c.look.x.toFixed(0)}, ${c.look.y.toFixed(0)}, ${c.look.h.toFixed(0)})`);
}

// Group problems by kind so a run of frames reads as one line.
const runs = new Map<string, number[]>();
for (const p of problems) {
  const m = p.match(/^f (\d+): (.*?)( \(|$| hidden| under)/);
  const key = p.replace(/^f \d+: /, '').replace(/\(.*\)/, '').trim();
  const list = runs.get(key) ?? [];
  list.push(m ? Number(m[1]) : 0);
  runs.set(key, list);
}
if (runs.size === 0) console.log('No problems found.');
else {
  console.log('Problems:');
  for (const [k, fs] of runs) console.log(`  ${k}: f ${fs[0]}–${fs[fs.length - 1]} (${fs.length} samples)`);
}
