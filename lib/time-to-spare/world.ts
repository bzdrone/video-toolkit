// What stands beside each stage, as data: ground patches and fields, houses,
// trees and pines, rocks and stones, spectators, snowbanks, marker poles, the
// clear ice, the checkpoint and the frozen lake's stretch of road. The 2D
// video draws it from above (its art/World.tsx) and the 3D video builds it in
// Blender, so both show the same scenery.
//
// Everything is placed with seeded random draws. The order of the draws is
// part of the layout: change a loop and everything after it moves.

import {mulberry32} from '../random';
import {ROOF_COLORS, type Building} from '../topdown/town';
import {C} from './palette';
import {GRAVEL, ICE, LAKE, TARMAC, beside, type Stage} from './stages';
import {CHECKPOINT_D, TRUCK} from './timeline';

/* ------------------------------------------------------------- Helpers */

/** How far a point is from a stage's centre line. */
export function offRoad(s: Stage, x: number, y: number): number {
  const p = s.route.at(s.route.nearest({x, y}));
  return Math.hypot(p.x - x, p.y - y);
}

/** The area around a stage's road, as a rectangle. */
export function bounds(s: Stage, pad: number) {
  const xs = s.points.map((p) => p.x);
  const ys = s.points.map((p) => p.y);
  return {x0: Math.min(...xs) - pad, y0: Math.min(...ys) - pad, x1: Math.max(...xs) + pad, y1: Math.max(...ys) + pad};
}

/** Whether a point is on the frozen lake (`grow` widens or, negative, shrinks it). */
export const inLake = (x: number, y: number, grow = 0) => {
  const dx = x - LAKE.x;
  const dy = y - LAKE.y;
  const c = Math.cos(-LAKE.angle);
  const sn = Math.sin(-LAKE.angle);
  const u = dx * c - dy * sn;
  const v = dx * sn + dy * c;
  return (u / (LAKE.rx + grow)) ** 2 + (v / (LAKE.ry + grow)) ** 2 < 1;
};

export type Patch = {x: number; y: number; rx: number; ry: number; fill: string};
export type Field = {x: number; y: number; w: number; h: number; fill: string};
export type Tree = {x: number; y: number; r: number; seed: number};
export type Stone = {x: number; y: number; r: number; fill: string};
export type RockSpot = {x: number; y: number; r: number; seed: number};
export type Spectator = {x: number; y: number; face: number; shirt: string; hair: string};
/** Spectators behind tape on one side of the road, from `d0` to `d1`; the tape runs `tape` from the centre line. */
export type Crowd = {d0: number; d1: number; side: 1 | -1; tape: number; people: Spectator[]};
export type IcePatch = {x: number; y: number; rx: number; ry: number; heading: number};
export type Lump = {x: number; y: number; r: number; fill: string; highlight: boolean};
export type Pole = {x: number; y: number};

const SHIRTS = ['#d8452f', '#2f6fd1', '#f2c230', '#3d9a55', '#f4f1e8', '#7a4fb5', '#e07a2f'];

/** A row of spectators behind tape on one side of the road, facing it. */
function crowd(s: Stage, d0: number, d1: number, side: 1 | -1, seed: number): Crowd {
  const r = mulberry32(seed);
  const tape = s.half + 26;
  const people: Spectator[] = [];
  for (let d = d0; d < d1; d += 9 + r() * 6) {
    const rows = 1 + Math.floor(r() * 2);
    for (let row = 0; row < rows; row++) {
      const p = beside(s, d, side * (tape + 10 + row * 11 + r() * 4));
      const face = p.heading - (side * Math.PI) / 2;
      const shirt = SHIRTS[Math.floor(r() * SHIRTS.length)];
      const hair = r() < 0.3 ? '#c9a46a' : '#3a2a1e';
      people.push({x: p.x, y: p.y, face, shirt, hair});
    }
  }
  return {d0, d1, side, tape, people};
}

/* ------------------------------------------------------------- Stage 1: tarmac */

