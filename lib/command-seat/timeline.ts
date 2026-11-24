// The script: when each moment happens, where every unit drives, the commands
// the player gives and the fight. Everything is keyframed by hand (this is a
// previs, so the action is choreographed rather than simulated) and sampled as
// a pure function of the frame.

import {ease} from '../anim';

export const FPS = 30;
export const BPM = 120;
export const FRAMES_PER_BEAT = (FPS * 60) / BPM; // 15; a bar of 4/4 is 60 frames
export const BAR = 4 * FRAMES_PER_BEAT;

export const DURATION_FRAMES = 28 * BAR; // 1680 frames, 56 seconds

/** The moments, in frames. */
export const T = {
  titleEnd: 2 * BAR, // 120: the title poster wipes away into the drop
  touchdown: 3 * BAR, // 180: the player's vehicle lands on the downbeat
  hudOn: 3 * BAR + 10,
  captionDrive: [3 * BAR + 50, 5 * BAR + 20] as const,
  captionCommand: [7 * BAR + 30, 9 * BAR] as const,
  build: 840, // the base starts building a tank
  buildDone: 900,
  blips: 16 * BAR, // 960: enemies show up on the radar
  fight: 1230,
  beacon: 23 * BAR + 20, // 1400: the beacon goes up on the ridge
  endWipe: 25 * BAR, // 1500: wipe to the end poster
  ioLights: 26 * BAR, // 1560
};

/* ---------------------------------------------------------------- Paths */

export type Vec = {x: number; y: number};
/** A waypoint. `stop` makes the unit come to rest at it (zero velocity). */
export type WP = {f: number; x: number; y: number; stop?: boolean};

/**
 * A smooth path through waypoints: cubic Hermite with Catmull-Rom tangents,
 * except at `stop` waypoints (and the ends), where the tangent is zero, so two
 * consecutive stops at the same place hold the unit still.
 */
export function track(wps: WP[]): (f: number) => Vec {
  const n = wps.length;
  const tangent = wps.map((w, i) => {
    if (w.stop || i === 0 || i === n - 1) return {x: 0, y: 0};
    const a = wps[i - 1];
    const b = wps[i + 1];
    return {x: (b.x - a.x) / (b.f - a.f), y: (b.y - a.y) / (b.f - a.f)};
  });
  return (f) => {
    if (f <= wps[0].f) return {x: wps[0].x, y: wps[0].y};
    if (f >= wps[n - 1].f) return {x: wps[n - 1].x, y: wps[n - 1].y};
    let i = 0;
    while (f > wps[i + 1].f) i++;
    const a = wps[i];
    const b = wps[i + 1];
    const h = b.f - a.f;
    const s = (f - a.f) / h;
    const s2 = s * s;
    const s3 = s2 * s;
    const h00 = 2 * s3 - 3 * s2 + 1;
    const h10 = s3 - 2 * s2 + s;
    const h01 = -2 * s3 + 3 * s2;
    const h11 = s3 - s2;
    return {
      x: h00 * a.x + h10 * h * tangent[i].x + h01 * b.x + h11 * h * tangent[i + 1].x,
      y: h00 * a.y + h10 * h * tangent[i].y + h01 * b.y + h11 * h * tangent[i + 1].y,
    };
  };
}

/* ---------------------------------------------------------------- World */

export const BASE = {x: -560, y: 300}; // the factory; its door faces east
export const CRATER = {x: -860, y: -380, r: 190}; // the ore crater
export const RIDGE = {
  // The crest runs across the approach, from south-east to north-west.
  a: {x: 2380, y: -420},
  b: {x: 1560, y: -1720},
  width: 260,
};
export const BEACON = {x: 2020, y: -1080};

/* ---------------------------------------------------------------- Units */

export type UnitKind = 'player' | 'scout' | 'tank' | 'harvester' | 'enemy';
export type UnitSpec = {id: string; kind: UnitKind; path: WP[]; from?: number; dies?: number};

