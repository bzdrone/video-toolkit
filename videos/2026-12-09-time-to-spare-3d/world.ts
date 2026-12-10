// Time to Spare in 3D: the car's 3D pose, the chase camera, the spray and the
// tyre tracks, all computed here from the shared script in lib/time-to-spare/
// so Godot only plays them back.
//
// World coordinates are the 2D video's (x east, y south, 0.11 m per unit)
// plus a height h, up. Godot gets (x, h, y) scaled by S.

import {type Cam, type P3} from '../../lib/3d/projection';
import {ease, interpolate} from '../../lib/anim';
import {hash, mulberry32} from '../../lib/random';
import {shake} from '../../lib/time-to-spare/camera';
import {shownClip} from '../../lib/time-to-spare/Sequence';
import {BLASTS, CLIPS, FPS, T, TRUCK, clipAt, pose, type Clip} from '../../lib/time-to-spare/timeline';
import {REAR, TRACK, TRACKS, TRACK_KIND, onCar, type TrackKind} from '../../lib/time-to-spare/tracks';

export {projector, type Cam, type P3, type Screen} from '../../lib/3d/projection';

/** Metres per world unit. */
export const S = 0.11;

/** The 3D picture covers the stage clips, from the first one's start to the last one's end. */
export const FIRST = CLIPS[0].from;
export const LAST = CLIPS[CLIPS.length - 1].to;

const clamp01 = (u: number) => Math.max(0, Math.min(1, u));
const smooth = (u: number) => ease.inOutCubic(clamp01(u));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

/** 1 g in world units per frame per frame. */
const G = 9.81 / (S * FPS * FPS);

/**
 * The clip Godot draws at a frame: the one on screen, or during a shop visit
 * (which isn't drawn in 3D) the last one shown, so every frame has a picture.
 */
export function clipFor(f: number): Clip {
  const shown = shownClip(f) ?? clipAt(f);
  if (shown) return shown;
  let last = CLIPS[0];
  for (const c of CLIPS) if (c.from <= f) last = c;
  return last;
}

/* ------------------------------------------------------------- The car */

/** The wheels' radius in world units (0.4 m). */
export const WHEEL_R = 3.6;

export type Car3 = {
  x: number;
  y: number;
  heading: number;
  /** Front wheel angle (radians, left positive) and how far the wheels have turned. */
  steer: number;
  spin: number;
  roll: number;
  pitch: number;
  braking: boolean;
  /** Snow over the nose once it's in the bank (0..1). */
  buried: number;
  /** The bonnet lamps, lit on the ice. */
  lamps: boolean;
  /** Dirt on the paint (0..1). */
  dirt: number;
};

const stuck = (c: Clip, f: number) => c.id === 'ice1' && f > T.plow && f < T.timeUp;

export function car3(c: Clip, f: number): Car3 {
  const p = pose(c, f);
  const v = c.speed(f);
  const road = c.stage.route.at(c.dist(f));
  // Body roll from cornering, nose dive from braking.
  const lateral = (road.curve * v * v) / G;
  const accel = (c.speed(f + 1) - c.speed(f - 1)) / 2 / G;
  const wheelSpin = stuck(c, f) ? (f - T.plow) * 1.4 : 0;
  return {
    x: p.x,
    y: p.y,
    heading: p.heading,
    steer: Math.max(-0.5, Math.min(0.5, p.steer * 0.42 + (stuck(c, f) ? Math.sin(f * 5.1) * 0.25 : 0))),
    spin: c.dist(f) / WHEEL_R + wheelSpin,
    roll: Math.max(-0.07, Math.min(0.07, lateral * 0.05)),
    pitch: Math.max(-0.05, Math.min(0.05, accel * 0.08)) - (c.id === 'ice1' ? 0.05 * clamp01((f - T.plow + 2) / 8) : 0),
    braking: c.speed(f) - c.speed(f + 2) > 0.2,
    buried: c.id === 'ice1' ? clamp01((f - T.plow + 2) / 8) : 0,
    lamps: c.stage.surface === 'ice',
    dirt: c.id === 's2' ? interpolate(f, [c.from, c.end], [0.2, 0.9]) : c.id === 'ice1' || c.id === 'ice2' ? 0.5 : 0,
  };
}

