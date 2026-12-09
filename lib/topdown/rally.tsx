// A top-down rally hatchback in the Town sweep look, first drawn for Time to
// Spare. Like the cars in cars.tsx it is drawn facing +x around its centre, in
// world units (40 long, a little shorter than a sedan), and callers rotate and
// place it. Light comes from the top left of the drawing.

import type {FC} from 'react';
import {shade} from '../color';
import {FONT, FONT_WEIGHT} from '../text';
import {shadowOffset} from './vehicles';

export const RALLY_SIZE = {len: 40, wid: 20};

/** Livery: a white shell with two diagonal stripes, a roof number and a coloured bonnet pod. */
export const RALLY_LOOK = {body: '#f2f0ea', dark: '#6f747c', light: '#ffffff', stripeA: '#1f6fd1', stripeB: '#e0392b', number: '7'};

const TYRE = '#1b1c20';
const GLASS = '#25384c';
const GLASS_LIGHT = '#4f6e8c';

/** A car-shaped drop shadow, offset bottom-right on screen whatever the heading. */
export const RallyShadow: FC<{heading: number}> = ({heading}) => {
  const {len, wid} = RALLY_SIZE;
  const sh = shadowOffset(heading, 4);
  return <rect x={-len / 2 - 1 + sh.x} y={-wid / 2 - 1 + sh.y} width={len + 2} height={wid + 2} rx={6} fill="#000" fillOpacity={0.32} />;
};

/**
 * The rally car. `steer` turns the front wheels (-1..1), `brake` lights the
 * tail, `lamps` lights the four-lamp pod on the bonnet, `dirt` (0..1) muddies
 * the lower body and `frost` (0..1) dusts it with snow.
 */
