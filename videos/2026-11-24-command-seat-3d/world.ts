// The 3D world, computed in TypeScript so that Godot only plays it back and
// the HUD drawn over its frames lines up exactly: the lunar terrain's heights,
// each unit's pose on it, the player's aim and the chase camera.
//
// Positions stay in the game's world units: x east, y south (down the 2D
// screen), and h, a height, in the same units. Godot's coordinates are
// (x, h, y) * S.

import {ease} from '../../lib/anim';
import {
  AIM,
  AIM_GLIDE,
  BASE,
  BEACON,
  BLASTS,
  CRATER,
  RIDGE,
  SHOTS,
  T,
  UNITS,
  alive,
  dropHeight,
  lerpAngle,
  resolveAim,
  targetOf,
  unit,
  type AimKey,
  type UnitKind,
  type Vec,
} from '../../lib/command-seat/timeline';
import {CELL, PATCHES, RIDGE_EXTEND, cellFeatures, type Crater, type Rock} from '../../lib/command-seat/terrain';
import {noise} from '../../lib/random';

/** Godot units (metres) per world unit. */
export const S = 0.05;
/** Hardware is drawn 1.3 times its footprint, as in the 2D video. */
export const UNIT_SCALE = 1.3;
/** The 3D picture runs from the title wipe to the end wipe. */
export const FIRST = T.titleEnd;
export const LAST = T.endWipe - 1;

export type P3 = {x: number; y: number; h: number};

const clamp01 = (u: number) => Math.max(0, Math.min(1, u));
const smooth = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

/* -------------------------------------------------------------- Terrain */

/** Where every unit drives, sampled; craters stay off these paths. */
const PATH_SAMPLES: Vec[] = [];
for (const u of UNITS) for (let f = 0; f <= T.endWipe; f += 8) PATH_SAMPLES.push(unit(u.id, f));

const clearOfPaths = (x: number, y: number, r: number) =>
  PATH_SAMPLES.every((p) => Math.hypot(p.x - x, p.y - y) > r * 1.3 + 120) && Math.hypot(BEACON.x - x, BEACON.y - y) > r + 320;

/** The area the terrain mesh covers in detail; beyond it the plain is flat. */
export const GRID = {x0: -3200, y0: -4400, x1: 5800, y1: 2200, step: 20};

function features(): {craters: Crater[]; rocks: Rock[]} {
  const craters: Crater[] = [];
  const rocks: Rock[] = [];
  for (let i = Math.floor(GRID.x0 / CELL); i <= Math.floor(GRID.x1 / CELL); i++) {
    for (let j = Math.floor(GRID.y0 / CELL); j <= Math.floor(GRID.y1 / CELL); j++) {
      const f = cellFeatures(i, j);
      craters.push(...f.craters.filter((c) => clearOfPaths(c.x, c.y, c.r)));
      // Only the bigger rocks: in perspective the small ones read as specks.
      rocks.push(...f.rocks.filter((r) => r.r >= 11 && clearOfPaths(r.x, r.y, r.r * 2)));
    }
  }
  return {craters, rocks};
}

/** The 2D video's craters and bigger rocks, less those on a vehicle's path. */
export const {craters: CRATERS, rocks: ROCKS} = features();

/** Crater bowl depth and rim height as fractions of the radius. */
const CRATER_DEPTH = 0.24;
const ORE_DEPTH = 0.1;
const RIM = 0.09;

function craterHeight(c: {x: number; y: number; r: number}, x: number, y: number, depth: number): number {
  const dx = x - c.x;
  const dy = y - c.y;
  const lim = c.r * 1.8;
  if (Math.abs(dx) > lim || Math.abs(dy) > lim) return 0;
  const rho = Math.hypot(dx, dy) / c.r;
  if (rho > 1.8) return 0;
  let h = c.r * RIM * Math.exp(-(((rho - 1) / 0.25) ** 2));
  if (rho < 1) h -= c.r * depth * (1 - rho * rho);
  return h;
}

/** The ridge: a long, broad rise across the approach whose crest wanders a little. */
export const RIDGE_HEIGHT = 190;
const RIDGE_HALF = 430;
const RIDGE_LEN = Math.hypot(RIDGE.b.x - RIDGE.a.x, RIDGE.b.y - RIDGE.a.y);
const RUX = (RIDGE.b.x - RIDGE.a.x) / RIDGE_LEN;
const RUY = (RIDGE.b.y - RIDGE.a.y) / RIDGE_LEN;

