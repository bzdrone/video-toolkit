// The static world from above: scrub, fields, the city (lots, streets,
// buildings, trees, parked cars), the coast, and Halberd Field (fence, gate,
// apron, runway, hangars). It is cut into square cells, each serialized to SVG
// once, so a frame only includes the cells in view. Light comes from the top
// left, so shadows fall to the bottom right.

import type {FC, ReactElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {shade} from '../../../lib/color';
import {mulberry32} from '../../../lib/random';
import {FONT, FONT_WEIGHT} from '../../../lib/text';
import {Sedan} from '../../../lib/topdown/cars';
import {BuildingView, TOWN_COLORS, TreeShadow, TreeView, boxShadow, type Building, type Tree} from '../../../lib/topdown/town';
import {
  APRON,
  BASE_BUILDINGS,
  BASE_ROAD_Y,
  BEACH_Y,
  BLOCKS,
  CITY,
  FENCE,
  FIELDS,
  GATE,
  JET_PARK,
  LANE,
  ROAD_HALF,
  RUNWAY,
  SCRUB,
  SEA_Y,
  SIDEWALK,
  STREET_X,
  STREET_Y,
  TAXIWAY,
  TOWER,
  type Rect,
} from '../world';

export const C = {
  ...TOWN_COLORS,
  scrub: '#a59f63',
  scrubDark: '#918b53',
  scrubLight: '#b8b277',
  baseGrass: '#93a05c',
  concrete: '#bdb9ad',
  concreteLine: '#a6a296',
  runway: '#43464d',
  sand: '#e2d3a4',
  sea: '#3f87b8',
  seaDeep: '#336f9b',
  fence: '#d7d8d4',
  taxiLine: '#e8c33a',
  fields: ['#b9a860', '#8fa457', '#c7b878', '#a3934f'],
};

/* ------------------------------------------------------------------ Items */

/** Draw order: 0 ground, 1 low things and cast shadows, 2 buildings and trees. */
type Layer = 0 | 1 | 2;
type Item = {x: number; y: number; layer: Layer; el: ReactElement};

const CELL = 800;
/** How far an item may reach outside the cell that holds it. */
const REACH = 1100;

const items: Item[] = [];
let key = 0;
const add = (x: number, y: number, layer: Layer, el: ReactElement) => items.push({x, y, layer, el: {...el, key: String(key++)}});

/** A long rectangle, split so no piece reaches further than a cell. */
const strip = (r: Rect, layer: Layer, fill: string, extra: Record<string, string | number> = {}) => {
  const nx = Math.max(1, Math.ceil((r.x1 - r.x0) / 600));
  const ny = Math.max(1, Math.ceil((r.y1 - r.y0) / 600));
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const x0 = r.x0 + ((r.x1 - r.x0) * i) / nx;
      const x1 = r.x0 + ((r.x1 - r.x0) * (i + 1)) / nx;
      const y0 = r.y0 + ((r.y1 - r.y0) * j) / ny;
      const y1 = r.y0 + ((r.y1 - r.y0) * (j + 1)) / ny;
      // Overlap neighbours by half a unit so no seams show; translucent fills don't need it.
      const pad = extra.fillOpacity === undefined ? 0.5 : 0;
      add(x0, y0, layer, <rect x={x0} y={y0} width={x1 - x0 + pad} height={y1 - y0 + pad} fill={fill} {...extra} />);
    }
  }
};

/** A dashed line split into cell-sized pieces. */
const dashes = (x0: number, y0: number, x1: number, y1: number, stroke: string, width: number, dash: string, layer: Layer = 0) => {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.max(1, Math.ceil(len / 600));
  for (let k = 0; k < n; k++) {
    const ax = x0 + ((x1 - x0) * k) / n;
    const ay = y0 + ((y1 - y0) * k) / n;
    const bx = x0 + ((x1 - x0) * (k + 1)) / n;
    const by = y0 + ((y1 - y0) * (k + 1)) / n;
    add(Math.min(ax, bx), Math.min(ay, by), layer, <line x1={ax} y1={ay} x2={bx} y2={by} stroke={stroke} strokeWidth={width} strokeDasharray={dash} />);
  }
};

