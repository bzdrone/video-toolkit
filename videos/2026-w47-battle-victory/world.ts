// The battle as data: where everything is at simulation time `t`, and every
// shot, impact and explosion, computed once from fixed seeds. The picture and
// the sound cues both read from here, so they stay in sync.
//
// World units: x grows left to right across the battlefield; y is SVG-style,
// with the ground line at 0 and the sky at negative y. Units stand on "lanes"
// slightly below 0 to fake depth.

import {smoothPath} from '../../lib/path';
import {hash, range} from '../../lib/random';
import {ASSAULT_START, BASE_DESTROYED} from './timeline';

export type Point = {x: number; y: number};

const dist = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const rotate = (p: Point, deg: number): Point => {
  const r = (deg * Math.PI) / 180;
  return {x: p.x * Math.cos(r) - p.y * Math.sin(r), y: p.x * Math.sin(r) + p.y * Math.cos(r)};
};
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const lerpPt = (a: Point, b: Point, u: number): Point => ({x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u)});
const quad = (a: Point, c: Point, b: Point, u: number): Point => lerpPt(lerpPt(a, c, u), lerpPt(c, b, u), u);

/* ------------------------------------------------------------------ Layout */

export const BATTLEFIELD_LENGTH = 4400;

/** Allied base on the far left: factory, barracks, helipad. */
export const ALLY = {
  factory: {x0: 280, x1: 560, bay0: 430, bay1: 540, height: 150},
  barracks: {x0: 600, x1: 770, door: 685},
  pad: {x: 1010, y: 6},
};
export const ALLY_BASE_X = 420;

export const TURRET = {x: 3360, y: 8};
export const TURRET_PIVOT = {x: 3360, y: -50};

export const ENEMY_BASE_X = 3760;
/** Enemy factory bay (faces the allies) and the defences on the base. */
export const ENEMY_BAY = {x0: 3606, x1: 3700};
export const BUNKER1 = {x: 3572, y: -72};
export const BUNKER2 = {x: 3946, y: -64};
export const SAM_SITE = {x: 3866, y: -342};

/* ---------------------------------------------------------------- Timing */

export const FACTORY_DOOR = {open: 30, done: 56};
export const ENEMY_DOOR = {open: 496, done: 514};
export const ROTOR_SPOOL = {start: 70, full: 145};
export const LIFTOFF = 150;

/* ------------------------------------------------------------------ Camera */

const camPath = smoothPath([
  {t: 0, v: 430},
  {t: 150, v: 540},
  {t: 185, v: 720},
  {t: 240, v: 1500},
  {t: 290, v: 2280},
  {t: 330, v: 2560},
  {t: 400, v: 2860},
  {t: 480, v: 3060},
  {t: 560, v: 3200},
  {t: 640, v: 3250},
  {t: 720, v: 3330},
  {t: 780, v: 3420},
  {t: 900, v: 3480},
]);
const zoomPath = smoothPath([
  {t: 0, v: 0.84},
  {t: 150, v: 0.9},
  {t: 240, v: 1.12},
  {t: 300, v: 1.05},
  {t: 380, v: 1},
  {t: 900, v: 1},
]);
/** The narrow vertical frame shifts right to keep the helipad, then the enemy tower, in view. */
const portraitShift = smoothPath([
  {t: 0, v: 320},
  {t: 150, v: 380},
  {t: 210, v: 150},
  {t: 300, v: 100},
  {t: 480, v: 160},
  {t: 780, v: 120},
  {t: 900, v: 100},
]);
export const cameraX = (t: number, portrait = false) => camPath(t) + (portrait ? portraitShift(t) : 0);
/** Multiplier on the visible width: below 1 is closer, above 1 is wider. */
export const cameraZoom = (t: number) => zoomPath(t);

/* ----------------------------------------------------------------- Gunship */

