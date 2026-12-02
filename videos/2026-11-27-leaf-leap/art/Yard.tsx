// The yard: sky, the neighbourhood behind it, the ground, the chicken coop and
// its run, the garage, the blocked fence and the pile of dirt and leaves.
// Everything is drawn in world units with SVG's y pointing down, so a world
// height h is drawn at y = -h.

import type {FC} from 'react';
import {hash, range} from '../../../lib/random';
import {C, LINE} from './palette';
import {YARD} from '../timeline';

const ink = {stroke: C.ink, strokeWidth: LINE, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};

/* --------------------------------------------------------------- Sky (screen space) */

export const Sky: FC<{width: number; height: number; camX: number; frame: number}> = ({width, height, camX, frame}) => {
  const clouds = [0, 1, 2, 3, 4, 5].map((i) => {
    const span = width + 900;
    const x = ((range(0, span, i, 3) - camX * 0.08 + frame * 0.25) % span + span) % span - 450;
    return {x, y: range(height * 0.1, height * 0.32, i, 5), s: range(0.7, 1.3, i, 7)};
  });
  return (
    <g>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.skyTop} />
          <stop offset="0.7" stopColor={C.sky} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={width} height={height} fill="url(#sky)" />
      <circle cx={width * 0.78 - camX * 0.02} cy={height * 0.2} r={110} fill={C.sun} fillOpacity={0.25} />
      <circle cx={width * 0.78 - camX * 0.02} cy={height * 0.2} r={78} fill={C.sun} />
      {clouds.map((c, i) => (
        <g key={i} transform={`translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) scale(${c.s.toFixed(2)})`}>
          <ellipse cx={0} cy={0} rx={90} ry={26} fill={C.cloud} />
          <ellipse cx={-30} cy={-16} rx={42} ry={26} fill={C.cloud} />
          <ellipse cx={28} cy={-20} rx={48} ry={32} fill={C.cloud} />
        </g>
      ))}
    </g>
  );
};

/* ----------------------------------------------------- The neighbourhood (parallax) */

const ROOFS = [C.teal, C.rust, C.tealDark, C.wood];
const WALLS = [C.cream, C.tealLight, C.creamShade, C.cream];

/** Houses and trees on a far layer, drawn in that layer's own units (ground at y = 0). */
export const Neighbourhood: FC = () => {
  const items = [];
  for (let i = 0; i < 34; i++) {
    const x = -1400 + i * 210 + range(-30, 30, i, 11);
    if (hash(i, 13) < 0.3) {
      // A tree.
      const h = range(120, 190, i, 14);
      const col = [C.amber, C.orange, C.leafRed, C.grassDark][Math.floor(hash(i, 15) * 4)];
      items.push(
        <g key={i}>
          <rect x={x - 7} y={-h * 0.5} width={14} height={h * 0.5} fill={C.woodDark} />
          <circle cx={x} cy={-h * 0.62} r={h * 0.32} fill={col} />
          <circle cx={x - h * 0.18} cy={-h * 0.5} r={h * 0.22} fill={col} />
          <circle cx={x + h * 0.2} cy={-h * 0.52} r={h * 0.22} fill={col} />
        </g>,
      );
      continue;
    }
    const w = range(140, 190, i, 16);
    const h = range(100, 160, i, 17);
    const roof = ROOFS[Math.floor(hash(i, 18) * 4)];
    const wall = WALLS[Math.floor(hash(i, 19) * 4)];
    const win = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) win.push(<rect key={`${r}${c}`} x={x - w * 0.3 + c * w * 0.38} y={-h + 25 + r * 45} width={w * 0.2} height={26} fill={C.glass} stroke={C.ink} strokeWidth={2.5} />);
    items.push(
      <g key={i}>
        <rect x={x - w / 2} y={-h} width={w} height={h} fill={wall} stroke={C.ink} strokeWidth={3} />
        <path d={`M${x - w / 2 - 14} ${-h} L${x} ${-h - w * 0.42} L${x + w / 2 + 14} ${-h} Z`} fill={roof} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
        {win}
        <rect x={x - 12} y={-38} width={24} height={38} fill={roof} stroke={C.ink} strokeWidth={2.5} />
      </g>,
    );
  }
  return (
    <g>
      <path d="M-2000 0 Q -1200 -120 -400 -40 T 1400 -60 T 3200 -30 T 5000 -80 L 5000 40 L -2000 40 Z" fill={C.hillFar} />
      {items}
      <rect x={-2000} y={-4} width={7500} height={60} fill={C.hill} />
    </g>
  );
};

