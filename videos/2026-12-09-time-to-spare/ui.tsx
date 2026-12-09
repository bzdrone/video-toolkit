// Interface pieces shared by the HUD, the shop and the cards: text, the
// surface icons, the grip meter, digits that don't jitter, and the chequered
// wipe between scenes.

import type {FC, ReactElement} from 'react';
import {FONT, FONT_WEIGHT} from '../../lib/text';
import {C, SURFACE_COLOR} from './palette';
import type {Surface} from './stages';

export const SURFACE_NAME: Record<Surface, string> = {tarmac: 'TARMAC', gravel: 'GRAVEL', mud: 'MUD', ice: 'ICE'};

type Anchor = 'start' | 'middle' | 'end';

export const Text: FC<{x: number; y: number; size: number; fill?: string; anchor?: Anchor; spacing?: number; opacity?: number; skew?: number; children: string}> = ({
  x,
  y,
  size,
  fill = C.sand,
  anchor = 'start',
  spacing = 0.06,
  opacity = 1,
  skew = 0,
  children,
}) => {
  // Skew about the text's own position, so slanted titles stay where they are put.
  const t = (
    <text
      x={skew ? 0 : x}
      y={skew ? 0 : y}
      fontFamily={FONT}
      fontWeight={FONT_WEIGHT}
      fontSize={size}
      fill={fill}
      fillOpacity={opacity}
      textAnchor={anchor}
      letterSpacing={size * spacing}
      dominantBaseline="central"
    >
      {children}
    </text>
  );
  return skew ? <g transform={`translate(${x} ${y}) skewX(${skew})`}>{t}</g> : t;
};

/** Text with a hard drop shadow, for banners over the game. */
export const Shout: FC<{x: number; y: number; size: number; fill?: string; anchor?: Anchor; spacing?: number; skew?: number; children: string}> = (props) => (
  <g>
    <Text {...props} x={props.x + props.size * 0.05} y={props.y + props.size * 0.06} fill="#000" opacity={0.55} />
    <Text {...props} />
  </g>
);

/**
 * Digits set on a fixed pitch, so a running clock doesn't wobble. Characters
 * other than digits (the colon or point) take a narrower slot.
 */
export const Digits: FC<{x: number; y: number; size: number; fill?: string; anchor?: Anchor; children: string}> = ({x, y, size, fill = C.sand, anchor = 'start', children}) => {
  const pitch = size * 0.68;
  const narrow = size * 0.34;
  const widths = [...children].map((ch) => (/[0-9]/.test(ch) ? pitch : narrow));
  const total = widths.reduce((a, b) => a + b, 0);
  let cx = anchor === 'start' ? x : anchor === 'middle' ? x - total / 2 : x - total;
  const out: ReactElement[] = [];
  [...children].forEach((ch, i) => {
    out.push(
      <text key={i} x={cx + widths[i] / 2} y={y} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={size} fill={fill} textAnchor="middle" dominantBaseline="central">
        {ch}
      </text>,
    );
    cx += widths[i];
  });
  return <g>{out}</g>;
};

/** "14.43" for the stage clock. */
export const clockText = (s: number) => {
  const cs = Math.max(0, Math.floor(s * 100 + 1e-6));
  return `${String(Math.floor(cs / 100)).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`;
};

/** "0:17" for the time bank and prices. */
export const bankText = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