/** Height of the gunship's origin while it sits on the pad. */
const PAD_HEIGHT = -40;
const heliX = smoothPath([
  {t: LIFTOFF, v: ALLY.pad.x},
  {t: 175, v: 1015},
  {t: 200, v: 1100},
  {t: 240, v: 1600},
  {t: 290, v: 2330},
  {t: 330, v: 2620},
  {t: 380, v: 2820},
  {t: 440, v: 2960},
  {t: 520, v: 3060},
  {t: 590, v: 3120},
  {t: 615, v: 3070},
  {t: 650, v: 3040},
  {t: 700, v: 3110},
  {t: 780, v: 3180},
  {t: 840, v: 3230},
  {t: 900, v: 3350},
]);
const heliY = smoothPath([
  {t: LIFTOFF, v: PAD_HEIGHT},
  {t: 175, v: -120},
  {t: 200, v: -250},
  {t: 240, v: -380},
  {t: 290, v: -430},
  {t: 330, v: -410},
  {t: 380, v: -400},
  {t: 440, v: -430},
  {t: 520, v: -470},
  {t: 590, v: -480},
  {t: 615, v: -420},
  {t: 650, v: -400},
  {t: 700, v: -450},
  {t: 780, v: -440},
  {t: 840, v: -480},
  {t: 900, v: -560},
]);

export function heliPos(t: number): Point {
  const hover = clamp((t - LIFTOFF - 10) / 30, 0, 1);
  return {x: heliX(t), y: heliY(t) + Math.sin(t * 0.09) * 7 * hover};
}

/** Nose-down pitch in degrees, proportional to forward speed. */
export function heliTilt(t: number): number {
  if (t <= LIFTOFF) return 0;
  const vx = (heliX(t + 1) - heliX(t - 1)) / 2;
  return clamp(vx * 0.85, -6, 16);
}

/** Rotor angle in radians: still, then spooling up, then at full speed. */
export function rotorAngle(t: number): number {
  const full = 2.3;
  const {start, full: done} = ROTOR_SPOOL;
  if (t <= start) return 0;
  const span = done - start;
  if (t <= done) return (full * (t - start) ** 2) / (2 * span);
  return full * (span / 2 + (t - done));
}
/** 0..1 rotor speed, for drawing and for the rotor sound. */
export const rotorSpeed = (t: number) => clamp((t - ROTOR_SPOOL.start) / (ROTOR_SPOOL.full - ROTOR_SPOOL.start), 0, 1);

export const ROCKET_POD: Point = {x: 60, y: 22};
export const CHIN_GUN: Point = {x: 150, y: 32};

/** A point on the gunship (in its local drawing coordinates) in world space. */
export function heliPoint(t: number, local: Point): Point {
  const p = heliPos(t);
  const r = rotate(local, heliTilt(t));
  return {x: p.x + r.x, y: p.y + r.y};
}

/* ------------------------------------------------------------------- Tanks */

export type TankSpec = {
  /** Position at t = 300, when the gunship reaches the front. */
  xRef: number;
  stop: number;
  speed: number;
  lane: number;
  firstShot: number;
  interval: number;
};

/** The allied column already at the front. */
export const TANKS: TankSpec[] = [
  {xRef: 2260, stop: 2770, speed: 3.1, lane: 14, firstShot: 334, interval: 44},
  {xRef: 2440, stop: 2905, speed: 3.0, lane: 26, firstShot: 350, interval: 41},
  {xRef: 2600, stop: 3035, speed: 3.05, lane: 10, firstShot: 322, interval: 47},
  {xRef: 2770, stop: 3160, speed: 2.95, lane: 22, firstShot: 340, interval: 43},
];
/** The tank the enemy knocks out during the assault. */
export const DOOMED_TANK = 3;

export const TANK_MUZZLE: Point = {x: 158, y: -71};
export const tankScale = (lane: number) => 0.8 + lane * 0.006;
export const tankX = (i: number, t: number) => {
  const s = TANKS[i];
  return Math.min(s.xRef + s.speed * (t - 300), s.stop);
};
export const tankMoving = (i: number, t: number) => {
  const s = TANKS[i];
  return s.xRef + s.speed * (t - 300) < s.stop;
};

