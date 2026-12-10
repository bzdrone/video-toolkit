// The static world from above: the three stages, each in its own corner, built
// in a cell world (lib/topdown/cells.tsx) so a frame only includes the cells
// in view. Stage 1 runs through a village on tarmac, stage 2 through pine
// woods on gravel, stage 3 down a snowy pass between snowbanks and out over a
// frozen lake. Where everything stands is shared with the 3D video
// (lib/time-to-spare/world.ts); this file draws it. Light comes from the top
// left, so shadows fall bottom right.

import type {ReactElement} from 'react';
import {shade} from '../../../lib/color';
import {FONT, FONT_WEIGHT} from '../../../lib/text';
import {cellWorld, type Layer} from '../../../lib/topdown/cells';
import {PineShadow, PineView, Rock} from '../../../lib/topdown/country';
import {Person} from '../../../lib/topdown/people';
import {BuildingView, TreeShadow, TreeView, boxShadow} from '../../../lib/topdown/town';
import {deg} from '../../../lib/topdown/vehicles';
import {C} from '../../../lib/time-to-spare/palette';
import {GRAVEL, ICE, LAKE, TARMAC, beside, type Stage} from '../../../lib/time-to-spare/stages';
import {GRAVEL_SCENERY, ICE_SCENERY, TARMAC_SCENERY, type Crowd, type Patch} from '../../../lib/time-to-spare/world';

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

/** Spectators behind tape on one side of the road, facing it. */
function crowd(s: Stage, c: Crowd) {
  band(s, c.d0, c.d1, c.side * c.tape, 2.5, '#f4f1e8', 1);
  band(s, c.d0, c.d1, c.side * c.tape, 2.5, C.kerbRed, 1, {strokeDasharray: '10 10'});
  for (const p of c.people) add(p.x, p.y, 1, <g transform={`translate(${p.x} ${p.y}) rotate(${deg(p.face)})`}><Person shirt={p.shirt} hair={p.hair} /></g>);
}

/** Ground patches as soft ellipses. */
function patches(list: Patch[], opacity: number) {
  for (const p of list) add(p.x, p.y, 0, <ellipse cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} fill={p.fill} fillOpacity={opacity} />);
}

/* ------------------------------------------------------------- Stage 1: tarmac */

function tarmac() {
  const s = TARMAC;
  const w = TARMAC_SCENERY;
  strip(w.bounds, 0, C.grass);
  patches(w.patches, 0.5);
  // Field strips beyond the village.
  for (const {x, y, w: fw, h, fill} of w.fields) {
    const rows: ReactElement[] = [];
    for (let yy = y + 10; yy < y + h; yy += 16) rows.push(<line key={yy} x1={x} y1={yy} x2={x + fw} y2={yy} stroke={shade(fill, -0.15)} strokeWidth={4} />);
    add(x, y, 0, <g><rect x={x} y={y} width={fw} height={h} fill={fill} stroke={shade(fill, -0.25)} strokeWidth={3} />{rows}</g>);
  }
  const len = s.route.len;
  band(s, 0, len, 0, (s.half + 12) * 2, C.verge, 0);
  band(s, 0, len, 0, s.half * 2, C.marking, 0);
  band(s, 0, len, 0, (s.half - 4) * 2, C.asphalt, 0);
  band(s, 0, len, 0, 3, C.centerLine, 0, {strokeDasharray: '22 16'});
  // Kerbs on the inside of both bends: red and white.
  for (const {d, side} of w.kerbs) {
    band(s, d - 260, d + 260, side * (s.half + 3), 7, '#f4f1e8', 0);
    band(s, d - 260, d + 260, side * (s.half + 3), 7, C.kerbRed, 0, {strokeDasharray: '12 12'});
  }
  // The village.
  for (const bd of w.houses) {
    add(bd.x, bd.y, 1, <polygon points={boxShadow(bd.x, bd.y, bd.w, bd.h, bd.height)} fill="#000" fillOpacity={0.3} />);
    add(bd.x, bd.y, 2, <BuildingView b={bd} />);
  }
  for (const t of w.trees) {
    add(t.x, t.y, 1, <TreeShadow t={t} />);
    add(t.x, t.y, 2, <TreeView t={t} />);
  }
  for (const c of w.crowds) crowd(s, c);
  finish(s, w.finishColor);
}

/* ------------------------------------------------------------- Stage 2: gravel */

