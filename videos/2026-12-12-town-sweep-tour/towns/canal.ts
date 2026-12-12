// Level 4 — Canal District (European Canal City).
// Two turquoise north-south canals at x = 300 and x = 700 divide the town into
// three islands linked by six arched stone bridges at y = 100, 500, and 900.
// Warm cobblestone boulevards meet at a central cobbled market square at (500, 500).

import {mulberry32} from '../../../lib/random';
import {createRoadNetworkBuilder, type RoadNetwork} from '../../../lib/town-sweep/network';
import type {Building, Tree} from '../../../lib/topdown/town';

export const CANAL_WORLD = 1000;
export const CANAL_XS = [300, 700] as const;
export const CANAL_WATER_HALF = 32;
export const CANAL_QUAY_HALF = 40;
export const CANAL_ROAD_HALF = 26;
export const CANAL_BRIDGE_YS = [100, 500, 900] as const;
export const CANAL_CENTER = {x: 500, y: 500};
export const CANAL_PLAZA_R = 62;
export const CANAL_ISLAND_R = 34;

export type CanalBoat = {
  canalX: number;
  side: -1 | 1; // moored on west or east quay
  y: number;
  len: number;
  width: number;
  hull: string;
  cabin: string;
  drifting?: boolean;
};

export type CafeUmbrella = {x: number; y: number; r: number; color: string; stripe: string};

export type CanalBlock = {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  courtyard: boolean;
  buildings: Building[];
  trees: Tree[];
};

const OFF = 70;

export const CANAL_NETWORK: RoadNetwork = (() => {
  const b = createRoadNetworkBuilder();
  const vXs = [100, 500, 900];
  const hYs = [100, 300, 500, 700, 900];

  // Grid nodes on the three vertical cobblestone boulevards.
  // (500, 500) is replaced by the central market-square loop.
  const grid: number[][] = vXs.map((x, i) =>
    hYs.map((y, j) => (i === 1 && j === 2 ? -1 : b.addNode(x, y))),
  );
  const at = (i: number, j: number) => {
    if (i === 1 && j === 2) throw new Error('center plaza');
    return grid[i][j];
  };

  // Central market square ring nodes around (500, 500).
  const ring = {
    w: b.addNode(CANAL_CENTER.x - CANAL_PLAZA_R, CANAL_CENTER.y),
    n: b.addNode(CANAL_CENTER.x, CANAL_CENTER.y - CANAL_PLAZA_R),
    e: b.addNode(CANAL_CENTER.x + CANAL_PLAZA_R, CANAL_CENTER.y),
    s: b.addNode(CANAL_CENTER.x, CANAL_CENTER.y + CANAL_PLAZA_R),
  };

  // Vertical cobblestone streets (x = 100, 500, 900).
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 4; j++) {
      if (i === 1 && j === 1) b.addEdge(at(1, 1), ring.n);
      else if (i === 1 && j === 2) b.addEdge(ring.s, at(1, 3));
      else b.addEdge(at(i, j), at(i, j + 1));
    }
  }

  // Horizontal bridge boulevards crossing both canals at y = 100, 500, 900.
  for (const j of [0, 2, 4]) {
    if (j === 2) {
      b.addEdge(at(0, 2), ring.w);
      b.addEdge(ring.e, at(2, 2));
    } else {
      b.addEdge(at(0, j), at(1, j));
      b.addEdge(at(1, j), at(2, j));
    }
  }

  // Quarter-circle cobbled ring around the central market square.
  const arc = (from: number, to: number, a0: number, a1: number) => {
    const mid: {x: number; y: number}[] = [];
    for (let k = 1; k < 8; k++) {
      const a = a0 + ((a1 - a0) * k) / 8;
      mid.push({x: CANAL_CENTER.x + Math.cos(a) * CANAL_PLAZA_R, y: CANAL_CENTER.y + Math.sin(a) * CANAL_PLAZA_R});
    }
    b.addEdge(from, to, mid);
  };
  arc(ring.e, ring.s, 0, Math.PI / 2);
  arc(ring.s, ring.w, Math.PI / 2, Math.PI);
  arc(ring.w, ring.n, Math.PI, Math.PI * 1.5);
  arc(ring.n, ring.e, Math.PI * 1.5, Math.PI * 2);

  // Off-map entry roads on left (5 lanes), right (5 lanes), top (3 lanes), bottom (3 lanes).
  const entries = {
    left: hYs.map((y, j) => {
      const n = b.addNode(-OFF, y, 'left');
      b.addEdge(n, at(0, j));
      return n;
    }),
    right: hYs.map((y, j) => {
      const n = b.addNode(CANAL_WORLD + OFF, y, 'right');
      b.addEdge(at(2, j), n);
      return n;
    }),
    top: vXs.map((x, i) => {
      const n = b.addNode(x, -OFF, 'top');
      b.addEdge(n, at(i, 0));
      return n;
    }),
    bottom: vXs.map((x, i) => {
      const n = b.addNode(x, CANAL_WORLD + OFF, 'bottom');
      b.addEdge(at(i, 4), n);
      return n;
    }),
  };

  return b.build({
    world: CANAL_WORLD,
    entries,
    isMiddleEdge: (e, nodes) => {
      if (nodes[e.a].entry || nodes[e.b].entry) return false;
      const mx = (nodes[e.a].x + nodes[e.b].x) / 2;
      const my = (nodes[e.a].y + nodes[e.b].y) / 2;
      return mx >= 360 && mx <= 640 && my >= 260 && my <= 740;
    },
  });
})();

