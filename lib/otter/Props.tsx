// The host's props: the leather field notebook, a pencil and the thinking pebble.

import type {FC, ReactNode} from 'react';

const LEATHER = '#8a3f2c';
const LEATHER_DARK = '#6c2f20';
const PAGE = '#fbf5e6';
const RULE = '#cfd9de';

/** A pencil lying along +x from the origin, `length` long. */
export const Pencil: FC<{length: number}> = ({length}) => (
  <g>
    <rect x={0} y={-6} width={length * 0.12} height={12} rx={3} fill="#e7958c" />
    <rect x={length * 0.12} y={-6} width={length * 0.06} height={12} fill="#b9b2a4" />
    <rect x={length * 0.18} y={-6} width={length * 0.64} height={12} fill="#e6b33c" />
    <path d={`M ${length * 0.82} -6 L ${length} 0 L ${length * 0.82} 6 Z`} fill="#efd3a6" />
    <path d={`M ${length * 0.94} -2 L ${length} 0 L ${length * 0.94} 2 Z`} fill="#3a2a20" />
  </g>
);

export const ClosedNotebook: FC<{x: number; y: number; rot: number}> = ({x, y, rot}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <rect x={-56} y={-74} width={112} height={148} rx={9} fill={LEATHER} />
    <rect x={-56} y={-74} width={10} height={148} rx={4} fill={LEATHER_DARK} />
    <rect x={30} y={-74} width={7} height={148} fill="#2b1d17" />
    <rect x={-30} y={-46} width={46} height={22} rx={3} fill={PAGE} fillOpacity={0.85} />
    <path d="M -24 -35 L 10 -35" stroke="#8a7a66" strokeWidth={3} />
  </g>
);

/** An open notebook; children are drawn in page coordinates centred on the spine. */
export const OpenNotebook: FC<{x: number; y: number; rot: number; children?: ReactNode}> = ({x, y, rot, children}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <rect x={-150} y={-96} width={300} height={192} rx={10} fill={LEATHER} />
    <path d="M -140 -86 Q -70 -96 0 -84 Q 70 -96 140 -86 L 140 86 Q 70 76 0 88 Q -70 76 -140 86 Z" fill={PAGE} />
    {[-50, -20, 10, 40, 70].map((ry) => (
      <path key={ry} d={`M -128 ${ry} L -12 ${ry} M 12 ${ry} L 128 ${ry}`} stroke={RULE} strokeWidth={2} />
    ))}
    <path d="M 0 -84 L 0 88" stroke="#d8cdb6" strokeWidth={3} />
    {children}
  </g>
);

export const Pebble: FC<{x: number; y: number; rot: number; size?: number; tint?: string}> = ({x, y, rot, size = 1, tint = '#8f9a96'}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${size})`}>
    <ellipse cx={0} cy={0} rx={22} ry={15} fill={tint} />
    <ellipse cx={-6} cy={-5} rx={9} ry={4} fill="#fff" fillOpacity={0.35} />
  </g>
);