function ridgeHeight(x: number, y: number): number {
  const t = (x - RIDGE.a.x) * RUX + (y - RIDGE.a.y) * RUY;
  const d = -(x - RIDGE.a.x) * RUY + (y - RIDGE.a.y) * RUX;
  const along = Math.min(t + RIDGE_EXTEND, RIDGE_LEN + RIDGE_EXTEND - t);
  if (along <= 0) return 0;
  const crest = (noise(t / 700, 5) - 0.5) * 140;
  const u = (d - crest) / RIDGE_HALF;
  if (Math.abs(u) >= 1) return 0;
  const tall = 0.8 + 0.4 * noise(t / 450, 3);
  return RIDGE_HEIGHT * tall * smooth(along / 1000) * (1 - u * u) ** 2;
}

/** Flat ground under the base and the landing pad. */
function flatness(x: number, y: number): number {
  const base = smooth((Math.hypot(x - (BASE.x + 40), y - BASE.y) - 420) / 260);
  const pad = smooth((Math.hypot(x, y) - 200) / 200);
  return Math.min(base, pad);
}

/** Ground height at a point. */
export function height(x: number, y: number): number {
  let h = 14 * Math.sin(x / 900 + 1.3) * Math.sin(y / 1150 + 0.4) + 8 * Math.sin((x + y) / 610);
  for (const c of CRATERS) h += craterHeight(c, x, y, CRATER_DEPTH);
  h *= flatness(x, y);
  return h + craterHeight(CRATER, x, y, ORE_DEPTH) + ridgeHeight(x, y);
}

/**
 * Ground tone for the terrain's vertex colours: 0 open plain, 1 a darker
 * patch (lunar maria, as in the 2D art), 2 a crater floor, 3 the ore crater's floor.
 */
export function tone(x: number, y: number): number {
  if (Math.hypot(x - CRATER.x, y - CRATER.y) < CRATER.r * 0.8) return 3;
  for (const c of CRATERS) if (Math.abs(x - c.x) < c.r && Math.abs(y - c.y) < c.r && Math.hypot(x - c.x, y - c.y) < c.r * 0.8) return 2;
  for (const p of PATCHES) {
    const a = (p.a * Math.PI) / 180;
    const dx = x - p.x;
    const dy = y - p.y;
    const u = (dx * Math.cos(a) + dy * Math.sin(a)) / p.rx;
    const v = (-dx * Math.sin(a) + dy * Math.cos(a)) / p.ry;
    if (u * u + v * v < 1) return 1;
  }
  return 0;
}

/* ---------------------------------------------------------------- Units */

/** Half length and half width of each kind's footprint, in world units (scaled). */
const FOOT: Record<UnitKind, [number, number]> = {
  player: [70, 52],
  scout: [50, 40],
  tank: [78, 58],
  harvester: [80, 58],
  enemy: [70, 52],
};

/** How high the player's vehicle starts its drop, in world units. */
export const DROP_ALT = 760;

export type Pose = {x: number; y: number; h: number; heading: number; pitch: number; roll: number};

/** A vehicle resting on the ground: its height and its tilt from the ground under its corners. */
export function poseAt(kind: UnitKind, x: number, y: number, heading: number): Pose {
  const [l, w] = FOOT[kind].map((v) => v * UNIT_SCALE);
  const c = Math.cos(heading);
  const s = Math.sin(heading);
  const front = height(x + c * l, y + s * l);
  const back = height(x - c * l, y - s * l);
  const right = height(x - s * w, y + c * w);
  const left = height(x + s * w, y - c * w);
  return {
    x,
    y,
    h: Math.max(height(x, y), (front + back + left + right) / 4),
    heading,
    pitch: Math.atan2(front - back, 2 * l),
    roll: Math.atan2(right - left, 2 * w),
  };
}

const poseCache = new Map<string, Pose>();

/** A unit's pose at a whole frame; the player's includes its height during the drop. */
export function pose(id: string, frame: number): Pose {
  const f = Math.round(frame);
  const key = `${id}:${f}`;
  const hit = poseCache.get(key);
  if (hit) return hit;
  const u = unit(id, f);
  const kind = UNITS.find((s) => s.id === id)!.kind;
  const p = poseAt(kind, u.x, u.y, u.heading);
  if (id === 'player') p.h += dropHeight(f) * DROP_ALT;
  poseCache.set(key, p);
  return p;
}

