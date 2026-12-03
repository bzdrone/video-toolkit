// Wheels Up in 3D: heights, poses and the chase camera, all computed here from
// the shared script in lib/wheels-up/ so Godot only plays them back.
//
// World coordinates are the 2D video's (x east, y south, about 0.11 m per
// unit) plus a height h, up. Godot gets (x, h, y) scaled by S.

import {ease} from '../../lib/anim';
import type {Building} from '../../lib/topdown/town';
import {shake} from '../../lib/wheels-up/camera';
import {BLAST, BLASTS, CAR, DURATION_FRAMES, JEEPS, T, altitude, driver, jetPose, pose, type Mover} from '../../lib/wheels-up/timeline';
import {BASE_BUILDINGS, BLOCKS, FUEL_TRUCK, JET_PARK, TOWER} from '../../lib/wheels-up/world';

/** Metres per world unit. */
export const S = 0.11;

/** The 3D picture covers the game; the title and end cards are drawn over the wipes. */
export const FIRST = T.titleEnd - 14;
export const LAST = T.endWipe + 14;

export type P3 = {x: number; y: number; h: number};
const clamp01 = (u: number) => Math.max(0, Math.min(1, u));
const smooth = (u: number) => ease.inOutCubic(clamp01(u));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** Shortest signed turn from angle a to b. */
const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/* -------------------------------------------------------------- Buildings */

/**
 * Building heights in 3D. The 2D art only used height for shadows, so heights
 * are raised and spread: downtown towers reach about 24 m, houses 6 to 12 m.
 */
export const buildingHeight = (b: Building) => 30 + b.height * 1.6;

/** Every solid box the camera must not pass through or see the action through. */
export type Box = {x0: number; y0: number; x1: number; y1: number; h: number};
export const SOLIDS: Box[] = [
  ...BLOCKS.flatMap((b) => b.buildings),
  ...BASE_BUILDINGS,
].map((b) => ({x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h, h: buildingHeight(b) + (b.roof === 'flat' ? 0 : Math.min(b.w, b.h) * 0.38)}));
SOLIDS.push({x0: TOWER.x - TOWER.size / 2, y0: TOWER.y - TOWER.size / 2, x1: TOWER.x + TOWER.size / 2, y1: TOWER.y + TOWER.size / 2, h: TOWER.height * 1.4});

/* -------------------------------------------------------------- The jet */

/** Cruising height in 3D. The HUD's altimeter keeps the 2D video's numbers. */
export const ALT_3D = 2200;

/** The jet's height: an eased version of the shared altitude, so it rotates gently off the runway. */
export const jetHeight = (f: number) => ALT_3D * altitude(f) ** 1.5;

/**
 * Nose up: the jet rotates on the runway just before liftoff, and its pitch
 * follows the climb no faster than a real rotation would.
 */
function pitchAt(f: number, climb: number): number {
  const rotate = 0.16 * smooth((f - (T.liftoff - 14)) / 14);
  const cap = 0.16 + 0.55 * smooth((f - T.liftoff) / 36);
  return Math.max(f < T.liftoff + 30 ? rotate : 0, Math.min(Math.atan(climb), cap));
}

export type Jet3 = P3 & {heading: number; pitch: number; roll: number; burner: number; canopy: number; pilot: boolean; gear: number; speed: number};

export function jet3(f: number): Jet3 {
  const j = jetPose(f);
  const climb = (jetHeight(f + 0.5) - jetHeight(f - 0.5)) / Math.max(1, j.speed);
  return {
    x: j.x,
    y: j.y,
    h: jetHeight(f),
    heading: j.heading,
    pitch: pitchAt(f, climb),
    roll: j.bank * 1.15,
    burner: j.burner,
    canopy: j.canopy,
    pilot: j.pilot,
    gear: 1 - clamp01((f - T.liftoff - 12) / 24),
    speed: j.speed,
  };
}

/* ------------------------------------------------------------- Vehicles */