/** The new tank built at the start: inside the factory bay, then rolls out. */
export const NEW_TANK = {x0: 400, lane: 20, rollOut: 62, speed: 3.2, stop: 2640};
/** Units leave a building at ground depth, then pull forward onto their lane. */
export const laneAfterExit = (x: number, exitX: number, lane: number, dir: 1 | -1 = 1) =>
  lane * clamp(((x - exitX) * dir) / 160, 0, 1);
export function newTankX(t: number): number {
  const u = t - NEW_TANK.rollOut;
  if (u <= 0) return NEW_TANK.x0;
  const d = NEW_TANK.speed * (u - 12 * (1 - Math.exp(-u / 12)));
  return Math.min(NEW_TANK.x0 + d, NEW_TANK.stop);
}

/** Enemy tank that rolls out of the enemy factory to defend the base. */
export const ENEMY_TANK = {x0: 3660, lane: 16, rollOut: 516, speed: 2.6, stop: 3480};
export function enemyTankX(t: number): number {
  const u = t - ENEMY_TANK.rollOut;
  if (u <= 0) return ENEMY_TANK.x0;
  return Math.max(ENEMY_TANK.x0 - ENEMY_TANK.speed * u, ENEMY_TANK.stop);
}

/* ----------------------------------------------------------------- Targets */

/** A deterministic point on the enemy base's walls (factory block or tower). */
export function basePoint(seed: number): Point {
  if (hash(seed, 7) < 0.25) return {x: range(3842, 3888, seed, 1), y: range(-270, -40, seed, 2)};
  return {x: range(3700, 3800, seed, 1), y: range(-130, -16, seed, 2)};
}

export type Target =
  | 'turret'
  | 'base'
  | 'ground'
  | 'bunker1'
  | 'bunker2'
  | 'sam'
  | 'enemyTank'
  | 'allyTank'
  | 'infantry';
export type Shot = {fire: number; impact: number; from: Point; to: Point; seed: number; target: Target};

/* ----------------------------------------------------------------- Rockets */

const SALVOS: {t: number; targets: Target[]}[] = [
  {t: 330, targets: ['turret', 'turret']},
  {t: 470, targets: ['base', 'base']},
  {t: 628, targets: ['enemyTank', 'enemyTank']},
  {t: 696, targets: ['sam', 'sam', 'bunker2', 'bunker2']},
  {t: 726, targets: ['base', 'base', 'base', 'base']},
  {t: 752, targets: ['base', 'base']},
];
const ROCKET_SPEED = 40;

function rocketTarget(target: Target, seed: number): Point {
  switch (target) {
    case 'turret':
      return {x: TURRET.x + range(-20, 20, seed, 3), y: range(-52, -30, seed, 4)};
    case 'enemyTank':
      return {x: ENEMY_TANK.stop + range(-30, 30, seed, 3), y: ENEMY_TANK.lane - range(30, 50, seed, 4)};
    case 'sam':
      return {x: SAM_SITE.x + range(-10, 10, seed, 3), y: SAM_SITE.y + range(-6, 8, seed, 4)};
    case 'bunker2':
      return {x: BUNKER2.x + range(-10, 10, seed, 3), y: BUNKER2.y + range(-4, 10, seed, 4)};
    default:
      return basePoint(seed + 40);
  }
}

export const ROCKETS: Shot[] = SALVOS.flatMap((salvo, si) =>
  salvo.targets.map((target, k) => {
    const seed = si * 10 + k;
    const fire = salvo.t + k * 5;
    const from = heliPoint(fire, ROCKET_POD);
    const to = rocketTarget(target, seed);
    const impact = fire + Math.max(8, Math.round(dist(from, to) / ROCKET_SPEED));
    return {fire, impact, from, to, seed, target};
  }),
);

const lastImpact = (shots: Shot[], target: Target) =>
  Math.max(...shots.filter((s) => s.target === target).map((s) => s.impact));

export const TURRET_DESTROYED = lastImpact(ROCKETS, 'turret');
export const ENEMY_TANK_DESTROYED = lastImpact(ROCKETS, 'enemyTank');
export const SAM_DESTROYED = lastImpact(ROCKETS, 'sam');
export const BUNKER2_DESTROYED = lastImpact(ROCKETS, 'bunker2');

/* --------------------------------------------------------- Enemy tank fire */

