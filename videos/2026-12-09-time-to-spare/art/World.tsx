// The static world from above: the three stages, each in its own corner, built
// in a cell world (lib/topdown/cells.tsx) so a frame only includes the cells
// in view. Stage 1 runs through a village on tarmac, stage 2 through pine
// woods on gravel, stage 3 down a snowy pass between snowbanks and out over a
// frozen lake. Light comes from the top left, so shadows fall bottom right.

import type {FC, ReactElement} from 'react';
import {shade} from '../../../lib/color';
import {mulberry32} from '../../../lib/random';
import {FONT, FONT_WEIGHT} from '../../../lib/text';
import {cellWorld, type Layer} from '../../../lib/topdown/cells';
import {PineShadow, PineView, Rock} from '../../../lib/topdown/country';
import {Person} from '../../../lib/topdown/people';
import {BuildingView, ROOF_COLORS, TreeShadow, TreeView, boxShadow, type Building} from '../../../lib/topdown/town';
import {deg} from '../../../lib/topdown/vehicles';
import {C} from '../palette';
import {GRAVEL, ICE, LAKE, TARMAC, beside, type Stage} from '../stages';
import {CHECKPOINT_D, TRUCK} from '../timeline';

const world = cellWorld({cell: 700, reach: 900});
const {add, strip} = world;

/* ------------------------------------------------------------- Helpers */

/** Points along a stage's road at a sideways offset (left of travel is positive). */
function along(s: Stage, d0: number, d1: number, off: number, step = 6) {
  const pts: {x: number; y: number}[] = [];
  for (let d = Math.max(0, d0); d <= Math.min(s.route.len, d1); d += step) pts.push(beside(s, d, off));
  return pts;
}

/** A stroke along the road, cut into chunks filed in their own cells. */
function band(s: Stage, d0: number, d1: number, off: number, width: number, stroke: string, layer: Layer, extra: Record<string, string | number> = {}) {
  const CHUNK = 240;
  for (let a = Math.max(0, d0); a < Math.min(s.route.len, d1); a += CHUNK) {
    const pts = along(s, a, Math.min(d1, a + CHUNK + 6), off);
    if (pts.length < 2) continue;
    add(
      pts[0].x,
      pts[0].y,
      layer,
      <polyline
        points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
        fill="none"
        stroke={stroke}
        strokeWidth={width}
        strokeLinejoin="round"
        strokeLinecap={extra.strokeDasharray ? 'butt' : 'round'}
        {...extra}
      />,
    );
  }
}

/** How far a point is from a stage's centre line. */
function offRoad(s: Stage, x: number, y: number): number {
  const p = s.route.at(s.route.nearest({x, y}));
  return Math.hypot(p.x - x, p.y - y);
}

/** The area around a stage's road, as a rectangle. */
function bounds(s: Stage, pad: number) {
  const xs = s.points.map((p) => p.x);
  const ys = s.points.map((p) => p.y);
  return {x0: Math.min(...xs) - pad, y0: Math.min(...ys) - pad, x1: Math.max(...xs) + pad, y1: Math.max(...ys) + pad};
}

const inLake = (x: number, y: number, grow = 0) => {
  const dx = x - LAKE.x;
  const dy = y - LAKE.y;
  const c = Math.cos(-LAKE.angle);
  const sn = Math.sin(-LAKE.angle);
  const u = dx * c - dy * sn;
  const v = dx * sn + dy * c;
  return (u / (LAKE.rx + grow)) ** 2 + (v / (LAKE.ry + grow)) ** 2 < 1;
};

