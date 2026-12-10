// Checks the chase camera before building: run with
//   npx tsx videos/2026-12-09-time-to-spare-3d/summary.ts
// On every frame a stage is shown it checks the camera stays above the ground
// (2 m, or a little under 1 m for the wheel shot that opens the spiked run),
// the car is on screen and clear of the HUD panels, nothing (houses, trees, pines, snowbanks)
// stands between the camera and the car or the camera, and the truck's blast
// is in shot. It prints the camera's fastest turn.

import {shownClip} from '../../lib/time-to-spare/Sequence';
import {GRAVEL_SCENERY, ICE_SCENERY, TARMAC_SCENERY, type Tree} from '../../lib/time-to-spare/world';
import {BLASTS, CLIPS, FIRST, LAST, T, TRUCK, car3, chase, projector, wheelShot, type P3} from './world';
import {buildingHeight, pineHeight, treeHeight} from './export';

const W = 1920;
const H = 1080;
/** Where the car may sit on screen: inside the HUD's corner panels and the clock. */
const SAFE = {x0: 250, x1: 1670, y0: 150, y1: 900};

type Solid = {kind: string; inside: (p: P3) => boolean};
const solids = new Map<string, Solid[]>();
const box = (b: {x: number; y: number; w: number; h: number}, top: number): Solid => ({
  kind: 'house',
  inside: (p) => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h && p.h < top,
});
// A pine as a cone; a tree as a ball on a trunk. Only the parts that block a view.
const pine = (t: Tree): Solid => {
  const top = pineHeight(t);
  return {kind: 'pine', inside: (p) => p.h < top && Math.hypot(p.x - t.x, p.y - t.y) < t.r * 1.05 * (1 - p.h / top) + 1.5};
};
const tree = (t: Tree): Solid => {
  const top = treeHeight(t);
  return {kind: 'tree', inside: (p) => p.h > t.r * 0.6 && p.h < top && Math.hypot(p.x - t.x, p.y - t.y) < t.r * 0.95};
};
solids.set('tarmac', [...TARMAC_SCENERY.houses.map((b) => box(b, buildingHeight(b) + Math.min(b.w, b.h) * 0.38)), ...TARMAC_SCENERY.trees.map(tree)]);
solids.set('gravel', GRAVEL_SCENERY.pines.map(pine));
// A snowbank lump: a squashed ball, as Blender builds it.
const lump = (l: {x: number; y: number; r: number}): Solid => ({
  kind: 'snowbank',
  inside: (p) => p.h < l.r * 0.8 && Math.hypot(p.x - l.x, p.y - l.y) < l.r * 1.15 * Math.sqrt(Math.max(0, 1 - (p.h / (l.r * 0.8)) ** 2)),
});
solids.set('ice', [...ICE_SCENERY.pines.map(pine), ...ICE_SCENERY.lumps.map(lump), box(ICE_SCENERY.hut, 27)]);

const blocked = (list: Solid[], a: P3, b: P3, from = 0.02, to = 0.95) => {
  for (let k = 0; k <= 40; k++) {
    const u = from + ((to - from) * k) / 40;
    const p = {x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, h: a.h + (b.h - a.h) * u};
    const hit = list.find((s) => s.inside(p));
    if (hit) return hit.kind;
  }
  return null;
};

const problems: string[] = [];
let shown = 0;
let maxTurn = {deg: 0, f: 0};
let prevYaw: number | null = null;
let offAxis = 0;
let prevClip = '';
const perClip = new Map<string, {minH: number; maxDepth: number; minDepth: number}>();

