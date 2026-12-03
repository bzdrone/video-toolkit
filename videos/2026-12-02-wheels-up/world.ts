// The map: a city grid in the west, scrubland, and Halberd Field air base in
// the east, with the coast along the south. World units: a car is about 46
// long (roughly 0.11 m per unit). y grows southwards; traffic drives on the
// right, so eastbound traffic keeps to the south half of a street.

import {mulberry32} from '../../lib/random';
import {CAR_COLORS, ROOF_COLORS, type Building, type Car, type Tree} from '../../lib/topdown/town';

export type Pt = {x: number; y: number};
export type Rect = {x0: number; y0: number; x1: number; y1: number};

export const ROAD_HALF = 50;
export const LANE = 25;
export const SIDEWALK = 14;

/** City street centrelines. */
export const STREET_X = [-3600, -3000, -2400, -1800, -1200, -600, 0, 600];
export const STREET_Y = [-1200, -600, 0, 600];
export const CITY: Rect = {x0: -3950, y0: -1500, x1: 900, y1: 900};
/** The road out of town to the base runs along y = -600. */
export const BASE_ROAD_Y = -600;

/** The coast: beach, then sea, south of this line. */
export const BEACH_Y = 1080;
export const SEA_Y = 1160;

/* -------------------------------------------------------------------- Base */

export const FENCE: Rect = {x0: 2600, y0: -2000, x1: 6400, y1: 700};
export const GATE = {x: 2600, y: BASE_ROAD_Y, gap: 140};
/** The barrier boom across the inbound lane: pivot on the booth island, swinging south. */
export const BOOM = {x: 2600, y: GATE.y + 12, len: 56};
export const APRON: Rect = {x0: 2950, y0: -1260, x1: 4000, y1: -760};
export const RUNWAY = {y: -1500, half: 75, x0: 3080, x1: 6200};
export const TAXIWAY = {x: 3340, half: 40};
export const HANGARS: Building[] = [
  {x: 3100, y: -735, w: 250, h: 230, height: 70, roof: 'gable', color: '#7f8a77', seed: 71},
  {x: 3450, y: -735, w: 250, h: 230, height: 70, roof: 'gable', color: '#7f8a77', seed: 72},
];
export const MP_POST: Building = {x: 2680, y: -470, w: 110, h: 70, height: 26, roof: 'flat', color: '#8a8f7a', seed: 73};
export const TOWER = {x: 4120, y: -1010, size: 54, height: 120};
export const BASE_BUILDINGS: Building[] = [
  ...HANGARS,
  MP_POST,
  {x: 3800, y: -700, w: 150, h: 90, height: 30, roof: 'flat', color: '#8f8a78', seed: 74},
  {x: 4050, y: -700, w: 120, h: 150, height: 30, roof: 'hip', color: '#7c6f5c', seed: 75},
  {x: 2850, y: -380, w: 200, h: 80, height: 24, roof: 'gable', color: '#6f7a62', seed: 76},
  {x: 2850, y: -260, w: 200, h: 80, height: 24, roof: 'gable', color: '#6f7a62', seed: 77},
  {x: 3120, y: -380, w: 200, h: 80, height: 24, roof: 'gable', color: '#6f7a62', seed: 78},
];
/** The parked jet, nose north, and where the fuel truck waits by the runway. */
export const JET_PARK = {x: TAXIWAY.x, y: -1180, heading: -Math.PI / 2};
export const FUEL_TRUCK = {x: 3130, y: -1395, heading: 0};

/** Red beacons that spin when the alarm sounds. */
export const BEACONS: Pt[] = [
  {x: 2578, y: GATE.y - 96},
  {x: 2578, y: GATE.y + 96},
  {x: 3360, y: -760},
  {x: 4160, y: -1040},
  {x: 2790, y: -480},
];

/* ------------------------------------------------------------------- Blocks */

