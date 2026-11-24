// Checks the chase camera before anything is built or rendered:
// `npx tsx videos/2026-11-24-command-seat-3d/summary.ts`.
//
// - every unit and destination the player points at is on screen, clear of the HUD panels;
// - the reticle stays on screen while the HUD is up;
// - the camera stays above the ground and doesn't whip round too fast;
// - the base is in view while the tank is built, and the enemies during the fight.

import {BASE, BEACON, COMMANDS, FPS, SHOTS, T, alive, unit} from '../../lib/command-seat/timeline';
import {CRATERS, ENEMIES_FROM, FIRST, LAST, ROCKS, aim3, camera, height, pose, projector, type P3} from './world';

const W = 1920;
const H = 1080;
const sec = (f: number) => (f / FPS).toFixed(1).padStart(5) + 's';

/** HUD panels (screen rectangles) that things shouldn't hide behind. */
const PANELS = [
  {name: 'gauges', x0: 40, y0: 36, x1: 427, y1: 168},
  {name: 'ore', x0: 1500, y0: 36, x1: 1887, y1: 136},
  {name: 'radar', x0: 1920 - 40 - 2 * 176, y0: 1080 - 40 - 2 * 176, x1: 1880, y1: 1040},
];

function where(f: number, p: P3): string {
  const s = projector(camera(f), W, H)(p);
  const pos = `(${s.x.toFixed(0)}, ${s.y.toFixed(0)})`;
  if (s.depth <= 0) return `${pos} BEHIND THE CAMERA`;
  if (s.x < 60 || s.x > W - 60 || s.y < 60 || s.y > H - 60) return `${pos} OFF SCREEN`;
  const under = PANELS.find((r) => s.x > r.x0 && s.x < r.x1 && s.y > r.y0 && s.y < r.y1);
  return under ? `${pos} under the ${under.name}` : `${pos} ok`;
}

const at = (id: string, f: number): P3 => {
  const p = pose(id, f);
  return {x: p.x, y: p.y, h: p.h + 40};
};
const ground = (x: number, y: number): P3 => ({x, y, h: height(x, y) + 20});

console.log(`terrain: ${CRATERS.length} craters, ${ROCKS.length} rocks`);
console.log(`beacon ground ${height(BEACON.x, BEACON.y).toFixed(0)}, player's last stop ${pose('player', LAST).h.toFixed(0)}, base ${height(BASE.x, BASE.y).toFixed(0)}`);

console.log('\norders:');
for (const c of COMMANDS) {
  for (const f of [c.select, c.menu + 6, c.choose]) console.log(`  ${sec(f)} f${f} ${c.unit.padEnd(9)} unit  ${where(f, at(c.unit, f))}`);
  for (const f of [c.dest, c.dest + 20]) console.log(`  ${sec(f)} f${f} ${c.unit.padEnd(9)} dest  ${where(f, ground(c.to.x, c.to.y))}`);
}

console.log('\nbuild:');
for (const f of [840, 880, 905, 930, 960]) console.log(`  f${f} door ${where(f, ground(BASE.x + 150, BASE.y))}  tank ${alive('tank', f) ? where(f, at('tank', f)) : '-'}`);

console.log('\nenemies arriving (should be off screen):');
for (const id of ['e1', 'e2', 'e3']) console.log(`  f${ENEMIES_FROM} ${id} ${where(ENEMIES_FROM, at(id, ENEMIES_FROM))}`);

console.log('\nfight:');
for (const s of SHOTS) console.log(`  f${s.f} ${s.from.padEnd(6)} -> ${s.to.padEnd(6)} from ${where(s.f, at(s.from, s.f))}  to ${where(s.f, at(s.to, s.f))}`);

console.log('\ncamera:');
let worstYaw = {f: 0, d: 0};
let lowest = {f: 0, gap: Infinity};
let reticleOff: number[] = [];
let prev = camera(FIRST);
for (let f = FIRST; f <= LAST; f++) {
  const c = camera(f);
  const a = Math.atan2(c.look.y - c.pos.y, c.look.x - c.pos.x);
  const b = Math.atan2(prev.look.y - prev.pos.y, prev.look.x - prev.pos.x);
  let d = Math.abs(a - b);
  if (d > Math.PI) d = 2 * Math.PI - d;
  if (d > worstYaw.d) worstYaw = {f, d};
  const gap = c.pos.h - height(c.pos.x, c.pos.y);
  if (gap < lowest.gap) lowest = {f, gap};
  if (f >= T.hudOn) {
    const s = projector(c, W, H)(aim3(f));
    if (s.depth <= 0 || s.x < 0 || s.x > W || s.y < 0 || s.y > H) reticleOff.push(f);
  }
  prev = c;
}
console.log(`  fastest turn ${((worstYaw.d * 180) / Math.PI).toFixed(1)} deg/frame at f${worstYaw.f}`);
console.log(`  lowest ${lowest.gap.toFixed(0)} units above the ground at f${lowest.f}`);
console.log(`  reticle off screen on ${reticleOff.length} frames${reticleOff.length ? ` (first f${reticleOff[0]}, last f${reticleOff[reticleOff.length - 1]})` : ''}`);
for (const f of [FIRST, 150, T.touchdown, 300, 600, 900, 1100, 1300, 1420, LAST]) {
  const c = camera(f);
  console.log(`  f${f} pos (${c.pos.x.toFixed(0)}, ${c.pos.y.toFixed(0)}, ${c.pos.h.toFixed(0)}) player ${where(f, at('player', f))}`);
}
console.log(`  beacon at the end ${where(LAST, ground(BEACON.x, BEACON.y))}`);
void unit;
