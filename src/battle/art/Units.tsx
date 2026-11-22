import type {FC} from 'react';
import {range} from '../random';

export const TEAM_BLUE = '#49a6e8';

const ALLY = {
  track: '#262622',
  trackLight: '#4a4a40',
  wheel: '#3b3d33',
  hull: '#5f6b3e',
  hullDark: '#434c2b',
  turret: '#56613a',
  barrel: '#3f4730',
  rim: '#d39a63',
  team: TEAM_BLUE,
};

const WRECK = {
  track: '#1b1716',
  trackLight: '#2a2321',
  wheel: '#221c1b',
  hull: '#3a2f2c',
  hullDark: '#2a2220',
  turret: '#332926',
  barrel: '#251e1c',
  rim: '#6b4a3a',
  team: '#5b2a26',
};

/* -------------------------------------------------------------------- Tank */

export const Tank: FC<{
  x: number;
  y: number;
  scale: number;
  t: number;
  moving?: boolean;
  shotAge?: number;
  wreck?: boolean;
  seed?: number;
}> = ({x, y, scale, t, moving = false, shotAge = Infinity, wreck = false, seed = 0}) => {
  const pal = wreck ? WRECK : ALLY;
  const recoil = shotAge < 8 ? (1 - shotAge / 8) ** 2 : 0;
  const bob = moving ? Math.sin(t * 0.9 + seed) * 1.2 : 0;
  const wheelRot = (x / 11) * (180 / Math.PI);

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx={0} cy={2} rx={98} ry={7} fill="#000" opacity={0.35} />

      {moving &&
        Array.from({length: 6}, (_, k) => {
          const age = (t + k * 5 + seed * 3) % 30;
          return (
            <circle
              key={k}
              cx={-92 - age * 1.4}
              cy={-6 - age * 0.6}
              r={6 + age * 0.5}
              fill="#7a5f45"
              opacity={0.35 * (1 - age / 30)}
            />
          );
        })}

      {/* Tracks and road wheels */}
      <rect x={-88} y={-30} width={176} height={30} rx={15} fill={pal.track} />
      <line
        x1={-76}
        y1={-28}
        x2={76}
        y2={-28}
        stroke={pal.trackLight}
        strokeWidth={3}
        strokeDasharray="8 6"
        strokeDashoffset={wreck ? 0 : -x}
      />
      {[-62, -31, 0, 31, 62].map((wx) => (
        <g key={wx} transform={`translate(${wx} -14) rotate(${wreck ? 0 : wheelRot})`}>
          <circle r={11} fill={pal.wheel} />
          <line x1={-8} x2={8} stroke={pal.track} strokeWidth={2.5} />
          <line y1={-8} y2={8} stroke={pal.track} strokeWidth={2.5} />
        </g>
      ))}

      <g transform={`translate(0 ${bob})`}>
        {/* Hull */}
        <polygon points="-90,-26 92,-26 78,-50 -80,-50" fill={pal.hull} />
        <polygon points="-90,-26 92,-26 88,-32 -88,-32" fill={pal.hullDark} />
        <line x1={-80} y1={-50} x2={78} y2={-50} stroke={pal.rim} strokeWidth={2} opacity={0.6} />
        <line x1={78} y1={-50} x2={92} y2={-26} stroke={pal.rim} strokeWidth={2.5} opacity={0.8} />

        {/* Turret, barrel with recoil */}
        <g transform={`translate(${-recoil * 3} 0)${wreck ? ' rotate(14 0 -62)' : ''}`}>
          <rect x={22 - recoil * 16} y={-68} width={96} height={8} fill={pal.barrel} />
          <rect x={108 - recoil * 16} y={-70} width={14} height={12} rx={2} fill={pal.barrel} />
        </g>
        <path d="M -42 -50 L -36 -74 L 18 -77 L 36 -58 L 36 -50 Z" fill={pal.turret} />
        <line x1={18} y1={-77} x2={36} y2={-58} stroke={pal.rim} strokeWidth={2.5} opacity={0.8} />
        <rect x={-30} y={-66} width={40} height={6} fill={pal.team} />
        <rect x={-24} y={-82} width={18} height={6} rx={2} fill={pal.hullDark} />
        {!wreck && <line x1={-34} y1={-74} x2={-46} y2={-122} stroke="#1d1f18" strokeWidth={2} />}

        {/* Muzzle flash and smoke */}
        {shotAge < 3 && (
          <g transform="translate(126 -64)">
            <circle r={34} fill="url(#blastGlow)" />
            <polygon points="0,-12 34,0 0,12 8,0" fill="#fff4c2" />
            <polygon points="0,-6 22,-20 10,0 22,20 0,6" fill="#ffc861" />
          </g>
        )}
        {shotAge < 30 &&
          [0, 1, 2].map((k) => {
            const a = shotAge - k * 2;
            if (a < 0) return null;
            return (
              <circle
                key={k}
                cx={128 + a * 1.6 + k * 6}
                cy={-64 - a * 1.1}
                r={8 + a * 0.9}
                fill="#b9aca0"
                opacity={0.55 * (1 - a / 30)}
              />
            );
          })}
      </g>
    </g>
  );
};