const SHELL_SPEED = 75;
const ENEMY_SHELL_SPEED = 65;

export const ENEMY_TANK_MUZZLE = (t: number): Point => {
  const s = tankScale(ENEMY_TANK.lane);
  return {x: enemyTankX(t) - TANK_MUZZLE.x * s, y: ENEMY_TANK.lane + TANK_MUZZLE.y * s};
};

/** Allied tank position helper used for aiming. */
const tankBody = (i: number, t: number): Point => ({x: tankX(i, t), y: TANKS[i].lane - 30});

/** The enemy tank misses once, then knocks out the front allied tank. */
export const ENEMY_TANK_SHELLS: Shot[] = [562, 598].map((fire, k) => {
  const from = ENEMY_TANK_MUZZLE(fire);
  const hit = k === 1;
  const aim = tankBody(DOOMED_TANK, fire);
  const to = hit ? {x: aim.x + 40, y: aim.y - 8} : {x: aim.x - 150, y: TANKS[DOOMED_TANK].lane + 14};
  const impact = fire + Math.round(dist(from, to) / ENEMY_SHELL_SPEED);
  return {fire, impact, from, to, seed: 700 + k, target: hit ? 'allyTank' : 'ground'};
});
export const ALLY_TANK_DESTROYED = ENEMY_TANK_SHELLS[1].impact;

/* ------------------------------------------------------- Allied tank fire */

const tankMuzzle = (i: number, t: number): Point => {
  const s = tankScale(TANKS[i].lane);
  return {x: tankX(i, t) + TANK_MUZZLE.x * s, y: TANKS[i].lane + TANK_MUZZLE.y * s};
};

export type TankShot = Shot & {tank: number};

/** Bunker 1 falls to tank fire: shells landing in this window target it. */
const BUNKER1_WINDOW = {from: 600, to: 646};

/**
 * Shells fall short around the AA turret until it is gone, then hit the base,
 * except during the bunker window. The doomed tank stops firing when hit.
 */
export const SHELLS: TankShot[] = TANKS.flatMap((tank, i) => {
  const shots: TankShot[] = [];
  const lastFire = i === DOOMED_TANK ? ALLY_TANK_DESTROYED - 4 : BASE_DESTROYED;
  for (let fire = tank.firstShot, n = 0; fire < lastFire; n++) {
    const seed = i * 100 + n;
    const from = tankMuzzle(i, fire);
    const flight = (to: Point) => Math.round(dist(from, to) / SHELL_SPEED);
    let to: Point = {x: TURRET.x - range(40, 170, seed, 3), y: range(12, 44, seed, 4)};
    let target: Target = 'ground';
    if (fire + flight(to) >= TURRET_DESTROYED - 2) {
      const bunker = {x: BUNKER1.x + range(-12, 12, seed, 6), y: BUNKER1.y + range(-4, 14, seed, 7)};
      const atBunker = fire + flight(bunker);
      if (atBunker >= BUNKER1_WINDOW.from && atBunker <= BUNKER1_WINDOW.to) {
        to = bunker;
        target = 'bunker1';
      } else {
        to = basePoint(seed + 300);
        target = 'base';
      }
      if (fire + flight(to) > BASE_DESTROYED - 3) break;
    }
    shots.push({tank: i, fire, impact: fire + flight(to), from, to, seed, target});
    fire += tank.interval + Math.round(range(-6, 6, seed, 5));
  }
  return shots;
});

export const BUNKER1_DESTROYED = lastImpact(SHELLS, 'bunker1');

export function lastShotAge(i: number, t: number): number {
  let age = Infinity;
  for (const s of SHELLS) if (s.tank === i && s.fire <= t) age = Math.min(age, t - s.fire);
  return age;
}

/* -------------------------------------------------------- Bunker cannons */

