// Shared top-down Main Street USA art pieces, promoted from
// videos/2026-12-12-town-sweep-tour so the 2D previs video and its block
// sprite sheets draw from the exact same code.

import type {FC, ReactElement} from 'react';

export const USA_COLORS = {
  grass: '#689242',
  grassStripe: '#75a14c',
  asphalt: '#454952',
  sidewalk: '#ded9cc',
  kerb: '#aaa396',
  yellow: '#f2c641',
  white: '#f2f0e8',
  dirt: '#cfa36e',
  dirtDark: '#b88b58',
  pool: '#36c2db',
  poolLight: '#7ce4f5',
  brick: '#a8473b',
  busYellow: '#f2be24',
  fireRed: '#cf342b',
} as const;

export const SUBURB_ROOFS = ['#7b8d9c', '#a85242', '#708469', '#9b8364', '#58697c', '#b56e4d'] as const;
export const SHOP_ROOFS = ['#91473b', '#7b4b3d', '#6e6c68', '#8a5d48', '#5e5a56'] as const;
export const AWNING_COLORS = ['#c83832', '#286646', '#285282', '#d48426'] as const;
export const USA_CAR_COLORS = ['#c93b32', '#2d5c8a', '#e8e2d0', '#3d7a5a', '#d8a638', '#48505e', '#6bc2c8'] as const;

export type Awning = {x: number; y: number; w: number; h: number; color: string; vertical: boolean};
export type Pool = {x: number; y: number; w: number; h: number};

const C = USA_COLORS;

/** SVG pattern definitions shared by Main Street USA scenes and sprite sheets. */
export const MainStreetDefs: FC = () => (
  <>
    <pattern id="dinerCheck" width={8} height={8} patternUnits="userSpaceOnUse">
      <rect width={8} height={8} fill="#f4f0e8" />
      <rect width={4} height={4} fill="#cf3d47" />
      <rect x={4} y={4} width={4} height={4} fill="#cf3d47" />
    </pattern>
  </>
);

/** Striped Main Street shop awning with drop shadow. */
export const AwningView: FC<{a: Awning}> = ({a}) => {
  const stripes: ReactElement[] = [];
  if (a.vertical) {
    for (let y = a.y; y < a.y + a.h; y += 6) {
      stripes.push(<rect key={y} x={a.x} y={y} width={a.w} height={Math.min(3, a.y + a.h - y)} fill="#f5f1e6" />);
    }
  } else {
    for (let x = a.x; x < a.x + a.w; x += 6) {
      stripes.push(<rect key={x} x={x} y={a.y} width={Math.min(3, a.x + a.w - x)} height={a.h} fill="#f5f1e6" />);
    }
  }
  return (
    <g>
      <rect x={a.x + 2} y={a.y + 3} width={a.w} height={a.h} fill="#000" fillOpacity={0.22} />
      <rect x={a.x} y={a.y} width={a.w} height={a.h} fill={a.color} />
      {stripes}
      <rect x={a.x} y={a.y} width={a.w} height={a.h} fill="none" stroke="#362c28" strokeWidth={0.7} />
    </g>
  );
};

/** Backyard turquoise swimming pool with concrete deck and water shimmer. */
export const PoolView: FC<{p: Pool}> = ({p}) => (
  <g>
    <rect x={p.x - 4} y={p.y - 4} width={p.w + 8} height={p.h + 8} rx={3} fill="#e6e1d4" stroke="#b5afa0" strokeWidth={1} />
    <rect x={p.x} y={p.y} width={p.w} height={p.h} rx={2} fill={C.pool} />
    <rect x={p.x + 3} y={p.y + 3} width={p.w - 6} height={p.h - 6} rx={1} fill={C.poolLight} fillOpacity={0.45} />
    <line x1={p.x + 5} y1={p.y + p.h * 0.4} x2={p.x + p.w - 7} y2={p.y + p.h * 0.4} stroke="#fff" strokeOpacity={0.55} strokeWidth={1.3} />
    <line x1={p.x + 8} y1={p.y + p.h * 0.68} x2={p.x + p.w - 5} y2={p.y + p.h * 0.68} stroke="#fff" strokeOpacity={0.4} strokeWidth={1.1} />
  </g>
);

