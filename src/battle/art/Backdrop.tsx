import type {FC} from 'react';
import {noise, range} from '../random';
import {TANKS, tankX} from '../world';
import {SmokeColumn} from './Effects';
import {Tank} from './Units';

/** The visible window onto the world, in world units. */
export type View = {left: number; top: number; width: number; height: number; cx: number};

/** Shift a layer so it scrolls at `p` times the camera speed (parallax). */
const parallax = (cx: number, p: number) => `translate(${cx * (1 - p)} 0)`;

export const Defs: FC = () => (
  <defs>
    <linearGradient id="sky" gradientUnits="userSpaceOnUse" x1="0" y1="-2000" x2="0" y2="0">
      <stop offset="0" stopColor="#0f1631" />
      <stop offset="0.45" stopColor="#2d2b52" />
      <stop offset="0.72" stopColor="#8a3f4a" />
      <stop offset="0.9" stopColor="#e07a45" />
      <stop offset="1" stopColor="#f7b46a" />
    </linearGradient>
    <linearGradient id="ground" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="600">
      <stop offset="0" stopColor="#4b3828" />
      <stop offset="0.4" stopColor="#2a1f19" />
      <stop offset="1" stopColor="#18120f" />
    </linearGradient>
    <radialGradient id="sunGlow">
      <stop offset="0" stopColor="#fff1c1" stopOpacity="0.9" />
      <stop offset="0.15" stopColor="#ffc477" stopOpacity="0.55" />
      <stop offset="1" stopColor="#ff9a52" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="fireGlow">
      <stop offset="0" stopColor="#ffb347" stopOpacity="0.6" />
      <stop offset="1" stopColor="#ff6a1f" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="blastGlow">
      <stop offset="0" stopColor="#ffffff" stopOpacity="1" />
      <stop offset="0.3" stopColor="#ffe3a0" stopOpacity="0.9" />
      <stop offset="1" stopColor="#ff8c2e" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="canopy" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#ffcf94" />
      <stop offset="0.45" stopColor="#3f6e8c" />
      <stop offset="1" stopColor="#1d3346" />
    </linearGradient>
  </defs>
);

/* ------------------------------------------------------ Sky and mountains */

const ridge = (seed: number, base: number, amp: number, step: number) => {
  const pts: string[] = [];
  for (let x = -2500; x <= 7500; x += step) {
    const h = 0.55 * noise(x / 700, seed) + 0.3 * noise(x / 230, seed + 1) + 0.15 * noise(x / 80, seed + 2);
    pts.push(`${x},${(base - amp * h).toFixed(1)}`);
  }
  return `M -2500 400 L ${pts.join(' L ')} L 7500 400 Z`;
};

const RIDGES = [
  {p: 0.12, d: ridge(11, -40, 420, 50), fill: '#6b3b55'},
  {p: 0.3, d: ridge(23, -10, 240, 40), fill: '#47273d'},
  {p: 0.55, d: ridge(37, 0, 120, 30), fill: '#2e1c29'},
];

const CLOUDS = Array.from({length: 16}, (_, i) => ({
  x: range(-1400, 3200, i, 1),
  y: range(-1750, -420, i, 2),
  w: range(160, 380, i, 3),
}));

export const Sky: FC<{view: View; t: number}> = ({view, t}) => (
  <g>
    <rect x={view.left - 50} y={view.top - 50} width={view.width + 100} height={view.height + 100} fill="url(#sky)" />
    <g transform={parallax(view.cx, 0.04)}>
      <circle cx={658} cy={-200} r={620} fill="url(#sunGlow)" />
      <circle cx={658} cy={-200} r={70} fill="#ffe2a8" />
    </g>
    <g transform={parallax(view.cx, 0.06)}>
      {CLOUDS.map((c, i) => (
        <g key={i} transform={`translate(${c.x + t * 0.12} ${c.y})`}>
          <ellipse cx={0} cy={c.w * 0.06} rx={c.w} ry={c.w * 0.14} fill="#5d3550" opacity={0.35} />
          <ellipse cx={-c.w * 0.2} cy={-c.w * 0.04} rx={c.w * 0.55} ry={c.w * 0.16} fill="#f0a37e" opacity={0.22} />
          <ellipse cx={c.w * 0.3} cy={0} rx={c.w * 0.45} ry={c.w * 0.12} fill="#f0a37e" opacity={0.18} />
        </g>
      ))}
    </g>
    {RIDGES.map((r, i) => (
      <g key={i} transform={parallax(view.cx, r.p)}>
        <path d={r.d} fill={r.fill} />
        {i === 1 && (
          <>
            <SmokeColumn x={420} y={-120} start={-400} size={2.4} seed={70} t={t} opacity={0.28} color="#3a2633" />
            <SmokeColumn x={1350} y={-90} start={-400} size={2.0} seed={71} t={t} opacity={0.25} color="#3a2633" />
          </>
        )}
      </g>
    ))}
  </g>
);