/* ------------------------------------------------------------------- The ground */

export const Ground: FC = () => (
  <g>
    <rect x={-900} y={0} width={4900} height={900} fill={C.dirt} />
    <rect x={-900} y={0} width={4900} height={26} fill={C.grass} />
    <rect x={-900} y={22} width={4900} height={8} fill={C.grassDark} />
    {Array.from({length: 120}, (_, i) => {
      const x = -880 + i * 40 + range(0, 25, i, 21);
      return <path key={i} d={`M${x} 2 l4 -12 l4 12`} fill={C.grassDark} />;
    })}
    {Array.from({length: 60}, (_, i) => (
      <circle key={`s${i}`} cx={-880 + i * 80 + range(0, 60, i, 22)} cy={range(50, 170, i, 23)} r={range(4, 9, i, 24)} fill={C.dirtDark} />
    ))}
  </g>
);

/** A tree near the yard, in world units. */
export const Tree: FC<{x: number; h: number; color: string}> = ({x, h, color}) => (
  <g>
    <path d={`M${x - 14} 0 L${x - 8} ${-h * 0.55} L${x + 8} ${-h * 0.55} L${x + 14} 0 Z`} fill={C.woodDark} {...ink} />
    <circle cx={x - h * 0.2} cy={-h * 0.62} r={h * 0.24} fill={color} {...ink} />
    <circle cx={x + h * 0.22} cy={-h * 0.64} r={h * 0.24} fill={color} {...ink} />
    <circle cx={x} cy={-h * 0.82} r={h * 0.27} fill={color} {...ink} />
  </g>
);

/* ------------------------------------------------------------- The chicken run */

/** The wire run beside the coop (behind the kid's path). */
export const ChickenRun: FC = () => {
  const x0 = 560;
  const x1 = YARD.coop.x0;
  const h = 95;
  const posts = [];
  for (let x = x0; x <= x1; x += 85) posts.push(<rect key={x} x={x - 5} y={-h - 5} width={10} height={h + 5} fill={C.wood} {...ink} strokeWidth={3} />);
  const mesh = [];
  for (let x = x0; x < x1; x += 16) mesh.push(<path key={x} d={`M${x} 0 L${x + 16} ${-h} M${x + 16} 0 L${x} ${-h}`} stroke={C.ink} strokeOpacity={0.35} strokeWidth={1.5} />);
  return (
    <g>
      {mesh}
      <path d={`M${x0} ${-h} L${x1} ${-h}`} stroke={C.ink} strokeWidth={3} />
      {posts}
    </g>
  );
};

/* -------------------------------------------------------------- The coop */