/** Bright yellow American school bus. */
export const SchoolBusView: FC<{x: number; y: number; angle: number}> = ({x, y, angle}) => (
  <g transform={`translate(${x} ${y}) rotate(${(angle * 180) / Math.PI})`}>
    <rect x={-16} y={-4} width={34} height={13} rx={3} fill="#000" fillOpacity={0.28} />
    <rect x={-17} y={-6} width={34} height={12} rx={2.5} fill={C.busYellow} stroke="#6b500c" strokeWidth={1} />
    <rect x={11} y={-4.8} width={3.5} height={9.6} rx={1} fill="#364654" />
    <rect x={-15.5} y={-4.5} width={2.2} height={9} rx={0.6} fill="#364654" />
    <rect x={-8} y={-3} width={5} height={6} rx={0.8} fill="#e0ab1b" stroke="#8a6810" strokeWidth={0.7} />
    <rect x={1} y={-3} width={5} height={6} rx={0.8} fill="#e0ab1b" stroke="#8a6810" strokeWidth={0.7} />
  </g>
);

/** Bright red fire engine with white roof ladder. */
export const FireEngineView: FC<{x: number; y: number}> = ({x, y}) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-13} y={-4} width={28} height={12} rx={2} fill="#000" fillOpacity={0.28} />
    <rect x={-14} y={-5.5} width={28} height={11} rx={2} fill={C.fireRed} stroke="#5e1612" strokeWidth={1} />
    <rect x={8} y={-4.5} width={4} height={9} rx={1} fill="#364654" />
    <rect x={-12} y={-2} width={18} height={4} fill="#eceae4" stroke="#999" strokeWidth={0.6} />
    <line x1={-10} y1={-2} x2={-10} y2={2} stroke="#888" strokeWidth={0.8} />
    <line x1={-5} y1={-2} x2={-5} y2={2} stroke="#888" strokeWidth={0.8} />
    <line x1={0} y1={-2} x2={0} y2={2} stroke="#888" strokeWidth={0.8} />
    <line x1={4} y1={-2} x2={4} y2={2} stroke="#888" strokeWidth={0.8} />
  </g>
);

/** White municipal water tower with radial seam lines and tall diagonal shadow. */
export const WaterTowerView: FC<{cx: number; cy: number; r?: number}> = ({cx, cy, r = 22}) => {
  const s = r / 22;
  return (
    <g>
      <ellipse cx={cx + 24 * s} cy={cy + 30 * s} rx={22 * s} ry={18 * s} fill="#000" fillOpacity={0.28} />
      <line x1={cx} y1={cy} x2={cx + 24 * s} y2={cy + 30 * s} stroke="#000" strokeOpacity={0.24} strokeWidth={5 * s} />
      <circle cx={cx} cy={cy} r={22 * s} fill="#dde3e8" stroke="#7d8a96" strokeWidth={2} />
      <circle cx={cx} cy={cy} r={17 * s} fill="#eef3f7" stroke="#9eaab5" strokeWidth={1.2} />
      {[0, 1, 2, 3].map((k) => {
        const a = (k * Math.PI) / 4;
        return (
          <line
            key={k}
            x1={cx - Math.cos(a) * 16 * s}
            y1={cy - Math.sin(a) * 16 * s}
            x2={cx + Math.cos(a) * 16 * s}
            y2={cy + Math.sin(a) * 16 * s}
            stroke="#b7c3ce"
            strokeWidth={1}
          />
        );
      })}
      <circle cx={cx} cy={cy} r={4 * s} fill="#90a0ae" />
    </g>
  );
};