/* ----------------------------------------------------------- Countryside */

const WORLD_BOUNDS: Rect = {x0: -9000, y0: -5000, x1: 12000, y1: 2600};

function countryside() {
  // Ground and sea in big tiles.
  for (let x = WORLD_BOUNDS.x0; x < WORLD_BOUNDS.x1; x += 600) {
    for (let y = WORLD_BOUNDS.y0; y < WORLD_BOUNDS.y1; y += 600) {
      const fill = y >= SEA_Y ? C.sea : C.scrub;
      add(x, y, 0, <rect x={x} y={y} width={601} height={601} fill={fill} />);
    }
  }
  const r = mulberry32(5150);
  // Dry patches in the scrub.
  for (let k = 0; k < 900; k++) {
    const x = WORLD_BOUNDS.x0 + r() * (WORLD_BOUNDS.x1 - WORLD_BOUNDS.x0);
    const y = WORLD_BOUNDS.y0 + r() * (BEACH_Y - WORLD_BOUNDS.y0);
    const rx = 60 + r() * 160;
    add(x, y, 0, <ellipse cx={x} cy={y} rx={rx} ry={rx * (0.4 + r() * 0.4)} fill={r() < 0.5 ? C.scrubDark : C.scrubLight} fillOpacity={0.45} />);
  }
  // Beach and surf.
  strip({x0: WORLD_BOUNDS.x0, y0: BEACH_Y, x1: WORLD_BOUNDS.x1, y1: SEA_Y + 2}, 0, C.sand);
  strip({x0: WORLD_BOUNDS.x0, y0: SEA_Y + 60, x1: WORLD_BOUNDS.x1, y1: WORLD_BOUNDS.y1}, 0, C.seaDeep, {fillOpacity: 0.5});
  dashes(WORLD_BOUNDS.x0, SEA_Y + 4, WORLD_BOUNDS.x1, SEA_Y + 4, '#eaf6ff', 5, '70 40');
  dashes(WORLD_BOUNDS.x0 + 30, SEA_Y + 22, WORLD_BOUNDS.x1, SEA_Y + 22, '#cfe9f7', 3, '40 90');
  // A harbour: piers and moored boats south of the city.
  for (let k = 0; k < 4; k++) {
    const x = -2600 + k * 260;
    add(x, SEA_Y, 1, <rect x={x - 12} y={SEA_Y - 10} width={24} height={260} fill="#8a6c4c" stroke="#5a4532" strokeWidth={2} />);
    for (let s = 0; s < 3; s++) {
      const by = SEA_Y + 60 + s * 70;
      const side = s % 2 === 0 ? 1 : -1;
      add(x, by, 1, <Boat x={x + side * 38} y={by} seed={k * 10 + s} />);
    }
  }
  // Fields.
  for (const f of FIELDS) {
    const fill = C.fields[f.tone];
    const rows: ReactElement[] = [];
    if (f.rows === 'h') for (let y = f.y0 + 12; y < f.y1; y += 18) rows.push(<line key={y} x1={f.x0} y1={y} x2={f.x1} y2={y} stroke={shade(fill, -0.15)} strokeWidth={4} />);
    else for (let x = f.x0 + 12; x < f.x1; x += 18) rows.push(<line key={x} x1={x} y1={f.y0} x2={x} y2={f.y1} stroke={shade(fill, -0.15)} strokeWidth={4} />);
    add(
      f.x0,
      f.y0,
      0,
      <g>
        <rect x={f.x0} y={f.y0} width={f.x1 - f.x0} height={f.y1 - f.y0} fill={fill} stroke={shade(fill, -0.25)} strokeWidth={3} />
        {rows}
      </g>,
    );
  }
  // Scrub bushes and trees.
  for (const t of SCRUB) {
    add(t.x, t.y, 1, <TreeShadow t={t} />);
    add(t.x, t.y, 2, <TreeView t={t} />);
  }
}

