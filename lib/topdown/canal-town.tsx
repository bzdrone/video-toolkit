// Shared top-down European Canal City art pieces, promoted from
// videos/2026-12-12-town-sweep-tour so the 2D previs video and its block
// sprite sheets draw from the exact same code.

import type {FC} from 'react';

export const CANAL_COLORS = {
  ground: '#c7beaa',
  cobble: '#8a8379',
  cobbleLine: '#726c63',
  sidewalk: '#d7cfbe',
  kerb: '#a69d8c',
  courtyard: '#6e8c54',
  quay: '#cfc5b0',
  quayEdge: '#8f8675',
  waterDeep: '#266d7a',
  waterMid: '#318494',
  waterLight: '#4fa8b8',
  bridgeStone: '#cfc6b3',
  bridgeParapet: '#e4dccb',
  bridgeShadow: '#16424a',
  plazaLight: '#ddd4c1',
  plazaDark: '#c5baa4',
} as const;

export const EURO_ROOFS = ['#b6533a', '#9c3e35', '#c97b42', '#c8994c', '#536478', '#734b48', '#b86843', '#495b6e'] as const;

export type CanalBoat = {
  canalX: number;
  side: -1 | 1;
  y: number;
  len: number;
  width: number;
  hull: string;
  cabin: string;
  drifting?: boolean;
};

export type CafeUmbrella = {x: number; y: number; r: number; color: string; stripe: string};

const C = CANAL_COLORS;

/** Pointed canal barge/boat drawn around (x, y) facing north. */
export const CanalBoatView: FC<{x: number; y: number; len: number; width: number; hull: string; cabin: string}> = ({
  x,
  y,
  len,
  width,
  hull,
  cabin,
}) => {
  const hw = width / 2;
  const hl = len / 2;
  const nose = hl * 0.72;
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* Drop shadow on water */}
      <path
        d={`M0 ${-hl + 4} Q${hw + 3} ${-nose + 4} ${hw + 3} ${hl - 4} L${-hw + 3} ${hl - 4} Q${-hw + 3} ${-nose + 4} 0 ${-hl + 4} Z`}
        fill={C.bridgeShadow}
        fillOpacity={0.35}
      />
      {/* Pointed timber/painted hull */}
      <path
        d={`M0 ${-hl} Q${hw} ${-nose} ${hw} ${hl - 5} Q0 ${hl + 2} ${-hw} ${hl - 5} Q${-hw} ${-nose} 0 ${-hl} Z`}
        fill={hull}
        stroke="#241c18"
        strokeWidth={1.1}
      />
      {/* Wooden deck */}
      <rect x={-hw + 2.5} y={-hl + 9} width={width - 5} height={len - 18} rx={2.5} fill="#c49d6e" />
      {/* Painted cabin */}
      <rect x={-hw + 3.2} y={-hl + 14} width={width - 6.4} height={len * 0.42} rx={2} fill={cabin} stroke="#4a433b" strokeWidth={0.8} />
      {/* Cabin roof window */}
      <rect x={-hw + 4.5} y={-hl + 17} width={width - 9} height={5} rx={1} fill="#364a5c" />
      {/* Tiny orange lifebuoy ring */}
      <circle cx={0} cy={hl - 9} r={2.6} fill="none" stroke="#e05638" strokeWidth={1.4} />
    </g>
  );
};

/** Striped European café umbrella with a cast drop shadow. */
export const CafeUmbrellaView: FC<{u: CafeUmbrella}> = ({u}) => (
  <g>
    <circle cx={u.x + 3.5} cy={u.y + 4.5} r={u.r} fill="#000" fillOpacity={0.25} />
    <circle cx={u.x} cy={u.y} r={u.r} fill={u.color} stroke="#362c28" strokeWidth={0.9} />
    {[0, 1, 2, 3].map((k) => {
      const a = (k * Math.PI) / 2 + 0.35;
      return (
        <path
          key={k}
          d={`M${u.x} ${u.y} L${u.x + Math.cos(a) * u.r} ${u.y + Math.sin(a) * u.r} A${u.r} ${u.r} 0 0 1 ${u.x + Math.cos(a + 0.42) * u.r} ${u.y + Math.sin(a + 0.42) * u.r} Z`}
          fill={u.stripe}
        />
      );
    })}
    <circle cx={u.x} cy={u.y} r={2} fill="#e6decb" />
  </g>
);

/** Arched stone bridge spanning a vertical canal at (cx, cy). */
export const CanalBridgeView: FC<{
  cx: number;
  cy: number;
  waterHalf: number;
  quayHalf: number;
  roadHalf: number;
  deckFill?: string;
}> = ({cx, cy, waterHalf, quayHalf, roadHalf, deckFill = 'url(#canalCobble)'}) => {
  const halfW = quayHalf + 8;
  const halfH = roadHalf + 5;
  return (
    <g>
      {/* Bridge shadow falling south-east onto the canal water */}
      <rect x={cx - waterHalf} y={cy + halfH - 4} width={waterHalf * 2} height={18} fill={C.bridgeShadow} fillOpacity={0.42} />
      {/* Cobblestone bridge deck */}
      <rect x={cx - halfW} y={cy - roadHalf} width={halfW * 2} height={roadHalf * 2} fill={deckFill} />
      {/* Raised arch highlight lines across the bridge crown */}
      <line x1={cx - 10} y1={cy - roadHalf} x2={cx - 10} y2={cy + roadHalf} stroke="#fff" strokeOpacity={0.14} strokeWidth={6} />
      <line x1={cx + 12} y1={cy - roadHalf} x2={cx + 12} y2={cy + roadHalf} stroke="#000" strokeOpacity={0.12} strokeWidth={5} />
      {/* North & south stone parapets with piers */}
      {[-1, 1].map((side) => {
        const py = side < 0 ? cy - halfH : cy + roadHalf;
        return (
          <g key={side}>
            <rect x={cx - halfW} y={py} width={halfW * 2} height={5} fill={C.bridgeParapet} stroke={C.quayEdge} strokeWidth={1.2} />
            {[-halfW + 3, -18, 18, halfW - 3].map((px, k) => (
              <rect key={k} x={cx + px - 3.5} y={py - 1} width={7} height={7} rx={1} fill={C.bridgeStone} stroke={C.quayEdge} strokeWidth={1} />
            ))}
          </g>
        );
      })}
    </g>
  );
};