export const Coop: FC = () => {
  const {x0, x1, wall, roof, eave} = YARD.coop;
  const planks = [];
  for (let x = x0 + 40; x < x1; x += 40) planks.push(<path key={x} d={`M${x} ${-wall} L${x} 0`} stroke={C.woodDark} strokeWidth={2.5} />);
  return (
    <g>
      <rect x={x0} y={-wall} width={x1 - x0} height={wall} fill={C.wood} />
      {planks}
      <rect x={x0} y={-wall} width={x1 - x0} height={wall} fill="none" {...ink} />
      {/* The little door and its ramp. */}
      <path d={`M${x0 + 60} 0 L${x0 + 60} -70 Q ${x0 + 90} -100 ${x0 + 120} -70 L${x0 + 120} 0 Z`} fill={C.dirtDark} {...ink} />
      <path d={`M${x0 + 58} -2 L${x0 - 30} 0`} stroke={C.woodDark} strokeWidth={10} strokeLinecap="round" />
      {/* A round window and a painted sign. */}
      <circle cx={x0 + 220} cy={-130} r={26} fill={C.glass} {...ink} />
      <path d={`M${x0 + 194} -130 L${x0 + 246} -130 M${x0 + 220} -156 L${x0 + 220} -104`} stroke={C.ink} strokeWidth={3} />
      <rect x={x0 + 280} y={-120} width={90} height={42} rx={6} fill={C.cream} {...ink} />
      <text x={x0 + 325} y={-90} fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={22} fill={C.rust} textAnchor="middle">
        HENS
      </text>
      {/* The nesting box. */}
      <rect x={x1} y={-120} width={36} height={60} fill={C.woodDark} {...ink} />
      {/* The roof: a flat teal slab with an overhang, the kid's first platform. */}
      <rect x={x0 - eave} y={-roof} width={x1 - x0 + eave * 2} height={roof - wall + 4} rx={4} fill={C.teal} {...ink} />
      {Array.from({length: Math.floor((x1 - x0 + eave * 2) / 30)}, (_, i) => (
        <path key={i} d={`M${x0 - eave + 15 + i * 30} ${-roof + 8} l0 ${roof - wall - 8}`} stroke={C.tealDark} strokeWidth={3} />
      ))}
    </g>
  );
};

/* -------------------------------------------------------------- The garage */

export const Garage: FC = () => {
  const {x0, x1, wall, roof, eave} = YARD.garage;
  const v = YARD.vent;
  const door = {x: x0 + 300, w: 380, h: 270};
  const slats = [];
  for (let y = -door.h + 30; y < 0; y += 30) slats.push(<path key={y} d={`M${door.x} ${y} L${door.x + door.w} ${y}`} stroke={C.creamShade} strokeWidth={4} />);
  return (
    <g>
      <rect x={x0} y={-wall} width={x1 - x0} height={wall} fill={C.cream} {...ink} />
      {/* Brick courses near the base. */}
      <rect x={x0} y={-34} width={x1 - x0} height={34} fill={C.creamShade} {...ink} />
      {/* The roll-up door. */}
      <rect x={door.x} y={-door.h} width={door.w} height={door.h} fill={C.white} {...ink} />
      {slats}
      <rect x={door.x + door.w / 2 - 25} y={-46} width={50} height={10} rx={5} fill={C.ink} />
      {/* Windows and a side door. */}
      <rect x={x0 + 80} y={-290} width={150} height={100} fill={C.glass} {...ink} />
      <path d={`M${x0 + 155} -290 L${x0 + 155} -190 M${x0 + 80} -240 L${x0 + 230} -240`} stroke={C.ink} strokeWidth={3} />
      <rect x={x1 - 160} y={-210} width={84} height={210} fill={C.teal} {...ink} />
      <circle cx={x1 - 92} cy={-105} r={7} fill={C.gold} stroke={C.ink} strokeWidth={2} />
      <rect x={x1 - 300} y={-300} width={110} height={70} fill={C.glass} {...ink} />
      {/* The roof slab and its gutter. */}
      <rect x={x0 - eave} y={-roof} width={x1 - x0 + eave * 2} height={roof - wall + 4} rx={4} fill={C.teal} {...ink} />
      <path d={`M${x0 - eave} ${-wall + 2} L${x1 + eave} ${-wall + 2}`} stroke={C.tealDark} strokeWidth={6} />
      {/* The roof vent. */}
      <rect x={v.x0} y={-v.top} width={v.x1 - v.x0} height={v.top - roof} fill={C.creamShade} {...ink} />
      <rect x={v.x0 - 8} y={-v.top - 10} width={v.x1 - v.x0 + 16} height={12} rx={3} fill={C.tealDark} {...ink} />
    </g>
  );
};

