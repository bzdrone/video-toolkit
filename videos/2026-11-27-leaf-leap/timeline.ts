// The script: every moment, the kid's route, the chicken's patrol, the leaves,
// the score and the camera, as pure functions of the frame. World units are
// pixels at zoom 1, with x to the right and y up from the ground.
//
// Check it with `npx tsx videos/2026-11-27-leaf-leap/summary.ts`.

import {ease, interpolate} from '../../lib/anim';

export const FPS = 30;
/** 120 BPM: a beat is 15 frames and a bar is 60. */
export const BEAT = 15;
export const BAR = 60;
export const DURATION_FRAMES = 48 * FPS;

/** Moments, in frames. */
export const T = {
  titleWipe: 120, // the wipe from the title into the game is centred here
  hudIn: 150,
  panEnd: 250,
  captionIn: 250,
  captionOut: 370,
  start: 255, // the kid sets off
  coopGrab: 370,
  coopTop: 392,
  hop: 468, // over the chicken
  garageGrab: 612,
  garageTop: 636,
  edge: 800, // the kid stops at the garage's far edge and looks down
  runUp: 940,
  takeoff: 990,
  land: 1110,
  bonus: 1125, // the pile bonus starts counting
  cheer: 1150,
  endWipe: 1260,
  nextLights: 1320,
};

/* ----------------------------------------------------------------- The yard */

/** Ground-plan of the yard, in world units. */
export const YARD = {
  coop: {x0: 900, x1: 1300, wall: 200, roof: 230, eave: 20},
  garage: {x0: 1400, x1: 2300, wall: 390, roof: 420, eave: 15},
  vent: {x0: 1780, x1: 1830, top: 465},
  fence: {x0: 2400, x1: 2520, top: 300},
  pile: {x: 2840, half: 175, top: 110},
};

/** The highest a running jump from the ground reaches (the kid's feet), as drawn in the HUD route and checked in the summary. */
export const GROUND_JUMP = 150;

/* ------------------------------------------------------------- The kid's route */

export type Pose = 'idle' | 'run' | 'jump' | 'hang' | 'mantle' | 'look' | 'crouch' | 'leap' | 'sink' | 'cheer';

type Seg = {
  f0: number;
  f1: number;
  pose: Pose;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** For jumps: the top of the arc. */
  apex?: number;
  facing?: 1 | -1;
};

const {coop, garage, pile} = YARD;
/** Kid's reach with arms up, from the feet: a hanging kid's feet are this far below the ledge. */
export const REACH = 128;
const PILE_SINK = 30;

// The route, segment by segment. Runs are linear (the legs follow the distance),
// jumps are parabolas through a chosen apex.
const ROUTE: Seg[] = [
  {f0: 0, f1: T.start, pose: 'idle', x0: 150, x1: 150, y0: 0, y1: 0},
  {f0: T.start, f1: 350, pose: 'run', x0: 150, x1: 760, y0: 0, y1: 0},
  // Up onto the chicken coop: jump, catch the eave, pull up.
  {f0: 350, f1: T.coopGrab, pose: 'jump', x0: 760, x1: coop.x0 - coop.eave - 12, y0: 0, y1: coop.roof - REACH, apex: coop.roof - REACH + 40},
  {f0: T.coopGrab, f1: T.coopTop, pose: 'mantle', x0: coop.x0 - coop.eave - 12, x1: coop.x0 + 10, y0: coop.roof - REACH, y1: coop.roof},
  {f0: T.coopTop, f1: 412, pose: 'run', x0: coop.x0 + 10, x1: 1000, y0: coop.roof, y1: coop.roof},
  // Wait for the chicken, then hop over it.
  {f0: 412, f1: T.hop, pose: 'crouch', x0: 1000, x1: 1000, y0: coop.roof, y1: coop.roof},
  {f0: T.hop, f1: 500, pose: 'jump', x0: 1000, x1: 1170, y0: coop.roof, y1: coop.roof, apex: coop.roof + 125},
  {f0: 500, f1: 548, pose: 'run', x0: 1170, x1: 1265, y0: coop.roof, y1: coop.roof},
  {f0: 548, f1: 590, pose: 'look', x0: 1265, x1: 1265, y0: coop.roof, y1: coop.roof},
  // Across the gap and up onto the garage.
  {f0: 590, f1: T.garageGrab, pose: 'jump', x0: 1265, x1: garage.x0 - garage.eave - 13, y0: coop.roof, y1: garage.roof - REACH, apex: garage.roof - REACH + 35},
  {f0: T.garageGrab, f1: T.garageTop, pose: 'mantle', x0: garage.x0 - garage.eave - 13, x1: garage.x0 + 25, y0: garage.roof - REACH, y1: garage.roof},
  {f0: T.garageTop, f1: 700, pose: 'run', x0: garage.x0 + 25, x1: 1720, y0: garage.roof, y1: garage.roof},
  {f0: 700, f1: 728, pose: 'jump', x0: 1720, x1: 1880, y0: garage.roof, y1: garage.roof, apex: garage.roof + 140},
  {f0: 728, f1: T.edge, pose: 'run', x0: 1880, x1: 2255, y0: garage.roof, y1: garage.roof},
  // The edge: look down at the fence and the pile, back up for a run-up, go.
  {f0: T.edge, f1: 880, pose: 'look', x0: 2255, x1: 2255, y0: garage.roof, y1: garage.roof},
  {f0: 880, f1: 925, pose: 'run', x0: 2255, x1: 2060, y0: garage.roof, y1: garage.roof, facing: -1},
  {f0: 925, f1: T.runUp, pose: 'crouch', x0: 2060, x1: 2060, y0: garage.roof, y1: garage.roof},
  {f0: T.runUp, f1: T.takeoff, pose: 'run', x0: 2060, x1: 2295, y0: garage.roof, y1: garage.roof},
  {f0: T.takeoff, f1: T.land, pose: 'leap', x0: 2295, x1: pile.x, y0: garage.roof, y1: pile.top - PILE_SINK, apex: 610},
  // Into the pile, then out of it.
  {f0: T.land, f1: T.cheer, pose: 'sink', x0: pile.x, x1: pile.x, y0: pile.top - PILE_SINK, y1: pile.top - PILE_SINK},
  {f0: T.cheer, f1: DURATION_FRAMES + 1, pose: 'cheer', x0: pile.x, x1: pile.x, y0: pile.top - PILE_SINK, y1: pile.top - PILE_SINK},
];

