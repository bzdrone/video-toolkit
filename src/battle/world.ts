// The battle as data: where everything is at simulation time `t`, and every
// shot, impact and explosion, computed once from fixed seeds. The picture and
// the sound cues both read from here, so they stay in sync.
//
// World units: x grows left to right across the battlefield; y is SVG-style,
// with the ground line at 0 and the sky at negative y. Units stand on "lanes"
// slightly below 0 to fake depth.

import {smoothPath} from './path';
import {hash, range} from './random';
import {BASE_DESTROYED} from './timeline';

export type Point = {x: number; y: number};

const dist = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const rotate = (p: Point, deg: number): Point => {
  const r = (deg * Math.PI) / 180;
  return {x: p.x * Math.cos(r) - p.y * Math.sin(r), y: p.x * Math.sin(r) + p.y * Math.cos(r)};
};

/* ------------------------------------------------------------------ Layout */

export const BATTLEFIELD_LENGTH = 4400;
export const ALLY_BASE_X = 260;
export const TURRET = {x: 3360, y: 8};
export const TURRET_PIVOT = {x: 3360, y: -50};
export const ENEMY_BASE_X = 3760;

/* ------------------------------------------------------------------ Camera */

const camPath = smoothPath([
  {t: 0, v: 1700},
  {t: 90, v: 2120},
  {t: 200, v: 2880},
  {t: 290, v: 3280},
  {t: 360, v: 3430},
  {t: 440, v: 3480},
]);
export const cameraX = (t: number) => camPath(t);

/* ----------------------------------------------------------------- Gunship */

export const HELI_ENTERS = 40;
const heliX = smoothPath([
  {t: 40, v: 700},
  {t: 130, v: 2480},
  {t: 170, v: 2760},
  {t: 230, v: 2960},
  {t: 290, v: 3080},
  {t: 350, v: 3160},
  {t: 400, v: 3210},
  {t: 440, v: 3330},
]);
const heliY = smoothPath([
  {t: 40, v: -600},
  {t: 130, v: -420},
  {t: 170, v: -400},
  {t: 230, v: -430},
  {t: 290, v: -470},
  {t: 350, v: -440},
  {t: 400, v: -480},
  {t: 440, v: -560},
]);

export function heliPos(t: number): Point {
  return {x: heliX(t), y: heliY(t) + Math.sin(t * 0.09) * 7};
}

/** Nose-down pitch in degrees, proportional to forward speed. */
export function heliTilt(t: number): number {
  const vx = (heliX(t + 1) - heliX(t - 1)) / 2;
  return Math.max(-4, Math.min(16, vx * 0.85));
}

export const ROCKET_POD: Point = {x: 56, y: 16};
export const CHIN_GUN: Point = {x: 126, y: 26};

/** A point on the gunship (in its local drawing coordinates) in world space. */
export function heliPoint(t: number, local: Point): Point {
  const p = heliPos(t);
  const r = rotate(local, heliTilt(t));
  return {x: p.x + r.x, y: p.y + r.y};
}

/* ----------------------------------------------------------------- Targets */

/** A deterministic point on the enemy base's walls (factory block or tower). */
export function basePoint(seed: number): Point {
  if (hash(seed, 7) < 0.25) return {x: range(3842, 3888, seed, 1), y: range(-270, -40, seed, 2)};
  return {x: range(3610, 3800, seed, 1), y: range(-130, -16, seed, 2)};
}

export type Target = 'turret' | 'base' | 'ground';
export type Shot = {fire: number; impact: number; from: Point; to: Point; seed: number; target: Target};

/* ----------------------------------------------------------------- Rockets */

const SALVOS: {t: number; count: number; target: Target}[] = [
  {t: 138, count: 2, target: 'turret'},
  {t: 232, count: 2, target: 'base'},
  {t: 280, count: 4, target: 'base'},
  {t: 322, count: 4, target: 'base'},
];
const ROCKET_SPEED = 40;

export const ROCKETS: Shot[] = SALVOS.flatMap((salvo, si) =>
  Array.from({length: salvo.count}, (_, k) => {
    const seed = si * 10 + k;
    const fire = salvo.t + k * 5;
    const from = heliPoint(fire, ROCKET_POD);
    const to =
      salvo.target === 'turret'
        ? {x: TURRET.x + range(-20, 20, seed, 3), y: range(-52, -30, seed, 4)}
        : basePoint(seed + 40);
    const impact = fire + Math.max(8, Math.round(dist(from, to) / ROCKET_SPEED));
    return {fire, impact, from, to, seed, target: salvo.target};
  }),
);

/** The AA turret falls to the gunship's first salvo. */
export const TURRET_DESTROYED = Math.max(
  ...ROCKETS.filter((r) => r.target === 'turret').map((r) => r.impact),
);

/* ------------------------------------------------------------------- Tanks */

export type TankSpec = {
  start: number;
  stop: number;
  speed: number;
  lane: number;
  firstShot: number;
  interval: number;
};