/* ------------------------------------------------------------ The blocked fence */

export const Fence: FC = () => {
  const {x0, x1, top} = YARD.fence;
  const boards = [];
  const n = 5;
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * w;
    const h = top - (i % 2) * 14;
    boards.push(<path key={i} d={`M${x} 0 L${x} ${-h + 12} L${x + w / 2} ${-h} L${x + w} ${-h + 12} L${x + w} 0 Z`} fill={i % 2 ? C.rustDark : C.rust} {...ink} />);
  }
  const sy = -top * 0.55;
  const cx = (x0 + x1) / 2;
  return (
    <g>
      {boards}
      <rect x={x0 - 10} y={-top * 0.82} width={x1 - x0 + 20} height={16} fill={C.woodDark} {...ink} />
      <rect x={x0 - 10} y={-top * 0.2} width={x1 - x0 + 20} height={16} fill={C.woodDark} {...ink} />
      {/* The no-entry sign. */}
      <circle cx={cx} cy={sy} r={40} fill={C.red} {...ink} />
      <rect x={cx - 26} y={sy - 8} width={52} height={16} rx={3} fill={C.white} />
    </g>
  );
};

/* ------------------------------------------------------ The pile of dirt and leaves */

const PILE_LEAVES = Array.from({length: 60}, (_, i) => {
  const u = range(-1, 1, i, 31);
  return {
    x: YARD.pile.x + u * YARD.pile.half * 0.95,
    h: YARD.pile.top * (1 - u * u) * range(0.55, 1.05, i, 32),
    a: range(0, 360, i, 33),
    c: [C.amber, C.orange, C.leafRed, C.gold][Math.floor(hash(i, 34) * 4)],
    s: range(0.8, 1.3, i, 35),
  };
});

const pileShape = (half: number, top: number, x: number) => `M${x - half} 0 C ${x - half * 0.7} ${-top * 1.25} ${x + half * 0.7} ${-top * 1.25} ${x + half} 0 Z`;

/** A single fallen leaf shape, centred on the origin, about 30 units long. */
export const LeafShape: FC<{color: string; outline?: boolean}> = ({color, outline = true}) => (
  <g>
    <path d="M-16 0 C -8 -11 8 -11 16 0 C 8 11 -8 11 -16 0 Z" fill={color} stroke={outline ? C.ink : 'none'} strokeWidth={2.5} strokeLinejoin="round" />
    <path d="M-16 0 L 12 0" stroke={C.ink} strokeOpacity={0.55} strokeWidth={2} />
  </g>
);

/** Behind the kid: the dirt mound and the back leaves. */
export const PileBack: FC = () => {
  const {x, half, top} = YARD.pile;
  return (
    <g>
      <path d={pileShape(half, top, x)} fill={C.dirt} {...ink} />
      {PILE_LEAVES.filter((_, i) => i % 2 === 0).map((l, i) => (
        <g key={i} transform={`translate(${l.x.toFixed(1)} ${(-l.h).toFixed(1)}) rotate(${l.a.toFixed(0)}) scale(${l.s.toFixed(2)})`}>
          <LeafShape color={l.c} />
        </g>
      ))}
    </g>
  );
};

/** In front of the kid: a lower bank of leaves, so the kid sinks in. */
export const PileFront: FC = () => {
  const {x, half, top} = YARD.pile;
  return (
    <g>
      <path d={pileShape(half * 0.98, top * 0.62, x)} fill={C.orange} {...ink} />
      {PILE_LEAVES.filter((_, i) => i % 2 === 1).map((l, i) => (
        <g key={i} transform={`translate(${l.x.toFixed(1)} ${(-l.h * 0.55).toFixed(1)}) rotate(${l.a.toFixed(0)}) scale(${l.s.toFixed(2)})`}>
          <LeafShape color={l.c} />
        </g>
      ))}
    </g>
  );
};
