// Level 5 — Main Street USA (Classic Americana Small Town).
// Wide north-south Main Street (x = 500) with double-yellow centerlines and
// diagonal street parking loops around a central green Courthouse Town Square.
// Surrounding blocks hold iconic top-down Americana landmarks: a baseball
// diamond, suburban backyards with turquoise pools, red-brick Main Street
// storefronts with striped awnings, a retro diner, schoolhouse + yellow buses,
// and a municipal water tower & firehouse.

import {mulberry32} from '../../../lib/random';
import {createRoadNetworkBuilder, type RoadNetwork} from '../../../lib/town-sweep/network';
import type {Building, Car, Tree} from '../../../lib/topdown/town';

export const USA_WORLD = 1000;
export const USA_ROADS = [100, 300, 500, 700, 900] as const;
export const USA_ROAD_HALF = 26;
export const MAIN_ST_HALF = 34; // wider central Main Street (x = 500)
export const USA_CENTER = {x: 500, y: 500};
/** Central Courthouse Town Square road loop half-size (square loop, not roundabout). */
export const SQUARE_LOOP = 68;
export const SQUARE_LAWN = 42;

const OFF = 70;

export const MAIN_STREET_NETWORK: RoadNetwork = (() => {
  const b = createRoadNetworkBuilder();
  const grid: number[][] = USA_ROADS.map((x, i) =>
    USA_ROADS.map((y, j) => (i === 2 && j === 2 ? -1 : b.addNode(x, y))),
  );
  const at = (i: number, j: number) => {
    if (i === 2 && j === 2) throw new Error('courthouse square');
    return grid[i][j];
  };

  // Rectangular loop around the central Courthouse Town Square.
  const sq = {
    nw: b.addNode(USA_CENTER.x - SQUARE_LOOP, USA_CENTER.y - SQUARE_LOOP),
    ne: b.addNode(USA_CENTER.x + SQUARE_LOOP, USA_CENTER.y - SQUARE_LOOP),
    se: b.addNode(USA_CENTER.x + SQUARE_LOOP, USA_CENTER.y + SQUARE_LOOP),
    sw: b.addNode(USA_CENTER.x - SQUARE_LOOP, USA_CENTER.y + SQUARE_LOOP),
    n: b.addNode(USA_CENTER.x, USA_CENTER.y - SQUARE_LOOP),
    e: b.addNode(USA_CENTER.x + SQUARE_LOOP, USA_CENTER.y),
    s: b.addNode(USA_CENTER.x, USA_CENTER.y + SQUARE_LOOP),
    w: b.addNode(USA_CENTER.x - SQUARE_LOOP, USA_CENTER.y),
  };

  // Horizontal streets.
  for (let j = 0; j < 5; j++) {
    for (let i = 0; i < 4; i++) {
      if (j === 2 && i === 1) b.addEdge(at(1, 2), sq.w);
      else if (j === 2 && i === 2) b.addEdge(sq.e, at(3, 2));
      else b.addEdge(at(i, j), at(i + 1, j));
    }
  }
  // Vertical streets.
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 4; j++) {
      if (i === 2 && j === 1) b.addEdge(at(2, 1), sq.n);
      else if (i === 2 && j === 2) b.addEdge(sq.s, at(2, 3));
      else b.addEdge(at(i, j), at(i, j + 1));
    }
  }

  // Courthouse square perimeter.
  b.addEdge(sq.n, sq.ne);
  b.addEdge(sq.ne, sq.e);
  b.addEdge(sq.e, sq.se);
  b.addEdge(sq.se, sq.s);
  b.addEdge(sq.s, sq.sw);
  b.addEdge(sq.sw, sq.w);
  b.addEdge(sq.w, sq.nw);
  b.addEdge(sq.nw, sq.n);

  const entries = {
    left: USA_ROADS.map((y, j) => {
      const n = b.addNode(-OFF, y, 'left');
      b.addEdge(n, at(0, j));
      return n;
    }),
    right: USA_ROADS.map((y, j) => {
      const n = b.addNode(USA_WORLD + OFF, y, 'right');
      b.addEdge(at(4, j), n);
      return n;
    }),
    top: USA_ROADS.map((x, i) => {
      const n = b.addNode(x, -OFF, 'top');
      b.addEdge(n, at(i, 0));
      return n;
    }),
    bottom: USA_ROADS.map((x, i) => {
      const n = b.addNode(x, USA_WORLD + OFF, 'bottom');
      b.addEdge(at(i, 4), n);
      return n;
    }),
  };

  return b.build({
    world: USA_WORLD,
    entries,
    isMiddleEdge: (e, nodes) => {
      if (nodes[e.a].entry || nodes[e.b].entry) return false;
      const mx = (nodes[e.a].x + nodes[e.b].x) / 2;
      const my = (nodes[e.a].y + nodes[e.b].y) / 2;
      return mx >= 260 && mx <= 740 && my >= 260 && my <= 740;
    },
  });
})();

