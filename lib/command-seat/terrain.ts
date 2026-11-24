// The lunar plain's layout, shared by Command Seat's 2D art and its 3D
// version: seeded craters and rocks per cell, the places kept clear, and the
// big tonal patches (maria). Positions are in world units.

import {hash, range} from '../random';
import {CRATER, RIDGE, type Vec} from './timeline';

/** How far the ridge runs on past the action at both ends. */
export const RIDGE_EXTEND = 2400;

/** Places where no random crater should land: the base, the landing zone and the ore crater. */
export const CLEAR: {x: number; y: number; r: number}[] = [
  {x: -500, y: 300, r: 420},
  {x: 0, y: 0, r: 260},
  {x: 250, y: 210, r: 160},
  {x: CRATER.x, y: CRATER.y, r: CRATER.r + 200},
];

export const CELL = 420;

export type Crater = {x: number; y: number; r: number; seed: number};
export type Rock = {x: number; y: number; r: number; seed: number};

export function cellFeatures(i: number, j: number): {craters: Crater[]; rocks: Rock[]} {
  const craters: Crater[] = [];
  const rocks: Rock[] = [];
  if (hash(i, j, 1) < 0.55) {
    const r = 30 + hash(i, j, 2) ** 2 * 150;
    const x = (i + range(0.2, 0.8, i, j, 3)) * CELL;
    const y = (j + range(0.2, 0.8, i, j, 4)) * CELL;
    if (!CLEAR.some((c) => Math.hypot(c.x - x, c.y - y) < c.r + r) && !nearRidge({x, y}, r + 60)) {
      craters.push({x, y, r, seed: i * 31 + j * 7});
    }
  }
  const n = Math.floor(hash(i, j, 5) * 4);
  for (let k = 0; k < n; k++) {
    const x = (i + hash(i, j, 10 + k)) * CELL;
    const y = (j + hash(i, j, 20 + k)) * CELL;
    if (!CLEAR.some((c) => Math.hypot(c.x - x, c.y - y) < c.r * 0.7)) {
      rocks.push({x, y, r: 6 + hash(i, j, 30 + k) * 14, seed: i * 13 + j * 17 + k});
    }
  }
  return {craters, rocks};
}

export function nearRidge(p: Vec, margin: number): boolean {
  const {a, b} = RIDGE;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy);
  return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y) < RIDGE.width / 2 + margin;
}

/** Big, soft tonal patches (lunar maria) under everything. */
export const PATCHES = Array.from({length: 14}, (_, k) => ({
  x: range(-1800, 4200, k, 41),
  y: range(-2800, 1600, k, 42),
  rx: range(300, 800, k, 43),
  ry: range(200, 600, k, 44),
  a: range(0, 180, k, 45),
}));


/** The amber crystals in the ore crater: position, size and seed (`k`). */
export const ORE_CRYSTALS = Array.from({length: 11}, (_, k) => {
  const {x, y, r} = CRATER;
  const a = hash(k, 91) * Math.PI * 2;
  const d = Math.sqrt(hash(k, 92)) * r * 0.62;
  return {x: x + r * 0.12 + Math.cos(a) * d, y: y + r * 0.12 + Math.sin(a) * d, s: 14 + hash(k, 93) * 18, k};
});

/** How many crystals are left when `mined` (0..1) of the ore is gone; the rest have been dug out from the end of the list. */
export const crystalsLeft = (mined: number) => Math.round(ORE_CRYSTALS.length * (1 - mined * 0.55));
