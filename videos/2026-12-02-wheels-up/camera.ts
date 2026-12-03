// The camera: follows whoever the player is (the car, the driver on foot, the
// jet), leads in the direction of travel, and pulls back with speed and
// height. Targets are smoothed with a spring run once over every frame, so
// the camera is still a pure function of the frame.

import {interpolate} from '../../lib/anim';
import {BLASTS, CAR, DURATION_FRAMES, T, driver, jetPose, pose} from './timeline';
import {JET_PARK} from './world';

export type Cam = {x: number; y: number; zoom: number};

/** What the camera wants at a frame, before smoothing. */
function target(f: number): Cam {
  let x: number;
  let y: number;
  let zoom: number;
  if (f < T.outOfCar) {
    const p = pose(CAR, f);
    const lead = Math.min(14, p.speed) * 16;
    x = p.x + Math.cos(p.heading - (CAR.yaw ? CAR.yaw(f) : 0)) * lead;
    y = p.y + Math.sin(p.heading - (CAR.yaw ? CAR.yaw(f) : 0)) * lead;
    zoom = interpolate(p.speed, [0, 14], [2.5, 1.85]);
    // Through the gate and onto the apron, pull back to show the jet and the jeeps closing in.
    const k = interpolate(f, [620, 680], [0, 1]);
    x += (JET_PARK.x + 40 - x) * k * 0.45;
    y += (JET_PARK.y + 60 - y) * k * 0.45;
    zoom = zoom + (1.45 - zoom) * k;
  } else if (f < T.inJet) {
    const d = driver(f)!;
    x = (d.x + JET_PARK.x) / 2;
    y = (d.y + JET_PARK.y) / 2 + 30;
    zoom = 1.9;
  } else {
    const j = jetPose(f);
    const lead = Math.min(26, j.speed) * (j.alt > 0 ? 18 : 14);
    x = j.x + Math.cos(j.heading) * lead;
    y = j.y + Math.sin(j.heading) * lead;
    if (f < T.burner) {
      // Taxiing: hold back a little so the jeep behind is in shot.
      x -= 40;
      y += 60;
    }
    // Keep the blast in frame: hang back while the fuel truck goes up.
    const blast = BLASTS[0];
    const k = interpolate(f, [T.burner + 10, blast.f, blast.f + 30, blast.f + 60], [0, 1, 1, 0]);
    x += ((blast.x + j.x) / 2 - x) * k;
    y += ((blast.y + j.y) / 2 - y) * k;
    const ground = f < T.burner ? 1.6 : interpolate(j.speed, [0, 22], [1.6, 1.15]) * (1 - k * 0.15);
    zoom = ground + (0.5 - ground) * j.alt;
    if (f < T.taxi) zoom = 1.9;
  }
  return {x, y, zoom};
}

const START = 60;
const TABLE: Cam[] = (() => {
  const out: Cam[] = [];
  let c = target(START);
  for (let f = START; f <= DURATION_FRAMES + 2; f++) {
    const t = target(f);
    const a = 0.14;
    c = {
      x: c.x + (t.x - c.x) * a,
      y: c.y + (t.y - c.y) * a,
      zoom: Math.exp(Math.log(c.zoom) + (Math.log(t.zoom) - Math.log(c.zoom)) * 0.07),
    };
    out.push(c);
  }
  return out;
})();

/** The camera at a (possibly fractional) frame. */
export function camera(f: number): Cam {
  const x = Math.max(0, Math.min(TABLE.length - 2, f - START));
  const i = Math.floor(x);
  const s = x - i;
  const a = TABLE[i];
  const b = TABLE[i + 1];
  return {x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s, zoom: a.zoom + (b.zoom - a.zoom) * s};
}

/** Screen shake, in pixels: the gate, the blast, and a rumble on the takeoff roll. */
export function shake(f: number): {x: number; y: number} {
  let amp = 0;
  const hit = (at: number, size: number, len: number) => {
    const age = f - at;
    if (age >= 0 && age < len) amp = Math.max(amp, size * (1 - age / len) ** 1.5);
  };
  hit(T.gate, 14, 14);
  for (const b of BLASTS) hit(b.f, 26, 26);
  if (f > T.burner && f < T.liftoff + 10) amp = Math.max(amp, 2.5);
  return {x: Math.sin(f * 2.7) * amp, y: Math.cos(f * 3.3) * amp};
}