export const UNITS: UnitSpec[] = [
  {
    id: 'player',
    kind: 'player',
    path: [
      {f: 0, x: 0, y: 0, stop: true},
      {f: 200, x: 0, y: 0, stop: true},
      {f: 330, x: 320, y: -110},
      {f: 470, x: 540, y: -40},
      {f: 600, x: 380, y: 160},
      {f: 720, x: 110, y: 170},
      {f: 820, x: -40, y: 40, stop: true},
      {f: 965, x: -40, y: 40, stop: true},
      {f: 1060, x: 380, y: -200},
      {f: 1150, x: 980, y: -560},
      {f: 1230, x: 1420, y: -820},
      {f: 1320, x: 1760, y: -960},
      {f: 1385, x: 1900, y: -1020, stop: true},
      {f: 1700, x: 1900, y: -1020, stop: true},
    ],
  },
  {
    id: 'scout',
    kind: 'scout',
    path: [
      {f: 0, x: 250, y: 210, stop: true},
      {f: 440, x: 250, y: 210, stop: true},
      {f: 495, x: 780, y: 210},
      {f: 565, x: 1060, y: -260},
      {f: 630, x: 1330, y: -640},
      {f: 700, x: 1640, y: -860, stop: true},
      {f: 1185, x: 1640, y: -860, stop: true},
      {f: 1250, x: 2050, y: -660},
      {f: 1320, x: 2420, y: -820},
      {f: 1390, x: 2380, y: -1000, stop: true},
      {f: 1700, x: 2380, y: -1000, stop: true},
    ],
  },
  {
    id: 'harvester',
    kind: 'harvester',
    path: [
      {f: 0, x: -260, y: 420, stop: true},
      {f: 670, x: -260, y: 420, stop: true},
      {f: 720, x: -420, y: 160},
      {f: 790, x: -720, y: -250, stop: true},
      {f: 1700, x: -720, y: -250, stop: true},
    ],
  },
  {
    id: 'tank',
    kind: 'tank',
    from: T.buildDone,
    path: [
      {f: 900, x: BASE.x, y: BASE.y, stop: true},
      {f: 960, x: -260, y: 300, stop: true},
      {f: 1060, x: -260, y: 300, stop: true},
      {f: 1130, x: 140, y: -160},
      {f: 1200, x: 760, y: -800},
      {f: 1270, x: 1360, y: -1340},
      {f: 1330, x: 1820, y: -1560},
      {f: 1390, x: 2000, y: -1440, stop: true},
      {f: 1700, x: 2000, y: -1440, stop: true},
    ],
  },
  {
    id: 'e1',
    kind: 'enemy',
    dies: 1323,
    path: [
      {f: 0, x: 3300, y: -2300, stop: true},
      {f: 900, x: 3300, y: -2300, stop: true},
      {f: 1050, x: 2560, y: -1780, stop: true},
      {f: 1200, x: 2560, y: -1780, stop: true},
      {f: 1323, x: 2240, y: -1560, stop: true},
    ],
  },
  {
    id: 'e2',
    kind: 'enemy',
    dies: 1308,
    path: [
      {f: 0, x: 3500, y: -2000, stop: true},
      {f: 900, x: 3500, y: -2000, stop: true},
      {f: 1060, x: 2720, y: -1460, stop: true},
      {f: 1200, x: 2720, y: -1460, stop: true},
      {f: 1308, x: 2380, y: -1260, stop: true},
    ],
  },
  {
    id: 'e3',
    kind: 'enemy',
    dies: 1360,
    path: [
      {f: 0, x: 3700, y: -1700, stop: true},
      {f: 900, x: 3700, y: -1700, stop: true},
      {f: 1070, x: 2900, y: -1150, stop: true},
      {f: 1200, x: 2900, y: -1150, stop: true},
      {f: 1360, x: 2640, y: -1080, stop: true},
    ],
  },
];

/** Sampled state of a unit at a (possibly fractional) frame. */
export type UnitState = {x: number; y: number; heading: number; speed: number};

const TABLE_FRAMES = DURATION_FRAMES + 2;

