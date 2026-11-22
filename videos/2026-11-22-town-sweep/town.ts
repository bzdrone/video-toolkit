// The level: a town on a 1000 x 1000 world-unit square. Roads form a 5 x 5
// grid with a roundabout in the middle; the blocks between them are filled
// with buildings, parks and car parks. Units drive along a graph of the road
// centrelines, which this file also builds.

import {mulberry32} from '../../lib/random';

export const WORLD = 1000;
/** Road centrelines, the same for columns (x) and rows (y). */
export const ROADS = [100, 300, 500, 700, 900];
export const ROAD_HALF = 28;
export const SIDEWALK = 10;
export const CENTER = {x: 500, y: 500};
/** Roundabout: driving circle, fountain island, outer asphalt edge. */
export const RING = {r: 64, island: 38, outer: 64 + ROAD_HALF};
/** Where off-screen entry and exit roads end. */
const OFF = 70;

export type Pt = {x: number; y: number};

/* ---------------------------------------------------------------- Road graph */

export type GraphNode = Pt & {id: number; entry?: 'left' | 'right' | 'top' | 'bottom'};
export type Edge = {id: number; a: number; b: number; pts: Pt[]; cum: number[]; len: number};
/** A place on the road network: distance `d` along edge `e` from its start node. */
export type Loc = {e: number; d: number};

const nodes: GraphNode[] = [];
const edges: Edge[] = [];

const addNode = (x: number, y: number, entry?: GraphNode['entry']) => {
  nodes.push({id: nodes.length, x, y, entry});
  return nodes.length - 1;
};

const addEdge = (a: number, b: number, mid: Pt[] = []) => {
  const pts = [nodes[a], ...mid, nodes[b]].map(({x, y}) => ({x, y}));
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  edges.push({id: edges.length, a, b, pts, cum, len: cum[cum.length - 1]});
};

// Intersections, except the centre, which is the roundabout.
const grid: number[][] = ROADS.map((x, i) => ROADS.map((y, j) => (i === 2 && j === 2 ? -1 : addNode(x, y))));
const ringNode = {
  w: addNode(CENTER.x - RING.r, CENTER.y),
  n: addNode(CENTER.x, CENTER.y - RING.r),
  e: addNode(CENTER.x + RING.r, CENTER.y),
  s: addNode(CENTER.x, CENTER.y + RING.r),
};
const at = (i: number, j: number) => {
  if (i === 2 && j === 2) throw new Error('centre');
  return grid[i][j];
};

for (let j = 0; j < 5; j++) {
  for (let i = 0; i < 4; i++) {
    if (j === 2 && i === 1) addEdge(at(1, 2), ringNode.w);
    else if (j === 2 && i === 2) addEdge(ringNode.e, at(3, 2));
    else addEdge(at(i, j), at(i + 1, j));
  }
}
for (let i = 0; i < 5; i++) {
  for (let j = 0; j < 4; j++) {
    if (i === 2 && j === 1) addEdge(at(2, 1), ringNode.n);
    else if (i === 2 && j === 2) addEdge(ringNode.s, at(2, 3));
    else addEdge(at(i, j), at(i, j + 1));
  }
}

// Quarter-circle arcs around the roundabout.
const arc = (from: number, to: number, a0: number, a1: number) => {
  const mid: Pt[] = [];
  for (let k = 1; k < 8; k++) {
    const a = a0 + ((a1 - a0) * k) / 8;
    mid.push({x: CENTER.x + Math.cos(a) * RING.r, y: CENTER.y + Math.sin(a) * RING.r});
  }
  addEdge(from, to, mid);
};
arc(ringNode.e, ringNode.s, 0, Math.PI / 2);
arc(ringNode.s, ringNode.w, Math.PI / 2, Math.PI);
arc(ringNode.w, ringNode.n, Math.PI, Math.PI * 1.5);
arc(ringNode.n, ringNode.e, Math.PI * 1.5, Math.PI * 2);

// Roads continuing off every edge of the map.
export const ENTRIES = {
  left: ROADS.map((y, j) => {
    const n = addNode(-OFF, y, 'left');
    addEdge(n, at(0, j));
    return n;
  }),
  right: ROADS.map((y, j) => {
    const n = addNode(WORLD + OFF, y, 'right');
    addEdge(at(4, j), n);
    return n;
  }),
  top: ROADS.map((x, i) => {
    const n = addNode(x, -OFF, 'top');
    addEdge(n, at(i, 0));
    return n;
  }),
  bottom: ROADS.map((x, i) => {
    const n = addNode(x, WORLD + OFF, 'bottom');
    addEdge(at(i, 4), n);
    return n;
  }),
};

