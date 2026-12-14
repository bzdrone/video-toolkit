// The script: when each moment happens and where every vehicle goes. The
// action is choreographed by hand (this is a previs), on a 120 BPM grid, and
// everything is sampled as a pure function of the frame.

import {interpolate} from '../anim';
import {CAR_SIZE, type CarKind} from '../topdown/cars';
import {CAR_COLORS} from '../topdown/town';
import type {Blast} from '../topdown/explosion';
import {keyed, motion, route, type Pt, type Route, type RoutePt} from '../route';
import {BOOM, FUEL_TRUCK, GATE, JET_PARK, LANE, TAXIWAY} from './world';

export const FPS = 30;
export const BPM = 120;
export const BEAT = (FPS * 60) / BPM; // 15 frames
export const BAR = 4 * BEAT; // 60 frames, 2 s
export const DURATION_FRAMES = 25 * BAR; // 1500 frames, 50 s

/** The moments, in frames. */
export const T = {
  titleEnd: 2 * BAR, // 120: the title wipes away; the chase is already on
  hudOn: 2 * BAR + 8,
  gate: 10 * BAR, // 600: through the barrier on the downbeat
  alarm: 10 * BAR + 4,
  carStop: 0, // filled in below, when the car comes to rest
  outOfCar: 0,
  inJet: 0,
  canopyShut: 0,
  taxi: 13 * BAR + 20, // 800
  burner: 15 * BAR, // 900: afterburner on the downbeat
  liftoff: 0, // filled in below, when the jet reaches flying speed
  flight: 17 * BAR, // 1020: the score opens out
  endWipe: 21 * BAR, // 1260
  nextLights: 22 * BAR + 30, // 1350
};

/* ------------------------------------------------------------- Vehicles */

export type Pose = Pt & {heading: number; speed: number};

/** A vehicle on a route, with a speed profile. `yaw` adds to its heading (slides and spins). */
export type Mover = {
  id: string;
  kind: CarKind;
  color?: string;
  from: number;
  to: number;
  route: Route;
  dist: (f: number) => number;
  speed: (f: number) => number;
  yaw?: (f: number) => number;
  lights?: (f: number) => number;
};

export function pose(m: Mover, f: number): Pose {
  const p = m.route.at(m.dist(f));
  return {x: p.x, y: p.y, heading: p.heading + (m.yaw ? m.yaw(f) : 0), speed: m.speed(f)};
}

/* -------------------------------------------------------------- The car */

const CAR_ROUTE: RoutePt[] = [
  {x: -4200, y: LANE},
  {x: -2050, y: LANE, r: 700},
  {x: -1750, y: -LANE, r: 700},
  {x: -1450, y: -LANE, r: 700},
  {x: -1150, y: LANE, r: 700},
  {x: LANE, y: LANE, r: 110},
  {x: LANE, y: GATE.y + LANE, r: 110},
  {x: 2440, y: GATE.y + LANE, r: 300},
  {x: 2530, y: GATE.y + 40, r: 300},
  {x: 2990, y: GATE.y + 40, r: 210},
  {x: 3120, y: -720, r: 220},
  {x: 3210, y: -1070, r: 220},
  {x: 3240, y: -1168},
];

export const carRoute = route(CAR_ROUTE);
const d = (x: number, y: number) => carRoute.nearest({x, y});
const GATE_D = d(BOOM.x - CAR_SIZE.muscle.len / 2, GATE.y + 40);
const STOP_D = carRoute.len;
const TURN_N = d(LANE, LANE);
const TURN_E = d(LANE, GATE.y + LANE);
const PAST_GATE = d(2990, GATE.y + 40);
const APRON_TURN = d(3120, -720);

/** Corners land on chosen frames: north at 330, east at 396, the gate on the beat at 600. */
const carMotion = keyed([
  {f: 60, d: TURN_N - 80 - 13.6 * 258},
  {f: 200, d: TURN_N - 80 - 13.6 * 118},
  {f: 300, d: TURN_N - 250},
  {f: 318, d: TURN_N - 82},
  {f: 330, d: TURN_N},
  {f: 342, d: TURN_N + 80},
  {f: 354, d: TURN_N + 170},
  {f: 384, d: TURN_E - 80},
  {f: 396, d: TURN_E},
  {f: 408, d: TURN_E + 80},
  {f: 420, d: TURN_E + 170},
  {f: 490, d: TURN_E + 170 + 12.6 * 70},
  {f: T.gate, d: GATE_D},
  {f: 640, d: PAST_GATE},
  {f: 658, d: APRON_TURN},
  {f: 686, d: APRON_TURN + 250},
  {f: 712, d: STOP_D - 26},
  {f: 724, d: STOP_D, stop: true},
  {f: 2000, d: STOP_D, stop: true},
]);