/** Height of a parabola from y0 to y1 through `apex`, at progress u in [0, 1]. */
export function arc(u: number, y0: number, y1: number, apex: number): number {
  const p = Math.sqrt(Math.max(0, apex - y0));
  const q = Math.sqrt(Math.max(0, apex - y1));
  const k = (p + q) ** 2;
  const peak = p + q === 0 ? 0.5 : p / (p + q);
  return apex - k * (u - peak) ** 2;
}

export type KidState = {
  x: number;
  y: number;
  pose: Pose;
  /** Progress through the current segment, 0..1. */
  u: number;
  /** Frames since the segment started. */
  age: number;
  facing: 1 | -1;
  /** Run cycle phase, in radians, from distance travelled. */
  phase: number;
  /** Vertical speed in units per frame (for jump poses). */
  vy: number;
  /** A jump that ends catching a ledge. */
  ledge: boolean;
};

const segAt = (f: number) => ROUTE.find((s) => f < s.f1) ?? ROUTE[ROUTE.length - 1];

/** The kid at frame `f`. */
export function kid(f: number): KidState {
  const s = segAt(f);
  const u = Math.max(0, Math.min(1, (f - s.f0) / (s.f1 - s.f0)));
  const x = s.x0 + (s.x1 - s.x0) * u;
  let y = s.y0 + (s.y1 - s.y0) * u;
  let vy = 0;
  if (s.apex !== undefined) {
    y = arc(u, s.y0, s.y1, s.apex);
    vy = (arc(Math.min(1, u + 0.01), s.y0, s.y1, s.apex) - y) / (0.01 * (s.f1 - s.f0));
  }
  if (s.pose === 'mantle') y = s.y0 + (s.y1 - s.y0) * ease.inOutCubic(u);
  if (s.pose === 'cheer') {
    // Pop up out of the pile, then two little hops.
    const t = f - s.f0;
    const pop = interpolate(t, [0, 10, 18], [0, 58, 40], ease.outCubic);
    const hops = t > 30 && t < 90 ? Math.abs(Math.sin(((t - 30) / 30) * Math.PI)) * 30 : 0;
    y += pop + hops;
  }
  const facing = s.facing ?? 1;
  // About 2.3 strides per 100 units of running.
  const phase = (Math.abs(x) / 100) * 2.3 * Math.PI;
  return {x, y, pose: s.pose, u, age: f - s.f0, facing, phase, vy, ledge: s.pose === 'jump' && s.y1 > s.y0 + 40};
}

/* -------------------------------------------------------------- The chicken */

/** The chicken patrols the coop roof between these x positions. */
export const PATROL = {x0: 1015, x1: 1180, period: 150, offset: 365.8};

