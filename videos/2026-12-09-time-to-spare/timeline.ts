// The script: when each moment happens, where the car is in each stage clip,
// the countdown timer, the time bank and the shop visits. The action is
// choreographed by hand (this is a previs) on a 120 BPM grid, and everything is
// sampled as a pure function of the frame.

import {interpolate} from '../../lib/anim';
import type {Blast} from '../../lib/topdown/explosion';
import {keyed, type Pt} from '../../lib/route';
import {GRAVEL, ICE, ICE_CORNERS, TARMAC, beside, type Stage, type Surface} from './stages';

export const FPS = 30;
export const BPM = 120;
export const BEAT = (FPS * 60) / BPM; // 15 frames
export const BAR = 4 * BEAT; // 60 frames, 2 s
export const DURATION_FRAMES = 25 * BAR; // 1500 frames, 50 s

/** Half the length of a wipe between scenes, in frames. */
export const WIPE = 12;

/** The moments, in frames. Cuts sit on bar lines. */
export const T = {
  titleEnd: 2 * BAR, // 120: into stage 1
  finish1: 210,
  shop1: 4 * BAR, // 240
  stage2: 5 * BAR, // 300
  finish2: 390,
  ice1: 7 * BAR, // 420: the ice stage, on gravel tyres
  slide1: 0, // filled in below: the tail steps out at the first switchback
  bank1: 0, // brushes the snowbank
  plow: 0, // ploughs into the bank at the second switchback
  timeUp: 11 * BAR, // 660
  continueOn: 11 * BAR + 12, // 672
  continuePress: 11 * BAR + 44, // 704
  shop2: 12 * BAR, // 720
  buy2: 13 * BAR, // 780
  studs: 13 * BAR + 24, // 804: the close-up of the studs going in
  fitted2: 14 * BAR + 22, // 862
  ice2: 15 * BAR, // 900: the same stage, on spikes
  blast: 0, // filled in below: the fuel truck goes up as the car passes
  finish3: 21 * BAR, // 1260
  endWipe: 22 * BAR, // 1320
  nextLights: 23 * BAR + 30, // 1410
};

/* ------------------------------------------------------------ Tyres and the bank */

export type Tyre = 'street' | 'gravel' | 'mud' | 'spiked';

export const TYRES: {kind: Tyre; name: string; price: number; grip: Record<Surface, number>}[] = [
  {kind: 'street', name: 'STREET', price: 4, grip: {tarmac: 5, gravel: 2, mud: 1, ice: 0}},
  {kind: 'gravel', name: 'GRAVEL', price: 8, grip: {tarmac: 3, gravel: 5, mud: 3, ice: 1}},
  {kind: 'mud', name: 'MUD', price: 10, grip: {tarmac: 2, gravel: 3, mud: 5, ice: 1}},
  {kind: 'spiked', name: 'SPIKED', price: 16, grip: {tarmac: 2, gravel: 3, mud: 2, ice: 5}},
];
export const tyreInfo = (k: Tyre) => TYRES.find((t) => t.kind === k)!;

/** Seconds banked at the start, and the bonus for each finish (whole seconds left on the clock). */
const START_BANK = 5;

/** The two shop visits: the stage coming up, what is fitted, what the cursor visits, and what is bought when. */
export type ShopVisit = {
  from: number;
  to: number;
  stage: Stage;
  retry: boolean;
  fitted: Tyre;
  /** Frames at which the cursor lands on each tyre in turn; the last is bought. */
  cursor: {f: number; tyre: Tyre}[];
  buy: number;
  /** When the new tyres are shown fitted (the close-up, if any, runs from `closeUp`). */
  fit: number;
  closeUp?: number;
};

export const SHOPS: ShopVisit[] = [
  {
    from: T.shop1 - WIPE,
    to: T.stage2 + WIPE,
    stage: GRAVEL,
    retry: false,
    fitted: 'street',
    cursor: [
      {f: T.shop1, tyre: 'street'},
      {f: T.shop1 + 12, tyre: 'gravel'},
    ],
    buy: T.shop1 + 24,
    fit: T.shop1 + 40,
  },
  {
    from: T.shop2 - WIPE,
    to: T.ice2 + WIPE,
    stage: ICE,
    retry: true,
    fitted: 'gravel',
    cursor: [
      {f: T.shop2 + 6, tyre: 'gravel'},
      {f: T.shop2 + 26, tyre: 'mud'},
      {f: T.shop2 + 42, tyre: 'spiked'},
    ],
    buy: T.buy2,
    fit: T.fitted2,
    closeUp: T.studs,
  },
];