export type UsaBlockKind = 'baseball' | 'school' | 'watertower' | 'diner' | 'suburb' | 'mainstreet';

export type Awning = {x: number; y: number; w: number; h: number; color: string; vertical: boolean};
export type Pool = {x: number; y: number; w: number; h: number};

export type UsaBlock = {
  col: number;
  row: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  kind: UsaBlockKind;
  buildings: Building[];
  trees: Tree[];
  cars: Car[];
  awnings: Awning[];
  pools: Pool[];
};

const SUBURB_ROOFS = ['#7b8d9c', '#a85242', '#708469', '#9b8364', '#58697c', '#b56e4d'];
const SHOP_ROOFS = ['#91473b', '#7b4b3d', '#6e6c68', '#8a5d48', '#5e5a56'];
const AWNING_COLORS = ['#c83832', '#286646', '#285282', '#d48426'];
const USA_CARS = ['#c93b32', '#2d5c8a', '#e8e2d0', '#3d7a5a', '#d8a638', '#48505e', '#6bc2c8'];

export const USA_BLOCKS: UsaBlock[] = (() => {
  const rand = mulberry32(7751);
  const out: UsaBlock[] = [];

  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      const leftHalf = col === 2 ? MAIN_ST_HALF : USA_ROAD_HALF;
      const rightHalf = col === 1 ? MAIN_ST_HALF : USA_ROAD_HALF;
      const x0 = USA_ROADS[col] + leftHalf;
      const x1 = USA_ROADS[col + 1] - rightHalf;
      const y0 = USA_ROADS[row] + USA_ROAD_HALF;
      const y1 = USA_ROADS[row + 1] - USA_ROAD_HALF;

      let kind: UsaBlockKind = 'suburb';
      if (col === 0 && row === 0) kind = 'baseball';
      else if (col === 3 && row === 0) kind = 'school';
      else if (col === 0 && row === 3) kind = 'watertower';
      else if (col === 3 && row === 3) kind = 'diner';
      else if (col === 1 || col === 2) kind = 'mainstreet';

      const buildings: Building[] = [];
      const trees: Tree[] = [];
      const cars: Car[] = [];
      const awnings: Awning[] = [];
      const pools: Pool[] = [];

      const pad = 10;
      const ix0 = x0 + pad;
      const iy0 = y0 + pad;
      const iw = x1 - x0 - pad * 2;
      const ih = y1 - y0 - pad * 2;

      if (kind === 'suburb') {
        // Two classic American suburban lots with pitched roofs, driveways, and turquoise backyard pools.
        const topLotY = iy0 + 4;
        const botLotY = iy0 + ih / 2 + 4;
        const lotH = ih / 2 - 8;
        const housesOnLeft = col === 0;
        for (const [ly, hasPool] of [
          [topLotY, true],
          [botLotY, row === 1 || col === 3],
        ] as [number, boolean][]) {
          const hw = 54;
          const hh = Math.min(44, lotH - 4);
          const hx = housesOnLeft ? ix0 + 8 : ix0 + iw - hw - 8;
          const hy = ly + (lotH - hh) / 2;
          buildings.push({
            x: hx,
            y: hy,
            w: hw,
            h: hh,
            height: 12 + rand() * 5,
            roof: rand() < 0.7 ? 'gable' : 'hip',
            color: SUBURB_ROOFS[Math.floor(rand() * SUBURB_ROOFS.length)],
            seed: Math.floor(rand() * 1e6),
          });
          if (hasPool) {
            const pw = 34;
            const ph = 20;
            const px = housesOnLeft ? ix0 + iw - pw - 10 : ix0 + 10;
            const py = ly + (lotH - ph) / 2;
            pools.push({x: px, y: py, w: pw, h: ph});
          } else {
            trees.push({
              x: housesOnLeft ? ix0 + iw - 24 : ix0 + 24,
              y: ly + lotH / 2,
              r: 12,
              seed: Math.floor(rand() * 1e6),
            });
          }
          // Parked car in driveway.
          cars.push({
            x: housesOnLeft ? ix0 + 18 : ix0 + iw - 18,
            y: ly + lotH - 4,
            angle: 0,
            color: USA_CARS[Math.floor(rand() * USA_CARS.length)],
          });
        }
      } else if (kind === 'mainstreet') {
        // Red-brick Main Street storefronts facing x = 500, with colorful striped awnings.
        // Clip the corner nearest the central Courthouse Square (500, 500).
        const facesRight = col === 1;
        const nearSquareTop = row === 1;
        const nearSquareBot = row === 2;
        const shopCount = 3;
        const stepY = ih / shopCount;
        for (let k = 0; k < shopCount; k++) {
          if (nearSquareTop && k === shopCount - 1) continue;
          if (nearSquareBot && k === 0) continue;
          const sy = iy0 + k * stepY + 2;
          const sh = stepY - 4;
          const sw = iw - 24;
          const sx = facesRight ? ix0 + 16 : ix0 + 8;
          buildings.push({
            x: sx,
            y: sy,
            w: sw,
            h: sh,
            height: 18 + rand() * 10,
            roof: 'flat',
            color: SHOP_ROOFS[Math.floor(rand() * SHOP_ROOFS.length)],
            seed: Math.floor(rand() * 1e6),
          });
          awnings.push({
            x: facesRight ? sx + sw : sx - 8,
            y: sy + 3,
            w: 8,
            h: sh - 6,
            color: AWNING_COLORS[(col * 3 + row * 2 + k) % AWNING_COLORS.length],
            vertical: true,
          });
        }
        // Shade tree near the Courthouse Square corner or rear alley.
        if (nearSquareTop || nearSquareBot) {
          trees.push({
            x: facesRight ? ix0 + 24 : ix0 + iw - 24,
            y: nearSquareTop ? iy0 + ih - 18 : iy0 + 18,
            r: 12,
            seed: Math.floor(rand() * 1e6),
          });
        }
      } else if (kind === 'school') {
        // Classic red-brick schoolhouse + playground court.
        buildings.push({
          x: ix0 + 10,
          y: iy0 + 8,
          w: iw - 20,
          h: 46,
          height: 18,
          roof: 'hip',
          color: '#a34538',
          seed: 9101,
        });
        trees.push({x: ix0 + 14, y: iy0 + ih - 14, r: 10, seed: 9102});
      } else if (kind === 'diner') {
        // Classic chrome-trimmed retro diner at the north half of the lot, angled parking below.
        buildings.push({
          x: ix0 + 14,
          y: iy0 + 10,
          w: iw - 28,
          h: 46,
          height: 14,
          roof: 'flat',
          color: '#5caab2',
          seed: 9201,
        });
        awnings.push({x: ix0 + 18, y: iy0 + 56, w: iw - 36, h: 7, color: '#e0485a', vertical: false});
        for (let k = 0; k < 4; k++) {
          cars.push({
            x: ix0 + 20 + k * 27,
            y: iy0 + ih - 18,
            angle: -Math.PI / 2 + 0.25,
            color: USA_CARS[(k + 2) % USA_CARS.length],
          });
        }
      } else if (kind === 'watertower') {
        // Red-brick firehouse on the east side, water tower on the west lawn (drawn in Town art).
        buildings.push({
          x: ix0 + iw - 54,
          y: iy0 + 14,
          w: 48,
          h: 58,
          height: 18,
          roof: 'flat',
          color: '#a83c34',
          seed: 9301,
        });
        trees.push({x: ix0 + 22, y: iy0 + ih - 22, r: 12, seed: 9302});
      } else if (kind === 'baseball') {
        // Two small dugout roofs beside the diamond (field drawn directly in Town art).
        buildings.push(
          {x: ix0 + 14, y: iy0 + ih - 50, w: 12, h: 28, height: 6, roof: 'flat', color: '#78848c', seed: 9401},
          {x: ix0 + 34, y: iy0 + ih - 18, w: 28, h: 12, height: 6, roof: 'flat', color: '#78848c', seed: 9402},
        );
        trees.push({x: ix0 + iw - 14, y: iy0 + 14, r: 11, seed: 9403});
      }

      out.push({col, row, x0, y0, x1, y1, kind, buildings, trees, cars, awnings, pools});
    }
  }
  return out;
})();

/** Angled classic cars neatly tucked inside the diagonal Main Street parking bays. */
export const MAIN_STREET_CARS: Car[] = [
  {x: 475, y: 170, angle: 0.46, color: '#d8a638'},
  {x: 475, y: 216, angle: 0.46, color: '#2d5c8a'},
  {x: 525, y: 170, angle: Math.PI - 0.46, color: '#c93b32'},
  {x: 525, y: 216, angle: Math.PI - 0.46, color: '#e8e2d0'},
  {x: 475, y: 770, angle: 0.46, color: '#6bc2c8'},
  {x: 475, y: 816, angle: 0.46, color: '#c93b32'},
  {x: 525, y: 770, angle: Math.PI - 0.46, color: '#3d7a5a'},
  {x: 525, y: 816, angle: Math.PI - 0.46, color: '#d8a638'},
];
