// Reusable road-network graph and shortest-path helpers for Town Sweep levels.
// Any town map (original roundabout grid, canal bridges, town-square loop) can
// build a RoadNetwork and pass it to simulateLevel() in ./sim.ts.

import type {Edge, GraphNode, Loc, Pt} from './town';

export type {Edge, GraphNode, Loc, Pt};

export type Entries = {
  left: number[];
  right: number[];
  top: number[];
  bottom: number[];
};

export type RoadNetwork = {
  world: number;
  nodes: readonly GraphNode[];
  edges: readonly Edge[];
  adj: readonly {edge: number; to: number}[][];
  nodeDist: readonly number[][];
  entries: Entries;
  middleEdges: readonly Edge[];
  pointAt: (loc: Loc) => Pt & {angle: number};
  nodeToLoc: (n: number, goal: Loc) => number;
  locDist: (a: Loc, b: Loc) => number;
  locate: (p: Pt, filter?: (e: Edge) => boolean) => Loc;
  onMap: (e: Edge) => boolean;
};

export type RoadNetworkBuilder = {
  addNode: (x: number, y: number, entry?: GraphNode['entry']) => number;
  addEdge: (a: number, b: number, mid?: Pt[]) => number;
  build: (opts: {
    world: number;
    entries: Entries;
    isMiddleEdge?: (e: Edge, nodes: readonly GraphNode[]) => boolean;
  }) => RoadNetwork;
};

/** Starts building a road graph of nodes and (optionally curved) edges. */
export function createRoadNetworkBuilder(): RoadNetworkBuilder {
  const nodes: GraphNode[] = [];
  const edges: Edge[] = [];

  const addNode = (x: number, y: number, entry?: GraphNode['entry']) => {
    const id = nodes.length;
    nodes.push({id, x, y, entry});
    return id;
  };

  const addEdge = (a: number, b: number, mid: Pt[] = []) => {
    const pts = [nodes[a], ...mid, nodes[b]].map(({x, y}) => ({x, y}));
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    }
    const id = edges.length;
    edges.push({id, a, b, pts, cum, len: cum[cum.length - 1]});
    return id;
  };

  const build: RoadNetworkBuilder['build'] = ({world, entries, isMiddleEdge}) => {
    const adj: {edge: number; to: number}[][] = nodes.map(() => []);
    for (const e of edges) {
      adj[e.a].push({edge: e.id, to: e.b});
      adj[e.b].push({edge: e.id, to: e.a});
    }

    const n = nodes.length;
    const nodeDist = nodes.map(() => new Array<number>(n).fill(Infinity));
    for (let i = 0; i < n; i++) nodeDist[i][i] = 0;
    for (const e of edges) {
      nodeDist[e.a][e.b] = Math.min(nodeDist[e.a][e.b], e.len);
      nodeDist[e.b][e.a] = Math.min(nodeDist[e.b][e.a], e.len);
    }
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if (nodeDist[i][k] + nodeDist[k][j] < nodeDist[i][j]) {
            nodeDist[i][j] = nodeDist[i][k] + nodeDist[k][j];
          }
        }
      }
    }

    const pointAt = ({e, d}: Loc): Pt & {angle: number} => {
      const edge = edges[e];
      const dd = Math.max(0, Math.min(edge.len, d));
      let i = 1;
      while (i < edge.pts.length - 1 && edge.cum[i] < dd) i++;
      const p0 = edge.pts[i - 1];
      const p1 = edge.pts[i];
      const seg = edge.cum[i] - edge.cum[i - 1];
      const u = seg > 0 ? (dd - edge.cum[i - 1]) / seg : 0;
      return {
        x: p0.x + (p1.x - p0.x) * u,
        y: p0.y + (p1.y - p0.y) * u,
        angle: Math.atan2(p1.y - p0.y, p1.x - p0.x),
      };
    };

    const nodeToLoc = (node: number, goal: Loc): number => {
      const g = edges[goal.e];
      return Math.min(nodeDist[node][g.a] + goal.d, nodeDist[node][g.b] + (g.len - goal.d));
    };

    const locDist = (a: Loc, b: Loc): number => {
      const ea = edges[a.e];
      if (a.e === b.e) return Math.abs(a.d - b.d);
      return Math.min(a.d + nodeToLoc(ea.a, b), ea.len - a.d + nodeToLoc(ea.b, b));
    };

    const locate = (p: Pt, filter: (e: Edge) => boolean = () => true): Loc => {
      let best = {e: 0, d: 0, dist: Infinity};
      for (const e of edges) {
        if (!filter(e)) continue;
        for (let i = 1; i < e.pts.length; i++) {
          const a = e.pts[i - 1];
          const b = e.pts[i];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const l2 = dx * dx + dy * dy;
          const u = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
          const dist = Math.hypot(p.x - (a.x + dx * u), p.y - (a.y + dy * u));
          if (dist < best.dist) best = {e: e.id, d: e.cum[i - 1] + Math.sqrt(l2) * u, dist};
        }
      }
      return {e: best.e, d: best.d};
    };

    const onMap = (e: Edge) => !nodes[e.a].entry && !nodes[e.b].entry;
    const defaultMiddle = (e: Edge) => {
      if (!onMap(e)) return false;
      const a = nodes[e.a];
      const b = nodes[e.b];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      return mx >= 250 && mx <= 750 && my >= 250 && my <= 750;
    };
    const middleEdges = edges.filter((e) => (isMiddleEdge ? isMiddleEdge(e, nodes) : defaultMiddle(e)));

    return {world, nodes, edges, adj, nodeDist, entries, middleEdges, pointAt, nodeToLoc, locDist, locate, onMap};
  };

  return {addNode, addEdge, build};
}