function tarmac() {
  const s = TARMAC;
  const b = bounds(s, 1600);
  const r = mulberry32(101);
  const patches: Patch[] = [];
  for (let k = 0; k < 260; k++) {
    const x = b.x0 + r() * (b.x1 - b.x0);
    const y = b.y0 + r() * (b.y1 - b.y0);
    const rx = 50 + r() * 140;
    const ry = rx * (0.5 + r() * 0.4);
    patches.push({x, y, rx, ry, fill: r() < 0.5 ? C.grassDark : C.lawn});
  }
  // Field strips beyond the village.
  const fields: Field[] = [];
  for (let k = 0; k < 14; k++) {
    const x = b.x0 + 200 + r() * (b.x1 - b.x0 - 600);
    const y = b.y0 + 200 + r() * (b.y1 - b.y0 - 600);
    const w = 260 + r() * 260;
    const h = 180 + r() * 220;
    if (offRoad(s, x + w / 2, y + h / 2) < Math.max(w, h) / 2 + 220) continue;
    fields.push({x, y, w, h, fill: ['#9aa55a', '#b4a764', '#7f9a4c'][k % 3]});
  }
  // Kerbs on the inside of both bends: where, and which side.
  const kerbs = [
    {d: s.route.nearest({x: -600, y: 0}), side: -1 as const},
    {d: s.route.nearest({x: 0, y: 450}), side: 1 as const},
  ];
  // The village: houses and gardens along both sides, set back from the road.
  const len = s.route.len;
  const houses: Building[] = [];
  for (let d = 200; d < len - 100; d += 70 + r() * 90) {
    for (const side of [1, -1]) {
      if (r() < 0.25) continue;
      const off = s.half + 70 + r() * 120;
      const p = beside(s, d, side * off);
      const w = 60 + r() * 50;
      const h = 50 + r() * 40;
      const bd: Building = {x: p.x - w / 2, y: p.y - h / 2, w, h, height: 18 + r() * 14, roof: r() < 0.5 ? 'gable' : 'hip', color: ROOF_COLORS[Math.floor(r() * ROOF_COLORS.length)], seed: Math.floor(r() * 9999)};
      if (offRoad(s, p.x, p.y) < s.half + Math.max(w, h) / 2 + 26) continue;
      houses.push(bd);
    }
  }
  const trees: Tree[] = [];
  for (let k = 0; k < 520; k++) {
    const x = b.x0 + r() * (b.x1 - b.x0);
    const y = b.y0 + r() * (b.y1 - b.y0);
    const t = {x, y, r: 16 + r() * 16, seed: Math.floor(r() * 9999)};
    if (offRoad(s, x, y) < s.half + t.r + 40) continue;
    trees.push(t);
  }
  const crowds = [crowd(s, s.finishD - 300, s.finishD - 30, 1, 7), crowd(s, s.finishD - 220, s.finishD - 30, -1, 8)];
  return {bounds: b, patches, fields, kerbs, houses, trees, crowds, finishColor: C.blue};
}

/* ------------------------------------------------------------- Stage 2: gravel */

function gravel() {
  const s = GRAVEL;
  const b = bounds(s, 1600);
  const r = mulberry32(202);
  const patches: Patch[] = [];
  for (let k = 0; k < 300; k++) {
    const x = b.x0 + r() * (b.x1 - b.x0);
    const y = b.y0 + r() * (b.y1 - b.y0);
    const rx = 40 + r() * 140;
    const ry = rx * (0.5 + r() * 0.4);
    patches.push({x, y, rx, ry, fill: r() < 0.6 ? C.forestDark : C.forestLight});
  }
  const len = s.route.len;
  // Loose stones on the road and its edges.
  const stones: Stone[] = [];
  for (let d = 0; d < len; d += 4) {
    if (r() < 0.55) continue;
    const p = beside(s, d, (r() - 0.5) * (s.half * 2 + 14));
    const rad = 1 + r() * 2.2;
    stones.push({x: p.x, y: p.y, r: rad, fill: r() < 0.5 ? C.stone : C.gravelDark});
  }
  // Woods: pines crowding the road, boulders between them.
  const pines: Tree[] = [];
  for (let k = 0; k < 2200; k++) {
    const x = b.x0 + r() * (b.x1 - b.x0);
    const y = b.y0 + r() * (b.y1 - b.y0);
    const t = {x, y, r: 18 + r() * 16, seed: Math.floor(r() * 9999)};
    if (offRoad(s, x, y) < s.half + t.r + 30) continue;
    pines.push(t);
  }
  const rocks: RockSpot[] = [];
  for (let k = 0; k < 160; k++) {
    const x = b.x0 + r() * (b.x1 - b.x0);
    const y = b.y0 + r() * (b.y1 - b.y0);
    if (offRoad(s, x, y) < s.half + 30) continue;
    rocks.push({x, y, r: 8 + r() * 12, seed: k + 300});
  }
  const bend = s.route.nearest({x: 100, y: 5400});
  const crowds = [crowd(s, bend - 200, bend + 60, 1, 17), crowd(s, s.finishD - 200, s.finishD - 30, -1, 18)];
  return {bounds: b, patches, stones, pines, rocks, crowds, finishColor: '#d8452f'};
}