const Boat: FC<{x: number; y: number; seed: number}> = ({x, y, seed}) => {
  const r = mulberry32(seed + 99);
  const hull = ['#e8e4da', '#d24a3a', '#2f5d8a', '#f0c24a'][Math.floor(r() * 4)];
  return (
    <g transform={`translate(${x} ${y}) rotate(90)`}>
      <path d="M-34 -11 L22 -11 Q40 0 22 11 L-34 11 Z" fill="#000" fillOpacity={0.25} transform="translate(5 6)" />
      <path d="M-34 -11 L22 -11 Q40 0 22 11 L-34 11 Z" fill={hull} stroke={shade(hull, -0.45)} strokeWidth={1.5} />
      <rect x={-22} y={-7} width={24} height={14} rx={2} fill="#f4f1ea" stroke="#8a857a" strokeWidth={1} />
      <rect x={-2} y={-5} width={6} height={10} rx={1} fill="#2c3e52" />
    </g>
  );
};

/* ------------------------------------------------------------------- City */

function city() {
  strip(CITY, 0, C.sidewalk);
  for (const b of BLOCKS) {
    const lot = {x: b.x0 + SIDEWALK, y: b.y0 + SIDEWALK, w: b.x1 - b.x0 - SIDEWALK * 2, h: b.y1 - b.y0 - SIDEWALK * 2};
    const fill = b.kind === 'parking' ? C.asphaltLight : b.kind === 'park' ? C.lawn : C.grass;
    add(
      b.x0,
      b.y0,
      0,
      <g>
        <rect x={b.x0} y={b.y0} width={b.x1 - b.x0} height={b.y1 - b.y0} fill="none" stroke={C.kerb} strokeWidth={3} />
        <rect x={lot.x} y={lot.y} width={lot.w} height={lot.h} fill={fill} />
        {b.kind === 'buildings' && <rect x={lot.x + 4} y={lot.y + 4} width={lot.w - 8} height={lot.h - 8} fill="#b5aa92" fillOpacity={0.5} />}
        {b.kind === 'park' && (
          <path
            d={`M${lot.x} ${lot.y + lot.h * 0.4} Q${lot.x + lot.w / 2} ${lot.y + lot.h * 0.1} ${lot.x + lot.w} ${lot.y + lot.h * 0.6}`}
            fill="none"
            stroke="#d9cfb6"
            strokeWidth={10}
          />
        )}
      </g>,
    );
    if (b.kind === 'parking') {
      for (let row = b.y0 + SIDEWALK + 40; row < b.y1 - SIDEWALK - 20; row += 80) {
        dashes(b.x0 + SIDEWALK + 10, row - 24, b.x1 - SIDEWALK - 10, row - 24, C.marking, 26, '2 26', 0);
      }
      for (const car of b.cars) {
        add(car.x, car.y, 1, <g transform={`translate(${car.x} ${car.y}) rotate(${(car.angle * 180) / Math.PI})`}><rect x={-19} y={-7} width={42} height={19} rx={6} fill="#000" fillOpacity={0.3} /><Sedan color={car.color} /></g>);
      }
    }
    for (const bd of b.buildings) building(bd);
    for (const t of b.trees) tree(t);
  }
  // Streets: asphalt, then centre lines and zebra crossings.
  for (const x of STREET_X) strip({x0: x - ROAD_HALF, y0: CITY.y0, x1: x + ROAD_HALF, y1: CITY.y1}, 0, C.asphalt);
  for (const y of STREET_Y) strip({x0: CITY.x0, y0: y - ROAD_HALF, x1: y === BASE_ROAD_Y ? APRON.x0 : CITY.x1, y1: y + ROAD_HALF}, 0, C.asphalt);
  const stops = [CITY.x0, ...STREET_X, CITY.x1];
  for (const y of STREET_Y) {
    for (let k = 0; k < stops.length - 1; k++) {
      const a = stops[k] + (k === 0 ? 0 : ROAD_HALF + 26);
      const b = stops[k + 1] - (k === stops.length - 2 ? 0 : ROAD_HALF + 26);
      if (b > a) dashes(a, y, b, y, C.centerLine, 3, '22 16');
    }
  }
  const ystops = [CITY.y0, ...STREET_Y, CITY.y1];
  for (const x of STREET_X) {
    for (let k = 0; k < ystops.length - 1; k++) {
      const a = ystops[k] + (k === 0 ? 0 : ROAD_HALF + 26);
      const b = ystops[k + 1] - (k === ystops.length - 2 ? 0 : ROAD_HALF + 26);
      if (b > a) dashes(x, a, x, b, C.centerLine, 3, '22 16');
    }
  }
  for (const x of STREET_X) {
    for (const y of STREET_Y) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const cx = x + dx * (ROAD_HALF + 12);
        const cy = y + dy * (ROAD_HALF + 12);
        add(
          cx,
          cy,
          0,
          dx !== 0 ? (
            <line x1={cx} y1={y - ROAD_HALF + 4} x2={cx} y2={y + ROAD_HALF - 4} stroke={C.marking} strokeOpacity={0.85} strokeWidth={14} strokeDasharray="6 6" />
          ) : (
            <line x1={x - ROAD_HALF + 4} y1={cy} x2={x + ROAD_HALF - 4} y2={cy} stroke={C.marking} strokeOpacity={0.85} strokeWidth={14} strokeDasharray="6 6" />
          ),
        );
      }
    }
  }
  // The road out to the base: kerbs and a centre line through the scrub.
  dashes(CITY.x1 + 20, BASE_ROAD_Y, GATE.x - 120, BASE_ROAD_Y, C.centerLine, 3, '22 16');
  dashes(CITY.x1, BASE_ROAD_Y - ROAD_HALF, GATE.x - 70, BASE_ROAD_Y - ROAD_HALF, '#d9d3c4', 3, '');
  dashes(CITY.x1, BASE_ROAD_Y + ROAD_HALF, GATE.x - 70, BASE_ROAD_Y + ROAD_HALF, '#d9d3c4', 3, '');
}