export const RallyCar: FC<{look?: typeof RALLY_LOOK; steer?: number; brake?: number; lamps?: number; dirt?: number; frost?: number}> = ({
  look = RALLY_LOOK,
  steer = 0,
  brake = 0,
  lamps = 0,
  dirt = 0,
  frost = 0,
}) => {
  const {len, wid} = RALLY_SIZE;
  const fx = len / 2 - 8;
  const rx = -len / 2 + 8;
  const y = wid / 2 - 1.2;
  const a = steer * 28;
  const tyre = (x: number, yy: number, ang: number, k: number) => (
    <rect key={k} x={-4.6} y={-2.8} width={9.2} height={5.6} rx={1.6} fill={TYRE} transform={`translate(${x} ${yy}) rotate(${ang})`} />
  );
  const half = wid / 2;
  // Body outline: squared hatchback tail, flared arches, short nose.
  const body = `M${-len / 2 + 2} ${-half + 1} L${len / 2 - 6} ${-half + 1} Q${len / 2} ${-half + 2} ${len / 2} ${-half + 6} L${len / 2} ${half - 6} Q${len / 2} ${half - 2} ${len / 2 - 6} ${half - 1} L${-len / 2 + 2} ${half - 1} Q${-len / 2} ${half - 1} ${-len / 2} ${half - 3} L${-len / 2} ${-half + 3} Q${-len / 2} ${-half + 1} ${-len / 2 + 2} ${-half + 1} Z`;
  return (
    <g>
      {[tyre(fx, -y, a, 0), tyre(fx, y, a, 1), tyre(rx, -y, 0, 2), tyre(rx, y, 0, 3)]}
      {/* Mud flaps behind each wheel. */}
      {[-1, 1].map((s) => (
        <rect key={s} x={rx - 7} y={s * y - 2.6} width={1.8} height={5.2} fill="#c9382b" />
      ))}
      {/* Wheel-arch flares. */}
      {[fx, rx].map((x) =>
        [-1, 1].map((s) => <rect key={`${x}${s}`} x={x - 6} y={s > 0 ? half - 2.6 : -half - 0.4} width={12} height={3} rx={1.4} fill={shade(look.body, -0.55)} />),
      )}
      <path d={body} fill={look.body} stroke={look.dark} strokeWidth={1.2} />
      <rect x={-len / 2 + 3} y={-half + 2.2} width={len - 9} height={3} rx={1.4} fill={look.light} fillOpacity={0.6} />
      {/* Diagonal stripes from the bonnet over the roof. */}
      <path d={`M${len / 2 - 4} ${-half + 1.5} L${len / 2 - 1} ${-half + 4} L${-6} ${half - 1} L${-11} ${half - 1} Z`} fill={look.stripeA} />
      <path d={`M${len / 2 - 1} ${-half + 7} L${len / 2} ${-half + 10} L${-1} ${half - 1} L${-4.5} ${half - 1} Z`} fill={look.stripeB} />
      {/* Rear wing across the tail. */}
      <rect x={-len / 2 - 1.5} y={-half + 1.5} width={4} height={wid - 3} rx={1} fill={shade(look.body, -0.6)} />
      {/* Rear window, roof with its scoop and number roundel, windscreen. */}
      <path d={`M-12 ${-half + 3} L-7 ${-half + 2.6} L-7 ${half - 2.6} L-12 ${half - 3} Z`} fill={GLASS} />
      <circle cx={-1} cy={0} r={5.2} fill="#ffffff" stroke="#1d1d22" strokeWidth={0.8} />
      <text x={-1} y={0.4} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={7.4} fill="#1d1d22" textAnchor="middle" dominantBaseline="central" transform="rotate(90 -1 0)">
        {look.number}
      </text>
      <rect x={-7.5} y={-2} width={3.2} height={4} rx={0.8} fill="#2b2d33" />
      <path d={`M5 ${-half + 2.4} L10 ${-half + 3.6} L10 ${half - 3.6} L5 ${half - 2.4} Z`} fill={GLASS} />
      <path d={`M6 ${-half + 3.2} L8.6 ${-half + 3.8} L8.6 -2 L6 -2 Z`} fill={GLASS_LIGHT} fillOpacity={0.7} />
      {/* Bonnet light pod: four lamps. */}
      <rect x={len / 2 - 5.5} y={-7.5} width={4} height={15} rx={1.4} fill="#1d1d22" />
      {[-5.4, -1.8, 1.8, 5.4].map((yy) => (
        <circle key={yy} cx={len / 2 - 3.5} cy={yy} r={1.5} fill={lamps > 0.5 ? '#fff6c8' : '#8f8a76'} />
      ))}
      {/* Dirt kicked up along the sills, and snow on the bonnet and roof. */}
      {dirt > 0 && (
        <g>
          <rect x={-len / 2} y={-half + 0.5} width={len} height={4} fill="#6b5233" fillOpacity={0.55 * dirt} />
          <rect x={-len / 2} y={half - 4.5} width={len} height={4} fill="#6b5233" fillOpacity={0.55 * dirt} />
          <rect x={-len / 2} y={-half + 0.5} width={5} height={wid - 1} fill="#6b5233" fillOpacity={0.5 * dirt} />
        </g>
      )}
      {frost > 0 && (
        <g fill="#ffffff" fillOpacity={0.75 * frost}>
          <rect x={-len / 2} y={-half + 1} width={len} height={3} rx={1.4} />
          <rect x={-len / 2} y={half - 4} width={len} height={3} rx={1.4} />
          <ellipse cx={len / 2 - 9} cy={-3} rx={3.2} ry={2} />
          <ellipse cx={-4} cy={5} rx={2.6} ry={1.6} />
        </g>
      )}
      {/* Head- and tail-lights. */}
      <rect x={len / 2 - 1.8} y={-half + 2.5} width={1.6} height={3.5} rx={0.6} fill="#fff4c4" />
      <rect x={len / 2 - 1.8} y={half - 6} width={1.6} height={3.5} rx={0.6} fill="#fff4c4" />
      <rect x={-len / 2 + 0.2} y={-half + 2.5} width={1.8} height={3.5} rx={0.6} fill={brake > 0.5 ? '#ff4a3a' : '#a3241e'} />
      <rect x={-len / 2 + 0.2} y={half - 6} width={1.8} height={3.5} rx={0.6} fill={brake > 0.5 ? '#ff4a3a' : '#a3241e'} />
    </g>
  );
};
