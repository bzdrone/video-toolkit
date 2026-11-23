// The lunar plain from above: tonal patches, seeded craters and rocks, the ore
// crater, the ridge and tread tracks. Light comes from the upper left, so
// shadows fall to the lower right.

import type {FC} from 'react';
import {hash, range} from '../../../lib/random';
import {CRATER, RIDGE, type Vec} from '../timeline';
import {C} from './palette';

export type View = {x0: number; y0: number; x1: number; y1: number};

const inView = (v: View, x: number, y: number, r: number) => x + r > v.x0 && x - r < v.x1 && y + r > v.y0 && y - r < v.y1;

/** Places where no random crater should land: the base, the landing zone and the ore crater. */
const CLEAR: {x: number; y: number; r: number}[] = [
  {x: -500, y: 300, r: 420},
  {x: 0, y: 0, r: 260},
  {x: 250, y: 210, r: 160},
  {x: CRATER.x, y: CRATER.y, r: CRATER.r + 200},
];

const CELL = 420;

type Crater = {x: number; y: number; r: number; seed: number};
type Rock = {x: number; y: number; r: number; seed: number};

function cellFeatures(i: number, j: number): {craters: Crater[]; rocks: Rock[]} {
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

function nearRidge(p: Vec, margin: number): boolean {
  const {a, b} = RIDGE;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy);
  return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y) < RIDGE.width / 2 + margin;
}

const CraterArt: FC<{c: Crater}> = ({c}) => {
  const {x, y, r} = c;
  return (
    <g>
      {/* raised rim, lit on the upper left */}
      <circle cx={x - r * 0.04} cy={y - r * 0.04} r={r * 1.12} fill={C.creamLight} />
      <circle cx={x} cy={y} r={r} fill={C.dust} />
      <circle cx={x} cy={y} r={r} fill="url(#dots-ink-fine)" fillOpacity={0.35} />
      {/* the floor, lit from the upper left, so the shadow is the inner upper-left wall */}
      <circle cx={x + r * 0.16} cy={y + r * 0.16} r={r * 0.82} fill={C.creamDark} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={C.ink} strokeOpacity={0.35} strokeWidth={2.5} />
    </g>
  );
};

const RockArt: FC<{r: Rock}> = ({r}) => {
  const pts = Array.from({length: 6}, (_, k) => {
    const a = (k / 6) * Math.PI * 2 + hash(r.seed, k) * 0.6;
    const rr = r.r * (0.7 + hash(r.seed, k, 1) * 0.5);
    return `${(r.x + Math.cos(a) * rr).toFixed(1)},${(r.y + Math.sin(a) * rr).toFixed(1)}`;
  }).join(' ');
  return (
    <g>
      <polygon points={pts} fill={C.ink} fillOpacity={0.25} transform={`translate(${r.r * 0.5} ${r.r * 0.6})`} />
      <polygon points={pts} fill={C.creamDark} stroke={C.ink} strokeOpacity={0.5} strokeWidth={2} />
    </g>
  );
};

const EXTEND = 2400;