export type ChickenState = {x: number; y: number; facing: 1 | -1; step: number; startle: number};

export function chicken(f: number): ChickenState {
  const u = ((f - PATROL.offset) / PATROL.period) % 1;
  const w = u < 0 ? u + 1 : u;
  const tri = w < 0.5 ? w * 2 : 2 - w * 2;
  const x = PATROL.x0 + (PATROL.x1 - PATROL.x0) * tri;
  const facing = w < 0.5 ? 1 : -1;
  // Startled for a moment as the kid sails over.
  const startle = interpolate(f, [T.hop + 12, T.hop + 18, T.hop + 40], [0, 1, 0]);
  return {x, y: coop.roof, facing, step: f * 0.45, startle};
}

/** The chickens pecking in the run beside the coop (background). */
export const HENS = [
  {x: 640, seed: 1, facing: 1 as const},
  {x: 790, seed: 2, facing: -1 as const},
];

/* --------------------------------------------------------------- The leaves */

/** Leaf pickups: each is collected at a frame, where the kid is then. */
export const LEAF_FRAMES = [484, 525, 714, 755, 785, 1022];
/** Height of a leaf above the kid's feet when it's collected (about chest height). */
const LEAF_LIFT = 62;
export const LEAVES = LEAF_FRAMES.map((f, i) => {
  const k = kid(f);
  return {i, f, x: k.x, y: k.y + LEAF_LIFT};
});
export const LEAF_POINTS = 10;
export const PILE_BONUS = 50;

export const leavesCollected = (f: number) => LEAF_FRAMES.filter((lf) => Math.round(f) >= lf).length;

/** The score shown at frame `f` (sampled at a whole frame so it never ghosts). */
export function score(f: number): number {
  const rf = Math.round(f);
  const bonus = Math.round(interpolate(rf, [T.bonus, T.bonus + 25], [0, PILE_BONUS]) / 5) * 5;
  return leavesCollected(rf) * LEAF_POINTS + bonus;
}

/** Route progress for the HUD strip: 0 start, 1 coop, 2 garage, 3 pile. */
export function progress(f: number): number {
  return interpolate(f, [T.start, T.coopTop, T.garageTop, T.edge, T.takeoff, T.land], [0, 1, 2, 2.35, 2.45, 3]);
}

/* --------------------------------------------------------------- The camera */

export type Camera = {x: number; y: number; zoom: number};

const BASE_ZOOM = 1.3;
/** World x bounds the camera keeps inside the frame. */
export const WORLD = {x0: -500, x1: 3700};

/** The camera following the kid: averaged over the last 24 frames, leading in the running direction. */
function track(f: number): Camera {
  let x = 0;
  let y = 0;
  const n = 9;
  for (let i = 0; i < n; i++) {
    const k = kid(f - i * 3);
    x += k.x + 190 * k.facing;
    y += k.y;
  }
  return {x: x / n, y: 290 + 0.42 * (y / n), zoom: BASE_ZOOM};
}

const lerpCam = (a: Camera, b: Camera, w: number): Camera => ({
  x: a.x + (b.x - a.x) * w,
  y: a.y + (b.y - a.y) * w,
  zoom: a.zoom + (b.zoom - a.zoom) * w,
});

/** The opening shot: the pile and the blocked fence, before panning back to the kid. */
const OPENING: Camera = {x: 2700, y: 420, zoom: 1.0};
/** The reveal at the garage's edge: roof edge, fence and pile in one frame. */
const REVEAL: Camera = {x: 2560, y: 445, zoom: 0.95};
/** The landing: the pile, closer. */
const LANDING: Camera = {x: 2800, y: 330, zoom: 1.15};

export function camera(f: number, width = 1920): Camera {
  let c = track(f);
  c = lerpCam(c, OPENING, interpolate(f, [160, T.panEnd], [1, 0], ease.inOutCubic));
  c = lerpCam(c, REVEAL, interpolate(f, [T.edge, T.edge + 50, T.takeoff + 60, T.land + 30], [0, 1, 1, 0], ease.inOutCubic));
  c = lerpCam(c, LANDING, interpolate(f, [T.takeoff + 60, T.land + 30], [0, 1], ease.inOutCubic));
  // Keep the yard's edges in frame.
  const half = width / 2 / c.zoom;
  c.x = Math.max(WORLD.x0 + half, Math.min(WORLD.x1 - half, c.x));
  return c;
}

/** World point to screen pixels. */
export function toScreen(c: Camera, x: number, y: number, width = 1920, height = 1080) {
  return {x: width / 2 + (x - c.x) * c.zoom, y: height / 2 - (y - c.y) * c.zoom};
}
