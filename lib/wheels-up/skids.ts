// Skid marks: where each vehicle's rear wheels slide, frame by frame. The
// picture draws them as marks and tyre smoke; the soundtrack screeches with them.

import {CAR, JEEPS, POLICE, T, carDrift, pose, type Mover} from './timeline';

export type Skid = {f: number; ax: number; ay: number; bx: number; by: number};

/** Rear-wheel tracks of a vehicle at frames where it is sliding. */
function skids(m: Mover, sliding: (f: number) => boolean, from: number, to: number): Skid[] {
  const out: Skid[] = [];
  for (let f = from; f < to; f++) {
    if (!sliding(f) || m.speed(f) < 0.6) continue;
    const a = pose(m, f);
    const b = pose(m, f + 1);
    for (const side of [-1, 1]) {
      const off = (p: typeof a) => ({
        x: p.x + Math.cos(p.heading) * -15 + Math.cos(p.heading + Math.PI / 2) * side * 9,
        y: p.y + Math.sin(p.heading) * -15 + Math.sin(p.heading + Math.PI / 2) * side * 9,
      });
      const pa = off(a);
      const pb = off(b);
      out.push({f, ax: pa.x, ay: pa.y, bx: pb.x, by: pb.y});
    }
  }
  return out;
}

const brakingHard = (m: Mover) => (f: number) => m.speed(f) - m.speed(f + 1) > 0.28;

export const SKIDS: Skid[] = [
  ...skids(CAR, (f) => Math.abs(carDrift(f)) > 0.14 || brakingHard(CAR)(f) || (f > T.carStop - 34 && f < T.carStop), 100, T.carStop + 2),
  ...skids(POLICE, (f) => f > 585 || brakingHard(POLICE)(f), 100, 640),
  ...JEEPS.flatMap((m) => skids(m, (f) => (m.yaw ? Math.abs(m.yaw(f + 1) - m.yaw(f)) > 0.02 : false) || brakingHard(m)(f), 600, 1100)),
];
