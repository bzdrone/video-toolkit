// The camera: follows the car through each stage clip, leads in the direction
// of travel and pulls back with speed. It holds close on the car once it is
// stuck in the snow, and hangs back to frame the fuel truck going up. Targets
// are smoothed with a spring run once over each clip, so the camera is still a
// pure function of the frame.

import {interpolate} from '../../lib/anim';
import {BLASTS, CLIPS, T, TRUCK, pose, type Clip} from './timeline';

export type Cam = {x: number; y: number; zoom: number};

function target(c: Clip, f: number): Cam {
  const p = pose(c, f);
  const v = c.speed(f);
  // Lead along the road rather than the car's nose, so slides don't swing the view.
  const road = c.stage.route.at(c.dist(f));
  const lead = Math.min(15, v) * 15;
  let x = p.x + Math.cos(road.heading) * lead;
  let y = p.y + Math.sin(road.heading) * lead;
  let zoom = interpolate(v, [0, 6, 15], [3.1, 2.75, 2.15]);
  if (c.id === 'ice1') {
    // Stuck: settle in close on the car.
    const k = interpolate(f, [T.plow, T.plow + 30], [0, 1]);
    zoom += (3.2 - zoom) * k;
  }
  if (c.id === 'ice2') {
    // Hang back to keep the truck and the car both in shot as it goes up.
    const b = BLASTS[0];
    const k = interpolate(f, [b.f - 40, b.f - 6, b.f + 30, b.f + 60], [0, 1, 1, 0]);
    x += ((TRUCK.x + p.x) / 2 - x) * k * 0.7;
    y += ((TRUCK.y + p.y) / 2 - y) * k * 0.7;
    zoom += (2.1 - zoom) * k;
  }
  return {x, y, zoom};
}

/** Each clip's camera, tabulated per frame from its first frame. */
const TABLES = new Map<string, Cam[]>(
  CLIPS.map((c) => {
    const out: Cam[] = [];
    let cam = target(c, c.from);
    for (let f = c.from; f <= c.to + 2; f++) {
      const t = target(c, f);
      cam = {
        x: cam.x + (t.x - cam.x) * 0.16,
        y: cam.y + (t.y - cam.y) * 0.16,
        zoom: Math.exp(Math.log(cam.zoom) + (Math.log(t.zoom) - Math.log(cam.zoom)) * 0.08),
      };
      out.push(cam);
    }
    return [c.id, out];
  }),
);

/** The camera for a clip at a (possibly fractional) frame. */
export function camera(c: Clip, f: number): Cam {
  const table = TABLES.get(c.id)!;
  const x = Math.max(0, Math.min(table.length - 2, f - c.from));
  const i = Math.floor(x);
  const s = x - i;
  const a = table[i];
  const b = table[i + 1];
  return {x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s, zoom: a.zoom + (b.zoom - a.zoom) * s};
}

/** Screen shake, in pixels: the snowbank, the plough, and the blast. */
export function shake(c: Clip, f: number): {x: number; y: number} {
  let amp = 0;
  const hit = (at: number, size: number, len: number) => {
    const age = f - at;
    if (age >= 0 && age < len) amp = Math.max(amp, size * (1 - age / len) ** 1.5);
  };
  if (c.id === 'ice1') {
    hit(T.bank1, 6, 12);
    hit(T.plow, 16, 18);
  }
  if (c.id === 'ice2') for (const b of BLASTS) hit(b.f, 24, 26);
  return {x: Math.sin(f * 2.7) * amp, y: Math.cos(f * 3.3) * amp};
}