/* ------------------------------------------------------------- Clips */

export type Clip = {
  id: 's1' | 's2' | 'ice1' | 'ice2';
  stage: Stage;
  /** Shown from `from` to `to` (inclusive of the wipes either side). */
  from: number;
  to: number;
  tyre: Tyre;
  retry: boolean;
  /** Frame the car crosses the finish (or the clock runs out), and the seconds left then. */
  end: number;
  left: number;
  finished: boolean;
  dist: (f: number) => number;
  speed: (f: number) => number;
  /** Offset from the centre line (left of travel is positive) and extra yaw, for slides. */
  lat?: (f: number) => number;
  yaw?: (f: number) => number;
  /** The car's heading is pulled towards this one (understeer), with weight `pull`. */
  hold?: (f: number) => {heading: number; pull: number} | null;
};

const at = (s: Stage, x: number, y: number) => s.route.nearest({x, y});

/* Stage 1: tarmac, at about 120 km/h through the S-bend. */
const F1 = TARMAC.finishD;
const s1 = keyed([
  {f: 96, d: F1 - 1120},
  {f: 160, d: F1 - 480},
  {f: T.finish1, d: F1},
  {f: T.shop1 + WIPE, d: F1 + 300},
]);

/* Stage 2: gravel, sideways through the bends at about 90 km/h. */
const F2 = GRAVEL.finishD;
const s2 = keyed([
  {f: T.stage2 - WIPE - 6, d: F2 - 780},
  {f: 345, d: F2 - 380},
  {f: T.finish2, d: F2},
  {f: T.ice1 + WIPE, d: F2 + 250},
]);

/* Stage 3, the switchbacks. */
const DB1 = at(ICE, ICE_CORNERS.b1.x, ICE_CORNERS.b1.y);
const DB2 = at(ICE, ICE_CORNERS.b2.x, ICE_CORNERS.b2.y);
const DS1 = at(ICE, ICE_CORNERS.s1.x, ICE_CORNERS.s1.y);
const DS2 = at(ICE, ICE_CORNERS.s2.x, ICE_CORNERS.s2.y);
const F3 = ICE.finishD;
/** Where the failed run picks up the stage: far enough back for the stage title to show first. */
const ICE1_START = DB1 - 700;

/*
 * On gravel tyres: in too fast, the tail steps out at the first switchback and
 * the car slides wide into the outside bank, then crawls; at the second it
 * washes wide and ploughs nose-first into the snow, where it stays, wheels
 * spinning, until the clock runs out.
 */
T.slide1 = 478;
T.bank1 = 500;
T.plow = 618;
const PLOW_D = DB2 - 40;
const ice1 = keyed([
  {f: T.ice1 - WIPE - 4, d: ICE1_START},
  {f: 450, d: DB1 - 400},
  {f: T.slide1, d: DB1 - 220},
  {f: T.bank1, d: DB1 - 100},
  {f: 520, d: DB1 - 48},
  {f: 548, d: DB1 + 12},
  {f: 570, d: DB1 + 90},
  {f: 594, d: DB2 - 210},
  {f: 608, d: DB2 - 120},
  {f: T.plow, d: PLOW_D, stop: true},
  {f: DURATION_FRAMES, d: PLOW_D, stop: true},
]);
/** Wide at the first switchback (outside is left), then off the road to the right at the second. */
const ice1Lat = (f: number) =>
  interpolate(f, [T.slide1 - 6, T.bank1, T.bank1 + 18, 560], [0, 30, 25, 0]) + interpolate(f, [600, T.plow + 2], [0, -78]);
/** The tail swings out and back through the first switchback; nose-in, the car slews a little as it stops. */
const ice1Yaw = (f: number) =>
  interpolate(f, [T.slide1 - 8, T.slide1 + 6, T.bank1, T.bank1 + 14, 534, 552], [0, 0.65, 0.4, -0.3, 0.08, 0]) +
  interpolate(f, [T.plow - 4, T.plow + 8], [0, 0.32]) +
  (f > T.plow + 8 && f < T.timeUp ? Math.sin(f * 1.3) * 0.015 : 0);
/** Understeer into the second switchback: the car keeps the heading it came in with. */
const B2_IN = ICE.route.at(DB2 - 240).heading;
const ice1Hold = (f: number) => (f < 596 ? null : {heading: B2_IN, pull: interpolate(f, [596, 614], [0, 0.85])});

/*
 * On spikes: the same corners, held, and the long run out over the lake.
 * Driven by a grip-limited speed profile rather than keys, and started far
 * enough back that it crosses the finish on the chosen frame.
 */
