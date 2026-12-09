// Routes for vehicles on roads, first written for Wheels Up: polylines with
// rounded corners, sampled by distance along them, and motion along a route
// from distance keys or a speed profile. A vehicle's position is then a pure
// function of the frame: route.at(distance(frame)).

import {smoothPath, type Key} from './path';

export type Pt = {x: number; y: number};
/** A corner of a route; `r` rounds it with an arc of that radius. */
export type RoutePt = Pt & {r?: number};

export type Route = {
  len: number;
  /** Position and direction of travel at a distance along the route (clamped). */
  at: (d: number) => Pt & {heading: number; curve: number};
  /** Distance along the route of the sample nearest to a point. */
  nearest: (p: Pt) => number;
};

const STEP = 2;

export function route(points: RoutePt[]): Route {
  // Replace each rounded corner with an arc, then resample at a fixed step.
  const dense: Pt[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const a = points[i - 1];
    const b = points[i + 1];
    const r = p.r ?? 0;
    const d1 = Math.hypot(p.x - a.x, p.y - a.y);
    const d2 = Math.hypot(b.x - p.x, b.y - p.y);
    const u1 = {x: (p.x - a.x) / d1, y: (p.y - a.y) / d1};
    const u2 = {x: (b.x - p.x) / d2, y: (b.y - p.y) / d2};
    const turn = Math.atan2(u1.x * u2.y - u1.y * u2.x, u1.x * u2.x + u1.y * u2.y);
    if (r <= 0 || Math.abs(turn) < 1e-3) {
      dense.push(p);
      continue;
    }
    const cut = Math.min(r * Math.tan(Math.abs(turn) / 2), d1 * 0.49, d2 * 0.49);
    const rr = cut / Math.tan(Math.abs(turn) / 2);
    const start = {x: p.x - u1.x * cut, y: p.y - u1.y * cut};
    const side = Math.sign(turn);
    const centre = {x: start.x - u1.y * rr * side, y: start.y + u1.x * rr * side};
    const a0 = Math.atan2(start.y - centre.y, start.x - centre.x);
    const n = Math.max(4, Math.ceil((rr * Math.abs(turn)) / STEP));
    for (let k = 0; k <= n; k++) {
      const ang = a0 + (turn * k) / n;
      dense.push({x: centre.x + Math.cos(ang) * rr, y: centre.y + Math.sin(ang) * rr});
    }
  }
  dense.push(points[points.length - 1]);

  const pts: Pt[] = [dense[0]];
  for (let i = 1; i < dense.length; i++) {
    const a = dense[i - 1];
    const b = dense[i];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(1, Math.ceil(d / STEP));
    for (let k = 1; k <= n; k++) pts.push({x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n});
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const len = cum[cum.length - 1];
  const headingAt = (i: number) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    return Math.atan2(b.y - a.y, b.x - a.x);
  };
  const index = (d: number) => {
    let lo = 0;
    let hi = cum.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= d) lo = mid;
      else hi = mid;
    }
    return lo;
  };
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  return {
    len,
    at: (d) => {
      const dd = Math.max(0, Math.min(len, d));
      const i = index(dd);
      const j = Math.min(pts.length - 1, i + 1);
      const s = cum[j] > cum[i] ? (dd - cum[i]) / (cum[j] - cum[i]) : 0;
      const h0 = headingAt(i);
      const h1 = headingAt(j);
      const heading = h0 + wrap(h1 - h0) * s;
      // Curvature (radians per unit) from headings a few samples apart.
      const k0 = Math.max(0, i - 4);
      const k1 = Math.min(pts.length - 1, i + 4);
      const curve = cum[k1] > cum[k0] ? wrap(headingAt(k1) - headingAt(k0)) / (cum[k1] - cum[k0]) : 0;
      return {x: pts[i].x + (pts[j].x - pts[i].x) * s, y: pts[i].y + (pts[j].y - pts[i].y) * s, heading, curve};
    },
    nearest: (p) => {
      let best = 0;
      let bd = Infinity;
      for (let i = 0; i < pts.length; i++) {
        const d = (pts[i].x - p.x) ** 2 + (pts[i].y - p.y) ** 2;
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
      return cum[best];
    },
  };
}

/**
 * Distance travelled as a function of frame, from speed keys (units per
 * frame, smoothly interpolated) integrated from `f0`, where the distance is
 * `d0`. Tabulated at sub-frame steps so fractional frames are exact enough
 * for motion blur.
 */
export function motion(speedKeys: {f: number; v: number}[], f0: number, d0: number, f1: number) {
  const v = smoothPath(speedKeys.map((k): Key => ({t: k.f, v: k.v})));
  const sub = 8;
  const start = speedKeys[0].f;
  const n = Math.ceil((f1 - start) * sub) + 1;
  const table = new Float64Array(n);
  for (let i = 1; i < n; i++) {
    const fa = start + (i - 1) / sub;
    const fb = start + i / sub;
    table[i] = table[i - 1] + ((Math.max(0, v(fa)) + Math.max(0, v(fb))) / 2) * (fb - fa);
  }
  const raw = (f: number) => {
    const x = (Math.max(start, Math.min(f1, f)) - start) * sub;
    const i = Math.min(n - 2, Math.floor(x));
    return table[i] + (table[i + 1] - table[i]) * (x - i);
  };
  const offset = d0 - raw(f0);
  return {
    dist: (f: number) => raw(f) + offset,
    speed: (f: number) => Math.max(0, v(Math.max(start, Math.min(f1, f)))),
  };
}

/**
 * Distance as a function of frame from distance keys: a cubic Hermite curve
 * with Catmull-Rom tangents, except at `stop` keys, where the speed is zero. Speed is its derivative, in units per frame.
 */
export function keyed(keys: {f: number; d: number; stop?: boolean}[]) {
  const n = keys.length;
  const tangent = keys.map((k, i) => {
    if (k.stop) return 0;
    const a = keys[Math.max(0, i - 1)];
    const b = keys[Math.min(n - 1, i + 1)];
    return (b.d - a.d) / (b.f - a.f);
  });
  const seg = (f: number) => {
    let i = 0;
    while (i < n - 2 && f > keys[i + 1].f) i++;
    return i;
  };
  const dist = (f: number) => {
    if (f <= keys[0].f) return keys[0].d;
    if (f >= keys[n - 1].f) return keys[n - 1].d;
    const i = seg(f);
    const a = keys[i];
    const b = keys[i + 1];
    const h = b.f - a.f;
    const s = (f - a.f) / h;
    const s2 = s * s;
    const s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * a.d + (s3 - 2 * s2 + s) * h * tangent[i] + (-2 * s3 + 3 * s2) * b.d + (s3 - s2) * h * tangent[i + 1];
  };
  return {dist, speed: (f: number) => Math.max(0, (dist(f + 0.25) - dist(f - 0.25)) / 0.5)};
}