/* ------------------------------------------------------------ The camera */

/** Vertical field of view, degrees. */
export const FOV = 50;

/**
 * The chase camera rides along the road behind the car, near the road's centre
 * line, so it doesn't cut through the woods or the village on a bend and the
 * car's slides show against the road. It drifts slowly from side to side, so
 * the car is often seen three-quarters from behind with its wheels showing,
 * rather than straight from behind. `back` is how far behind along the road,
 * `side` how far to the left of the road, `up` its height and `ahead` how far
 * past the car it looks, all in world units.
 */
type Rig = {back: number; side: number; up: number; ahead: number; lookUp: number};

/** The drift from side to side: a slow swing, about seven seconds from one side to the other and back, starting on a different side each clip. */
const SWAY: Record<Clip['id'], number> = {s1: 0.5, s2: -0.3, ice1: 0.9, ice2: -0.6};
const sway = (c: Clip, f: number) => Math.sin(((f - c.from) / 210) * 2 * Math.PI + SWAY[c.id] * Math.PI);

/**
 * The spiked run opens low behind the car's right rear wheel, inside the
 * snowbanks, so the studs show as it pulls away, then drops back to the chase.
 */
export const wheelShot = (c: Clip, f: number) => (c.id === 'ice2' ? 1 - smooth((f - (T.ice2 + 30)) / 60) : 0);

/** The opening of each clip: the camera starts high and far back and comes down behind the car. */
const opening = (c: Clip, f: number) => (c.id === 'ice2' ? 0 : 1 - smooth((f - (c.from + 8)) / 52));

/**
 * Around the blast the camera drops back and rises, so it lingers by the truck
 * as the car passes it, and turns partway towards it.
 */
export const blastLift = (f: number) => Math.min(smooth((f - (T.blast - 64)) / 50), 1 - smooth((f - (T.blast + 34)) / 46));

function rig(c: Clip, f: number): Rig {
  const v = c.speed(f);
  const open = opening(c, f);
  const lift = c.id === 'ice2' ? blastLift(f) : 0;
  const back = 110 + 7 * v;
  return {
    back: back + 260 * open + 360 * lift,
    // No further out than the verge, clear of the houses and trees.
    side: sway(c, f) * Math.min(c.stage.half + 30, 30 + 0.45 * back) * (1 - open) * (1 - lift),
    up: 34 + 2.2 * v + 190 * open + 110 * lift,
    ahead: 40 + 5 * v,
    lookUp: 10 - 4 * open,
  };
}

/** Each clip's rig, run through critically damped springs over every frame from before it is shown. */
const TABLES = new Map<Clip['id'], {start: number; rows: Rig[]}>(
  CLIPS.map((c) => {
    const start = c.from - 60;
    const keys: (keyof Rig)[] = ['back', 'side', 'up', 'ahead', 'lookUp'];
    const w = 0.12;
    const first = rig(c, start);
    const x: Rig = {...first};
    const vel: Rig = {back: 0, side: 0, up: 0, ahead: 0, lookUp: 0};
    const rows: Rig[] = [];
    for (let f = start; f <= c.to + 2; f++) {
      const t = rig(c, f);
      for (let s = 0; s < 4; s++) {
        for (const k of keys) {
          const acc = w * w * (t[k] - x[k]) - 2 * w * vel[k];
          vel[k] += acc / 4;
          x[k] += vel[k] / 4;
        }
      }
      rows.push({...x});
    }
    return [c.id, {start, rows}];
  }),
);

/**
 * Stuck in the bank: the camera swings round to the car's left, the road side,
 * so the nose in the snow and the spinning wheels show.
 */
export const stuckShot = (f: number) => smooth((f - (T.plow - 2)) / 46);