/**
 * The enemy vehicles wait off the map in 2D until they move at frame 900. The
 * 3D camera can see that far, so they only appear then, while the camera is
 * turned towards the base.
 */
export const ENEMIES_FROM = 900;

/** Whether a unit is on the field in 3D. */
export function present(id: string, frame: number): boolean {
  if (!alive(id, frame)) return false;
  return !(id.startsWith('e') && frame < ENEMIES_FROM);
}

/* ------------------------------------------------------------------ Aim */

/** Where the factory door is, on the base's east side. */
export const DOOR: Vec = {x: BASE.x + 150, y: BASE.y};

/**
 * The 2D video's aim keys, plus one change for the chase camera: while the
 * tank is built, the player looks at the factory door and then follows the
 * tank out, so the build is on screen. (In 2D the whole map was in view.)
 */
const AIM_3D: AimKey[] = [
  ...AIM.filter((k) => !(k.f > 806 && k.f < 990)),
  {f: 806, at: 'ahead'},
  {f: 822, at: DOOR},
  {f: 905, at: DOOR},
  {f: 921, at: 'tank'},
].sort((a, b) => a.f - b.f);

type Polar = {yaw: number; dist: number};

function polar(at: AimKey['at'], frame: number): Polar {
  const me = unit('player', frame);
  // 'Ahead' is further out than in 2D, so the reticle floats above the vehicle instead of on its turret.
  if (at === 'ahead') return {yaw: me.heading, dist: 760};
  const p = resolveAim(at, frame);
  return {yaw: Math.atan2(p.y - me.y, p.x - me.x), dist: Math.hypot(p.x - me.x, p.y - me.y)};
}

/**
 * The player's aim as a direction and a distance from the vehicle. The 2D
 * video glides the reticle in a straight line, which in 3D can pass right
 * under the camera when the target is behind; turning instead keeps it in view.
 */
export function aimPolar(frame: number): Polar {
  let i = 0;
  while (i < AIM_3D.length - 1 && AIM_3D[i + 1].f <= frame) i++;
  const cur = polar(AIM_3D[i].at, frame);
  const next = AIM_3D[i + 1];
  if (!next) return cur;
  const u = ease.inOutCubic(clamp01((frame - (next.f - AIM_GLIDE)) / AIM_GLIDE));
  const to = polar(next.at, frame);
  return {yaw: lerpAngle(cur.yaw, to.yaw, u), dist: lerp(cur.dist, to.dist, u)};
}

/** The reticle's point on the ground. */
export function aim3(frame: number): P3 {
  const me = unit('player', frame);
  const a = aimPolar(frame);
  const x = me.x + Math.cos(a.yaw) * a.dist;
  const y = me.y + Math.sin(a.yaw) * a.dist;
  return {x, y, h: height(x, y) + 24};
}

/** Turret angle relative to the hull: the player's follows the aim, the others their target. */
export function turretOf(id: string, frame: number): number {
  const u = unit(id, frame);
  if (id === 'player') return aimPolar(frame).yaw - u.heading;
  const target = targetOf(id, frame);
  if (!target) return 0;
  const t = unit(target, frame);
  return Math.atan2(t.y - u.y, t.x - u.x) - u.heading;
}

/** Muzzle flash strength for a unit that fired in the last few frames. */
export function flashOf(id: string, frame: number): number {
  let best = 0;
  for (const s of SHOTS) {
    const age = frame - s.f;
    if (s.from === id && age >= 0 && age < 4) best = Math.max(best, 1 - age / 4);
  }
  return best;
}

/* --------------------------------------------------------------- Camera */

export type Cam = {pos: P3; look: P3; fov: number};

/** Vertical field of view, degrees. */
export const FOV = 50;

/**
 * How far the camera pulls up and back from the chase position towards an
 * overview, 0..1: for each order (so the unit and where it's sent are both in
 * view), the build, the fight, and the beacon at the end.
 */