/** The ridge: a long raised band across the approach, its south-east face in shadow. */
function ridgeBand(offset: number, wobble: number): string {
  const {a, b, width} = RIDGE;
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  // Normal pointing south-east (towards the camera-lower-right).
  const nx = uy > 0 ? -uy : uy;
  const ny = uy > 0 ? ux : -ux;
  const N = 60;
  const side = (s: number) =>
    Array.from({length: N + 1}, (_, k) => {
      const t = k / N;
      // The ridge runs on well past the action in both directions, so its ends never show.
      const w = (width / 2) * (1 + (hash(k, s > 0 ? 3 : 4) - 0.5) * wobble);
      const ex = -EXTEND * ux + t * (len + 2 * EXTEND) * ux;
      const ey = -EXTEND * uy + t * (len + 2 * EXTEND) * uy;
      return [a.x + ex + nx * (w * s + offset), a.y + ey + ny * (w * s + offset)];
    });
  const pts = [...side(1), ...side(-1).reverse()];
  return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

const RIDGE_SHADOW = ridgeBand(70, 0.25);
const RIDGE_BODY = ridgeBand(0, 0.25);
const RIDGE_TOP = ridgeBand(-38, 0.4);

const Ridge: FC = () => (
  <g>
    <polygon points={RIDGE_SHADOW} fill={C.dust} />
    <polygon points={RIDGE_SHADOW} fill="url(#dots-ink)" fillOpacity={0.45} />
    <polygon points={RIDGE_BODY} fill={C.creamDark} stroke={C.ink} strokeOpacity={0.3} strokeWidth={3} />
    <polygon points={RIDGE_TOP} fill={C.creamLight} />
  </g>
);

/** The ore crater, with amber crystals that thin out as they're mined. */
export const OreCrater: FC<{mined: number}> = ({mined}) => {
  const {x, y, r} = CRATER;
  const crystals = Array.from({length: 11}, (_, k) => {
    const a = hash(k, 91) * Math.PI * 2;
    const d = Math.sqrt(hash(k, 92)) * r * 0.62;
    return {x: x + r * 0.12 + Math.cos(a) * d, y: y + r * 0.12 + Math.sin(a) * d, s: 14 + hash(k, 93) * 18, k};
  });
  const left = Math.round(crystals.length * (1 - mined * 0.55));
  return (
    <g>
      <circle cx={x - r * 0.04} cy={y - r * 0.04} r={r * 1.12} fill={C.creamLight} />
      <circle cx={x} cy={y} r={r} fill={C.dust} />
      <circle cx={x} cy={y} r={r} fill="url(#dots-ink-fine)" fillOpacity={0.35} />
      <circle cx={x + r * 0.16} cy={y + r * 0.16} r={r * 0.82} fill={C.creamDark} />
      <circle cx={x + r * 0.16} cy={y + r * 0.16} r={r * 0.7} fill="url(#dots-amber)" fillOpacity={0.55} />
      {crystals.slice(0, left).map((c) => (
        <g key={c.k} transform={`translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${(hash(c.k, 94) * 60 - 30).toFixed(1)})`}>
          <polygon points={`0,${-c.s} ${c.s * 0.5},0 0,${c.s * 0.7} ${-c.s * 0.5},0`} fill={C.amber} stroke={C.ink} strokeWidth={2.5} />
          <polygon points={`0,${-c.s} ${c.s * 0.5},0 0,0`} fill={C.amberLight} />
        </g>
      ))}
      <circle cx={x} cy={y} r={r} fill="none" stroke={C.ink} strokeOpacity={0.35} strokeWidth={2.5} />
    </g>
  );
};

/** Big, soft tonal patches (lunar maria) under everything. */
const PATCHES = Array.from({length: 14}, (_, k) => ({
  x: range(-1800, 4200, k, 41),
  y: range(-2800, 1600, k, 42),
  rx: range(300, 800, k, 43),
  ry: range(200, 600, k, 44),
  a: range(0, 180, k, 45),
}));

export const Terrain: FC<{view: View; mined: number}> = ({view, mined}) => {
  const i0 = Math.floor(view.x0 / CELL) - 1;
  const i1 = Math.floor(view.x1 / CELL) + 1;
  const j0 = Math.floor(view.y0 / CELL) - 1;
  const j1 = Math.floor(view.y1 / CELL) + 1;
  const craters: Crater[] = [];
  const rocks: Rock[] = [];
  for (let i = i0; i <= i1; i++) {
    for (let j = j0; j <= j1; j++) {
      const f = cellFeatures(i, j);
      craters.push(...f.craters.filter((c) => inView(view, c.x, c.y, c.r * 1.2)));
      rocks.push(...f.rocks.filter((r) => inView(view, r.x, r.y, r.r * 2)));
    }
  }
  return (
    <g>
      {PATCHES.filter((p) => inView(view, p.x, p.y, Math.max(p.rx, p.ry))).map((p, k) => (
        <ellipse key={k} cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} transform={`rotate(${p.a.toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)})`} fill={C.creamDark} fillOpacity={0.45} />
      ))}
      {craters.map((c) => (
        <CraterArt key={`${c.seed}`} c={c} />
      ))}
      {inView(view, CRATER.x, CRATER.y, CRATER.r * 1.3) && <OreCrater mined={mined} />}
      {inView(view, (RIDGE.a.x + RIDGE.b.x) / 2, (RIDGE.a.y + RIDGE.b.y) / 2, 3600) && <Ridge />}
      {rocks.map((r) => (
        <RockArt key={r.seed} r={r} />
      ))}
    </g>
  );
};