export const TANKS: TankSpec[] = [
  {start: 1960, stop: 2770, speed: 3.1, lane: 14, firstShot: 34, interval: 44},
  {start: 2140, stop: 2905, speed: 3.0, lane: 26, firstShot: 50, interval: 41},
  {start: 2300, stop: 3035, speed: 3.05, lane: 10, firstShot: 22, interval: 47},
  {start: 2470, stop: 3160, speed: 2.95, lane: 22, firstShot: 40, interval: 43},
];

export const TANK_MUZZLE: Point = {x: 122, y: -64};
export const tankScale = (i: number) => 0.84 + TANKS[i].lane * 0.007;
export const tankX = (i: number, t: number) =>
  Math.min(TANKS[i].start + TANKS[i].speed * Math.max(0, t), TANKS[i].stop);
export const tankMoving = (i: number, t: number) =>
  TANKS[i].start + TANKS[i].speed * t < TANKS[i].stop;

const muzzle = (i: number, t: number): Point => ({
  x: tankX(i, t) + TANK_MUZZLE.x * tankScale(i),
  y: TANKS[i].lane + TANK_MUZZLE.y * tankScale(i),
});

const SHELL_SPEED = 75;

export type TankShot = Shot & {tank: number};

/** Shells fall short around the AA turret until it is gone, then hit the base. */
export const SHELLS: TankShot[] = TANKS.flatMap((tank, i) => {
  const shots: TankShot[] = [];
  for (let fire = tank.firstShot, n = 0; fire < BASE_DESTROYED; n++) {
    const seed = i * 100 + n;
    const from = muzzle(i, fire);
    let to: Point = {x: TURRET.x - range(40, 170, seed, 3), y: range(12, 44, seed, 4)};
    let target: Target = 'ground';
    let impact = fire + Math.round(dist(from, to) / SHELL_SPEED);
    if (impact >= TURRET_DESTROYED - 2) {
      to = basePoint(seed + 300);
      target = 'base';
      impact = fire + Math.round(dist(from, to) / SHELL_SPEED);
      if (impact > BASE_DESTROYED - 3) break;
    }
    shots.push({tank: i, fire, impact, from, to, seed, target});
    fire += tank.interval + Math.round(range(-6, 6, seed, 5));
  }
  return shots;
});

export function lastShotAge(i: number, t: number): number {
  let age = Infinity;
  for (const s of SHELLS) if (s.tank === i && s.fire <= t) age = Math.min(age, t - s.fire);
  return age;
}

/* ---------------------------------------------------------------- Chaingun */

export const GUN_BURSTS = [
  {start: 192, end: 212},
  {start: 298, end: 318},
];

export const TRACERS: Shot[] = GUN_BURSTS.flatMap((b, bi) => {
  const out: Shot[] = [];
  for (let fire = b.start; fire < b.end; fire += 2) {
    const seed = bi * 1000 + fire;
    const from = heliPoint(fire, CHIN_GUN);
    const to = {x: range(3590, 3730, seed, 1), y: range(-100, 10, seed, 2)};
    const impact = fire + Math.max(3, Math.round(dist(from, to) / 110));
    out.push({fire, impact, from, to, seed, target: 'base'});
  }
  return out;
});

/* ---------------------------------------------------------------- AA flak */

export function turretAim(t: number): number {
  if (t >= TURRET_DESTROYED) return 160;
  const h = heliPos(Math.max(t, HELI_ENTERS));
  return (Math.atan2(h.y - TURRET_PIVOT.y, h.x - TURRET_PIVOT.x) * 180) / Math.PI;
}

export const FLAK: Shot[] = (() => {
  const out: Shot[] = [];
  for (let fire = 96, n = 0; fire < TURRET_DESTROYED - 8; fire += 11, n++) {
    const aim = heliPos(fire + 9);
    const dir = Math.atan2(aim.y - TURRET_PIVOT.y, aim.x - TURRET_PIVOT.x);
    const from = {x: TURRET_PIVOT.x + Math.cos(dir) * 64, y: TURRET_PIVOT.y + Math.sin(dir) * 64};
    const to = {x: aim.x + range(-190, 170, n, 1), y: aim.y + range(-170, -70, n, 2)};
    out.push({fire, impact: fire + 9, from, to, seed: n, target: 'ground'});
  }
  return out;
})();

/* ------------------------------------------------- Incoming enemy artillery */

export const INCOMING = [
  {impact: 16, x: 2760, y: 32},
  {impact: 58, x: 1600, y: 26},
  {impact: 90, x: 2985, y: 40},
];

/* ------------------------------------------------------------- Enemy base */

export const BASE_HITS: Shot[] = [...SHELLS, ...ROCKETS]
  .filter((s) => s.target === 'base')
  .sort((a, b) => a.impact - b.impact);

/** The base is already worn down when the shot opens; every hit takes a share. */
const STARTING_HEALTH = 0.62;