/** A round chip showing a surface: road dashes, stones, mud drops or a snowflake. Radius `r`. */
export const SurfaceIcon: FC<{surface: Surface; r: number}> = ({surface, r}) => {
  const fill = SURFACE_COLOR[surface];
  let mark: ReactElement;
  if (surface === 'tarmac') {
    mark = (
      <g>
        <rect x={-r * 0.1} y={-r * 0.75} width={r * 0.2} height={r * 0.4} fill="#f2efe6" />
        <rect x={-r * 0.1} y={-r * 0.15} width={r * 0.2} height={r * 0.4} fill="#f2efe6" />
        <rect x={-r * 0.1} y={r * 0.45} width={r * 0.2} height={r * 0.3} fill="#f2efe6" />
      </g>
    );
  } else if (surface === 'gravel') {
    mark = (
      <g fill="#6f5735">
        {[
          [-0.35, -0.3, 0.17],
          [0.3, -0.35, 0.13],
          [0.05, 0.1, 0.2],
          [-0.4, 0.38, 0.12],
          [0.4, 0.35, 0.15],
          [-0.05, -0.62, 0.1],
        ].map(([x, y, s], k) => (
          <ellipse key={k} cx={x * r} cy={y * r} rx={s * r} ry={s * r * 0.8} />
        ))}
      </g>
    );
  } else if (surface === 'mud') {
    mark = (
      <g fill="#a37b50">
        <path d={`M0 ${-r * 0.6} Q${r * 0.35} ${-r * 0.05} 0 ${r * 0.25} Q${-r * 0.35} ${-r * 0.05} 0 ${-r * 0.6} Z`} />
        <circle cx={-r * 0.4} cy={r * 0.45} r={r * 0.14} />
        <circle cx={r * 0.38} cy={r * 0.4} r={r * 0.18} />
      </g>
    );
  } else {
    // A six-armed snowflake.
    mark = (
      <g stroke="#2a6f9e" strokeWidth={r * 0.11} strokeLinecap="round">
        {[0, 60, 120].map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <line x1={0} y1={-r * 0.62} x2={0} y2={r * 0.62} />
            <line x1={0} y1={-r * 0.4} x2={-r * 0.16} y2={-r * 0.56} />
            <line x1={0} y1={-r * 0.4} x2={r * 0.16} y2={-r * 0.56} />
            <line x1={0} y1={r * 0.4} x2={-r * 0.16} y2={r * 0.56} />
            <line x1={0} y1={r * 0.4} x2={r * 0.16} y2={r * 0.56} />
          </g>
        ))}
      </g>
    );
  }
  return (
    <g>
      <circle r={r} fill={fill} stroke={C.ink} strokeWidth={r * 0.1} />
      {mark}
    </g>
  );
};

/** Grip out of five as a row of bars: red when poor, amber when middling, green when good. */
export const GripMeter: FC<{grip: number; x: number; y: number; w: number; h: number; flash?: boolean}> = ({grip, x, y, w, h, flash = false}) => {
  const color = grip <= 1 ? C.red : grip <= 3 ? C.amber : C.green;
  const gap = w * 0.04;
  const bw = (w - gap * 4) / 5;
  return (
    <g>
      {Array.from({length: 5}, (_, i) => (
        <rect key={i} x={x + i * (bw + gap)} y={y} width={bw} height={h} rx={h * 0.2} fill={i < grip ? (flash ? '#ffffff' : color) : '#343a46'} />
      ))}
    </g>
  );
};

/* ------------------------------------------------------------- Wipes */

/**
 * A chequered flag sweeping left to right: over the first half of the wipe it
 * covers the outgoing scene, over the second it uncovers the incoming one.
 * `u` runs 0..1. (A cover rather than a split screen: resvg 2.6 mishandles
 * faded groups inside a clip path.)
 */
export const Wipe: FC<{u: number; width: number; height: number}> = ({u, width, height}) => {
  const slant = height * 0.4;
  const v = u < 0.5 ? u * 2 : (u - 0.5) * 2;
  const k = 1 - (1 - v) ** 2;
  const edge = k * (width + slant + 20);
  const amber = (x: number) => `${x - 14},0 ${x},0 ${x - slant},${height} ${x - 14 - slant},${height}`;
  return (
    <g>
      <defs>
        <pattern id="checks" width={60} height={60} patternUnits="userSpaceOnUse" patternTransform="rotate(-22)">
          <rect width={60} height={60} fill="#f4f1e8" />
          <rect width={30} height={30} fill="#15171c" />
          <rect x={30} y={30} width={30} height={30} fill="#15171c" />
        </pattern>
      </defs>
      {u < 0.5 ? (
        <>
          <polygon points={`-20,0 ${edge},0 ${edge - slant},${height} -20,${height}`} fill="url(#checks)" />
          <polygon points={amber(edge + 14)} fill={C.amber} />
        </>
      ) : (
        <>
          <polygon points={`${edge},0 ${width + 20},0 ${width + 20},${height} ${edge - slant},${height}`} fill="url(#checks)" />
          <polygon points={amber(edge)} fill={C.amber} />
        </>
      )}
    </g>
  );
};