// Heading follows the direction of travel and holds when the unit stops, so it
// needs the history; precompute it once per unit on whole frames.
const tables = new Map<string, {pos: (f: number) => Vec; heading: Float64Array; speed: Float64Array}>();
for (const u of UNITS) {
  const pos = track(u.path);
  const heading = new Float64Array(TABLE_FRAMES);
  const speed = new Float64Array(TABLE_FRAMES);
  // Initial facing: towards the first real move.
  let h = 0;
  for (let f = 0; f < TABLE_FRAMES; f++) {
    const a = pos(f - 0.5);
    const b = pos(f + 0.5);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const s = Math.hypot(dx, dy);
    speed[f] = s;
    if (s > 0.6) {
      h = Math.atan2(dy, dx);
      break;
    }
  }
  if (u.kind === 'harvester' || u.kind === 'scout') h = u.kind === 'scout' ? -0.6 : 0;
  if (u.kind === 'tank') h = 0;
  for (let f = 0; f < TABLE_FRAMES; f++) {
    const a = pos(f - 0.5);
    const b = pos(f + 0.5);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const s = Math.hypot(dx, dy);
    speed[f] = s;
    if (s > 0.6) {
      // Turn smoothly rather than snapping to the path direction.
      const target = Math.atan2(dy, dx);
      h += wrapAngle(target - h) * 0.35;
    }
    heading[f] = h;
  }
  tables.set(u.id, {pos, heading, speed});
}