function bunkerShots(origin: Point, start: number, every: number, until: number, seedBase: number): Shot[] {
  const out: Shot[] = [];
  for (let fire = start, k = 0; fire < until - 2; fire += every, k++) {
    const seed = seedBase + k;
    const alive = [0, 1, 2, 3].filter((i) => i !== DOOMED_TANK || fire < ALLY_TANK_DESTROYED);
    const tank = alive[k % alive.length];
    const short = hash(seed, 1) < 0.6;
    const x = tankX(tank, fire + 10) + (short ? -range(70, 170, seed, 2) : range(90, 150, seed, 2));
    const to = {x, y: TANKS[tank].lane + range(6, 26, seed, 3)};
    const from = {x: origin.x - 34, y: origin.y - 4};
    out.push({fire, impact: fire + Math.round(dist(from, to) / ENEMY_SHELL_SPEED), from, to, seed, target: 'ground'});
  }
  return out;
}

export const BUNKER_SHELLS: Shot[] = [
  ...bunkerShots(BUNKER1, 440, 37, BUNKER1_DESTROYED, 800),
  ...bunkerShots(BUNKER2, 455, 41, BUNKER2_DESTROYED, 900),
];

/** Angle (degrees) a bunker gun points: at the allied column, recoiling when it fires. */
export function bunkerAim(origin: Point): number {
  return 180 + (Math.atan2(origin.y - 10, origin.x - 2950) * 180) / Math.PI;
}

/* ---------------------------------------------------------------- Chaingun */

export const GUN_BURSTS = [
  {start: 480, end: 500, target: 'base' as Target},
  {start: 668, end: 690, target: 'infantry' as Target},
];

/* --------------------------------------------------------- Enemy infantry */

export const ENEMY_SQUAD = Array.from({length: 6}, (_, k) => ({
  spawn: 540 + 9 * k,
  post: 3392 + k * 30 + range(-8, 8, k, 1),
  lane: 30 + (k % 3) * 8,
  seed: 50 + k,
}));
const ENEMY_WALK = 1.8;
const enemySoldierX = (k: number, t: number) =>
  Math.max(ENEMY_SQUAD[k].post, ENEMY_BAY.x0 - ENEMY_WALK * (t - ENEMY_SQUAD[k].spawn));

export const TRACERS: Shot[] = GUN_BURSTS.flatMap((b, bi) => {
  const out: Shot[] = [];
  for (let fire = b.start, m = 0; fire < b.end; fire += 2, m++) {
    const seed = bi * 1000 + fire;
    const from = heliPoint(fire, CHIN_GUN);
    let to: Point;
    if (b.target === 'infantry') {
      const k = m % ENEMY_SQUAD.length;
      to = {x: enemySoldierX(k, fire) + range(-6, 6, seed, 1), y: ENEMY_SQUAD[k].lane - range(4, 20, seed, 2)};
    } else {
      to = {x: range(3590, 3730, seed, 1), y: range(-100, 10, seed, 2)};
    }
    const impact = fire + Math.max(3, Math.round(dist(from, to) / 110));
    out.push({fire, impact, from, to, seed, target: b.target});
  }
  return out;
});

/** When each enemy soldier is knocked down by the chaingun. */
const INFANTRY_TRACERS = TRACERS.filter((s) => s.target === 'infantry');
const KNOCKED: number[] = ENEMY_SQUAD.map((_, k) =>
  Math.min(...INFANTRY_TRACERS.filter((_, m) => m % ENEMY_SQUAD.length === k).map((s) => s.impact)),
);

export type SoldierState = {
  x: number;
  y: number;
  moving: boolean;
  phase: number;
  firing: boolean;
  seed: number;
  facing: 1 | -1;
  opacity: number;
  down: number; // 0 standing, 1 knocked flat
};

export function enemySoldiers(t: number): SoldierState[] {
  return ENEMY_SQUAD.flatMap((s, k) => {
    if (t < s.spawn) return [];
    const x = enemySoldierX(k, t);
    const knocked = t - KNOCKED[k];
    return [
      {
        x,
        y: s.lane,
        moving: x > s.post,
        phase: t * 0.32 + s.seed,
        firing: knocked < 0 && x <= s.post && (t + s.seed * 5) % 19 < 2,
        seed: s.seed,
        facing: -1,
        opacity: clamp((t - s.spawn) / 6, 0, 1),
        down: clamp(knocked / 6, 0, 1),
      },
    ];
  });
}