const G_UNIT = (9.81 / (0.11 * FPS * FPS)); // 1 g in units per frame per frame
const ICE2_DRIVE = {grip: 1.15, top: 14.5, accel: 0.6, brake: 1.1};
const ice2 = drive(ICE, T.ice2 - WIPE - 4, T.finish3, F3, T.endWipe + WIPE + 2, ICE2_DRIVE);
const ICE2_START = ice2.dist(T.ice2 - WIPE - 4);

/**
 * The fastest run along a stage that its grip allows: speed is capped in each
 * corner by `grip` (in g) and on the straights by `top` (units per frame);
 * the car speeds up and brakes at `accel` and `brake` g. The start is chosen
 * so that distance `atD` is reached at frame `atF`. Tabulated per frame.
 */
function drive(s: Stage, f0: number, atF: number, atD: number, f1: number, o: {grip: number; top: number; accel: number; brake: number}) {
  const STEP = 2;
  const n = Math.ceil(s.route.len / STEP);
  const lim = new Float64Array(n + 1);
  for (let i = 0; i <= n; i++) {
    const c = Math.abs(s.route.at(i * STEP).curve);
    lim[i] = Math.min(o.top, c > 1e-6 ? Math.sqrt((o.grip * G_UNIT) / c) : o.top);
  }
  const v = Float64Array.from(lim);
  const a = o.accel * G_UNIT;
  const b = o.brake * G_UNIT;
  for (let i = 1; i <= n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * a * STEP));
  for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * b * STEP));
  // Time (in frames) to reach each sample.
  const t = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) t[i] = t[i - 1] + STEP / Math.max(0.2, (v[i] + v[i - 1]) / 2);
  const iAt = Math.round(atD / STEP);
  const shift = atF - t[iAt];
  // Distance at any frame: invert the time table.
  const distAt = (f: number) => {
    const tt = f - shift;
    if (tt <= 0) return 0;
    if (tt >= t[n]) return s.route.len;
    let lo = 0;
    let hi = n;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (t[mid] <= tt) lo = mid;
      else hi = mid;
    }
    return (lo + (tt - t[lo]) / (t[hi] - t[lo])) * STEP;
  };
  const table: number[] = [];
  for (let k = 0; k <= (f1 - f0) * 4; k++) table.push(distAt(f0 + k / 4));
  const dist = (f: number) => {
    const x = Math.max(0, Math.min(table.length - 1.001, (f - f0) * 4));
    const i = Math.floor(x);
    return table[i] + (table[i + 1] - table[i]) * (x - i);
  };
  return {dist, speed: (f: number) => Math.max(0, (dist(f + 0.25) - dist(f - 0.25)) / 0.5)};
}

/** Seconds left on the clock in each clip at its end, chosen so the bank adds up. */
const LEFT = {s1: 14.43, s2: 6.37, ice2: 9.6};

export const CLIPS: Clip[] = [
  {id: 's1', stage: TARMAC, from: T.titleEnd - WIPE, to: T.shop1 + WIPE, tyre: 'street', retry: false, end: T.finish1, left: LEFT.s1, finished: true, ...s1},
  {id: 's2', stage: GRAVEL, from: T.stage2 - WIPE, to: T.ice1 + WIPE, tyre: 'gravel', retry: false, end: T.finish2, left: LEFT.s2, finished: true, ...s2},
  {
    id: 'ice1',
    stage: ICE,
    from: T.ice1 - WIPE,
    to: T.shop2 + WIPE,
    tyre: 'gravel',
    retry: false,
    end: T.timeUp,
    left: 0,
    finished: false,
    ...ice1,
    lat: ice1Lat,
    yaw: ice1Yaw,
    hold: ice1Hold,
  },
  {id: 'ice2', stage: ICE, from: T.ice2 - WIPE, to: T.endWipe + WIPE, tyre: 'spiked', retry: true, end: T.finish3, left: LEFT.ice2, finished: true, ...ice2},
];

/** The clip on screen at a frame (the later one during a wipe), if any. */
export function clipAt(f: number): Clip | null {
  let found: Clip | null = null;
  for (const c of CLIPS) if (f >= c.from && f < c.to) found = c;
  return found;
}

/** The shop visit on screen at a frame, if any. */
export function shopAt(f: number): ShopVisit | null {
  return SHOPS.find((s) => f >= s.from && f < s.to) ?? null;
}

/* ------------------------------------------------------------- The car */