function building(b: Building) {
  add(b.x, b.y, 1, <polygon points={boxShadow(b.x, b.y, b.w, b.h, b.height)} fill="#000" fillOpacity={0.3} />);
  add(b.x, b.y, 2, <BuildingView b={b} />);
}

function tree(t: Tree) {
  add(t.x, t.y, 1, <TreeShadow t={t} />);
  add(t.x, t.y, 2, <TreeView t={t} />);
}

/* ------------------------------------------------------------------- Base */

function base() {
  strip(FENCE, 0, C.baseGrass);
  // Mowing stripes.
  for (let x = FENCE.x0; x < FENCE.x1; x += 120) strip({x0: x, y0: FENCE.y0, x1: x + 60, y1: FENCE.y1}, 0, '#000', {fillOpacity: 0.04});
  // The gate plaza and the base road in.
  strip({x0: GATE.x - 120, y0: GATE.y - 72, x1: GATE.x + 120, y1: GATE.y + 72}, 0, C.asphalt);
  strip({x0: GATE.x + 100, y0: BASE_ROAD_Y - ROAD_HALF, x1: APRON.x0 + 10, y1: BASE_ROAD_Y + ROAD_HALF}, 0, C.asphalt);
  dashes(GATE.x + 140, BASE_ROAD_Y, APRON.x0 - 20, BASE_ROAD_Y, C.marking, 3, '22 16');
  // A road down to the barracks and MP post.
  strip({x0: 2620, y0: -560, x1: 3560, y1: -500}, 0, C.asphalt);
  // Apron: concrete slabs.
  add(
    APRON.x0,
    APRON.y0,
    0,
    <g>
      <rect x={APRON.x0} y={APRON.y0} width={APRON.x1 - APRON.x0} height={APRON.y1 - APRON.y0} fill={C.concrete} stroke={C.concreteLine} strokeWidth={3} />
      {Array.from({length: Math.floor((APRON.x1 - APRON.x0) / 70)}, (_, k) => (
        <line key={`x${k}`} x1={APRON.x0 + (k + 1) * 70} y1={APRON.y0} x2={APRON.x0 + (k + 1) * 70} y2={APRON.y1} stroke={C.concreteLine} strokeWidth={1.5} />
      ))}
      {Array.from({length: Math.floor((APRON.y1 - APRON.y0) / 70)}, (_, k) => (
        <line key={`y${k}`} x1={APRON.x0} y1={APRON.y0 + (k + 1) * 70} x2={APRON.x1} y2={APRON.y0 + (k + 1) * 70} stroke={C.concreteLine} strokeWidth={1.5} />
      ))}
    </g>,
  );
  // Taxiway and its yellow centre line, down to the jet's stand.
  strip({x0: TAXIWAY.x - TAXIWAY.half, y0: RUNWAY.y + RUNWAY.half - 4, x1: TAXIWAY.x + TAXIWAY.half, y1: APRON.y0 + 4}, 0, C.concrete);
  dashes(TAXIWAY.x, RUNWAY.y + RUNWAY.half - 60, TAXIWAY.x, JET_PARK.y + 70, C.taxiLine, 4, '');
  add(
    JET_PARK.x,
    JET_PARK.y,
    0,
    <g>
      <line x1={JET_PARK.x - 30} y1={JET_PARK.y - 70} x2={JET_PARK.x + 30} y2={JET_PARK.y - 70} stroke={C.taxiLine} strokeWidth={5} />
      <circle cx={JET_PARK.x} cy={JET_PARK.y} r={90} fill="none" stroke={C.taxiLine} strokeWidth={3} strokeDasharray="14 12" />
    </g>,
  );
  // Runway.
  const rw = {x0: RUNWAY.x0, y0: RUNWAY.y - RUNWAY.half, x1: RUNWAY.x1, y1: RUNWAY.y + RUNWAY.half};
  strip({x0: rw.x0 - 30, y0: rw.y0 - 24, x1: rw.x1 + 30, y1: rw.y1 + 24}, 0, '#b0ab93');
  strip(rw, 0, C.runway);
  dashes(rw.x0 + 260, RUNWAY.y, rw.x1 - 260, RUNWAY.y, C.marking, 5, '60 40');
  dashes(rw.x0, rw.y0 + 6, rw.x1, rw.y0 + 6, C.marking, 4, '');
  dashes(rw.x0, rw.y1 - 6, rw.x1, rw.y1 - 6, C.marking, 4, '');
  for (const [x, dir] of [[rw.x0, 1], [rw.x1, -1]] as const) {
    // Threshold stripes and the runway number.
    for (let k = 0; k < 8; k++) {
      const y = rw.y0 + 16 + k * 16 + (k >= 4 ? 10 : 0);
      add(x, y, 0, <rect x={dir > 0 ? x + 20 : x - 120} y={y} width={100} height={9} fill={C.marking} />);
    }
    add(
      x,
      RUNWAY.y,
      0,
      <text
        x={x + dir * 190}
        y={RUNWAY.y}
        fontFamily={FONT}
        fontWeight={FONT_WEIGHT}
        fontSize={60}
        fill={C.marking}
        textAnchor="middle"
        dominantBaseline="central"
        transform={`rotate(${dir > 0 ? 90 : -90} ${x + dir * 190} ${RUNWAY.y})`}
      >
        {dir > 0 ? '09' : '27'}
      </text>,
    );
  }
  // Edge lights.
  for (let x = rw.x0; x <= rw.x1; x += 120) {
    add(x, rw.y0, 1, <circle cx={x} cy={rw.y0 - 12} r={3.5} fill="#fff1b0" stroke="#6b6450" strokeWidth={1} />);
    add(x, rw.y1, 1, <circle cx={x} cy={rw.y1 + 12} r={3.5} fill="#fff1b0" stroke="#6b6450" strokeWidth={1} />);
  }
  // Buildings: hangars with their doors to the apron, the MP post, barracks; the tower.
  for (const b of BASE_BUILDINGS) building(b);
  for (const h of BASE_BUILDINGS.slice(0, 2)) {
    add(h.x, h.y, 2, <rect x={h.x + 20} y={h.y - 6} width={h.w - 40} height={8} fill="#3d4339" stroke="#22261f" strokeWidth={1.5} />);
  }
  const tw = {x: TOWER.x - TOWER.size / 2, y: TOWER.y - TOWER.size / 2, w: TOWER.size, h: TOWER.size};
  add(tw.x, tw.y, 1, <polygon points={boxShadow(tw.x, tw.y, tw.w, tw.h, TOWER.height)} fill="#000" fillOpacity={0.3} />);
  add(
    tw.x,
    tw.y,
    2,
    <g>
      <rect x={tw.x - 8} y={tw.y - 8} width={tw.w + 16} height={tw.h + 16} fill="#40566b" stroke="#22303c" strokeWidth={2} />
      <rect x={tw.x - 2} y={tw.y - 2} width={tw.w + 4} height={tw.h + 4} fill="#8ab3cf" fillOpacity={0.7} />
      <rect x={tw.x + 8} y={tw.y + 8} width={tw.w - 16} height={tw.h - 16} fill="#d8d4c8" stroke="#8d897e" strokeWidth={1.5} />
      <circle cx={TOWER.x} cy={TOWER.y} r={6} fill="#999" stroke="#555" strokeWidth={1} />
    </g>,
  );
  fence();
  gate();
}