const EURO_ROOFS = ['#b6533a', '#9c3e35', '#c97b42', '#c8994c', '#536478', '#734b48', '#b86843', '#495b6e'];

/** Tightly packed European gable rowhouses filling a block between streets and canal quays. */
export const CANAL_BLOCKS: CanalBlock[] = (() => {
  const rand = mulberry32(4109);
  const out: CanalBlock[] = [];

  // Four columns of blocks: west of left canal, west-center island, east-center island, east of right canal.
  const xSpans: [number, number][] = [
    [130, 256],
    [344, 470],
    [530, 656],
    [744, 870],
  ];
  // Two tall vertical bands per column (between bridge avenues y=100, y=500, y=900),
  // split cleanly around the side streets y=300 and y=700 where appropriate.
  const ySpans: [number, number][] = [
    [130, 270],
    [330, 470],
    [530, 670],
    [730, 870],
  ];

  // Outer edge fringe blocks (outside x=100 and x=900, and north/south of y=100/900)
  // are drawn separately as quiet background roofs; these 16 are the playable town blocks.
  for (let cx = 0; cx < xSpans.length; cx++) {
    for (let cy = 0; cy < ySpans.length; cy++) {
      const [x0, x1] = xSpans[cx];
      const [y0, y1] = ySpans[cy];
      const buildings: Building[] = [];
      const trees: Tree[] = [];

      // Keep the four inner corners around the central market square open for café plazas.
      const nearPlaza = (cx === 1 || cx === 2) && (cy === 1 || cy === 2);

      // Build narrow gable rowhouses shoulder-to-shoulder along the canal-facing and street-facing sides.
      const pad = 7;
      const ix0 = x0 + pad;
      const iy0 = y0 + pad;
      const iw = x1 - x0 - pad * 2;
      const ih = y1 - y0 - pad * 2;

      // Two rows of 3–4 narrow European townhouses with a green inner courtyard strip between them.
      const topRowH = 44 + rand() * 8;
      const botRowH = 44 + rand() * 8;
      const makeRow = (ry: number, rh: number, skipCorner?: 'tl' | 'tr' | 'bl' | 'br') => {
        const count = 3;
        const unitW = iw / count;
        for (let k = 0; k < count; k++) {
          if (skipCorner === 'br' && k === count - 1) continue;
          if (skipCorner === 'bl' && k === 0) continue;
          if (skipCorner === 'tr' && k === count - 1) continue;
          if (skipCorner === 'tl' && k === 0) continue;
          const bx = ix0 + k * unitW + 1;
          const bw = unitW - 2;
          const bh = rh - rand() * 5;
          const by = ry + (rh - bh) / 2;
          buildings.push({
            x: bx,
            y: by,
            w: bw,
            h: bh,
            height: 16 + rand() * 14,
            roof: rand() < 0.78 ? 'gable' : 'hip',
            color: EURO_ROOFS[Math.floor(rand() * EURO_ROOFS.length)],
            seed: Math.floor(rand() * 1e6),
          });
        }
      };

      const skipTop = nearPlaza && cy === 2 ? (cx === 1 ? 'tr' : 'tl') : undefined;
      const skipBot = nearPlaza && cy === 1 ? (cx === 1 ? 'br' : 'bl') : undefined;
      makeRow(iy0, topRowH, skipTop);
      makeRow(iy0 + ih - botRowH, botRowH, skipBot);

      // Small linden tree in the inner courtyard.
      trees.push({
        x: ix0 + iw * (0.35 + rand() * 0.3),
        y: iy0 + ih * 0.5,
        r: 9 + rand() * 3,
        seed: Math.floor(rand() * 1e6),
      });

      out.push({x0, y0, x1, y1, courtyard: true, buildings, trees});
    }
  }
  return out;
})();

