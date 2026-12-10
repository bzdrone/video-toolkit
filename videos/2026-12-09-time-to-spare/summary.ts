// Prints the script with checks: each clip's speeds and cornering force, the
// clock, the time bank through the video, and where the fuel truck goes up.
// Run it after changing the timeline:
//   npx tsx videos/2026-12-09-time-to-spare/summary.ts

import {RALLY_SIZE} from '../../lib/topdown/rally';
import {BLASTS, CLIPS, DURATION_FRAMES, FPS, LANDMARKS, SHOPS, T, TRUCK, bank, bonus, clock, pose, tyreInfo} from '../../lib/time-to-spare/timeline';

const KMH = 0.11 * FPS * 3.6;
/** Lateral acceleration in g from speed (units per frame) and curvature (radians per unit). */
const G = (v: number, curve: number) => (v * v * Math.abs(curve) * 0.11 * FPS * FPS) / 9.81;
/** Most each surface allows on the tyres the clip runs (the failed ice run is meant to exceed it). */
const GRIP_G: Record<string, number> = {s1: 1.2, s2: 0.9, ice1: 0.15, ice2: 1.2};

const problems: string[] = [];
const ice2Start = CLIPS.find((c) => c.id === 'ice2')!;
if (ice2Start.dist(ice2Start.from) > LANDMARKS.DB1 - 200) problems.push('the spiked run starts too close to the first switchback');
const fmt = (n: number, d = 0) => n.toFixed(d).padStart(5);

console.log(`Time to Spare: ${DURATION_FRAMES} frames, ${DURATION_FRAMES / FPS} s\n`);
console.log('Moments:');
for (const [k, v] of Object.entries(T)) console.log(`  ${k.padEnd(14)} ${String(v).padStart(5)}  (${(v / FPS).toFixed(2)} s)`);

for (const c of CLIPS) {
  console.log(`\n${c.id}: stage ${c.stage.n} (${c.stage.surface}) on ${c.tyre} tyres, frames ${c.from}-${c.to}, ends ${c.end} with ${clock(c, c.end).toFixed(2)} s left${c.finished ? `, +${bonus(c)} to the bank` : ', TIME UP'}`);
  let maxV = 0;
  let maxG = 0;
  let maxGf = 0;
  for (let f = c.from; f < c.to; f++) {
    const p = pose(c, f);
    const curve = c.stage.route.at(c.dist(f)).curve;
    const g = G(p.speed, curve);
    maxV = Math.max(maxV, p.speed);
    if (g > maxG) {
      maxG = g;
      maxGf = f;
    }
    if (f % 20 === 0) {
      const lat = c.lat ? c.lat(f) : 0;
      console.log(`  f${String(f).padStart(5)}  d ${fmt(c.dist(f))}  ${fmt(p.speed * KMH)} km/h  ${fmt(g, 2)} g  slip ${fmt(p.slip, 2)}  lat ${fmt(lat)}  clock ${clock(c, f).toFixed(2)}`);
    }
    // On the road: only the failed run may leave it.
    const lat = c.lat ? Math.abs(c.lat(f)) : 0;
    if (c.id !== 'ice1' && lat + RALLY_SIZE.wid / 2 > c.stage.half) problems.push(`${c.id} leaves the road at ${f}`);
  }
  console.log(`  top speed ${(maxV * KMH).toFixed(0)} km/h, most cornering ${maxG.toFixed(2)} g at ${maxGf} (allowed ${GRIP_G[c.id]} g)`);
  if (c.id !== 'ice1' && maxG > GRIP_G[c.id]) problems.push(`${c.id} corners at ${maxG.toFixed(2)} g, more than ${GRIP_G[c.id]} g on ${c.tyre} tyres`);
  if (c.id === 'ice1' && maxG < GRIP_G.ice1 * 1.5) problems.push('the failed run never asks more grip than gravel tyres have on ice');
}

console.log('\nLandmarks (distance along the stage):', Object.fromEntries(Object.entries(LANDMARKS).map(([k, v]) => [k, Math.round(v)])));

const ice1 = CLIPS.find((c) => c.id === 'ice1')!;
const plow = pose(ice1, T.plow + 10);
const edge = ice1.stage.half + RALLY_SIZE.wid / 2;
console.log(`\nThe plough: car ${Math.abs(ice1.lat!(T.plow + 10)).toFixed(0)} from the centre line (road edge ${ice1.stage.half}), heading slip ${plow.slip.toFixed(2)} rad`);
if (Math.abs(ice1.lat!(T.plow + 10)) < edge) problems.push('the car stops on the road, not in the bank');
if (clock(ice1, T.plow) < 1.2) problems.push('the car ploughs in with no time left to struggle');

const ice2 = CLIPS.find((c) => c.id === 'ice2')!;
const b = BLASTS[0];
const atBlast = pose(ice2, b.f);
const gap = Math.hypot(atBlast.x - TRUCK.x, atBlast.y - TRUCK.y);
console.log(`\nThe fuel truck goes up at ${b.f} (${(b.f / FPS).toFixed(2)} s), ${gap.toFixed(0)} units from the car`);
if (gap < 90) problems.push('the blast is right on top of the car');
if (gap > 400) problems.push('the car is well clear of the blast; it should be close behind');

console.log('\nTime bank:');
for (const f of [0, T.finish1 + 40, T.shop1 + 60, T.finish2 + 30, T.timeUp, T.buy2 + 30, T.finish3 + 40, DURATION_FRAMES - 1]) console.log(`  f${String(f).padStart(5)}  ${bank(f)} s`);
for (const s of SHOPS) {
  const t = tyreInfo(s.cursor[s.cursor.length - 1].tyre);
  if (bank(s.buy - 1) < t.price) problems.push(`can't afford ${t.name} at ${s.buy}: ${bank(s.buy - 1)} s banked, costs ${t.price}`);
}
if (bank(T.buy2 + 40) > 2) problems.push('the spikes should take nearly everything in the bank');

console.log(problems.length ? `\nProblems:\n  ${problems.join('\n  ')}` : '\nNo problems found.');
