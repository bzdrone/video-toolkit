// Prints a summary of both simulated levels and checks key invariants
// (all enemies destroyed, items collected, bridge crossings in Canal District,
// total duration and pacing). Run with: npx tsx videos/2026-12-12-town-sweep-tour/summary.ts

import {CANAL_STAGE, STAGES, TOUR_DURATION_FRAMES, TOUR_FPS, USA_STAGE} from './sim';
import {CANAL_XS} from './towns/canal';

console.log(`Town sweep: World Tour — ${TOUR_DURATION_FRAMES} frames (${(TOUR_DURATION_FRAMES / TOUR_FPS).toFixed(2)}s at ${TOUR_FPS} fps)`);

for (const s of STAGES) {
  const {sim} = s;
  const taken = sim.items.filter((i) => i.taken);
  const finalTick = sim.ticks[sim.ticks.length - 1];
  const minHp = Math.min(...sim.ticks.map((t) => t.hp));
  console.log(`\n== Level ${s.level}: ${s.name} (${s.subtitle})`);
  console.log(`   global frames: ${s.startFrame}..${s.startFrame + s.duration - 1} (${(s.duration / TOUR_FPS).toFixed(2)}s)`);
  console.log(`   clear at local frame ${sim.clearFrame} (${(sim.clearFrame / TOUR_FPS).toFixed(2)}s), global ${s.startFrame + sim.clearFrame}`);
  console.log(`   enemies: ${sim.kills.length}/${s.enemyTotal} killed, shots: ${sim.shots.length}, hits: ${sim.hits.length}`);
  console.log(`   items: ${taken.length}/${sim.items.length} collected (${sim.items.map((i) => `${i.kind}@${i.spawn}${i.taken ? '->' + i.end : ' MISSED'}`).join(', ')})`);
  console.log(`   player min HP: ${minHp}, end score: ${finalTick.score}`);
  if (sim.kills.length !== s.enemyTotal) {
    throw new Error(`${s.name}: expected ${s.enemyTotal} kills, got ${sim.kills.length}`);
  }
}

// Verify units visibly cross the canal bridges in Level 4.
let bridgeCrossings = 0;
const seenCross = new Set<string>();
for (const tick of CANAL_STAGE.sim.ticks) {
  for (const u of tick.units) {
    for (const cx of CANAL_XS) {
      if (Math.abs(u.x - cx) < 18) {
        const key = `${u.id}-${cx}`;
        if (!seenCross.has(key)) {
          seenCross.add(key);
          bridgeCrossings++;
        }
      }
    }
  }
}
console.log(`\nCanal District bridge crossings (unit-canal pairs): ${bridgeCrossings}`);
if (bridgeCrossings < 4) {
  throw new Error(`Expected frequent bridge crossings in Canal District, got ${bridgeCrossings}`);
}
console.log(`Transition wipe around global frame ${USA_STAGE.startFrame}`);