/* ----------------------------------------------------------------- Soldier */

export const Soldier: FC<{x: number; y: number; moving: boolean; phase: number; firing: boolean; seed: number}> = ({
  x,
  y,
  moving,
  phase,
  firing,
  seed,
}) => {
  const ink = '#24281c';
  const scale = range(0.95, 1.08, seed, 3);
  if (moving) {
    const swing = Math.sin(phase) * 0.5;
    const bounce = Math.abs(Math.cos(phase)) * 1.5;
    const leg = (a: number) => `M 0 -18 L ${Math.sin(a) * 14} ${-18 + Math.cos(a) * 18}`;
    return (
      <g transform={`translate(${x} ${y - bounce}) scale(${scale})`}>
        <ellipse cx={0} cy={bounce + 1} rx={10} ry={2.5} fill="#000" opacity={0.3} />
        <path d={leg(swing)} stroke={ink} strokeWidth={5} strokeLinecap="round" fill="none" />
        <path d={leg(-swing)} stroke={ink} strokeWidth={5} strokeLinecap="round" fill="none" />
        <line x1={0} y1={-18} x2={3} y2={-34} stroke={ink} strokeWidth={6} strokeLinecap="round" />
        <rect x={-6} y={-34} width={6} height={10} rx={2} fill="#3b402c" />
        <line x1={-2} y1={-30} x2={18} y2={-33} stroke="#151711" strokeWidth={3} strokeLinecap="round" />
        <circle cx={4} cy={-40} r={5} fill="#c99a7a" />
        <path d="M -2 -41 A 6.5 6.5 0 0 1 11 -41 Z" fill={TEAM_BLUE} />
      </g>
    );
  }
  // Kneeling and firing
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx={0} cy={1} rx={11} ry={2.5} fill="#000" opacity={0.3} />
      <path d="M -6 0 L -2 -12 L 10 -12 L 12 0" stroke={ink} strokeWidth={5} strokeLinecap="round" fill="none" />
      <line x1={-2} y1={-12} x2={2} y2={-26} stroke={ink} strokeWidth={6} strokeLinecap="round" />
      <rect x={-7} y={-26} width={6} height={10} rx={2} fill="#3b402c" />
      <line x1={0} y1={-23} x2={22} y2={-25} stroke="#151711" strokeWidth={3} strokeLinecap="round" />
      <circle cx={4} cy={-32} r={5} fill="#c99a7a" />
      <path d="M -2 -33 A 6.5 6.5 0 0 1 11 -33 Z" fill={TEAM_BLUE} />
      {firing && (
        <>
          <polygon points="23,-28 33,-25 23,-22" fill="#ffe08a" />
          <line x1={34} y1={-25} x2={90} y2={-28} stroke="#fff2b0" strokeWidth={1.5} opacity={0.7} />
        </>
      )}
    </g>
  );
};