export const live = (m: Mover, f: number) => f >= m.from && f <= m.to;
export const braking = (m: Mover, f: number) => m.speed(f + 1) < m.speed(f) - 0.08 || (m.id === 'car' && m.speed(f) < 0.05);
export const wrecked = (id: string, f: number) => (id === 'mp1' || id === 'fuel') && f >= BLAST.hit;
export const FUEL = FUEL_TRUCK;

/* ------------------------------------------------------------ The camera */

export type Cam = {pos: P3; look: P3; fov: number};
/** Vertical field of view, degrees. */
export const FOV = 52;

/** What the camera frames at a frame, before smoothing: a subject, the direction to look along, and the rig's offsets. */
type Rig = {sx: number; sy: number; sh: number; yaw: number; dist: number; up: number; ahead: number; lookUp: number};

/** The car's direction of travel, without its drift, so the camera shows the slides. */
const carCourse = (f: number) => CAR.route.at(CAR.dist(f)).heading;

/** Weight of the side shot that shows the jet's blast throwing the jeep into the fuel truck. */
export const sideShot = (f: number) => Math.min(smooth((f - 870) / 28), 1 - smooth((f - 946) / 26));

/**
 * Wider moments in the car chase: the opening, with the police cruiser in shot
 * behind the car; the gate, where the cruiser gives up; and a crane up over
 * the apron to show the jet and the jeeps closing in (and to clear the hangar).
 */
export const pullBack = (f: number) => {
  const gate = Math.min(smooth((f - 552) / 36), 1 - smooth((f - 628) / 30));
  const open = 1 - smooth((f - 170) / 90);
  return {dist: 300 * open + 460 * gate, up: 120 * open + 40 * gate, ahead: -60 * gate};
};
export const crane = (f: number) => Math.min(smooth((f - 628) / 30), 1 - smooth((f - 700) / 26));

function rig(f: number): Rig {
  // The car.
  const c = pose(CAR, f);
  const v = c.speed;
  const pull = pullBack(f);
  const cr = crane(f);
  const car: Rig = {
    sx: c.x,
    sy: c.y,
    sh: 0,
    // Craning up over the apron, the camera looks north-east, past the hangar rather than over it.
    yaw: carCourse(f) + turn(carCourse(f), -0.2) * cr,
    dist: 130 + 6 * v + pull.dist + 120 * cr,
    up: 40 + 2.2 * v + pull.up + 430 * cr,
    ahead: 70 + 5 * v + 60 * cr + pull.ahead,
    lookUp: 10,
  };
  // The jet, on the ground and in the air.
  const j = jet3(f);
  const a = altitude(f);
  const jet: Rig = {
    sx: j.x,
    sy: j.y,
    sh: j.h,
    yaw: j.heading,
    dist: 300 - 60 * a + 2 * Math.min(25, j.speed),
    up: 95 - 10 * a,
    ahead: 150 + 60 * a,
    lookUp: 25 - 150 * a,
  };
  // From the car to the jet, as the car stops beside it and the driver runs over.
  const k = smooth((f - (T.carStop - 6)) / (T.canopyShut - T.carStop + 6));
  const r: Rig = {
    sx: lerp(car.sx, jet.sx, k),
    sy: lerp(car.sy, jet.sy, k),
    sh: lerp(car.sh, jet.sh, k),
    yaw: car.yaw + turn(car.yaw, jet.yaw) * k,
    dist: lerp(car.dist, jet.dist, k),
    up: lerp(car.up, jet.up, k),
    ahead: lerp(car.ahead, jet.ahead, k),
    lookUp: lerp(car.lookUp, jet.lookUp, k),
  };
  // Over the car's shoulder at the jet while the driver gets in.
  const atJet = Math.min(smooth((f - T.carStop + 10) / 20), 1 - smooth((f - T.canopyShut) / 24));
  r.dist += 60 * atJet;
  r.up += 50 * atJet;
  // The side shot for the blast: from south of the runway, looking north at
  // the jet and the fuel truck together, then back behind the jet for the roll.
  const s = sideShot(f);
  if (s > 0) {
    const b = BLASTS[0];
    r.sx = lerp(r.sx, (j.x + b.x) / 2 + 40, s);
    r.sy = lerp(r.sy, (j.y + b.y) / 2, s);
    r.yaw = r.yaw - (Math.PI / 2) * s;
    r.dist = lerp(r.dist, 620, s);
    r.up = lerp(r.up, 150, s);
    r.ahead = lerp(r.ahead, 0, s);
    r.lookUp = lerp(r.lookUp, 20, s);
  }
  return r;
}

