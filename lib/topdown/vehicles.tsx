// Top-down vehicles, first drawn for Town sweep and shared with its sprite
// sheets. Each part is drawn facing +x around its centre, in world units;
// callers rotate and scale it. Light comes from the top left, so shadows
// fall to the bottom right (see shadowOffset).

import type {FC} from 'react';
import {shade} from '../color';

/** Degrees from radians, for SVG rotate(). */
export const deg = (a: number) => (a * 180) / Math.PI;

/**
 * Shadow offset for a unit, rotated into its local frame so it always falls
 * bottom-right on screen whatever the unit's heading.
 */
export const shadowOffset = (heading: number, dist: number) => {
  const sx = 0.55 * dist;
  const sy = 0.75 * dist;
  const c = Math.cos(-heading);
  const s = Math.sin(-heading);
  return {x: sx * c - sy * s, y: sx * s + sy * c};
};

export const PALETTE = {
  player: {body: '#3b8fe2', dark: '#1f4f86', light: '#8cc8ff', accent: '#ffd257'},
  tank: {body: '#b8423a', dark: '#5f1f1b', light: '#e9806f', accent: '#2b2b2b'},
  buggy: {body: '#df5a34', dark: '#7a2a16', light: '#ff9a6e', accent: '#2b2b2b'},
  wreck: {body: '#3a3634', dark: '#1d1b1a', light: '#5a5450', accent: '#222'},
};

export type Look = (typeof PALETTE)[keyof typeof PALETTE];

/** Track with tread bars that scroll with the distance travelled. */
const Track: FC<{y: number; len: number; w: number; tread: number}> = ({y, len, w, tread}) => {
  const spacing = 4.5;
  const off = ((tread % spacing) + spacing) % spacing;
  const bars = [];
  for (let x = -len / 2 + off; x < len / 2; x += spacing) bars.push(x);
  return (
    <g>
      <rect x={-len / 2} y={y - w / 2} width={len} height={w} rx={w * 0.45} fill="#26282d" />
      {bars.map((x, i) => (
        <line key={i} x1={-x} y1={y - w / 2 + 0.8} x2={-x} y2={y + w / 2 - 0.8} stroke="#4a4d54" strokeWidth={1.6} />
      ))}
      <rect x={-len / 2} y={y - w / 2} width={len} height={w} rx={w * 0.45} fill="none" stroke="#15161a" strokeWidth={1} />
    </g>
  );
};

export const TankHull: FC<{look: Look; tread: number; enemy: boolean}> = ({look, tread, enemy}) => (
  <g>
    <Track y={-13} len={46} w={9} tread={tread} />
    <Track y={13} len={46} w={9} tread={tread} />
    {enemy ? (
      <polygon points="-21,-10 17,-10 23,-5 23,5 17,10 -21,10" fill={look.body} stroke={look.dark} strokeWidth={1.4} />
    ) : (
      <rect x={-20} y={-11} width={41} height={22} rx={4} fill={look.body} stroke={look.dark} strokeWidth={1.4} />
    )}
    {/* Lit top-left bevel and shaded lower edge. */}
    <rect x={-17} y={-9} width={34} height={5} rx={2} fill={look.light} fillOpacity={0.45} />
    <rect x={-17} y={5} width={34} height={4} rx={2} fill={look.dark} fillOpacity={0.35} />
    {/* Engine deck grille at the rear. */}
    {[-17, -14, -11].map((x) => (
      <line key={x} x1={x} y1={-6} x2={x} y2={6} stroke={look.dark} strokeWidth={1.3} />
    ))}
    {!enemy && (
      <>
        <circle cx={19} cy={-8} r={1.8} fill="#fff6c8" />
        <circle cx={19} cy={8} r={1.8} fill="#fff6c8" />
      </>
    )}
  </g>
);

export const TankTurret: FC<{look: Look; enemy: boolean; recoil: number}> = ({look, enemy, recoil}) => (
  <g>
    <rect x={4 - recoil} y={-2.4} width={enemy ? 22 : 26} height={4.8} rx={1.2} fill={shade(look.dark, 0.15)} stroke={look.dark} strokeWidth={0.8} />
    <rect x={(enemy ? 23 : 27) - recoil} y={-3.4} width={5} height={6.8} rx={1} fill={look.dark} />
    {enemy ? (
      <polygon points="-11,-7 3,-9 10,-4 10,4 3,9 -11,7" fill={shade(look.body, -0.06)} stroke={look.dark} strokeWidth={1.3} />
    ) : (
      <>
        <rect x={-13} y={-7} width={8} height={14} rx={2.5} fill={shade(look.body, -0.12)} stroke={look.dark} strokeWidth={1.1} />
        <circle r={10} fill={shade(look.body, 0.04)} stroke={look.dark} strokeWidth={1.3} />
      </>
    )}
    <circle cx={-2} cy={-2} r={5} fill={look.light} fillOpacity={0.35} />
    <circle cx={-3} cy={2.5} r={3} fill={look.dark} fillOpacity={0.6} stroke={look.dark} strokeWidth={0.6} />
  </g>
);

export const BuggyBody: FC<{look: Look; wreck: boolean}> = ({look, wreck}) => (
  <g>
    {[[-10, -9], [-10, 9], [9, -9], [9, 9]].map(([x, y], i) => (
      <rect key={i} x={x - 4} y={y - 2.6} width={8} height={5.2} rx={1.5} fill="#1d1e22" />
    ))}
    <rect x={-15} y={-8} width={30} height={16} rx={4} fill={look.body} stroke={look.dark} strokeWidth={1.3} />
    <rect x={-13} y={-6.5} width={26} height={4} rx={2} fill={look.light} fillOpacity={0.4} />
    {!wreck && <rect x={4} y={-6} width={5} height={12} rx={1.5} fill="#2a3b4e" />}
    {/* Roll cage */}
    <rect x={-7} y={-7} width={10} height={14} rx={1.5} fill="none" stroke={look.dark} strokeWidth={1.6} />
    <rect x={13} y={-6} width={3} height={12} rx={1} fill="#333" />
  </g>
);

export const BuggyGun: FC<{look: Look; recoil: number}> = ({look, recoil}) => (
  <g>
    <rect x={-recoil} y={-1.5} width={15} height={3} rx={1} fill="#2a2a2a" />
    <circle r={4.2} fill={shade(look.body, -0.25)} stroke={look.dark} strokeWidth={1} />
  </g>
);

/** The drop shadow under a hull, offset so it falls bottom-right on screen. */
export const HullShadow: FC<{kind: 'tank' | 'buggy'; heading: number}> = ({kind, heading}) => {
  const sh = shadowOffset(heading, kind === 'buggy' ? 4 : 6);
  return kind === 'buggy' ? (
    <rect x={-15 + sh.x} y={-11 + sh.y} width={30} height={22} rx={5} fill="#000" fillOpacity={0.3} />
  ) : (
    <rect x={-23 + sh.x} y={-17 + sh.y} width={46} height={34} rx={6} fill="#000" fillOpacity={0.3} />
  );
};