export type Pose = Pt & {heading: number; speed: number; steer: number; slip: number};

/** Drift: through corners the nose points further into the turn than the car is travelling. */
function drift(c: Clip, f: number, k: number): number {
  let sum = 0;
  for (let j = -4; j <= 4; j++) {
    const ff = f + j * 1.5;
    const v = c.speed(ff);
    sum += Math.max(-0.5, Math.min(0.5, c.stage.route.at(c.dist(ff)).curve * v * v * k));
  }
  return sum / 9;
}

/** How far each surface's drift goes for the same corner. */
const DRIFT_K: Record<string, number> = {s1: 0.45, s2: 1.1, ice1: 0.5, ice2: 1.6};

export function pose(c: Clip, f: number): Pose {
  const d = c.dist(f);
  const p = c.stage.route.at(d);
  const lat = c.lat ? c.lat(f) : 0;
  const x = p.x + Math.sin(p.heading) * lat;
  const y = p.y - Math.cos(p.heading) * lat;
  const slide = drift(c, f, DRIFT_K[c.id]);
  let heading = p.heading + slide + (c.yaw ? c.yaw(f) : 0);
  const hold = c.hold ? c.hold(f) : null;
  if (hold) {
    const diff = Math.atan2(Math.sin(hold.heading - heading), Math.cos(hold.heading - heading));
    heading += diff * hold.pull;
  }
  const steer = Math.max(-1, Math.min(1, p.curve * 120 - slide * 1.4));
  return {x, y, heading, speed: c.speed(f), steer, slip: Math.abs(heading - p.heading)};
}

/* ------------------------------------------------------------- Clock and bank */

/** Seconds left on a clip's clock at a frame (frozen at the finish). */
export function clock(c: Clip, f: number): number {
  return Math.max(0, c.left + (c.end - Math.min(f, c.end)) / FPS);
}

/** The bonus a finished clip puts in the bank: whole seconds left. */
export const bonus = (c: Clip) => (c.finished ? Math.floor(c.left) : 0);

/** When a finish's bonus counts into the bank, a second at a time. */
const COUNT_START = 8;
const COUNT_STEP = 2;

/** Seconds in the time bank at a frame, counting up after finishes and down after purchases. */
export function bank(f: number): number {
  let b = START_BANK;
  for (const c of CLIPS) {
    if (!c.finished) continue;
    const n = bonus(c);
    b += Math.max(0, Math.min(n, Math.floor((f - c.end - COUNT_START) / COUNT_STEP) + 1));
  }
  for (const s of SHOPS) {
    const price = tyreInfo(s.cursor[s.cursor.length - 1].tyre).price;
    b -= Math.max(0, Math.min(price, Math.floor((f - s.buy) / 1.25) + 1));
  }
  return b;
}

/** Frames at which a second counts into or out of the bank (for the ticks in the soundtrack). */
export const BANK_TICKS: {f: number; dir: 1 | -1}[] = (() => {
  const out: {f: number; dir: 1 | -1}[] = [];
  for (let f = 1; f < DURATION_FRAMES; f++) {
    const d = bank(f) - bank(f - 1);
    if (d !== 0) out.push({f, dir: d > 0 ? 1 : -1});
  }
  return out;
})();

/** The tyre on the car at a frame, as the HUD shows it. */
export function fittedTyre(f: number): Tyre {
  const c = clipAt(f);
  return c ? c.tyre : 'street';
}

/* ------------------------------------------------------------- The fuel truck */

/** A fuel truck that slid off at the checkpoint on the long sweep, on the outside of the bend, nose in the bank. */
const TRUCK_D = DS1 + 60;
const truckSpot = beside(ICE, TRUCK_D, ICE.half + 46);
export const TRUCK = {x: truckSpot.x, y: truckSpot.y, heading: truckSpot.heading - 0.55, d: TRUCK_D};

/** The car passes the truck, and it goes up just behind it. */
T.blast = 0;
for (let f = T.ice2; f < T.finish3; f += 0.25) {
  if (ice2.dist(f) >= TRUCK_D + 40) {
    T.blast = Math.round(f);
    break;
  }
}
export const BLASTS: Blast[] = [{id: 'truck', f: T.blast, x: TRUCK.x, y: TRUCK.y, size: 1.5, debris: '#d8b032'}];

/** The checkpoint by the truck: a marshal's hut and flags, where the clock's split shows. */
export const CHECKPOINT_D = DS1 - 40;

export const LANDMARKS = {DB1, DB2, DS1, DS2, F1, F2, F3, ICE1_START, ICE2_START, PLOW_D};