export type Block = Rect & {kind: 'buildings' | 'park' | 'parking'; buildings: Building[]; trees: Tree[]; cars: Car[]};

const cuts = (lines: number[], lo: number, hi: number): [number, number][] => {
  const c = [lo, ...lines, hi];
  const out: [number, number][] = [];
  for (let k = 0; k < c.length - 1; k++) {
    const a = k === 0 ? c[k] : c[k] + ROAD_HALF;
    const b = k === c.length - 2 ? c[k + 1] : c[k + 1] - ROAD_HALF;
    out.push([a, b]);
  }
  return out;
};

/** Downtown (taller buildings) is the middle of the city. */
const downtown = (x: number, y: number) => x > -2000 && x < -400 && y > -1300 && y < 400;

function fillBuildings(b: Block, r: () => number): void {
  const pad = SIDEWALK + 6;
  const x0 = b.x0 + pad;
  const y0 = b.y0 + pad;
  const x1 = b.x1 - pad;
  const y1 = b.y1 - pad;
  const split = (lo: number, hi: number) => {
    const n = hi - lo > 320 ? 3 : hi - lo > 160 ? 2 : 1;
    const out: [number, number][] = [];
    let a = lo;
    for (let k = 0; k < n; k++) {
      const end = k === n - 1 ? hi : lo + ((hi - lo) * (k + 1)) / n + (r() - 0.5) * 40;
      out.push([a, end - (k === n - 1 ? 0 : 8)]);
      a = end + 8;
    }
    return out;
  };
  for (const [ax, bx] of split(x0, x1)) {
    for (const [ay, by] of split(y0, y1)) {
      const cx = (ax + bx) / 2;
      const cy = (ay + by) / 2;
      if (r() < 0.1) {
        b.trees.push({x: cx, y: cy, r: 22 + r() * 10, seed: Math.floor(r() * 1e6)});
        continue;
      }
      const inset = 3 + r() * 10;
      const w = bx - ax - inset * 2;
      const h = by - ay - inset * 2;
      if (w < 30 || h < 30) continue;
      const tall = downtown(cx, cy);
      const roll = r();
      b.buildings.push({
        x: ax + inset,
        y: ay + inset,
        w,
        h,
        height: tall ? 50 + r() * 70 : 16 + r() * 30,
        roof: tall ? (roll < 0.85 ? 'flat' : 'hip') : roll < 0.4 ? 'flat' : roll < 0.75 ? 'gable' : 'hip',
        color: ROOF_COLORS[Math.floor(r() * ROOF_COLORS.length)],
        seed: Math.floor(r() * 1e6),
      });
    }
  }
}

function fillPark(b: Block, r: () => number): void {
  const pad = SIDEWALK + 20;
  const count = 10 + Math.floor(r() * 8);
  for (let k = 0; k < count; k++) {
    b.trees.push({
      x: b.x0 + pad + r() * (b.x1 - b.x0 - pad * 2),
      y: b.y0 + pad + r() * (b.y1 - b.y0 - pad * 2),
      r: 16 + r() * 14,
      seed: Math.floor(r() * 1e6),
    });
  }
}

function fillParking(b: Block, r: () => number): void {
  const pad = SIDEWALK + 14;
  for (let row = b.y0 + pad + 26; row < b.y1 - pad - 20; row += 80) {
    for (let s = b.x0 + pad + 14; s < b.x1 - pad - 10; s += 28) {
      if (r() < 0.35) continue;
      b.cars.push({x: s, y: row, angle: Math.PI / 2, color: CAR_COLORS[Math.floor(r() * CAR_COLORS.length)]});
    }
  }
}