/** Frame at which a mover's distance first reaches `d`. */
export function frameAt(dist: (f: number) => number, d: number, from: number, to: number): number {
  for (let f = from; f <= to; f += 0.25) if (dist(f) >= d) return f;
  return to;
}

T.carStop = 724;
T.outOfCar = T.carStop + 6;
T.inJet = T.outOfCar + 22;
T.canopyShut = T.inJet + 18;

/** Drift: through corners the nose points further into the turn than the car is travelling, averaged over a few frames. */
const drift = (f: number) => {
  let sum = 0;
  for (let k = -4; k <= 4; k++) {
    const ff = f + k * 1.5;
    const v = carMotion.speed(ff);
    sum += Math.max(-0.42, Math.min(0.42, carRoute.at(carMotion.dist(ff)).curve * v * v * 0.55));
  }
  return sum / 9;
};
/** The slide at the end: the tail swings out as the car stops. */
const carYaw = (f: number) => drift(f) + interpolate(f, [T.carStop - 34, T.carStop - 6, T.carStop + 4], [0, 0.55, 0.62]);
export const carDrift = drift;

export const CAR: Mover = {
  id: 'car',
  kind: 'muscle',
  from: 0,
  to: DURATION_FRAMES,
  route: carRoute,
  dist: carMotion.dist,
  speed: carMotion.speed,
  yaw: carYaw,
};

/* ------------------------------------------------------------- Police */

/** The cruiser keeps LAG frames behind the car, then brakes hard short of the gate: the base isn't its patch. */
const LAG = 20;
const policeMotion = keyed([
  ...Array.from({length: 33}, (_, k) => 60 + k * 15)
    .filter((f) => f <= 570)
    .map((f) => ({f, d: carMotion.dist(f - LAG)})),
  {f: 612, d: GATE_D - 300, stop: true},
  {f: 2000, d: GATE_D - 300, stop: true},
]);
export const POLICE: Mover = {
  id: 'police',
  kind: 'police',
  from: 0,
  to: DURATION_FRAMES,
  route: carRoute,
  dist: policeMotion.dist,
  speed: policeMotion.speed,
  yaw: (f) => interpolate(f, [585, 604, 616], [0, -0.3, -0.34]),
};

/* ------------------------------------------------------------- Traffic */

/** A car at constant speed `v` that is at point `p` (on its route) at frame `fAt`. Gone once off its route. */
const constant = (id: string, color: string, pts: RoutePt[], v: number, p: Pt, fAt: number): Mover => {
  const r = route(pts);
  const dAt = r.nearest(p);
  const start = fAt - dAt / v;
  return {
    id,
    kind: 'sedan',
    color,
    from: Math.floor(start),
    to: Math.ceil(start + r.len / v),
    route: r,
    dist: (f) => dAt + v * (f - fAt),
    speed: () => v,
  };
};

const carPasses = (x: number, y: number) => frameAt(carMotion.dist, d(x, y), 0, T.gate);
/** The car is level with the slow car halfway through its overtake. */
const overtake = carPasses(-1600, -LANE);
const crossAt = carPasses(-1200, LANE);

export const TRAFFIC: Mover[] = [
  // Slow eastbound car the player overtakes on the wrong side of the road.
  constant('slow', CAR_COLORS[3], [{x: -4200, y: LANE}, {x: 1000, y: LANE}], 5, {x: -1600, y: LANE}, overtake),
  // Oncoming westbound traffic, clear of the overtake.
  constant('oncoming1', CAR_COLORS[0], [{x: 1000, y: -LANE}, {x: -4200, y: -LANE}], 6, {x: -2150, y: -LANE}, overtake - 20),
  constant('oncoming2', CAR_COLORS[4], [{x: 1000, y: -LANE}, {x: -4200, y: -LANE}], 6, {x: -1000, y: -LANE}, overtake + 70),
  // Southbound across the avenue, just behind the car and ahead of the police.
  constant('cross', CAR_COLORS[2], [{x: -1200 - LANE, y: -1400}, {x: -1200 - LANE, y: 900}], 6, {x: -1200 - LANE, y: 0}, crossAt + 8),
  // Southbound on the street the car turns into.
  constant('south', CAR_COLORS[6], [{x: -LANE, y: -1400}, {x: -LANE, y: 900}], 6.5, {x: -LANE, y: -300}, 360),
  // Westbound out of the base road towards town.
  constant('west', CAR_COLORS[1], [{x: 2500, y: GATE.y - LANE}, {x: -4200, y: GATE.y - LANE}], 7, {x: 1200, y: GATE.y - LANE}, 470),
  // Northbound on the street east of the turn.
  constant('north', CAR_COLORS[5], [{x: 600 + LANE, y: 900}, {x: 600 + LANE, y: -1400}], 5, {x: 600 + LANE, y: 200}, 330),
];