export function wrapAngle(a: number): number {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

export function lerpAngle(a: number, b: number, u: number): number {
  return a + wrapAngle(b - a) * u;
}

export const unitSpec = (id: string) => UNITS.find((u) => u.id === id)!;

export function unit(id: string, frame: number): UnitState {
  const t = tables.get(id)!;
  const p = t.pos(frame);
  const i = Math.max(0, Math.min(TABLE_FRAMES - 2, Math.floor(frame)));
  const u = Math.max(0, Math.min(1, frame - i));
  return {
    x: p.x,
    y: p.y,
    heading: lerpAngle(t.heading[i], t.heading[i + 1], u),
    speed: t.speed[i] * (1 - u) + t.speed[i + 1] * u,
  };
}

/** Whether a unit is on the field (built, and not yet destroyed). */
export function alive(id: string, frame: number): boolean {
  const s = unitSpec(id);
  if (s.from !== undefined && frame < s.from) return false;
  if (s.dies !== undefined && frame >= s.dies) return false;
  return true;
}

/* -------------------------------------------------------------- Landing */

/** Height of the player's vehicle above the ground during the drop (0 = landed). */
export function dropHeight(frame: number): number {
  if (frame >= T.touchdown) return 0;
  const u = Math.max(0, (frame - T.titleEnd) / (T.touchdown - T.titleEnd));
  return (1 - ease.outCubic(u)) * 1;
}

/* ------------------------------------------------------------- Commands */

export type Command = {
  unit: string;
  /** The reticle settles on the unit. */
  select: number;
  /** The order menu opens. */
  menu: number;
  options: string[];
  chosen: number;
  /** The choice is confirmed. */
  choose: number;
  /** The reticle settles on the destination and the marker drops. */
  dest: number;
  to: Vec;
  /** The marker clears when the unit gets there. */
  arrive: number;
};

const ORDERS = ['GO TO', 'FOLLOW', 'ATTACK', 'HOLD'];

export const COMMANDS: Command[] = [
  {unit: 'scout', select: 360, menu: 372, options: ORDERS, chosen: 0, choose: 405, dest: 438, to: {x: 1640, y: -860}, arrive: 700},
  {unit: 'harvester', select: 600, menu: 612, options: ['HARVEST', 'GO TO', 'RETURN', 'HOLD'], chosen: 0, choose: 640, dest: 668, to: {x: CRATER.x, y: CRATER.y}, arrive: 790},
  {unit: 'tank', select: 990, menu: 1000, options: ORDERS, chosen: 0, choose: 1022, dest: 1052, to: {x: 760, y: -800}, arrive: 1200},
  {unit: 'scout', select: 1150, menu: 1158, options: ORDERS, chosen: 2, choose: 1172, dest: 1186, to: {x: 2420, y: -820}, arrive: 1320},
];

/* ---------------------------------------------------------------- Aim */

export type AimKey = {f: number; at: 'ahead' | string | Vec};

// Where the player's reticle sits. Between keys it glides over `AIM_GLIDE`
// frames and arrives at each key's frame.
export const AIM_GLIDE = 14;
export const AIM: AimKey[] = [
  {f: 0, at: 'ahead'},
  ...COMMANDS.flatMap((c) => [
    {f: c.select - AIM_GLIDE, at: 'ahead'},
    {f: c.select, at: c.unit},
    {f: c.choose, at: c.unit},
    {f: c.dest, at: c.to},
    {f: c.dest + 22, at: c.to},
    {f: c.dest + 22 + AIM_GLIDE, at: 'ahead'},
  ]),
  {f: 1236, at: 'ahead'},
  {f: 1248, at: 'e2'},
  {f: 1300, at: 'e2'},
  {f: 1328, at: 'e3'},
  {f: 1348, at: 'e3'},
  {f: 1362, at: 'ahead'},
].sort((a, b) => a.f - b.f);

export function resolveAim(at: AimKey['at'], frame: number): Vec {
  if (typeof at === 'object') return at;
  if (at === 'ahead') {
    const p = unit('player', frame);
    return {x: p.x + Math.cos(p.heading) * 340, y: p.y + Math.sin(p.heading) * 340};
  }
  const u = unit(at, frame);
  return {x: u.x, y: u.y};
}

/** The reticle's position in the world. */
export function aim(frame: number): Vec {
  let i = 0;
  while (i < AIM.length - 1 && AIM[i + 1].f <= frame) i++;
  const cur = resolveAim(AIM[i].at, frame);
  const next = AIM[i + 1];
  if (!next) return cur;
  const u = ease.inOutCubic(Math.max(0, Math.min(1, (frame - (next.f - AIM_GLIDE)) / AIM_GLIDE)));
  const to = resolveAim(next.at, frame);
  return {x: cur.x + (to.x - cur.x) * u, y: cur.y + (to.y - cur.y) * u};
}

/* ---------------------------------------------------------------- Fight */

export type Shot = {f: number; from: string; to: string; hit: boolean};
/** Shells take this many frames to fly. */
export const SHELL_FRAMES = 9;

export const SHOTS: Shot[] = [
  {f: 1236, from: 'e2', to: 'player', hit: false},
  {f: 1250, from: 'player', to: 'e2', hit: true},
  {f: 1262, from: 'e1', to: 'tank', hit: false},
  {f: 1268, from: 'tank', to: 'e1', hit: true},
  {f: 1280, from: 'e3', to: 'scout', hit: false},
  {f: 1288, from: 'scout', to: 'e3', hit: true},
  {f: 1299, from: 'player', to: 'e2', hit: true},
  {f: 1314, from: 'tank', to: 'e1', hit: true},
  {f: 1330, from: 'e3', to: 'player', hit: true},
  {f: 1342, from: 'player', to: 'e3', hit: true},
  {f: 1351, from: 'scout', to: 'e3', hit: true},
];

/** Where a shot lands: on the target, or just past it for a miss. */
export function shotEnd(s: Shot): Vec {
  const t = unit(s.to, s.f + SHELL_FRAMES);
  if (s.hit) return {x: t.x, y: t.y};
  const a = unit(s.from, s.f);
  const d = Math.hypot(t.x - a.x, t.y - a.y) || 1;
  return {x: t.x + ((t.x - a.x) / d) * 90 + ((a.y - t.y) / d) * 70, y: t.y + ((t.y - a.y) / d) * 90 + ((t.x - a.x) / d) * 70};
}

export type Blast = {f: number; x: number; y: number; size: number};

/** Shell impacts and the enemy vehicles blowing up. */
export const BLASTS: Blast[] = [
  ...SHOTS.map((s) => ({f: s.f + SHELL_FRAMES, ...shotEnd(s), size: s.hit ? 0.7 : 0.55})),
  ...UNITS.filter((u) => u.dies !== undefined).map((u) => ({f: u.dies!, ...unit(u.id, u.dies! - 0.01), size: 1.6})),
].sort((a, b) => a.f - b.f);

/** The player's armour, 0..1. */
export function armour(frame: number): number {
  const hits = SHOTS.filter((s) => s.hit && s.to === 'player' && s.f + SHELL_FRAMES <= frame).length;
  return 1 - 0.22 * hits;
}

/** Shells left in the player's magazine. */
export function ammo(frame: number): number {
  return 24 - SHOTS.filter((s) => s.from === 'player' && s.f <= frame).length;
}

/** The weapon a unit is aiming at, if it is in the fight. */
export function targetOf(id: string, frame: number): string | undefined {
  if (frame < T.fight - 20) return undefined;
  const mine = SHOTS.filter((s) => s.from === id && alive(s.to, frame));
  const next = mine.find((s) => s.f >= frame - 6) ?? mine[mine.length - 1];
  return next?.to;
}

/* ---------------------------------------------------------- Ore economy */

export const ORE_START = 180;
export const TANK_COST = 300;
const MINE_FROM = 800;
const MINE_EVERY = 3;
const MINE_STEP = 10;
const MINE_TO = 960;

/** The resource counter. Sample on whole frames. */
export function ore(frame: number): number {
  const f = Math.round(frame);
  const mined = f < MINE_FROM ? 0 : Math.floor((Math.min(f, MINE_TO) - MINE_FROM) / MINE_EVERY) * MINE_STEP;
  return ORE_START + mined - (f >= T.build ? TANK_COST : 0);
}

/** Frames on which a load of ore comes in (for sound). */
export const ORE_TICKS: number[] = [];
for (let f = MINE_FROM + MINE_EVERY; f <= MINE_TO; f += MINE_EVERY) ORE_TICKS.push(f);

/** Tank production progress, 0..1. */
export const buildProgress = (frame: number) => Math.max(0, Math.min(1, (frame - T.build) / (T.buildDone - T.build)));

/* -------------------------------------------------------------- Camera */

type CamKey = WP & {zoom: number};

// The camera follows the player but frames what matters in each moment.
const CAM: CamKey[] = [
  {f: 0, x: 60, y: 40, zoom: 0.95, stop: true},
  {f: 200, x: 60, y: 40, zoom: 0.92},
  {f: 330, x: 330, y: -60, zoom: 0.86},
  {f: 400, x: 620, y: -200, zoom: 0.7},
  {f: 450, x: 820, y: -320, zoom: 0.6},
  {f: 520, x: 640, y: -160, zoom: 0.66},
  {f: 580, x: 120, y: 0, zoom: 0.78},
  {f: 700, x: -260, y: 20, zoom: 0.76},
  {f: 860, x: -300, y: 40, zoom: 0.76, stop: true},
  {f: 975, x: -180, y: 40, zoom: 0.76},
  {f: 1060, x: 360, y: -280, zoom: 0.72},
  {f: 1150, x: 1150, y: -700, zoom: 0.68},
  {f: 1240, x: 1820, y: -1050, zoom: 0.66},
  {f: 1330, x: 2080, y: -1150, zoom: 0.66},
  {f: 1420, x: 2050, y: -1120, zoom: 0.74, stop: true},
  {f: 1700, x: 2050, y: -1120, zoom: 0.8, stop: true},
];

const camPos = track(CAM);
const camZoom = track(CAM.map((k) => ({...k, x: k.zoom, y: 0})));

export type Camera = {x: number; y: number; zoom: number};

export function camera(frame: number): Camera {
  const p = camPos(frame);
  return {x: p.x, y: p.y, zoom: camZoom(frame).x};
}