export const NODES: readonly GraphNode[] = nodes;
export const EDGES: readonly Edge[] = edges;

const adjacency: {edge: number; to: number}[][] = nodes.map(() => []);
for (const e of edges) {
  adjacency[e.a].push({edge: e.id, to: e.b});
  adjacency[e.b].push({edge: e.id, to: e.a});
}
export const ADJ = adjacency;

/** Shortest road distance between every pair of nodes (Floyd-Warshall; the graph is small). */
export const NODE_DIST: number[][] = (() => {
  const n = nodes.length;
  const d = nodes.map(() => new Array<number>(n).fill(Infinity));
  for (let i = 0; i < n; i++) d[i][i] = 0;
  for (const e of edges) {
    d[e.a][e.b] = Math.min(d[e.a][e.b], e.len);
    d[e.b][e.a] = Math.min(d[e.b][e.a], e.len);
  }
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
  }
  return d;
})();

/** Point and direction (radians) at a location on the network. */
export function pointAt({e, d}: Loc): Pt & {angle: number} {
  const edge = edges[e];
  const dd = Math.max(0, Math.min(edge.len, d));
  let i = 1;
  while (i < edge.pts.length - 1 && edge.cum[i] < dd) i++;
  const p0 = edge.pts[i - 1];
  const p1 = edge.pts[i];
  const seg = edge.cum[i] - edge.cum[i - 1];
  const u = seg > 0 ? (dd - edge.cum[i - 1]) / seg : 0;
  return {x: p0.x + (p1.x - p0.x) * u, y: p0.y + (p1.y - p0.y) * u, angle: Math.atan2(p1.y - p0.y, p1.x - p0.x)};
}

/** Road distance from a node to a location. */
export function nodeToLoc(n: number, goal: Loc): number {
  const g = edges[goal.e];
  return Math.min(NODE_DIST[n][g.a] + goal.d, NODE_DIST[n][g.b] + g.len - goal.d);
}

/** Road distance between two locations. */
export function locDist(a: Loc, b: Loc): number {
  const ea = edges[a.e];
  if (a.e === b.e) return Math.abs(a.d - b.d);
  return Math.min(a.d + nodeToLoc(ea.a, b), ea.len - a.d + nodeToLoc(ea.b, b));
}