/* ------------------------------------------------------------------ Ground */

const CRATERS = Array.from({length: 46}, (_, i) => ({
  x: range(400, 4300, i, 11),
  y: range(14, 520, i, 12),
  rx: range(26, 70, i, 13),
}));

const TANK_TRAPS = Array.from({length: 6}, (_, i) => ({x: 3170 + i * 62 + range(-10, 10, i, 20), y: 70 + (i % 2) * 18}));

export const Ground: FC<{view: View; t: number}> = ({view, t}) => (
  <g>
    <rect x={view.left - 100} y={0} width={view.width + 200} height={2000} fill="url(#ground)" />
    <rect x={view.left - 100} y={-2} width={view.width + 200} height={5} fill="#7a5a3c" opacity={0.7} />
    {CRATERS.map((c, i) => (
      <g key={i}>
        <ellipse cx={c.x} cy={c.y} rx={c.rx} ry={c.rx * 0.18} fill="#1f1611" opacity={0.75} />
        <ellipse cx={c.x} cy={c.y - 2} rx={c.rx * 1.05} ry={c.rx * 0.2} fill="none" stroke="#6a4e36" strokeWidth={2} opacity={0.5} />
      </g>
    ))}
    {/* Tread marks behind each tank */}
    {TANKS.map((tank, i) => (
      <line
        key={i}
        x1={0}
        y1={tank.lane + 2}
        x2={tankX(i, t) - 80}
        y2={tank.lane + 2}
        stroke="#2e2219"
        strokeWidth={4}
        strokeDasharray="14 8"
        opacity={0.6}
      />
    ))}
    {TANK_TRAPS.map((p, i) => (
      <g key={i} transform={`translate(${p.x} ${p.y})`} stroke="#211b1d" strokeWidth={6} strokeLinecap="round">
        <line x1={-18} y1={0} x2={18} y2={-30} />
        <line x1={18} y1={0} x2={-18} y2={-30} />
        <line x1={0} y1={4} x2={0} y2={-34} />
      </g>
    ))}
  </g>
);

export const Wreck: FC<{x: number; y: number; scale: number; t: number}> = ({x, y, scale, t}) => (
  <g transform={`translate(${x * 2} 0) scale(-1 1)`}>
    <Tank x={x} y={y} scale={scale} t={t} wreck />
  </g>
);

/* -------------------------------------------------------------- Foreground */

const FG = Array.from({length: 40}, (_, i) => ({
  x: i * 200 + range(-60, 60, i, 30),
  kind: range(0, 1, i, 31) < 0.3 ? 'bags' : 'tuft',
  h: range(40, 90, i, 32),
  dy: range(-30, 10, i, 33),
}));

export const Foreground: FC<{view: View}> = ({view}) => {
  const bottom = view.top + view.height;
  return (
    <g transform={parallax(view.cx, 1.35)}>
      {FG.map((f, i) =>
        f.kind === 'bags' ? (
          <g key={i} transform={`translate(${f.x} ${bottom + f.dy + 20})`} fill="#140e0c">
            <ellipse cx={-30} cy={0} rx={34} ry={18} />
            <ellipse cx={30} cy={0} rx={34} ry={18} />
            <ellipse cx={0} cy={-24} rx={34} ry={18} />
          </g>
        ) : (
          <path
            key={i}
            transform={`translate(${f.x} ${bottom + f.dy})`}
            d={`M -24 20 L -14 ${-f.h * 0.6} L -6 10 L 2 ${-f.h} L 8 10 L 18 ${-f.h * 0.7} L 26 20 Z`}
            fill="#140e0c"
          />
        ),
      )}
    </g>
  );
};