/* ------------------------------------------------------------- The jet */

const JET_ROUTE: RoutePt[] = [
  {x: JET_PARK.x, y: JET_PARK.y},
  {x: JET_PARK.x, y: -1500, r: 120},
  {x: 7700, y: -1500, r: 900},
  {x: 7700, y: 300, r: 900},
  {x: -9000, y: 300},
];
export const jetRoute = route(JET_ROUTE);
/** Where the jet lines up and holds on the runway before the afterburner. */
export const LINE_UP = {x: 3540, y: -1500};
const LINE_UP_D = jetRoute.nearest(LINE_UP);
const jetTaxi = keyed([
  {f: 0, d: 0, stop: true},
  {f: T.taxi, d: 0, stop: true},
  {f: T.burner - 14, d: LINE_UP_D, stop: true},
  {f: T.burner, d: LINE_UP_D, stop: true},
]);
const jetRoll = motion(
  [
    {f: T.burner, v: 0},
    {f: T.burner + 4, v: 0.5},
    {f: T.burner + 30, v: 9},
    {f: T.burner + 62, v: 21},
    {f: T.burner + 100, v: 27},
    {f: T.flight + 50, v: 42},
    {f: 1160, v: 54},
    {f: 1260, v: 58},
    {f: 1700, v: 60},
  ],
  T.burner,
  LINE_UP_D,
  DURATION_FRAMES + 10,
);
export const jetDist = (f: number) => (f < T.burner ? jetTaxi.dist(f) : jetRoll.dist(f));
export const jetSpeed = (f: number) => (f < T.burner ? jetTaxi.speed(f) : jetRoll.speed(f));
/** Flying speed, in units per frame. */
export const ROTATE_SPEED = 21;
T.liftoff = Math.ceil(frameAt((f) => jetSpeed(f), ROTATE_SPEED, T.burner, DURATION_FRAMES));

/** Height above the ground, 0..1 (1 is cruising height): a steep climb out that levels off. */
export const altitude = (f: number) => {
  const u = Math.max(0, Math.min(1, (f - T.liftoff) / 170));
  return 1 - (1 - u) ** 2.2;
};

/** The largest bank the jet takes in a turn (-1..1, as `Jet` takes it). */
export const MAX_BANK = 0.65;

export type JetPose = Pose & {alt: number; bank: number; burner: number; canopy: number; pilot: boolean};

export function jetPose(f: number): JetPose {
  const p = jetRoute.at(jetDist(f));
  const v = jetSpeed(f);
  // Bank into the turn: curvature times speed squared, eased.
  const bank = Math.max(-MAX_BANK, Math.min(MAX_BANK, p.curve * v * v * 0.9)) * Math.min(1, altitude(f) * 3);
  return {
    x: p.x,
    y: p.y,
    heading: p.heading,
    speed: v,
    alt: altitude(f),
    bank,
    burner: interpolate(f, [T.taxi, T.taxi + 10, T.burner - 2, T.burner + 4, T.flight + 60, T.flight + 120], [0, 0.12, 0.12, 1, 1, 0.7]),
    canopy: interpolate(f, [T.inJet + 2, T.canopyShut], [1, 0]),
    pilot: f >= T.inJet,
  };
}

/* ------------------------------------------------------------ The driver */

/** The driver's run from the car door to the cockpit. */
const RUN: {f: number; x: number; y: number}[] = (() => {
  const car = pose(CAR, T.carStop);
  // The driver's door is on the car's left; the cockpit is 30 ahead of the jet's centre.
  const door = {x: car.x + Math.cos(car.heading - Math.PI / 2) * 16, y: car.y + Math.sin(car.heading - Math.PI / 2) * 16};
  const cockpit = {x: JET_PARK.x + Math.cos(JET_PARK.heading) * 30, y: JET_PARK.y + Math.sin(JET_PARK.heading) * 30};
  return [
    {f: T.outOfCar, ...door},
    {f: T.outOfCar + 12, x: (door.x + cockpit.x) / 2 + 6, y: Math.min(door.y, cockpit.y) - 8},
    {f: T.inJet, ...cockpit},
  ];
})();

export function driver(f: number): (Pt & {heading: number; stride: number}) | null {
  if (f < T.outOfCar || f >= T.inJet) return null;
  const fs = RUN.map((k) => k.f);
  const x = interpolate(f, fs, RUN.map((k) => k.x));
  const y = interpolate(f, fs, RUN.map((k) => k.y));
  const x2 = interpolate(f + 1, fs, RUN.map((k) => k.x));
  const y2 = interpolate(f + 1, fs, RUN.map((k) => k.y));
  return {x, y, heading: Math.atan2(y2 - y, x2 - x), stride: (f - T.outOfCar) / 7};
}