/* ---------------------------------------------------------------- AA flak */

export function turretAim(t: number): number {
  if (t >= TURRET_DESTROYED) return 160;
  const h = heliPos(Math.max(t, 250));
  return (Math.atan2(h.y - TURRET_PIVOT.y, h.x - TURRET_PIVOT.x) * 180) / Math.PI;
}

export const FLAK: Shot[] = (() => {
  const out: Shot[] = [];
  for (let fire = 296, n = 0; fire < TURRET_DESTROYED - 8; fire += 11, n++) {
    const aim = heliPos(fire + 9);
    const dir = Math.atan2(aim.y - TURRET_PIVOT.y, aim.x - TURRET_PIVOT.x);
    const from = {x: TURRET_PIVOT.x + Math.cos(dir) * 64, y: TURRET_PIVOT.y + Math.sin(dir) * 64};
    const to = {x: aim.x + range(-190, 170, n, 1), y: aim.y + range(-170, -70, n, 2)};
    out.push({fire, impact: fire + 9, from, to, seed: n, target: 'ground'});
  }
  return out;
})();

/* --------------------------------------------- SAM launch and flares */

export const SAM = {fire: 594, flares: 606, burst: 626};
const SAM_MUZZLE: Point = {x: SAM_SITE.x - 18, y: SAM_SITE.y - 14};

export type Flare = {t0: number; from: Point; vx: number; vy: number; seed: number};
export const FLARES: Flare[] = Array.from({length: 6}, (_, k) => {
  const t0 = SAM.flares + k * 1.5;
  return {t0, from: heliPoint(t0, {x: -40, y: 24}), vx: range(-7, -2, k, 1), vy: range(-1, 3, k, 2), seed: 60 + k};
});
const FLARE_LIFE = 60;
export function flarePos(f: Flare, t: number): Point | null {
  const a = t - f.t0;
  if (a < 0 || a > FLARE_LIFE) return null;
  return {x: f.from.x + f.vx * a, y: f.from.y + f.vy * a + 0.15 * a * a};
}

const flareCentre = (t: number): Point => {
  const pts = FLARES.map((f) => flarePos(f, t)).filter((p): p is Point => p !== null);
  return {x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length};
};

/** The missile heads for the gunship, then the flares pull it away. */
export function samMissile(t: number): {pos: Point; angle: number} | null {
  if (t < SAM.fire || t > SAM.burst) return null;
  const at = (time: number): Point => {
    const near = {x: heliPos(SAM.flares).x + 90, y: heliPos(SAM.flares).y + 70};
    if (time <= SAM.flares) {
      const u = (time - SAM.fire) / (SAM.flares - SAM.fire);
      return quad(SAM_MUZZLE, {x: SAM_MUZZLE.x - 60, y: SAM_MUZZLE.y - 260}, near, u);
    }
    const u = (time - SAM.flares) / (SAM.burst - SAM.flares);
    return quad(near, {x: near.x - 140, y: near.y - 10}, flareCentre(SAM.burst), u);
  };
  const p = at(t);
  const q = at(Math.max(SAM.fire, t - 0.5));
  return {pos: p, angle: (Math.atan2(p.y - q.y, p.x - q.x) * 180) / Math.PI};
}
export const SAM_BURST_AT = flareCentre(SAM.burst);
export const samTrailPoint = (t: number) => samMissile(t)?.pos ?? null;

/* ------------------------------------------------- Incoming enemy artillery */

export const INCOMING = [
  {impact: 318, x: 2950, y: 32},
  {impact: 362, x: 1900, y: 26},
  {impact: 398, x: 3090, y: 40},
];

/* ------------------------------------------------------------- Enemy base */

export const BASE_HITS: Shot[] = [...SHELLS, ...ROCKETS]
  .filter((s) => s.target === 'base')
  .sort((a, b) => a.impact - b.impact);

/** The base is already worn down when the shot opens; every hit takes a share. */
const STARTING_HEALTH = 0.8;

export function enemyBaseHealth(t: number): number {
  if (t >= BASE_DESTROYED) return 0;
  let n = 0;
  for (const h of BASE_HITS) if (h.impact <= t) n++;
  return STARTING_HEALTH * (1 - n / BASE_HITS.length);
}