function fence() {
  const gap = GATE.gap / 2 + 20;
  const sides: [number, number, number, number][] = [
    [FENCE.x0, FENCE.y0, FENCE.x1, FENCE.y0],
    [FENCE.x1, FENCE.y0, FENCE.x1, FENCE.y1],
    [FENCE.x0, FENCE.y1, FENCE.x1, FENCE.y1],
    [FENCE.x0, FENCE.y0, FENCE.x0, GATE.y - gap],
    [FENCE.x0, GATE.y + gap, FENCE.x0, FENCE.y1],
  ];
  for (const [x0, y0, x1, y1] of sides) {
    dashes(x0 + 3, y0 + 4, x1 + 3, y1 + 4, '#000', 4, '', 1);
    dashes(x0, y0, x1, y1, C.fence, 3, '', 1);
    dashes(x0, y0, x1, y1, '#7d7f80', 7, '4 36', 1);
  }
}

function gate() {
  // The booth island between the lanes, with the guard hut.
  add(
    GATE.x,
    GATE.y,
    1,
    <g>
      <rect x={GATE.x - 46} y={GATE.y - 12} width={92} height={24} rx={6} fill={C.sidewalk} stroke={C.kerb} strokeWidth={2} />
      {[-40, -28, 28, 40].map((dx) => (
        <rect key={dx} x={GATE.x + dx - 3} y={GATE.y - 10} width={6} height={20} fill="#e8c33a" stroke="#6b5a1a" strokeWidth={1} />
      ))}
    </g>,
  );
  const hut: Building = {x: GATE.x - 18, y: GATE.y - 10, w: 26, h: 20, height: 22, roof: 'flat', color: '#c7c2b2', seed: 81};
  building(hut);
  // The outbound boom stays down.
  add(GATE.x + 10, GATE.y - 12, 2, <Boom x={GATE.x + 10} y={GATE.y - 12} angle={-90} len={56} />);
  // "Restricted area" signs either side of the gate.
  for (const dy of [-1, 1]) {
    const y = GATE.y + dy * 110;
    add(
      GATE.x - 60,
      y,
      2,
      <g transform={`translate(${GATE.x - 60} ${y})`}>
        <rect x={-44} y={-16} width={88} height={32} rx={3} fill="#c8342c" stroke="#5a1410" strokeWidth={2} />
        <text x={0} y={-4} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={10} fill="#fff" textAnchor="middle" dominantBaseline="central">
          RESTRICTED
        </text>
        <text x={0} y={8} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={8} fill="#fff" textAnchor="middle" dominantBaseline="central">
          HALBERD FIELD
        </text>
      </g>,
    );
  }
  // Stop line and "SLOW" before the gate.
  add(GATE.x - 140, GATE.y, 0, <line x1={GATE.x - 150} y1={GATE.y + 4} x2={GATE.x - 150} y2={GATE.y + ROAD_HALF + 18} stroke={C.marking} strokeWidth={8} />);
  add(
    GATE.x - 240,
    GATE.y + LANE,
    0,
    <text x={GATE.x - 240} y={GATE.y + LANE + 14} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={30} fill={C.marking} fillOpacity={0.9} textAnchor="middle" transform={`rotate(90 ${GATE.x - 240} ${GATE.y + LANE})`}>
      SLOW
    </text>,
  );
}