/** Trimmed linden trees neatly spaced along the stone canal quays. */
export const QUAY_TREES: Tree[] = (() => {
  const out: Tree[] = [];
  const ys = [195, 295, 405, 595, 705, 805];
  let seed = 8200;
  for (const cx of CANAL_XS) {
    for (const y of ys) {
      out.push({x: cx - CANAL_QUAY_HALF - 4, y, r: 9.5, seed: seed++});
      out.push({x: cx + CANAL_QUAY_HALF + 4, y, r: 9.5, seed: seed++});
    }
  }
  return out;
})();

/** Colorful barges and wooden boats moored cleanly between the bridges (plus two slow drifters). */
export const CANAL_BOATS: CanalBoat[] = [
  // Left canal (x = 300)
  {canalX: 300, side: -1, y: 215, len: 52, width: 16, hull: '#7d3a2c', cabin: '#f0e7d6'},
  {canalX: 300, side: 1, y: 365, len: 46, width: 15, hull: '#2e516e', cabin: '#e6b84c'},
  {canalX: 300, side: -1, y: 635, len: 50, width: 16, hull: '#385c48', cabin: '#f2ece0'},
  {canalX: 300, side: 1, y: 780, len: 44, width: 14, hull: '#8c4b32', cabin: '#d9d0be'},
  {canalX: 300, side: -1, y: 295, len: 40, width: 13, hull: '#9e3830', cabin: '#f7f2e8', drifting: true},
  // Right canal (x = 700)
  {canalX: 700, side: 1, y: 235, len: 50, width: 16, hull: '#2c4c69', cabin: '#f4eee2'},
  {canalX: 700, side: -1, y: 385, len: 46, width: 15, hull: '#8a3d32', cabin: '#e8c468'},
  {canalX: 700, side: 1, y: 620, len: 52, width: 16, hull: '#5c4636', cabin: '#d6e3ea'},
  {canalX: 700, side: -1, y: 770, len: 48, width: 15, hull: '#315a52', cabin: '#f2eadc'},
  {canalX: 700, side: 1, y: 700, len: 40, width: 13, hull: '#b55238', cabin: '#f7f2e8', drifting: true},
];

/** Colorful market & café umbrellas tucked cleanly into the four corners of the central cobbled square. */
export const CAFE_UMBRELLAS: CafeUmbrella[] = [
  {x: 444, y: 444, r: 12, color: '#c93c32', stripe: '#f5efe2'},
  {x: 556, y: 444, r: 12, color: '#d4952a', stripe: '#f5efe2'},
  {x: 444, y: 556, r: 12, color: '#2e6699', stripe: '#f5efe2'},
  {x: 556, y: 556, r: 12, color: '#c93c32', stripe: '#f5efe2'},
];