export const BLOCKS: Block[] = (() => {
  const r = mulberry32(90210);
  const out: Block[] = [];
  for (const [x0, x1] of cuts(STREET_X, CITY.x0, CITY.x1)) {
    for (const [y0, y1] of cuts(STREET_Y, CITY.y0, CITY.y1)) {
      const roll = r();
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      const kind: Block['kind'] = downtown(cx, cy) ? (roll < 0.85 ? 'buildings' : 'parking') : roll < 0.62 ? 'buildings' : roll < 0.82 ? 'park' : 'parking';
      const b: Block = {x0, y0, x1, y1, kind, buildings: [], trees: [], cars: []};
      if (kind === 'buildings') fillBuildings(b, r);
      if (kind === 'park') fillPark(b, r);
      if (kind === 'parking') fillParking(b, r);
      out.push(b);
    }
  }
  return out;
})();

/* ---------------------------------------------------------------- Outskirts */

/** Fields east and north of the base, seen from the air. */
export type Field = Rect & {tone: number; rows: 'h' | 'v'};
export const FIELDS: Field[] = (() => {
  const r = mulberry32(31337);
  const out: Field[] = [];
  const add = (x0: number, y0: number, x1: number, y1: number, size: number) => {
    for (let x = x0; x < x1; x += size) {
      for (let y = y0; y < y1; y += size) {
        if (r() < 0.25) continue;
        const w = size * (0.75 + r() * 0.2);
        const h = size * (0.75 + r() * 0.2);
        out.push({x0: x + 20, y0: y + 20, x1: x + 20 + w, y1: y + 20 + h, tone: Math.floor(r() * 4), rows: r() < 0.5 ? 'h' : 'v'});
      }
    }
  };
  add(6600, -3600, 10600, 1000, 520);
  add(-1200, -3800, 6400, -2300, 560);
  add(-7000, -3800, -1200, -1800, 560);
  return out;
})();

/** Scrub bushes and lone trees outside the city, avoiding roads, the base's paving and the fields. */
export const SCRUB: Tree[] = (() => {
  const r = mulberry32(2024);
  const out: Tree[] = [];
  const blocked = (x: number, y: number) =>
    (x > CITY.x0 - 20 && x < CITY.x1 + 20 && y > CITY.y0 - 20 && y < CITY.y1 + 20) ||
    Math.abs(y - BASE_ROAD_Y) < ROAD_HALF + 30 ||
    (x > APRON.x0 - 40 && x < APRON.x1 + 40 && y > APRON.y0 - 40 && y < -480) ||
    (x > RUNWAY.x0 - 120 && x < RUNWAY.x1 + 120 && Math.abs(y - RUNWAY.y) < RUNWAY.half + 140) ||
    (Math.abs(x - TAXIWAY.x) < TAXIWAY.half + 30 && y > RUNWAY.y && y < APRON.y0) ||
    (x > 2760 && x < 3360 && y > -420 && y < -160) ||
    (x > 3700 && x < 4220 && y > -1100 && y < -520) ||
    y > BEACH_Y - 30 ||
    FIELDS.some((f) => x > f.x0 - 10 && x < f.x1 + 10 && y > f.y0 - 10 && y < f.y1 + 10);
  for (let k = 0; k < 2600; k++) {
    const x = -7000 + r() * 17600;
    const y = -3800 + r() * 4900;
    if (blocked(x, y)) continue;
    // Thinner inside the base, where the grass is mown.
    const inBase = x > FENCE.x0 && x < FENCE.x1 && y > FENCE.y0 && y < FENCE.y1;
    if (inBase && r() < 0.75) continue;
    out.push({x, y, r: 10 + r() * 16, seed: Math.floor(r() * 1e6)});
  }
  return out;
})();

/** Clouds, drawn on a layer between the ground and the jet once it is airborne. */
export type Cloud = {x: number; y: number; r: number; seed: number};
export const CLOUDS: Cloud[] = (() => {
  const r = mulberry32(777);
  const out: Cloud[] = [];
  for (let k = 0; k < 70; k++) {
    out.push({x: -6000 + r() * 15000, y: -3500 + r() * 4600, r: 140 + r() * 220, seed: Math.floor(r() * 1e6)});
  }
  return out;
})();