/** Critically damped springs over every frame, so the camera eases into turns and changes of framing. */
const START = FIRST - 90;
const TABLE: Rig[] = (() => {
  const keys: (keyof Rig)[] = ['yaw', 'dist', 'up', 'ahead', 'lookUp'];
  // Stiffness per frame: the yaw lags a little through corners; framing changes are slower.
  const w: Record<string, number> = {yaw: 0.16, dist: 0.12, up: 0.12, ahead: 0.12, lookUp: 0.12};
  const first = rig(START);
  const x: Record<string, number> = {};
  const vel: Record<string, number> = {};
  for (const k of keys) {
    x[k] = first[k];
    vel[k] = 0;
  }
  const out: Rig[] = [];
  for (let f = START; f <= DURATION_FRAMES + 2; f++) {
    const t = rig(f);
    // Unwrap the target yaw next to the current one.
    t.yaw = x.yaw + turn(x.yaw, t.yaw);
    const steps = 4;
    for (let s = 0; s < steps; s++) {
      for (const k of keys) {
        const om = w[k];
        const acc = om * om * (t[k] - x[k]) - 2 * om * vel[k];
        vel[k] += acc / steps;
        x[k] += vel[k] / steps;
      }
    }
    out.push({...t, yaw: x.yaw, dist: x.dist, up: x.up, ahead: x.ahead, lookUp: x.lookUp});
  }
  return out;
})();

export function camera(frame: number): Cam {
  const f = Math.round(frame);
  const r = TABLE[Math.max(0, Math.min(TABLE.length - 1, f - START))];
  const dx = Math.cos(r.yaw);
  const dy = Math.sin(r.yaw);
  // Shake, from the 2D video's, as a sideways and vertical jolt scaled to the distance.
  const sh = shake(f);
  const k = r.dist / 900;
  const pos = {x: r.sx - dx * r.dist - dy * sh.x * k, y: r.sy - dy * r.dist + dx * sh.x * k, h: Math.max(18, r.sh + r.up + sh.y * k)};
  const look = {x: r.sx + dx * r.ahead, y: r.sy + dy * r.ahead, h: r.sh + r.lookUp};
  return {pos, look, fov: FOV};
}

/* ----------------------------------------------------------- Projection */

type G = [number, number, number];
const g = (p: P3): G => [p.x, p.h, p.y];
const sub = (a: G, b: G): G => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: G, b: G) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: G, b: G): G => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: G): G => {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
};

export type Screen = {x: number; y: number; depth: number};

/** World point to screen pixels, with the same maths as Godot's Camera3D (vertical FOV, looking at `look`). */
export function projector(cam: Cam, width: number, height: number): (p: P3) => Screen {
  const pos = g(cam.pos);
  const z = norm(sub(pos, g(cam.look)));
  const x = norm(cross([0, 1, 0], z));
  const y = cross(z, x);
  const k = height / 2 / Math.tan(((cam.fov / 2) * Math.PI) / 180);
  return (p) => {
    const d = sub(g(p), pos);
    const depth = -dot(d, z);
    return {x: width / 2 + (dot(d, x) / depth) * k, y: height / 2 - (dot(d, y) / depth) * k, depth};
  };
}

/** Where the GET IN prompt is anchored: above the parked jet's cockpit. */
export const PROMPT_AT: P3 = {x: JET_PARK.x, y: JET_PARK.y - 20, h: 70};

export {driver, JEEPS};