/** The nearest location on the network to a point. */
export function locate(p: Pt, filter: (e: Edge) => boolean = () => true): Loc {
  let best: Loc = {e: 0, d: 0};
  let bestDist = Infinity;
  for (const edge of edges) {
    if (!filter(edge)) continue;
    for (let i = 1; i < edge.pts.length; i++) {
      const a = edge.pts[i - 1];
      const b = edge.pts[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const l2 = dx * dx + dy * dy;
      const u = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
      const dist = Math.hypot(a.x + dx * u - p.x, a.y + dy * u - p.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = {e: edge.id, d: edge.cum[i - 1] + Math.sqrt(l2) * u};
      }
    }
  }
  return best;
}

const isEntryEdge = (e: Edge) => nodes[e.a].entry !== undefined || nodes[e.b].entry !== undefined;
/** Road edges inside the map (not the off-screen stubs). */
export const onMap = (e: Edge) => !isEntryEdge(e);

/** Roads near the middle of town, where items spawn. */
export const MIDDLE_EDGES = edges.filter((e) => {
  if (isEntryEdge(e)) return false;
  const ends = [nodes[e.a], nodes[e.b]];
  return ends.every((n) => Math.hypot(n.x - CENTER.x, n.y - CENTER.y) <= 290);
});

/* --------------------------------------------------------------- Town blocks */

export type Roof = 'flat' | 'gable' | 'hip';
export type Building = {x: number; y: number; w: number; h: number; height: number; roof: Roof; color: string; seed: number};
export type Tree = {x: number; y: number; r: number; seed: number};
export type Car = {x: number; y: number; angle: number; color: string};
export type Block = {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  kind: 'buildings' | 'park' | 'parking' | 'plaza';
  buildings: Building[];
  trees: Tree[];
  cars: Car[];
};

const ROOF_COLORS = ['#b4553f', '#c2703f', '#8a5a44', '#6f7f8f', '#5f6b5a', '#c9a76b', '#9a4a4a', '#7c8c9c', '#b88a5a'];
const CAR_COLORS = ['#d8d4cc', '#2f3640', '#c43b32', '#3b6fb6', '#e0b33a', '#6c7a3c', '#a0a4aa'];

/** Block edges along one axis: from the map edge or a road's sidewalk to the next. */
const spans: [number, number][] = (() => {
  const cuts = [-40, ...ROADS, WORLD + 40];
  const out: [number, number][] = [];
  for (let k = 0; k < cuts.length - 1; k++) {
    const lo = k === 0 ? cuts[k] : cuts[k] + ROAD_HALF;
    const hi = k === cuts.length - 2 ? cuts[k + 1] : cuts[k + 1] - ROAD_HALF;
    out.push([lo, hi]);
  }
  return out;
})();

function fillBuildings(b: Block, r: () => number): void {
  const pad = SIDEWALK + 4;
  const x0 = b.x0 + pad;
  const y0 = b.y0 + pad;
  const x1 = b.x1 - pad;
  const y1 = b.y1 - pad;
  // Split the lot into a 2 x 2 or 1 x 2 arrangement with jittered cuts and gaps.
  const splitX = r() < 0.75 && x1 - x0 > 90;
  const splitY = r() < 0.75 && y1 - y0 > 90;
  const cx = x0 + (x1 - x0) * (0.4 + r() * 0.2);
  const cy = y0 + (y1 - y0) * (0.4 + r() * 0.2);
  const xs: [number, number][] = splitX ? [[x0, cx - 5], [cx + 5, x1]] : [[x0, x1]];
  const ys: [number, number][] = splitY ? [[y0, cy - 5], [cy + 5, y1]] : [[y0, y1]];
  for (const [ax, bx] of xs) {
    for (const [ay, by] of ys) {
      if (r() < 0.12) {
        // A garden instead of a building.
        b.trees.push({x: (ax + bx) / 2, y: (ay + by) / 2, r: 13 + r() * 6, seed: Math.floor(r() * 1e6)});
        continue;
      }
      const inset = 2 + r() * 6;
      const w = bx - ax - inset * 2;
      const h = by - ay - inset * 2;
      if (w < 20 || h < 20) continue;
      const roll = r();
      b.buildings.push({
        x: ax + inset,
        y: ay + inset,
        w,
        h,
        height: 8 + r() * 22,
        roof: roll < 0.45 ? 'flat' : roll < 0.8 ? 'gable' : 'hip',
        color: ROOF_COLORS[Math.floor(r() * ROOF_COLORS.length)],
        seed: Math.floor(r() * 1e6),
      });
    }
  }
}

function fillPark(b: Block, r: () => number): void {
  const pad = SIDEWALK + 12;
  const count = 5 + Math.floor(r() * 5);
  for (let k = 0; k < count; k++) {
    b.trees.push({
      x: b.x0 + pad + r() * (b.x1 - b.x0 - pad * 2),
      y: b.y0 + pad + r() * (b.y1 - b.y0 - pad * 2),
      r: 9 + r() * 9,
      seed: Math.floor(r() * 1e6),
    });
  }
}

function fillParking(b: Block, r: () => number): void {
  const pad = SIDEWALK + 8;
  const horizontal = b.x1 - b.x0 > b.y1 - b.y0;
  const rows = horizontal ? [b.y0 + pad + 14, b.y1 - pad - 14] : [b.x0 + pad + 14, b.x1 - pad - 14];
  for (const row of rows) {
    const lo = (horizontal ? b.x0 : b.y0) + pad + 10;
    const hi = (horizontal ? b.x1 : b.y1) - pad - 10;
    for (let s = lo; s < hi; s += 17) {
      if (r() < 0.4) continue;
      const color = CAR_COLORS[Math.floor(r() * CAR_COLORS.length)];
      b.cars.push(horizontal ? {x: s, y: row, angle: Math.PI / 2, color} : {x: row, y: s, angle: 0, color});
    }
  }
}

export const BLOCKS: Block[] = (() => {
  const r = mulberry32(4711);
  const out: Block[] = [];
  spans.forEach(([x0, x1], i) => {
    spans.forEach(([y0, y1], j) => {
      const b: Block = {x0, y0, x1, y1, kind: 'buildings', buildings: [], trees: [], cars: []};
      const central = (i === 2 || i === 3) && (j === 2 || j === 3);
      if (central) {
        b.kind = 'plaza';
      } else {
        const edge = i === 0 || j === 0 || i === 5 || j === 5;
        const roll = r();
        b.kind = edge ? 'buildings' : roll < 0.62 ? 'buildings' : roll < 0.82 ? 'park' : 'parking';
      }
      if (b.kind === 'buildings') fillBuildings(b, r);
      if (b.kind === 'park') fillPark(b, r);
      if (b.kind === 'parking') fillParking(b, r);
      out.push(b);
    });
  });
  return out;
})();