/** The finish: a chequered line on the road and a gantry over it. */
function finish(s: Stage, color: string) {
  const p = s.route.at(s.finishD);
  const a = deg(p.heading);
  const w = s.half + 16;
  const cells: ReactElement[] = [];
  for (let k = -Math.ceil(s.half / 6); k < Math.ceil(s.half / 6); k++) {
    for (const row of [0, 1]) cells.push(<rect key={`${k}${row}`} x={-6 + row * 6} y={k * 6} width={6} height={6} fill={(k + row) % 2 === 0 ? '#1d1d22' : '#f4f1e8'} />);
  }
  add(p.x, p.y, 0, <g transform={`translate(${p.x} ${p.y}) rotate(${a})`}>{cells}</g>);
  const shadow = {x: 0.55 * 34, y: 0.75 * 34};
  add(
    p.x,
    p.y,
    1,
    <g transform={`translate(${p.x + shadow.x} ${p.y + shadow.y}) rotate(${a})`}>
      <rect x={-8} y={-w} width={16} height={w * 2} fill="#000" fillOpacity={0.22} />
    </g>,
  );
  add(
    p.x,
    p.y,
    2,
    <g transform={`translate(${p.x} ${p.y}) rotate(${a})`}>
      {[-w, w].map((y) => (
        <rect key={y} x={-6} y={y - 6} width={12} height={12} rx={2} fill="#2b2f37" />
      ))}
      <rect x={-9} y={-w} width={18} height={w * 2} fill={color} stroke="#1d1d22" strokeWidth={1.5} />
      {Array.from({length: Math.floor((w * 2) / 7)}, (_, k) => (
        <rect key={k} x={k % 2 ? -9 : 0} y={-w + k * 7} width={9} height={7} fill="#1d1d22" fillOpacity={k < 3 || k > Math.floor((w * 2) / 7) - 4 ? 1 : 0} />
      ))}
      <text x={0} y={0} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={11} fill="#ffffff" textAnchor="middle" dominantBaseline="central" letterSpacing={1.5} transform="rotate(90)">
        FINISH
      </text>
    </g>,
  );
}

/** A row of spectators behind tape on one side of the road, facing it. */
function crowd(s: Stage, d0: number, d1: number, side: 1 | -1, seed: number) {
  const r = mulberry32(seed);
  const tape = s.half + 26;
  band(s, d0, d1, side * tape, 2.5, '#f4f1e8', 1);
  band(s, d0, d1, side * tape, 2.5, C.kerbRed, 1, {strokeDasharray: '10 10'});
  const shirts = ['#d8452f', '#2f6fd1', '#f2c230', '#3d9a55', '#f4f1e8', '#7a4fb5', '#e07a2f'];
  for (let d = d0; d < d1; d += 9 + r() * 6) {
    const rows = 1 + Math.floor(r() * 2);
    for (let row = 0; row < rows; row++) {
      const p = beside(s, d, side * (tape + 10 + row * 11 + r() * 4));
      const face = p.heading - (side * Math.PI) / 2;
      add(p.x, p.y, 1, <g transform={`translate(${p.x} ${p.y}) rotate(${deg(face)})`}><Person shirt={shirts[Math.floor(r() * shirts.length)]} hair={r() < 0.3 ? '#c9a46a' : '#3a2a1e'} /></g>);
    }
  }
}

/* ------------------------------------------------------------- Stage 1: tarmac */