function overview(f: number): number {
  const ramp = (a: number, b: number, c: number, d: number, top: number) =>
    top * Math.min(ease.inOutCubic(clamp01((f - a) / (b - a))), 1 - ease.inOutCubic(clamp01((f - c) / (d - c))));
  let u = 0;
  for (const k of [
    [340, 362, 470, 520, 0.8], // the scout to the ridge
    [580, 602, 700, 740, 0.7], // the harvester to the crater
    [800, 830, 1075, 1110, 0.62], // the build, then the tank's order
    [1130, 1152, 1200, 1230, 0.55], // the scout round the right
    [1225, 1250, 1360, 1385, 0.42], // the fight
    [1385, 1440, 9999, 10000, 0.85], // the beacon
  ]) {
    u = Math.max(u, ramp(k[0], k[1], k[2], k[3], k[4]));
  }
  return u;
}

/**
 * The camera's yaw chases the aim with a critically damped spring, so turns
 * are quick but never snap. It chases where the aim will be a few frames
 * ahead, so it arrives with the reticle instead of after it.
 */
const LEAD = 6;
const YAW_FROM = FIRST - 90;
const yawTable: number[] = [];
{
  let yaw = aimPolar(YAW_FROM).yaw;
  let vel = 0;
  const w = 0.2;
  for (let f = YAW_FROM; f <= LAST + 2; f++) {
    for (let k = 0; k < 4; k++) {
      const target = yaw + ((((aimPolar(f + LEAD + k / 4).yaw - yaw + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
      const acc = w * w * (target - yaw) - 2 * w * vel;
      vel += acc / 4;
      yaw += vel / 4;
    }
    yawTable.push(yaw);
  }
}

/** Camera shake from the touchdown and the big explosions, in world units. */
function shake(f: number): P3 {
  let amp = 0;
  const td = f - T.touchdown;
  if (td >= 0 && td < 18) amp += 16 * (1 - td / 18);
  for (const b of BLASTS) {
    const age = f - b.f;
    if (b.size > 1 && age >= 0 && age < 14) amp += 7 * (1 - age / 14);
  }
  return {x: (noise(f * 0.9, 1) - 0.5) * 2 * amp, y: (noise(f * 0.9, 2) - 0.5) * 2 * amp, h: (noise(f * 0.9, 3) - 0.5) * 2 * amp};
}

/** The chase camera at a whole frame. */
export function camera(frame: number): Cam {
  const f = Math.round(frame);
  const me = pose('player', f);
  const ground = me.h - dropHeight(f) * DROP_ALT;
  const alt = dropHeight(f) * DROP_ALT;
  const u = overview(f);
  let yaw = yawTable[Math.max(0, Math.min(yawTable.length - 1, f - YAW_FROM))];
  // At the end the camera swings round to the right, so the beacon (planted
  // straight ahead) comes out from behind the player's vehicle.
  if (f > T.beacon) yaw += ease.inOutCubic(clamp01((f - T.beacon) / 70)) * 0.55 + (f - T.beacon) * 0.003;
  const dist = lerp(440, 860, u);
  const up = lerp(165, 620, u);
  const ahead = lerp(250, 380, u);
  // The camera's centre of attention: the player, drifting towards the beacon at the end.
  const toBeacon = 0.7 * smooth((f - T.beacon + 20) / 80);
  const cx = lerp(me.x, BEACON.x, toBeacon);
  const cy = lerp(me.y, BEACON.y, toBeacon);
  const sh = shake(f);
  const px = cx - Math.cos(yaw) * dist + sh.x;
  const py = cy - Math.sin(yaw) * dist + sh.y;
  const ph = Math.max(ground + up + alt * 0.4, height(px, py) + 70) + sh.h;
  const lx = cx + Math.cos(yaw) * ahead;
  const ly = cy + Math.sin(yaw) * ahead;
  return {pos: {x: px, y: py, h: ph}, look: {x: lx, y: ly, h: ground + 30 + alt * 0.85}, fov: FOV};
}

/* ----------------------------------------------------------- Projection */

type G = [number, number, number];
const sub = (a: G, b: G): G => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: G, b: G) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: G, b: G): G => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: G): G => {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** World point to Godot's axes (x, up, y), in world units. */
const g = (p: P3): G => [p.x, p.h, p.y];

export type Screen = {x: number; y: number; depth: number};

/** Projects world points to the screen exactly as Godot's Camera3D does (looking_at, vertical FOV). */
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

/** Screen pixels per world unit at a given depth. */
export function pixelsPerUnit(cam: Cam, height: number, depth: number): number {
  return height / 2 / Math.tan(((cam.fov / 2) * Math.PI) / 180) / Math.max(1, depth);
}
