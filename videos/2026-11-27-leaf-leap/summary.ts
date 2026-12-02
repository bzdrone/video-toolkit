// Prints the script with checks, to review the action before drawing it:
// `npx tsx videos/2026-11-27-leaf-leap/summary.ts`.

import {
  DURATION_FRAMES,
  FPS,
  GROUND_JUMP,
  LEAVES,
  T,
  YARD,
  camera,
  chicken,
  kid,
  score,
  toScreen,
} from './timeline';

const sec = (f: number) => (f / FPS).toFixed(2).padStart(6) + 's';
const W = 1920;
const H = 1080;

function onScreen(f: number, x: number, y: number): string {
  const s = toScreen(camera(f), x, y);
  const ok = s.x > 60 && s.x < W - 60 && s.y > 140 && s.y < H - 40;
  return `${ok ? 'on screen ' : 'OFF SCREEN'} (${Math.round(s.x)}, ${Math.round(s.y)})`;
}

let problems = 0;
const check = (ok: boolean, msg: string) => {
  if (!ok) problems++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${msg}`);
};

console.log(`Duration ${sec(DURATION_FRAMES)} (${DURATION_FRAMES} frames)\n`);
console.log('Moments');
for (const [k, f] of Object.entries(T)) {
  const s = kid(f);
  console.log(`  ${sec(f)} ${String(f).padStart(5)}  ${k.padEnd(11)} kid ${s.pose.padEnd(7)} at (${Math.round(s.x)}, ${Math.round(s.y)})  ${onScreen(f, s.x, s.y + 50)}`);
}

// The opening shot starts on the pile, away from the kid, so check from the end of the pan.
console.log('\nKid on screen through the game (after the opening pan)');
let off = 0;
for (let f = T.panEnd; f < T.endWipe; f++) {
  const s = kid(f);
  const p = toScreen(camera(f), s.x, s.y + 50);
  if (p.x < 60 || p.x > W - 60 || p.y < 140 || p.y > H - 40) off++;
}
check(off === 0, `kid off screen in ${off} frames`);

console.log('\nLeaves');
for (const l of LEAVES) console.log(`  ${sec(l.f)}  leaf ${l.i + 1} at (${Math.round(l.x)}, ${Math.round(l.y)})  score -> ${score(l.f)}  ${onScreen(l.f, l.x, l.y)}`);
console.log(`  ${sec(T.bonus + 30)}  final score ${score(T.bonus + 30)}`);
check(score(DURATION_FRAMES - 1) === 110, 'final score is 110');

console.log('\nChicken');
let minGap = Infinity;
let minAt = 0;
for (let f = T.coopTop; f < T.garageGrab; f++) {
  const k = kid(f);
  const c = chicken(f);
  // Distance between the kid's body and the chicken's, using the kid's feet height above the roof.
  const dx = Math.abs(k.x - c.x);
  const dy = k.y - c.y;
  // Clear if either far enough apart sideways or high enough above.
  const gap = Math.max(dx - 40, dy - 55);
  if (gap < minGap) {
    minGap = gap;
    minAt = f;
  }
}
check(minGap > 20, `closest the kid comes to the chicken: ${Math.round(minGap)} units at ${sec(minAt)}`);

console.log('\nHeights');
const fence = YARD.fence;
let overFence = Infinity;
for (let f = T.takeoff; f < T.land; f++) {
  const k = kid(f);
  if (k.x > fence.x0 - 30 && k.x < fence.x1 + 30) overFence = Math.min(overFence, k.y - fence.top);
}
check(overFence > 60, `the leap clears the fence by ${Math.round(overFence)} units`);
check(GROUND_JUMP < fence.top, `a jump from the ground (${GROUND_JUMP}) can't clear the fence (${fence.top})`);
let overVent = Infinity;
for (let f = 690; f < 740; f++) {
  const k = kid(f);
  if (k.x > YARD.vent.x0 - 25 && k.x < YARD.vent.x1 + 25) overVent = Math.min(overVent, k.y - YARD.vent.top);
}
check(overVent > 10, `the vent hop clears the vent by ${Math.round(overVent)} units`);

console.log('\nSpeeds (units per frame)');
let top = 0;
for (let f = 1; f < DURATION_FRAMES; f++) top = Math.max(top, Math.abs(kid(f).x - kid(f - 1).x));
console.log(`  fastest horizontal: ${top.toFixed(1)} (${Math.round(top * FPS)} per second)`);

console.log(problems ? `\n${problems} problem(s)` : '\nAll checks pass');