function tarmac() {
  const s = TARMAC;
  const b = bounds(s, 1600);
  strip(b, 0, C.grass);
  const r = mulberry32(101);
  for (let k = 0; k < 260; k++) {
    const x = b.x0 + r() * (b.x1 - b.x0);
    const y = b.y0 + r() * (b.y1 - b.y0);
    const rx = 50 + r() * 140;
    add(x, y, 0, <ellipse cx={x} cy={y} rx={rx} ry={rx * (0.5 + r() * 0.4)} fill={r() < 0.5 ? C.grassDark : C.lawn} fillOpacity={0.5} />);
  }
  // Field strips beyond the village.
  for (let k = 0; k < 14; k++) {
    const x = b.x0 + 200 + r() * (b.x1 - b.x0 - 600);
    const y = b.y0 + 200 + r() * (b.y1 - b.y0 - 600);
    const w = 260 + r() * 260;
    const h = 180 + r() * 220;
    if (offRoad(s, x + w / 2, y + h / 2) < Math.max(w, h) / 2 + 220) continue;
    const fill = ['#9aa55a', '#b4a764', '#7f9a4c'][k % 3];
    const rows: ReactElement[] = [];
    for (let yy = y + 10; yy < y + h; yy += 16) rows.push(<line key={yy} x1={x} y1={yy} x2={x + w} y2={yy} stroke={shade(fill, -0.15)} strokeWidth={4} />);
    add(x, y, 0, <g><rect x={x} y={y} width={w} height={h} fill={fill} stroke={shade(fill, -0.25)} strokeWidth={3} />{rows}</g>);
  }
  const len = s.route.len;
  band(s, 0, len, 0, (s.half + 12) * 2, C.verge, 0);
  band(s, 0, len, 0, s.half * 2, C.marking, 0);
  band(s, 0, len, 0, (s.half - 4) * 2, C.asphalt, 0);
  band(s, 0, len, 0, 3, C.centerLine, 0, {strokeDasharray: '22 16'});
  // Kerbs on the inside of both bends: red and white.
  const bend1 = s.route.nearest({x: -600, y: 0});
  const bend2 = s.route.nearest({x: 0, y: 450});
  for (const [d, side] of [
    [bend1, -1],
    [bend2, 1],
  ] as const) {
    band(s, d - 260, d + 260, side * (s.half + 3), 7, '#f4f1e8', 0);
    band(s, d - 260, d + 260, side * (s.half + 3), 7, C.kerbRed, 0, {strokeDasharray: '12 12'});
  }
  // The village: houses and gardens along both sides, set back from the road.
  for (let d = 200; d < len - 100; d += 70 + r() * 90) {
    for (const side of [1, -1]) {
      if (r() < 0.25) continue;
      const off = s.half + 70 + r() * 120;
      const p = beside(s, d, side * off);
      const w = 60 + r() * 50;
      const h = 50 + r() * 40;
      const bd: Building = {x: p.x - w / 2, y: p.y - h / 2, w, h, height: 18 + r() * 14, roof: r() < 0.5 ? 'gable' : 'hip', color: ROOF_COLORS[Math.floor(r() * ROOF_COLORS.length)], seed: Math.floor(r() * 9999)};
      if (offRoad(s, p.x, p.y) < s.half + Math.max(w, h) / 2 + 26) continue;
      add(bd.x, bd.y, 1, <polygon points={boxShadow(bd.x, bd.y, bd.w, bd.h, bd.height)} fill="#000" fillOpacity={0.3} />);
      add(bd.x, bd.y, 2, <BuildingView b={bd} />);
    }
  }
  for (let k = 0; k < 520; k++) {
    const x = b.x0 + r() * (b.x1 - b.x0);
    const y = b.y0 + r() * (b.y1 - b.y0);
    const t = {x, y, r: 16 + r() * 16, seed: Math.floor(r() * 9999)};
    if (offRoad(s, x, y) < s.half + t.r + 40) continue;
    add(x, y, 1, <TreeShadow t={t} />);
    add(x, y, 2, <TreeView t={t} />);
  }
  crowd(s, s.finishD - 300, s.finishD - 30, 1, 7);
  crowd(s, s.finishD - 220, s.finishD - 30, -1, 8);
  finish(s, C.blue);
}

/* ------------------------------------------------------------- Stage 2: gravel */

function gravel() {
  const s = GRAVEL;
  const b = bounds(s, 1600);
  strip(b, 0, C.forest);
  const r = mulberry32(202);
  for (let k = 0; k < 300; k++) {
    const x = b.x0 + r() * (b.x1 - b.x0);
    const y = b.y0 + r() * (b.y1 - b.y0);
    const rx = 40 + r() * 140;
    add(x, y, 0, <ellipse cx={x} cy={y} rx={rx} ry={rx * (0.5 + r() * 0.4)} fill={r() < 0.6 ? C.forestDark : C.forestLight} fillOpacity={0.6} />);
  }
  const len = s.route.len;
  band(s, 0, len, 0, (s.half + 10) * 2, C.gravelEdge, 0);
  band(s, 0, len, 0, s.half * 2, C.gravel, 0);
  for (const off of [-9, 9]) band(s, 0, len, off, 6, C.rut, 0);
  // Loose stones on the road and its edges.
  for (let d = 0; d < len; d += 4) {
    if (r() < 0.55) continue;
    const p = beside(s, d, (r() - 0.5) * (s.half * 2 + 14));
    add(p.x, p.y, 0, <circle cx={p.x} cy={p.y} r={1 + r() * 2.2} fill={r() < 0.5 ? C.stone : C.gravelDark} />);
  }
  // Woods: pines crowding the road, boulders between them.
  for (let k = 0; k < 2200; k++) {
    const x = b.x0 + r() * (b.x1 - b.x0);
    const y = b.y0 + r() * (b.y1 - b.y0);
    const t = {x, y, r: 18 + r() * 16, seed: Math.floor(r() * 9999)};
    if (offRoad(s, x, y) < s.half + t.r + 30) continue;
    add(x, y, 1, <PineShadow t={t} />);
    add(x, y, 2, <PineView t={t} />);
  }
  for (let k = 0; k < 160; k++) {
    const x = b.x0 + r() * (b.x1 - b.x0);
    const y = b.y0 + r() * (b.y1 - b.y0);
    if (offRoad(s, x, y) < s.half + 30) continue;
    add(x, y, 1, <Rock x={x} y={y} r={8 + r() * 12} seed={k + 300} />);
  }
  crowd(s, s.route.nearest({x: 100, y: 5400}) - 200, s.route.nearest({x: 100, y: 5400}) + 60, 1, 17);
  crowd(s, s.finishD - 200, s.finishD - 30, -1, 18);
  finish(s, '#d8452f');
}