export function chase(c: Clip, f: number): Cam {
  const t = TABLES.get(c.id)!;
  const r = t.rows[Math.max(0, Math.min(t.rows.length - 1, f - t.start))];
  const route = c.stage.route;
  const d = c.dist(f);
  const p = pose(c, f);
  const cam = route.at(Math.max(0, d - r.back));
  const here = route.at(d);
  const there = route.at(Math.min(route.len, d + r.ahead));
  // Left of the road where the camera is, as `beside` measures it.
  let pos: P3 = {x: cam.x + Math.sin(cam.heading) * r.side, y: cam.y - Math.cos(cam.heading) * r.side, h: r.up};
  let look: P3 = {x: p.x + there.x - here.x, y: p.y + there.y - here.y, h: r.lookUp};
  if (c.id === 'ice2') {
    const k = 0.45 * blastLift(f);
    look = {x: lerp(look.x, TRUCK.x, k), y: lerp(look.y, TRUCK.y, k), h: lerp(look.h, 14, k)};
  }
  const wk = wheelShot(c, f);
  if (wk > 0) {
    const fx = Math.cos(p.heading);
    const fy = Math.sin(p.heading);
    const lx = Math.sin(p.heading);
    const ly = -Math.cos(p.heading);
    // Behind the car and to its right (the outside of its drift here), pulled back onto the road (34 units each side of the centre) if that's in the snowbank.
    const want = {x: p.x - fx * 44 - lx * 24, y: p.y - fy * 44 - ly * 24};
    const r0 = route.at(route.nearest(want));
    const across = (want.x - r0.x) * Math.sin(r0.heading) - (want.y - r0.y) * Math.cos(r0.heading);
    const off = Math.max(-24, Math.min(24, across));
    const side: P3 = {x: r0.x + Math.sin(r0.heading) * off, y: r0.y - Math.cos(r0.heading) * off, h: 9};
    const at: P3 = {x: p.x - fx * 4 - lx * 6, y: p.y - fy * 4 - ly * 6, h: 5};
    pos = {x: lerp(pos.x, side.x, wk), y: lerp(pos.y, side.y, wk), h: lerp(pos.h, side.h, wk)};
    look = {x: lerp(look.x, at.x, wk), y: lerp(look.y, at.y, wk), h: lerp(look.h, at.h, wk)};
  }
  if (c.id === 'ice1') {
    const k = stuckShot(f);
    if (k > 0) {
      const fx = Math.cos(p.heading);
      const fy = Math.sin(p.heading);
      // The car's left, as `beside` measures it.
      const lx = Math.sin(p.heading);
      const ly = -Math.cos(p.heading);
      const side: P3 = {x: p.x + lx * 120 - fx * 70, y: p.y + ly * 120 - fy * 70, h: 72};
      const at: P3 = {x: p.x + fx * 8, y: p.y + fy * 8, h: 6};
      pos = {x: lerp(pos.x, side.x, k), y: lerp(pos.y, side.y, k), h: lerp(pos.h, side.h, k)};
      look = {x: lerp(look.x, at.x, k), y: lerp(look.y, at.y, k), h: lerp(look.h, at.h, k)};
    }
  }
  // Shake, from the 2D video's, as a sideways and vertical jolt.
  const sh = shake(c, f);
  const dx = look.x - pos.x;
  const dy = look.y - pos.y;
  const l = Math.hypot(dx, dy) || 1;
  const k = 0.12;
  pos = {x: pos.x - (dy / l) * sh.x * k, y: pos.y + (dx / l) * sh.x * k, h: Math.max(wk > 0 ? 6 : 18, pos.h + sh.y * k)};
  return {pos, look, fov: FOV};
}

export function camera(frame: number): Cam {
  const f = Math.round(frame);
  return chase(clipFor(f), f);
}

/* ------------------------------------------------------------- Spray */

/** A puff of dust or snow: where, how big (world units) and how solid; `kind` 0 is dust, 1 snow. */
export type Puff = [x: number, y: number, h: number, r: number, alpha: number, kind: 0 | 1];

/**
 * Dust, snow or ice thrown up behind the rear wheels, as the 2D video's
 * spray, with height: puffs rise a little as they drift back and fade. Plus
 * the bursts where the car meets the snowbank.
 */