/** The building is replaced by rubble a moment after the final blast starts. */
export const BASE_COLLAPSED = BASE_DESTROYED + 3;

/** The enemy sounds the alarm when the assault begins. */
export const ALARM = ASSAULT_START + 20;

/* -------------------------------------------------------------- Explosions */

export type Blast = {t: number; x: number; y: number; size: number; dirt: boolean; seed: number};

const fromShot = (s: Shot, size: number, dirt: boolean, seed: number): Blast => ({
  t: s.impact,
  x: s.to.x,
  y: s.to.y,
  size,
  dirt,
  seed,
});

export const BLASTS: Blast[] = [
  ...INCOMING.map((h, i) => ({t: h.impact, x: h.x, y: h.y, size: 1.15, dirt: true, seed: 900 + i})),
  ...SHELLS.map((s) => fromShot(s, s.target === 'ground' ? 0.75 : 0.95, s.target === 'ground', s.seed + 2000)),
  ...ROCKETS.map((r) => fromShot(r, 1.2, false, r.seed + 3000)),
  ...BUNKER_SHELLS.map((s) => fromShot(s, 0.8, true, s.seed + 3500)),
  ...ENEMY_TANK_SHELLS.map((s) => fromShot(s, s.target === 'allyTank' ? 1.1 : 0.8, s.target !== 'allyTank', s.seed)),
  {t: TURRET_DESTROYED + 2, x: TURRET.x + 10, y: -40, size: 2.0, dirt: false, seed: 4000},
  {t: ALLY_TANK_DESTROYED + 3, x: tankX(DOOMED_TANK, ALLY_TANK_DESTROYED), y: TANKS[DOOMED_TANK].lane - 40, size: 1.9, dirt: false, seed: 4001},
  {t: ENEMY_TANK_DESTROYED + 2, x: ENEMY_TANK.stop, y: ENEMY_TANK.lane - 40, size: 2.0, dirt: false, seed: 4002},
  {t: BUNKER1_DESTROYED + 1, x: BUNKER1.x, y: BUNKER1.y, size: 1.6, dirt: false, seed: 4003},
  {t: BUNKER2_DESTROYED + 1, x: BUNKER2.x, y: BUNKER2.y, size: 1.6, dirt: false, seed: 4004},
  {t: SAM_DESTROYED + 1, x: SAM_SITE.x, y: SAM_SITE.y, size: 1.7, dirt: false, seed: 4005},
  {t: SAM.burst, x: SAM_BURST_AT.x, y: SAM_BURST_AT.y, size: 1.3, dirt: false, seed: 4006},
];

/** Camera shake amplitude in world units, weighted by distance from the camera. */
export function shakeAmount(t: number): number {
  let a = 0;
  const cx = cameraX(t);
  for (const b of BLASTS) {
    const age = t - b.t;
    if (age >= 0 && age < 24) {
      const near = clamp(1 - Math.abs(b.x - cx) / 1600, 0.2, 1);
      a += b.size * (b.dirt ? 2.2 : 3) * Math.exp(-age / 5) * near;
    }
  }
  const mega = t - BASE_DESTROYED;
  if (mega >= 0) a += 30 * Math.exp(-mega / 16);
  return Math.min(a, 40);
}

/* --------------------------------------------------------------- Infantry */

const SQUADS = [
  {xRef: 1950, stop: 2540, speed: 2.3, lane: 42},
  {xRef: 2255, stop: 2680, speed: 2.25, lane: 52},
  {xRef: 2820, stop: 2960, speed: 2.0, lane: 38},
];

/** The rifle squad trained at the start, filing out of the barracks. */
export const NEW_SQUAD = {spawn: 78, every: 8, size: 6, speed: 2.1, lane: 40};