/* ------------------------------------------------------------- Stage 3: ice */

function ice() {
  const s = ICE;
  const b = bounds(s, 1700);
  const r = mulberry32(303);
  const patches: Patch[] = [];
  for (let k = 0; k < 340; k++) {
    const x = b.x0 + r() * (b.x1 - b.x0);
    const y = b.y0 + r() * (b.y1 - b.y0);
    const rx = 60 + r() * 180;
    patches.push({x, y, rx, ry: rx * (0.4 + r() * 0.4), fill: C.snowShade});
  }
  // Where the road runs on the lake (no banks there, just cleared ice).
  const len = s.route.len;
  let lake0 = len;
  let lake1 = len;
  for (let d = 0; d < len; d += 4) {
    const p = s.route.at(d);
    if (inLake(p.x, p.y, -30)) {
      lake0 = Math.min(lake0, d);
      lake1 = d;
    }
  }
  // Patches of clear ice on the road.
  const icePatches: IcePatch[] = [];
  for (let d = 0; d < len; d += 60 + r() * 80) {
    if (d > lake0 && d < lake1) continue;
    const p = beside(s, d, (r() - 0.5) * s.half);
    const rx = 18 + r() * 26;
    icePatches.push({x: p.x, y: p.y, rx, ry: 7 + r() * 8, heading: p.heading});
  }
  // Snowbanks either side: lumps of ploughed snow.
  const lumps: Lump[] = [];
  for (let d = 0; d < len; d += 9) {
    if (d > lake0 - 10 && d < lake1 + 10) continue;
    for (const side of [1, -1]) {
      const rad = 11 + r() * 8;
      const p = beside(s, d, side * (s.half + 8 + r() * 6));
      const fill = r() < 0.5 ? '#f7fafc' : '#eef4f8';
      lumps.push({x: p.x, y: p.y, r: rad, fill, highlight: r() < 0.4});
    }
  }
  // Marker poles, red and white, along both edges.
  const poles: Pole[] = [];
  for (let d = 0; d < len; d += 130) {
    for (const side of [1, -1]) {
      const p = beside(s, d + (side > 0 ? 0 : 65), side * (s.half + 14));
      poles.push({x: p.x, y: p.y});
    }
  }
  // Snowy pines and rocks on the slopes; none on the lake.
  const pines: Tree[] = [];
  for (let k = 0; k < 2000; k++) {
    const x = b.x0 + r() * (b.x1 - b.x0);
    const y = b.y0 + r() * (b.y1 - b.y0);
    const t = {x, y, r: 16 + r() * 16, seed: Math.floor(r() * 9999)};
    if (offRoad(s, x, y) < s.half + t.r + 46 || inLake(x, y, 60) || r() < 0.35) continue;
    pines.push(t);
  }
  const rocks: RockSpot[] = [];
  for (let k = 0; k < 120; k++) {
    const x = b.x0 + r() * (b.x1 - b.x0);
    const y = b.y0 + r() * (b.y1 - b.y0);
    if (offRoad(s, x, y) < s.half + 50 || inLake(x, y, 40)) continue;
    rocks.push({x, y, r: 9 + r() * 14, seed: k + 700});
  }
  // The checkpoint: a marshal's hut, a flag board, and a warning triangle before the truck.
  const cp = beside(s, CHECKPOINT_D, -(s.half + 70));
  const hut: Building = {x: cp.x - 22, y: cp.y - 16, w: 44, h: 32, height: 20, roof: 'flat', color: '#c7c2b2', seed: 31};
  const board = beside(s, CHECKPOINT_D, -(s.half + 24));
  const triangle = beside(s, TRUCK.d - 160, s.half + 4);
  // The truck's slide into the bank: a curve from the road to where it stopped.
  const t0 = beside(s, TRUCK.d - 140, 8);
  const truckSlide = {x0: t0.x, y0: t0.y, cx: (t0.x + TRUCK.x) / 2 + 10, cy: (t0.y + TRUCK.y) / 2 - 10, x1: TRUCK.x, y1: TRUCK.y};
  const crowds = [crowd(s, s.finishD - 220, s.finishD - 30, 1, 27)];
  return {bounds: b, patches, lake0, lake1, icePatches, lumps, poles, pines, rocks, hut, board, triangle, truckSlide, crowds, finishColor: '#1f9a8a'};
}

export const TARMAC_SCENERY = tarmac();
export const GRAVEL_SCENERY = gravel();
export const ICE_SCENERY = ice();