/** Little League baseball diamond inside lot (x, y, w, h). */
export const BaseballFieldView: FC<{x: number; y: number; w: number; h: number; outR?: number; baseD?: number; homeOffset?: number}> = ({
  x,
  y,
  w,
  h,
  outR = 96,
  baseD = 42,
  homeOffset = 28,
}) => {
  const hx = x + homeOffset;
  const hy = y + h - homeOffset;
  const infieldR = Math.round(outR * (62 / 96));
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={C.grass} />
      {[0, 2, 4, 6].map((k) => (
        <rect key={k} x={x + k * 18} y={y} width={9} height={h} fill={C.grassStripe} fillOpacity={0.55} />
      ))}
      <path d={`M${hx} ${hy - outR} A${outR} ${outR} 0 0 1 ${hx + outR} ${hy}`} fill="none" stroke={C.dirtDark} strokeWidth={8} />
      <path d={`M${hx} ${hy - outR - 4} A${outR + 4} ${outR + 4} 0 0 1 ${hx + outR + 4} ${hy}`} fill="none" stroke="#e4e0d4" strokeWidth={1.6} />
      <path d={`M${hx - 6} ${hy + 6} L${hx - 4} ${hy - infieldR} A${infieldR} ${infieldR} 0 0 1 ${hx + infieldR} ${hy + 4} Z`} fill={C.dirt} />
      <polygon points={`${hx + 6},${hy - 6} ${hx + 6},${hy - baseD + 5} ${hx + baseD - 5},${hy - baseD + 5} ${hx + baseD - 5},${hy - 6}`} fill={C.grass} />
      <circle cx={hx + baseD * 0.5} cy={hy - baseD * 0.5} r={6} fill={C.dirtDark} />
      <rect x={hx + baseD * 0.5 - 2.5} y={hy - baseD * 0.5 - 0.8} width={5} height={1.6} fill={C.white} />
      <line x1={hx} y1={hy} x2={hx} y2={hy - outR - 2} stroke={C.white} strokeWidth={1.8} />
      <line x1={hx} y1={hy} x2={hx + outR + 2} y2={hy} stroke={C.white} strokeWidth={1.8} />
      <rect x={hx - 2.5} y={hy - 2.5} width={5} height={5} fill={C.white} />
      <rect x={hx + baseD - 2.5} y={hy - 2.5} width={5} height={5} fill={C.white} />
      <rect x={hx + baseD - 2.5} y={hy - baseD - 2.5} width={5} height={5} fill={C.white} />
      <rect x={hx - 2.5} y={hy - baseD - 2.5} width={5} height={5} fill={C.white} />
    </g>
  );
};

/** Classic white octagonal bandstand gazebo with red-white-blue bunting and shadow. */
export const TownSquareGazeboView: FC<{cx: number; cy: number; r?: number}> = ({cx, cy, r = 22}) => {
  const s = r / 22;
  return (
    <g>
      <circle cx={cx + 6 * s} cy={cy + 8 * s} r={r} fill="#000" fillOpacity={0.28} />
      <polygon
        points={Array.from({length: 8}, (_, k) => {
          const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
          return `${cx + Math.cos(a) * r},${cy + Math.sin(a) * r}`;
        }).join(' ')}
        fill="#f2eee4"
        stroke="#8d877a"
        strokeWidth={1.6}
      />
      {Array.from({length: 8}, (_, k) => {
        const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
        return <line key={k} x1={cx} y1={cy} x2={cx + Math.cos(a) * (r - 1)} y2={cy + Math.sin(a) * (r - 1)} stroke="#c4bdb0" strokeWidth={1.2} />;
      })}
      {Array.from({length: 8}, (_, k) => {
        const a = (k / 8) * Math.PI * 2;
        return (
          <circle
            key={`bt${k}`}
            cx={cx + Math.cos(a) * (r - 4 * s)}
            cy={cy + Math.sin(a) * (r - 4 * s)}
            r={2.2 * s}
            fill={k % 3 === 0 ? '#cf342b' : k % 3 === 1 ? '#295796' : '#ffffff'}
          />
        );
      })}
      <circle cx={cx} cy={cy} r={5 * s} fill="#c94036" stroke="#fff" strokeWidth={1.2} />
    </g>
  );
};