/* ------------------------------------------------------------- MP jeeps */

/** A jeep on a route, keyed by the frames at which it reaches points on it (nearest route samples). */
const jeep = (id: string, pts: RoutePt[], keys: {f: number; at: Pt | 'start' | 'end'; stop?: boolean}[], yaw?: (f: number) => number): Mover => {
  const r = route(pts);
  const m = keyed(keys.map((k) => ({f: k.f, d: k.at === 'start' ? 0 : k.at === 'end' ? r.len : r.nearest(k.at), stop: k.stop})));
  return {
    id,
    kind: 'jeep',
    from: 0,
    to: DURATION_FRAMES,
    route: r,
    dist: m.dist,
    speed: m.speed,
    yaw,
    lights: (f) => (f >= T.alarm + 6 ? 1 : 0),
  };
};

/** Where the first jeep waits behind the parked jet, and where the blast throws it. */
const MP1_WAIT = {x: 3330, y: -1020};
const MP1_BEHIND = {x: LINE_UP.x - 128, y: LINE_UP.y};
const MP1_BLOWN = {x: FUEL_TRUCK.x + 22, y: FUEL_TRUCK.y - 34};
const MP2_WAIT = {x: 3455, y: -1075};

export const JEEPS: Mover[] = [
  // Out of the MP post behind the car, waits behind the jet, follows it to the runway and is caught by the blast.
  jeep(
    'mp1',
    [
      {x: 2735, y: -505},
      {x: 2735, y: GATE.y + 30, r: 50},
      {x: 2990, y: GATE.y + 30, r: 170},
      {x: 3150, y: -740, r: 220},
      MP1_WAIT,
      {x: JET_PARK.x - 4, y: -1300, r: 120},
      {x: JET_PARK.x, y: -1500, r: 70},
      MP1_BEHIND,
      MP1_BLOWN,
    ],
    [
      {f: 0, at: 'start', stop: true},
      {f: T.alarm + 16, at: 'start', stop: true},
      {f: 700, at: {x: 3150, y: -740}},
      {f: 772, at: MP1_WAIT, stop: true},
      {f: T.taxi + 18, at: MP1_WAIT, stop: true},
      {f: T.burner - 4, at: MP1_BEHIND, stop: true},
      {f: T.burner + 4, at: MP1_BEHIND, stop: true},
      {f: T.burner + 34, at: 'end', stop: true},
      {f: 2000, at: 'end', stop: true},
    ],
    // Facing the jet while thrown backwards, then spinning.
    (f) => (f < T.burner + 4 ? 0 : Math.PI + interpolate(f, [T.burner + 4, T.burner + 34], [0, 3.9])),
  ),
  // Out of the hangar to the jet's right, then races it down the runway and falls behind.
  jeep(
    'mp2',
    [
      {x: 3575, y: -770},
      {x: 3540, y: -950, r: 120},
      MP2_WAIT,
      {x: 3470, y: -1290, r: 140},
      {x: 3620, y: -1442, r: 160},
      {x: 6000, y: -1442},
    ],
    [
      {f: 0, at: 'start', stop: true},
      {f: 660, at: 'start', stop: true},
      {f: 760, at: MP2_WAIT, stop: true},
      {f: 860, at: MP2_WAIT, stop: true},
      {f: 900, at: {x: 3620, y: -1442}},
      {f: 960, at: {x: 4250, y: -1442}},
      {f: 1010, at: {x: 4820, y: -1442}},
      {f: 1060, at: {x: 5100, y: -1442}, stop: true},
      {f: 2000, at: {x: 5100, y: -1442}, stop: true},
    ],
  ),
  // From the tower, it slews across the runway to block it; the jet clears it by a few metres.
  jeep(
    'mp3',
    [
      {x: 4135, y: -955},
      {x: 4160, y: -1250, r: 200},
      {x: 4600, y: -1460, r: 160},
      {x: 4700, y: -1490},
    ],
    [
      {f: 0, at: 'start', stop: true},
      {f: 820, at: 'start', stop: true},
      {f: 950, at: 'end', stop: true},
      {f: 2000, at: 'end', stop: true},
    ],
    (f) => interpolate(f, [925, 952], [0, 1.1]),
  ),
];

/** The blast: the afterburner catches the first jeep, which spins into the fuel truck. */
export const BLAST = {start: T.burner + 6, hit: T.burner + 34};

/* ------------------------------------------------------------- Events */

export type {Blast};
export const BLASTS: Blast[] = [{id: 'fuel', f: BLAST.hit, x: FUEL_TRUCK.x - 10, y: FUEL_TRUCK.y - 10, size: 1.6}];

/** All road movers, for drawing and checks. */
export const MOVERS: Mover[] = [...TRAFFIC, POLICE, ...JEEPS, CAR];