export function puffs(c: Clip, f: number): Puff[] {
  const out: Puff[] = [];
  const LIFE = c.id === 's2' ? 30 : 20;
  // Thinner while the camera is down by the wheels, so the spray doesn't fog the lens.
  const thin = 1 - 0.75 * wheelShot(c, f);
  for (let e = f - LIFE; e <= f; e++) {
    if (e < c.from - 4) continue;
    const age = f - e;
    const p = pose(c, e);
    const isStuck = stuck(c, e);
    const sliding = p.slip > 0.14;
    const amount =
      c.id === 's2' ? Math.min(1, p.speed / 6) : c.id === 'ice1' ? (isStuck ? 1 : sliding ? 0.8 : p.speed > 3 ? 0.25 : 0) : c.id === 'ice2' ? Math.min(1, p.speed / 8) * (sliding ? 1 : 0.55) : 0;
    if (amount <= 0) continue;
    const u = age / LIFE;
    for (const side of [-1, 1]) {
      const h = hash(e, side + 3);
      const w = onCar(p, REAR - 4, side * TRACK);
      const back = p.heading + Math.PI + (h - 0.5) * (isStuck ? 1.4 : 0.8) + side * 0.25;
      const v = (isStuck ? 3.2 : 0.6 + p.speed * 0.35) * (0.7 + hash(e, side + 7) * 0.6);
      const x = w.x + Math.cos(back) * v * age;
      const y = w.y + Math.sin(back) * v * age;
      if (c.id === 's2') out.push([x + age * 0.8, y - age * 0.5, 4 + age * 0.9, 5 + u * 26, (1 - u) * amount * 0.75, 0]);
      else out.push([x, y, (isStuck ? 5 + age * 1.6 : 3 + age * 0.5), (isStuck ? 4 : 3) + u * (isStuck ? 16 : 11), (1 - u) * amount * 0.9 * thin, 1]);
    }
  }
  if (c.id === 'ice1') {
    const burst = (at: number, size: number, fwd: number, side: number, seed: number) => {
      const age = f - at;
      if (age < 0 || age > 30) return;
      const p = pose(c, at);
      const o = onCar(p, fwd, side);
      const r = mulberry32(seed);
      for (let k = 0; k < 12 * size; k++) {
        const a = p.heading + (r() - 0.5) * 3.2 + (side > 0 ? -0.8 : side < 0 ? 0.8 : 0);
        const v = (1.5 + r() * 4.5) * size;
        const t = Math.min(age, 18);
        const d = v * t * (1 - t / 40);
        const up = (2 + r() * 5) * size;
        const hgt = Math.max(2, 4 + up * t - 0.25 * t * t);
        const rad = (4 + r() * 6) * size * (0.6 + age / 30);
        out.push([o.x + Math.cos(a) * d, o.y + Math.sin(a) * d, hgt, rad, Math.max(0, 0.85 - age / 30), 1]);
      }
    };
    burst(T.bank1, 0.8, 4, 12, 11);
    burst(T.plow, 1.1, 18, 0, 12);
  }
  return out;
}

/* ------------------------------------------------------------- Tracks */

/** Each clip's tracks as segments: [clip index, frame laid, ax, ay, bx, by]. Godot shows a clip's own, up to the frame. */
export type Seg = [clip: number, f: number, ax: number, ay: number, bx: number, by: number];

export const TRACK_SEGS: Seg[] = CLIPS.flatMap((c, ci) => {
  const out: Seg[] = [];
  for (const wheel of TRACKS.get(c.id)!) {
    for (let k = 1; k < wheel.length; k++) {
      const a = wheel[k - 1];
      const b = wheel[k];
      if (!a.on || !b.on) continue;
      // Spiked tyres scratch in dashes, as the 2D video's dotted stud marks.
      if (TRACK_KIND[c.id] === 'studs' && b.f % 2 === 0) continue;
      out.push([ci, b.f, a.x, a.y, b.x, b.y]);
    }
  }
  return out;
});

/** How each clip's tracks look in 3D: colour, opacity and width (world units). */
export const TRACK_STYLE: Record<TrackKind, {color: string; alpha: number; width: number}> = {
  skid: {color: '#1c1c1e', alpha: 0.45, width: 4.5},
  rut: {color: '#6e5536', alpha: 0.6, width: 5},
  smear: {color: '#ffffff', alpha: 0.85, width: 8},
  studs: {color: '#6f97b4', alpha: 0.85, width: 3},
};

export {BLASTS, CLIPS, T, TRUCK};
