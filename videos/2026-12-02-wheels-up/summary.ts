// Prints the script as events with checks, to run before drawing:
//   npx tsx videos/2026-12-02-wheels-up/summary.ts
// Checks: the car starts on its route and meets the gate on the beat; top
// speeds and cornering are believable; vehicles don't drive through each
// other; the police stop outside the gate; the jet clears the jeeps.

import {CAR_SIZE} from '../../lib/topdown/cars';
import {JET_SIZE} from '../../lib/topdown/aircraft';
import {BLASTS, CAR, DURATION_FRAMES, JEEPS, MOVERS, POLICE, T, altitude, jetPose, pose, type Mover} from '../../lib/wheels-up/timeline';
import {FENCE, GATE} from '../../lib/wheels-up/world';

const KMH = 0.11 * 30 * 3.6; // units per frame to km/h
const problems: string[] = [];
const fmt = (n: number) => n.toFixed(0).padStart(6);

console.log('Moments (frame, seconds):');
for (const [k, v] of Object.entries(T)) console.log(`  ${k.padEnd(12)} ${fmt(v)}  ${(v / 30).toFixed(2)} s`);

const car0 = pose(CAR, T.titleEnd);
console.log(`\nCar at the wipe: (${fmt(car0.x)}, ${fmt(car0.y)}), route distance ${CAR.dist(T.titleEnd).toFixed(0)}`);
if (CAR.dist(T.titleEnd - 30) <= 0) problems.push('the car starts at the very beginning of its route; extend the route west');

console.log('\nThe car, every 30 frames:');
for (let f = T.titleEnd; f <= T.carStop + 10; f += 30) {
  const p = pose(CAR, f);
  const curve = CAR.route.at(CAR.dist(f)).curve;
  const lat = p.speed * p.speed * Math.abs(curve);
  console.log(`  f${fmt(f)}  (${fmt(p.x)}, ${fmt(p.y)})  ${fmt(p.speed * KMH)} km/h  lateral ${lat.toFixed(2)}`);
}
let maxLat = 0;
let maxLatF = 0;
for (let f = T.titleEnd; f < T.carStop; f++) {
  const p = pose(CAR, f);
  const lat = p.speed * p.speed * Math.abs(CAR.route.at(CAR.dist(f)).curve);
  if (lat > maxLat) {
    maxLat = lat;
    maxLatF = f;
  }
}
console.log(`  hardest cornering ${maxLat.toFixed(2)} units/frame² at f${maxLatF} (${((maxLat * 0.11 * 900) / 9.8).toFixed(1)} g)`);
if (maxLat > 0.7) problems.push(`car corners at ${maxLat.toFixed(2)} units/frame² at f${maxLatF}; slow it down there`);

const gateX = pose(CAR, T.gate).x + CAR_SIZE.muscle.len / 2;
console.log(`\nCar's nose at the gate frame: x ${gateX.toFixed(0)} (boom at ${GATE.x})`);
if (Math.abs(gateX - GATE.x) > 8) problems.push('the car does not meet the boom on the gate frame');

const police = pose(POLICE, DURATION_FRAMES - 1);
console.log(`Police stop at (${fmt(police.x)}, ${fmt(police.y)})`);
if (police.x + CAR_SIZE.police.len / 2 > FENCE.x0 - 10) problems.push('the police car drives into the base');
for (let f = T.titleEnd; f < 640; f++) {
  const gap = CAR.dist(f) - POLICE.dist(f);
  if (gap < 60) problems.push(`police within ${gap.toFixed(0)} of the car at f${f}`);
}

// Collisions: oriented-rectangle overlap (separating axes) between every pair of movers.
type Box = {x: number; y: number; h: number; l: number; w: number};
const boxOf = (m: Mover, f: number): Box => {
  const p = pose(m, f);
  const s = CAR_SIZE[m.kind];
  return {x: p.x, y: p.y, h: p.heading, l: s.len / 2, w: s.wid / 2};
};
const overlap = (a: Box, b: Box) => {
  const axes = [a.h, a.h + Math.PI / 2, b.h, b.h + Math.PI / 2];
  for (const ax of axes) {
    const ux = Math.cos(ax);
    const uy = Math.sin(ax);
    const proj = (q: Box) => {
      const c = q.x * ux + q.y * uy;
      const r = Math.abs(q.l * Math.cos(q.h - ax)) + Math.abs(q.w * Math.sin(q.h - ax));
      return [c - r, c + r];
    };
    const [a0, a1] = proj(a);
    const [b0, b1] = proj(b);
    if (a1 < b0 || b1 < a0) return false;
  }
  return true;
};
const hits = new Map<string, number>();
for (let f = T.titleEnd; f < T.endWipe; f += 0.5) {
  const live = MOVERS.filter((m) => f >= m.from && f <= m.to);
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const key = `${live[i].id} / ${live[j].id}`;
      if (hits.has(key)) continue;
      if (overlap(boxOf(live[i], f), boxOf(live[j], f))) hits.set(key, f);
    }
  }
}
console.log('\nVehicle overlaps:');
if (hits.size === 0) console.log('  none');
for (const [k, f] of hits) {
  console.log(`  ${k} at f${f}`);
  problems.push(`${k} overlap at f${f}`);
}

// The jet against the jeeps while it is on (or just above) the ground.
console.log('\nThe jet:');
for (const f of [T.taxi, T.taxi + 30, T.burner, T.burner + 30, T.liftoff, T.liftoff + 30, T.flight, 1100, 1200, 1300, T.endWipe]) {
  const p = jetPose(f);
  console.log(`  f${fmt(f)}  (${fmt(p.x)}, ${fmt(p.y)})  ${fmt(p.speed * KMH)} km/h  alt ${p.alt.toFixed(2)}  bank ${p.bank.toFixed(2)}`);
}
for (let f = T.taxi; f < T.liftoff + 60; f += 0.5) {
  const p = jetPose(f);
  if (p.alt > 0.12) continue;
  const jet: Box = {x: p.x, y: p.y, h: p.heading, l: JET_SIZE.len / 2 - 6, w: JET_SIZE.span / 2 - 4};
  for (const m of [...JEEPS, CAR]) {
    if (overlap(jet, boxOf(m, f))) {
      problems.push(`jet hits ${m.id} at f${f}`);
      break;
    }
  }
}
console.log(`  altitude at liftoff + 60: ${altitude(T.liftoff + 60).toFixed(2)}`);

console.log('\nJeeps:');
for (const m of JEEPS) {
  const end = pose(m, DURATION_FRAMES);
  let top = 0;
  for (let f = 0; f < DURATION_FRAMES; f++) top = Math.max(top, m.speed(f));
  console.log(`  ${m.id}: ends at (${fmt(end.x)}, ${fmt(end.y)}), top ${fmt(top * KMH)} km/h`);
}
console.log('\nBlasts:');
for (const b of BLASTS) console.log(`  ${b.id} at f${b.f} (${(b.f / 30).toFixed(2)} s)`);

console.log(problems.length ? `\nProblems:\n  ${problems.slice(0, 30).join('\n  ')}` : '\nNo problems found.');