function gravel() {
  const s = GRAVEL;
  const w = GRAVEL_SCENERY;
  strip(w.bounds, 0, C.forest);
  patches(w.patches, 0.6);
  const len = s.route.len;
  band(s, 0, len, 0, (s.half + 10) * 2, C.gravelEdge, 0);
  band(s, 0, len, 0, s.half * 2, C.gravel, 0);
  for (const off of [-9, 9]) band(s, 0, len, off, 6, C.rut, 0);
  for (const p of w.stones) add(p.x, p.y, 0, <circle cx={p.x} cy={p.y} r={p.r} fill={p.fill} />);
  // Woods: pines crowding the road, boulders between them.
  for (const t of w.pines) {
    add(t.x, t.y, 1, <PineShadow t={t} />);
    add(t.x, t.y, 2, <PineView t={t} />);
  }
  for (const k of w.rocks) add(k.x, k.y, 1, <Rock x={k.x} y={k.y} r={k.r} seed={k.seed} />);
  for (const c of w.crowds) crowd(s, c);
  finish(s, w.finishColor);
}

/* ------------------------------------------------------------- Stage 3: ice */

function ice() {
  const s = ICE;
  const w = ICE_SCENERY;
  strip(w.bounds, 0, C.snow);
  patches(w.patches, 0.3);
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
  const {lake0, lake1} = w;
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
  for (const p of w.icePatches) add(p.x, p.y, 0, <ellipse cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} fill={C.clearIce} fillOpacity={0.75} transform={`rotate(${deg(p.heading)} ${p.x} ${p.y})`} />);
  // Snowbanks either side: lumps of ploughed snow with blue shadows.
  for (const p of w.lumps) {
    add(p.x, p.y, 0, <circle cx={p.x + 7} cy={p.y + 9} r={p.r + 2} fill={C.snowShadow} />);
    add(p.x, p.y, 1, <circle cx={p.x} cy={p.y} r={p.r} fill={p.fill} />);
    if (p.highlight) add(p.x, p.y, 1, <circle cx={p.x - p.r * 0.3} cy={p.y - p.r * 0.35} r={p.r * 0.45} fill="#ffffff" />);
  }
  // Marker poles, red and white, along both edges.
  for (const p of w.poles) {
    add(p.x, p.y, 1, <line x1={p.x} y1={p.y} x2={p.x + 0.55 * 26} y2={p.y + 0.75 * 26} stroke="#000" strokeOpacity={0.25} strokeWidth={3} />);
    add(p.x, p.y, 2, <g><circle cx={p.x} cy={p.y} r={4} fill={C.kerbRed} stroke="#5a1410" strokeWidth={1} /><circle cx={p.x - 1} cy={p.y - 1} r={1.6} fill="#ffffff" /></g>);
  }
  // Snowy pines and rocks on the slopes; none on the lake.
  for (const t of w.pines) {
    add(t.x, t.y, 1, <PineShadow t={t} opacity={0.18} />);
    add(t.x, t.y, 2, <PineView t={t} snow={1} />);
  }
  for (const k of w.rocks) add(k.x, k.y, 1, <Rock x={k.x} y={k.y} r={k.r} seed={k.seed} snow={1} />);
  // The checkpoint: a marshal's hut, a flag board, and a warning triangle before the truck.
  const hut = w.hut;
  add(hut.x, hut.y, 1, <polygon points={boxShadow(hut.x, hut.y, hut.w, hut.h, hut.height)} fill="#000" fillOpacity={0.25} />);
  add(hut.x, hut.y, 2, <BuildingView b={hut} />);
  const board = w.board;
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
  const tri = w.triangle;
  add(tri.x, tri.y, 1, <polygon points={`${tri.x},${tri.y - 7} ${tri.x + 7},${tri.y + 5} ${tri.x - 7},${tri.y + 5}`} fill="none" stroke={C.kerbRed} strokeWidth={2.4} transform={`rotate(${deg(tri.heading) + 90} ${tri.x} ${tri.y})`} />);
  // Rescue tracks: the truck's slide into the bank.
  const t = w.truckSlide;
  add(t.x0, t.y0, 0, <path d={`M${t.x0} ${t.y0} Q${t.cx} ${t.cy} ${t.x1} ${t.y1}`} fill="none" stroke={C.packedDark} strokeWidth={24} strokeOpacity={0.8} />);
  for (const c of w.crowds) crowd(s, c);
  finish(s, w.finishColor);
}

/* ------------------------------------------------------------- Build */

tarmac();
gravel();
ice();

export const WorldLayers = world.Layers;