/* ------------------------------------------------------------- Stage 3: ice */

function ice() {
  const s = ICE;
  const b = bounds(s, 1700);
  strip(b, 0, C.snow);
  const r = mulberry32(303);
  for (let k = 0; k < 340; k++) {
    const x = b.x0 + r() * (b.x1 - b.x0);
    const y = b.y0 + r() * (b.y1 - b.y0);
    const rx = 60 + r() * 180;
    add(x, y, 0, <ellipse cx={x} cy={y} rx={rx} ry={rx * (0.4 + r() * 0.4)} fill={C.snowShade} fillOpacity={0.3} />);
  }
  // The frozen lake: clear ice with glare and cracks, a snow rim.
  const L = LAKE;
  const la = deg(L.angle);
  add(
    L.x,
    L.y,
    0,
    <g transform={`translate(${L.x} ${L.y}) rotate(${la})`}>
      <ellipse rx={L.rx + 26} ry={L.ry + 26} fill={C.snowShade} />
      <ellipse rx={L.rx} ry={L.ry} fill={C.lake} />
      <ellipse cx={-L.rx * 0.2} cy={-L.ry * 0.25} rx={L.rx * 0.7} ry={L.ry * 0.5} fill={C.lakeLight} fillOpacity={0.45} />
      {Array.from({length: 7}, (_, k) => (
        <path
          key={k}
          d={`M${-L.rx * 0.8 + k * 260} ${-L.ry * 0.5 + (k % 3) * 120} l${60 + k * 7} ${40 - k * 9} l${70} ${-20 + k * 5} l${40} ${50}`}
          fill="none"
          stroke={C.lakeCrack}
          strokeWidth={2}
          strokeOpacity={0.7}
        />
      ))}
      {Array.from({length: 5}, (_, k) => (
        <rect key={`g${k}`} x={-L.rx * 0.7 + k * 300} y={-L.ry * 0.7 + k * 40} width={220} height={10} rx={5} fill="#ffffff" fillOpacity={0.35} transform={`rotate(-24 ${-L.rx * 0.7 + k * 300} ${-L.ry * 0.7 + k * 40})`} />
      ))}
    </g>,
  );
  const len = s.route.len;
  const onLake = (d: number) => {
    const p = s.route.at(d);
    return inLake(p.x, p.y, -30);
  };
  // Where the road runs on the lake (no banks there, just cleared ice).
  let lake0 = len;
  let lake1 = len;
  for (let d = 0; d < len; d += 4) if (onLake(d)) {
    lake0 = Math.min(lake0, d);
    lake1 = d;
  }
  const land: [number, number][] = [
    [0, lake0],
    [lake1, len],
  ];
  for (const [a, z] of land) {
    band(s, a, z, 0, (s.half + 6) * 2, C.packedDark, 0);
    band(s, a, z, 0, s.half * 2, C.packed, 0);
    for (const off of [-9, 9]) band(s, a, z, off, 9, C.glaze, 0);
  }
  band(s, lake0, lake1, 0, s.half * 2 + 8, '#ffffff', 0, {strokeOpacity: 0.55});
  band(s, lake0, lake1, 0, s.half * 2, C.clearIce, 0);
  for (const off of [-9, 9]) band(s, lake0, lake1, off, 8, C.lakeLight, 0);
  // Patches of clear ice on the road.
  for (let d = 0; d < len; d += 60 + r() * 80) {
    if (d > lake0 && d < lake1) continue;
    const p = beside(s, d, (r() - 0.5) * s.half);
    add(p.x, p.y, 0, <ellipse cx={p.x} cy={p.y} rx={18 + r() * 26} ry={7 + r() * 8} fill={C.clearIce} fillOpacity={0.75} transform={`rotate(${deg(p.heading)} ${p.x} ${p.y})`} />);
  }
  // Snowbanks either side: lumps of ploughed snow with blue shadows.
  for (let d = 0; d < len; d += 9) {
    if (d > lake0 - 10 && d < lake1 + 10) continue;
    for (const side of [1, -1]) {
      const rad = 11 + r() * 8;
      const p = beside(s, d, side * (s.half + 8 + r() * 6));
      add(p.x, p.y, 0, <circle cx={p.x + 7} cy={p.y + 9} r={rad + 2} fill={C.snowShadow} />);
      add(p.x, p.y, 1, <circle cx={p.x} cy={p.y} r={rad} fill={r() < 0.5 ? '#f7fafc' : '#eef4f8'} />);
      if (r() < 0.4) add(p.x, p.y, 1, <circle cx={p.x - rad * 0.3} cy={p.y - rad * 0.35} r={rad * 0.45} fill="#ffffff" />);
    }
  }
  // Marker poles, red and white, along both edges.
  for (let d = 0; d < len; d += 130) {
    for (const side of [1, -1]) {
      const p = beside(s, d + (side > 0 ? 0 : 65), side * (s.half + 14));
      add(p.x, p.y, 1, <line x1={p.x} y1={p.y} x2={p.x + 0.55 * 26} y2={p.y + 0.75 * 26} stroke="#000" strokeOpacity={0.25} strokeWidth={3} />);
      add(p.x, p.y, 2, <g><circle cx={p.x} cy={p.y} r={4} fill={C.kerbRed} stroke="#5a1410" strokeWidth={1} /><circle cx={p.x - 1} cy={p.y - 1} r={1.6} fill="#ffffff" /></g>);
    }
  }
  // Snowy pines and rocks on the slopes; none on the lake.
  for (let k = 0; k < 2000; k++) {
    const x = b.x0 + r() * (b.x1 - b.x0);
    const y = b.y0 + r() * (b.y1 - b.y0);
    const t = {x, y, r: 16 + r() * 16, seed: Math.floor(r() * 9999)};
    if (offRoad(s, x, y) < s.half + t.r + 46 || inLake(x, y, 60) || r() < 0.35) continue;
    add(x, y, 1, <PineShadow t={t} opacity={0.18} />);
    add(x, y, 2, <PineView t={t} snow={1} />);
  }
  for (let k = 0; k < 120; k++) {
    const x = b.x0 + r() * (b.x1 - b.x0);
    const y = b.y0 + r() * (b.y1 - b.y0);
    if (offRoad(s, x, y) < s.half + 50 || inLake(x, y, 40)) continue;
    add(x, y, 1, <Rock x={x} y={y} r={9 + r() * 14} seed={k + 700} snow={1} />);
  }
  // The checkpoint: a marshal's hut, a flag board, and a warning triangle before the truck.
  const cp = beside(s, CHECKPOINT_D, -(s.half + 70));
  const hut: Building = {x: cp.x - 22, y: cp.y - 16, w: 44, h: 32, height: 20, roof: 'flat', color: '#c7c2b2', seed: 31};
  add(hut.x, hut.y, 1, <polygon points={boxShadow(hut.x, hut.y, hut.w, hut.h, hut.height)} fill="#000" fillOpacity={0.25} />);
  add(hut.x, hut.y, 2, <BuildingView b={hut} />);
  const board = beside(s, CHECKPOINT_D, -(s.half + 24));
  add(
    board.x,
    board.y,
    2,
    <g transform={`translate(${board.x} ${board.y}) rotate(${deg(board.heading)})`}>
      <rect x={-16} y={-7} width={32} height={14} rx={2} fill="#f2c230" stroke="#5a4a10" strokeWidth={1.2} />
      <text x={0} y={0.5} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={9} fill="#1d1d22" textAnchor="middle" dominantBaseline="central">
        CP
      </text>
    </g>,
  );
  const tri = beside(s, TRUCK.d - 160, s.half + 4);
  add(tri.x, tri.y, 1, <polygon points={`${tri.x},${tri.y - 7} ${tri.x + 7},${tri.y + 5} ${tri.x - 7},${tri.y + 5}`} fill="none" stroke={C.kerbRed} strokeWidth={2.4} transform={`rotate(${deg(tri.heading) + 90} ${tri.x} ${tri.y})`} />);
  // Rescue tracks: the truck's slide into the bank.
  const t0 = beside(s, TRUCK.d - 140, 8);
  add(t0.x, t0.y, 0, <path d={`M${t0.x} ${t0.y} Q${(t0.x + TRUCK.x) / 2 + 10} ${(t0.y + TRUCK.y) / 2 - 10} ${TRUCK.x} ${TRUCK.y}`} fill="none" stroke={C.packedDark} strokeWidth={24} strokeOpacity={0.8} />);
  crowd(s, s.finishD - 220, s.finishD - 30, 1, 27);
  finish(s, '#1f9a8a');
}

/* ------------------------------------------------------------- Build */

tarmac();
gravel();
ice();

export const WorldLayers = world.Layers;