export function enemyBaseHealth(t: number): number {
  if (t >= BASE_DESTROYED) return 0;
  let n = 0;
  for (const h of BASE_HITS) if (h.impact <= t) n++;
  return STARTING_HEALTH * (1 - n / BASE_HITS.length);
}

/** The building is replaced by rubble a moment after the final blast starts. */
export const BASE_COLLAPSED = BASE_DESTROYED + 3;

/* -------------------------------------------------------------- Explosions */

export type Blast = {t: number; x: number; y: number; size: number; dirt: boolean; seed: number};

export const BLASTS: Blast[] = [
  ...INCOMING.map((h, i) => ({t: h.impact, x: h.x, y: h.y, size: 1.15, dirt: true, seed: 900 + i})),
  ...SHELLS.map((s) => ({
    t: s.impact,
    x: s.to.x,
    y: s.to.y,
    size: s.target === 'base' ? 0.95 : 0.75,
    dirt: s.target !== 'base',
    seed: s.seed + 2000,
  })),
  ...ROCKETS.map((r) => ({t: r.impact, x: r.to.x, y: r.to.y, size: 1.2, dirt: false, seed: r.seed + 3000})),
  {t: TURRET_DESTROYED + 2, x: TURRET.x + 10, y: -40, size: 2.0, dirt: false, seed: 4000},
];

/** Camera shake amplitude in world units. */
export function shakeAmount(t: number): number {
  let a = 0;
  for (const b of BLASTS) {
    const age = t - b.t;
    if (age >= 0 && age < 24) a += b.size * (b.dirt ? 2.2 : 3) * Math.exp(-age / 5);
  }
  const mega = t - BASE_DESTROYED;
  if (mega >= 0) a += 30 * Math.exp(-mega / 16);
  return Math.min(a, 40);
}

/* --------------------------------------------------------------- Infantry */

const SQUADS = [
  {start: 1720, stop: 2540, speed: 2.3, lane: 42},
  {start: 2030, stop: 2680, speed: 2.25, lane: 52},
  {start: 2620, stop: 2960, speed: 2.0, lane: 38},
];

export type SoldierState = {x: number; y: number; moving: boolean; phase: number; firing: boolean; seed: number};

export function soldiers(t: number): SoldierState[] {
  return SQUADS.flatMap((sq, si) =>
    Array.from({length: 5}, (_, j) => {
      const seed = si * 10 + j;
      const lead = sq.start + sq.speed * t;
      const cycle = (t + seed * 7) % 24;
      return {
        x: Math.min(lead, sq.stop) - j * 34 + range(-6, 6, seed, 1),
        y: sq.lane + (j % 2) * 7,
        moving: lead < sq.stop,
        phase: t * 0.32 + seed,
        firing: t > 40 && cycle < 2,
        seed,
      };
    }),
  );
}

/* ------------------------------------------------------ Smoke and fires */

export type Emitter = {x: number; y: number; start: number; end?: number; size: number; seed: number};

export const WRECKS = [
  {x: 1150, y: 20, scale: 0.95},
  {x: 1585, y: 34, scale: 0.9},
];

const rubbleSpots = Array.from({length: 6}, (_, i) => ({
  x: range(3570, 3970, i, 50),
  y: range(-50, -12, i, 51),
}));

export const SMOKE: Emitter[] = [
  {x: 1150, y: -24, start: -300, size: 1.0, seed: 1},
  {x: 1585, y: -14, start: -300, size: 0.8, seed: 2},
  {x: TURRET.x, y: -40, start: TURRET_DESTROYED, size: 1.3, seed: 3},
  ...BASE_HITS.filter((_, i) => i % 3 === 1).map((h, i) => ({
    x: h.to.x,
    y: h.to.y,
    start: h.impact,
    end: BASE_COLLAPSED,
    size: 0.9,
    seed: 10 + i,
  })),
  {x: 3640, y: -30, start: BASE_DESTROYED + 2, size: 2.2, seed: 40},
  {x: 3780, y: -60, start: BASE_DESTROYED + 1, size: 2.6, seed: 41},
  {x: 3900, y: -40, start: BASE_DESTROYED + 4, size: 2.0, seed: 42},
];

export const FIRES: Emitter[] = [
  {x: 1150, y: -18, start: -300, size: 0.6, seed: 1},
  {x: TURRET.x - 10, y: -28, start: TURRET_DESTROYED, size: 1.0, seed: 3},
  ...BASE_HITS.filter((_, i) => i % 3 === 0).map((h, i) => ({
    x: h.to.x,
    y: h.to.y,
    start: h.impact,
    end: BASE_COLLAPSED,
    size: 0.7,
    seed: 20 + i,
  })),
  ...rubbleSpots.map((p, i) => ({
    x: p.x,
    y: p.y,
    start: BASE_COLLAPSED,
    size: range(1.1, 1.8, i, 52),
    seed: 60 + i,
  })),
];