/** A red-and-white barrier arm from a pivot, at an angle in degrees (0 points east). */
export const Boom: FC<{x: number; y: number; angle: number; len: number}> = ({x, y, angle, len}) => (
  <g transform={`translate(${x} ${y}) rotate(${angle})`}>
    <rect x={2} y={-2} width={len} height={5} fill="#000" fillOpacity={0.25} transform="translate(3 4)" />
    <rect x={0} y={-2.5} width={len} height={5} rx={1.5} fill="#f3f1ea" stroke="#5a1410" strokeWidth={0.8} />
    {Array.from({length: Math.floor(len / 14)}, (_, k) => (
      <rect key={k} x={4 + k * 14} y={-2.5} width={7} height={5} fill="#d23a2e" />
    ))}
    <circle r={5} fill="#555" stroke="#222" strokeWidth={1} />
  </g>
);

/* ---------------------------------------------------------------- Cells */

countryside();
city();
base();

const cells = new Map<string, Item[]>();
for (const it of items) {
  const k = `${Math.floor(it.x / CELL)},${Math.floor(it.y / CELL)}`;
  const list = cells.get(k);
  if (list) list.push(it);
  else cells.set(k, [it]);
}
const markup = new Map<string, string>();
const cellMarkup = (k: string, layer: Layer) => {
  const mk = `${k}/${layer}`;
  let m = markup.get(mk);
  if (m === undefined) {
    const els = (cells.get(k) ?? []).filter((it) => it.layer === layer).map((it) => it.el);
    m = els.length ? renderToStaticMarkup(<g>{els}</g>) : '';
    markup.set(mk, m);
  }
  return m;
};

/** The static world's layers inside a view rectangle, as SVG markup. */
export function worldMarkup(view: Rect, layers: Layer[]): string {
  const cx0 = Math.floor((view.x0 - REACH) / CELL);
  const cx1 = Math.floor((view.x1 + REACH) / CELL);
  const cy0 = Math.floor((view.y0 - REACH) / CELL);
  const cy1 = Math.floor((view.y1 + REACH) / CELL);
  let out = '';
  for (const layer of layers) {
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) out += cellMarkup(`${cx},${cy}`, layer);
    }
  }
  return out;
}

export const WorldLayers: FC<{view: Rect; layers: Layer[]}> = ({view, layers}) => <g dangerouslySetInnerHTML={{__html: worldMarkup(view, layers)}} />;