for (let f = FIRST; f <= LAST; f++) {
  const c = shownClip(f);
  if (!c) {
    prevYaw = null;
    continue;
  }
  shown++;
  // A wipe from one stage to another is a cut, not a camera move.
  if (c.id !== prevClip) prevYaw = null;
  prevClip = c.id;
  const cam = chase(c, f);
  const car = car3(c, f);
  const at: P3 = {x: car.x, y: car.y, h: 6};
  const proj = projector(cam, W, H)(at);
  const stat = perClip.get(c.id) ?? {minH: 1e9, maxDepth: 0, minDepth: 1e9};
  stat.minH = Math.min(stat.minH, cam.pos.h);
  stat.maxDepth = Math.max(stat.maxDepth, proj.depth);
  stat.minDepth = Math.min(stat.minDepth, proj.depth);
  perClip.set(c.id, stat);
  const close = wheelShot(c, f) > 0.3;
  if (cam.pos.h < (close ? 6 : 18)) problems.push(`f ${f} ${c.id}: camera ${cam.pos.h.toFixed(0)} units up, under 2 m`);
  if ((!close && proj.depth < 40) || proj.x < SAFE.x0 || proj.x > SAFE.x1 || proj.y < SAFE.y0 || proj.y > SAFE.y1) {
    problems.push(`f ${f} ${c.id}: car at (${proj.x.toFixed(0)}, ${proj.y.toFixed(0)}) depth ${proj.depth.toFixed(0)}, outside the safe area`);
  }
  const list = solids.get(c.stage.surface)!;
  const inside = list.find((s) => s.inside(cam.pos));
  if (inside) problems.push(`f ${f} ${c.id}: camera inside a ${inside.kind}`);
  // Hidden only if its roof is hidden too: ploughing into the bank, the snow covers the car's lower half.
  const hidden = blocked(list, cam.pos, at) && blocked(list, cam.pos, {...at, h: 14});
  if (hidden) problems.push(`f ${f} ${c.id}: a ${hidden} hides the car`);
  const yaw = Math.atan2(cam.look.y - cam.pos.y, cam.look.x - cam.pos.x);
  // How far round from straight behind the car the camera sees it.
  const seen = Math.abs(Math.atan2(Math.sin(Math.atan2(car.y - cam.pos.y, car.x - cam.pos.x) - car.heading), Math.cos(Math.atan2(car.y - cam.pos.y, car.x - cam.pos.x) - car.heading)));
  if (seen > (15 * Math.PI) / 180) offAxis++;
  if (prevYaw !== null) {
    const d = Math.abs(Math.atan2(Math.sin(yaw - prevYaw), Math.cos(yaw - prevYaw))) * (180 / Math.PI);
    if (d > maxTurn.deg) maxTurn = {deg: d, f};
  }
  prevYaw = yaw;
}

// The blast: the truck in shot as it goes up.
const ice2 = CLIPS.find((c) => c.id === 'ice2')!;
for (const f of [T.blast - 20, T.blast, T.blast + 10, T.blast + 30]) {
  const cam = chase(ice2, f);
  const p = projector(cam, W, H)({x: TRUCK.x, y: TRUCK.y, h: 12});
  const ok = p.depth > 30 && p.x > 100 && p.x < W - 100 && p.y > 100 && p.y < H - 100;
  const hid = blocked(solids.get('ice')!, cam.pos, {x: TRUCK.x, y: TRUCK.y, h: 12}, 0.02, 0.9);
  console.log(`blast ${f - T.blast >= 0 ? '+' : ''}${f - T.blast}: truck at (${p.x.toFixed(0)}, ${p.y.toFixed(0)}) depth ${p.depth.toFixed(0)}${hid ? `, hidden by a ${hid}` : ''}`);
  if (!ok) problems.push(`blast ${f}: the truck is off screen`);
  if (hid) problems.push(`blast ${f}: a ${hid} hides the truck`);
}

console.log(`\nTime to Spare 3D: frames ${FIRST}-${LAST}, ${shown} with a stage on screen, blast at ${BLASTS[0].f}`);
for (const [id, s] of perClip) console.log(`  ${id.padEnd(5)} camera at least ${(s.minH * 0.11).toFixed(1)} m up; car ${(s.minDepth * 0.11).toFixed(0)}-${(s.maxDepth * 0.11).toFixed(0)} m away`);
console.log(`  the car seen more than 15° off straight behind (wheels showing) in ${Math.round((offAxis / shown) * 100)}% of frames`);
console.log(`  fastest camera turn ${maxTurn.deg.toFixed(1)}° a frame, at ${maxTurn.f}`);
if (problems.length) {
  console.log(`\n${problems.length} problems:`);
  // Group runs of frames with the same complaint.
  for (const p of problems.slice(0, 40)) console.log(`  ${p}`);
  if (problems.length > 40) console.log(`  ... and ${problems.length - 40} more`);
  process.exitCode = 1;
} else console.log('\nNo problems found.');