export function allySoldiers(t: number): SoldierState[] {
  const front = SQUADS.flatMap((sq, si) =>
    Array.from({length: 5}, (_, j): SoldierState => {
      const seed = si * 10 + j;
      const lead = sq.xRef + sq.speed * (t - 300);
      return {
        x: Math.min(lead, sq.stop) - j * 34 + range(-6, 6, seed, 1),
        y: sq.lane + (j % 2) * 7,
        moving: lead < sq.stop,
        phase: t * 0.32 + seed,
        firing: t > 330 && (t + seed * 7) % 24 < 2 && lead >= sq.stop,
        seed,
        facing: 1,
        opacity: 1,
        down: 0,
      };
    }),
  );
  const fresh = Array.from({length: NEW_SQUAD.size}, (_, j): SoldierState | null => {
    const spawn = NEW_SQUAD.spawn + j * NEW_SQUAD.every;
    if (t < spawn) return null;
    const seed = 100 + j;
    return {
      x: ALLY.barracks.door + NEW_SQUAD.speed * (t - spawn),
      y: NEW_SQUAD.lane + (j % 2) * 8,
      moving: true,
      phase: t * 0.32 + seed,
      firing: false,
      seed,
      facing: 1,
      opacity: clamp((t - spawn) / 6, 0, 1),
      down: 0,
    };
  }).filter((s): s is SoldierState => s !== null);
  return [...front, ...fresh];
}

/* ------------------------------------------------------ Smoke and fires */

export type Emitter = {
  x: number;
  y: number;
  start: number;
  end?: number;
  size: number;
  seed: number;
  color?: string;
  opacity?: number;
};

export const WRECKS = [
  {x: 1500, y: 20, scale: 0.95},
  {x: 1830, y: 34, scale: 0.9},
  {x: 2180, y: 16, scale: 0.92},
];

const rubbleSpots = Array.from({length: 6}, (_, i) => ({
  x: range(3570, 3970, i, 50),
  y: range(-50, -12, i, 51),
}));

const doomedX = tankX(DOOMED_TANK, ALLY_TANK_DESTROYED);

export const SMOKE: Emitter[] = [
  {x: 330, y: -262, start: -300, size: 0.8, seed: 90, color: '#8f8a8a', opacity: 0.35},
  {x: 1500, y: -24, start: -300, size: 1.0, seed: 1},
  {x: 1830, y: -14, start: -300, size: 0.8, seed: 2},
  {x: 2180, y: -20, start: -300, size: 0.7, seed: 4},
  {x: TURRET.x, y: -40, start: TURRET_DESTROYED, size: 1.3, seed: 3},
  {x: doomedX, y: -40, start: ALLY_TANK_DESTROYED, size: 1.2, seed: 5},
  {x: ENEMY_TANK.stop, y: -40, start: ENEMY_TANK_DESTROYED, size: 1.3, seed: 6},
  {x: BUNKER1.x, y: BUNKER1.y, start: BUNKER1_DESTROYED, end: BASE_COLLAPSED, size: 0.9, seed: 7},
  {x: BUNKER2.x, y: BUNKER2.y, start: BUNKER2_DESTROYED, end: BASE_COLLAPSED, size: 0.9, seed: 8},
  {x: SAM_SITE.x, y: SAM_SITE.y, start: SAM_DESTROYED, end: BASE_COLLAPSED, size: 0.9, seed: 9},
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
  {x: 1500, y: -18, start: -300, size: 0.6, seed: 1},
  {x: TURRET.x - 10, y: -28, start: TURRET_DESTROYED, size: 1.0, seed: 3},
  {x: doomedX + 10, y: -46, start: ALLY_TANK_DESTROYED + 2, size: 0.9, seed: 5},
  {x: ENEMY_TANK.stop - 10, y: -46, start: ENEMY_TANK_DESTROYED + 2, size: 1.0, seed: 6},
  {x: BUNKER1.x, y: BUNKER1.y + 6, start: BUNKER1_DESTROYED, end: BASE_COLLAPSED, size: 0.7, seed: 7},
  {x: BUNKER2.x, y: BUNKER2.y + 6, start: BUNKER2_DESTROYED, end: BASE_COLLAPSED, size: 0.7, seed: 8},
  {x: SAM_SITE.x, y: SAM_SITE.y + 6, start: SAM_DESTROYED, end: BASE_COLLAPSED, size: 0.7, seed: 9},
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
