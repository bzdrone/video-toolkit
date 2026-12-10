// Where the car's rear wheels mark the ground in each stage clip: skids on
// tarmac (only when sliding or braking hard), ruts in gravel, smears where
// gravel tyres slide on ice, and the stud scratches of spiked tyres. Sampled
// once per frame, from before each clip is shown.

import {CLIPS, T, pose, type Clip, type Pose} from './timeline';

/** A point on the car in world units: `fwd` along it, `side` to its left. */
export const onCar = (p: Pose, fwd: number, side: number) => ({
  x: p.x + Math.cos(p.heading) * fwd + Math.sin(p.heading) * side,
  y: p.y + Math.sin(p.heading) * fwd - Math.cos(p.heading) * side,
});

/** The rear axle's offset from the car's centre, and each wheel's from its middle. */
export const REAR = -12;
export const TRACK = 8.5;

export type TrackKind = 'skid' | 'rut' | 'smear' | 'studs';
export const TRACK_KIND: Record<Clip['id'], TrackKind> = {s1: 'skid', s2: 'rut', ice1: 'smear', ice2: 'studs'};

/** Whether a clip's wheels mark the ground at a frame. */
export function marking(c: Clip, f: number, p: Pose): boolean {
  if (p.speed < 0.3 && !(c.id === 'ice1' && f > T.plow && f < T.timeUp)) return false;
  if (c.id === 's1') return p.slip > 0.09 || c.speed(f) - c.speed(f + 1) > 0.25;
  return true;
}

export type Sample = {f: number; x: number; y: number; on: boolean};

/** Each clip's rear-wheel paths (left, then right), sampled once per frame from 90 frames before it is shown. */
export const TRACKS = new Map<Clip['id'], Sample[][]>(
  CLIPS.map((c) => {
    const wheels: Sample[][] = [[], []];
    for (let f = c.from - 90; f < c.to; f++) {
      const p = pose(c, f);
      const on = marking(c, f, p);
      [-1, 1].forEach((side, i) => wheels[i].push({f, ...onCar(p, REAR, side * TRACK), on}));
    }
    return [c.id, wheels];
  }),
);
