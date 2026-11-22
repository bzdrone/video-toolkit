import type {FC, ReactElement} from 'react';
import {noise, range} from '../../../lib/random';

export const TEAM_BLUE = '#49a6e8';
export const TEAM_RED = '#d6453d';

type Palette = {
  id: string;
  track: string;
  trackLight: string;
  wheelDark: string;
  wheelLight: string;
  hub: string;
  hullTop: string;
  hullBottom: string;
  turretTop: string;
  turretBottom: string;
  dark: string;
  rim: string;
  highlight: string;
  team: string;
};

const PALETTES: Record<'ally' | 'enemy' | 'wreck', Palette> = {
  ally: {
    id: 'ally',
    track: '#1c1c19',
    trackLight: '#4a4a40',
    wheelDark: '#25261f',
    wheelLight: '#5b5e4b',
    hub: '#7a7f63',
    hullTop: '#94a062',
    hullBottom: '#4b5631',
    turretTop: '#9aa666',
    turretBottom: '#525e37',
    dark: '#30361f',
    rim: '#ffb370',
    highlight: '#d3dc98',
    team: TEAM_BLUE,
  },
  enemy: {
    id: 'enemy',
    track: '#1c1a1b',
    trackLight: '#48403f',
    wheelDark: '#262022',
    wheelLight: '#5a4f52',
    hub: '#7a6c70',
    hullTop: '#7a6d70',
    hullBottom: '#3a3034',
    turretTop: '#82757a',
    turretBottom: '#40363a',
    dark: '#2a2226',
    rim: '#ffb370',
    highlight: '#b4a6aa',
    team: TEAM_RED,
  },
  wreck: {
    id: 'wreck',
    track: '#151211',
    trackLight: '#2a2321',
    wheelDark: '#1a1514',
    wheelLight: '#352c29',
    hub: '#3f3431',
    hullTop: '#463a35',
    hullBottom: '#1f1917',
    turretTop: '#4a3d38',
    turretBottom: '#221b19',
    dark: '#181312',
    rim: '#8a5a40',
    highlight: '#5a4a44',
    team: '#3a2220',
  },
};

/** Gradients for every unit palette; include once inside <defs>. */
export const UnitDefs: FC = () => (
  <>
    {Object.values(PALETTES).map((p) => (
      <g key={p.id}>
        <linearGradient id={`hull-${p.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.hullTop} />
          <stop offset="1" stopColor={p.hullBottom} />
        </linearGradient>
        <linearGradient id={`turret-${p.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.turretTop} />
          <stop offset="0.55" stopColor={p.turretBottom} />
          <stop offset="1" stopColor={p.dark} />
        </linearGradient>
        <radialGradient id={`wheel-${p.id}`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor={p.wheelLight} />
          <stop offset="1" stopColor={p.wheelDark} />
        </radialGradient>
        <linearGradient id={`barrel-${p.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.highlight} />
          <stop offset="0.35" stopColor={p.turretBottom} />
          <stop offset="1" stopColor={p.dark} />
        </linearGradient>
      </g>
    ))}
    <linearGradient id="soldier-ally" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#5f6a42" />
      <stop offset="1" stopColor="#3a4127" />
    </linearGradient>
    <linearGradient id="soldier-enemy" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#6a5a5e" />
      <stop offset="1" stopColor="#3b3135" />
    </linearGradient>
  </>
);

/* -------------------------------------------------------------------- Tank */

const WHEELS = [-63, -38, -13, 12, 37, 62];
const ROLLERS = [-50, -10, 30, 70];

export type TankVariant = 'ally' | 'enemy' | 'wreck';

/**
 * A main battle tank, drawn facing right (facing -1 mirrors it). Origin is on
 * the ground at the centre of the tracks; the muzzle is at (158, -71).
 */
export const Tank: FC<{
  x: number;
  y: number;
  scale: number;
  t: number;
  moving?: boolean;
  shotAge?: number;
  variant?: TankVariant;
  facing?: 1 | -1;
  seed?: number;
}> = ({x, y, scale, t, moving = false, shotAge = Infinity, variant = 'ally', facing = 1, seed = 0}) => {
  const p = PALETTES[variant];
  const wreck = variant === 'wreck';
  const recoil = shotAge < 8 ? (1 - shotAge / 8) ** 2 : 0;
  const bob = moving ? Math.sin(t * 0.9 + seed) * 1.1 : 0;
  const travel = x * facing;
  const wheelRot = (travel / 13) * (180 / Math.PI);
  const sway = (noise(t * 0.15, seed + 5) - 0.5) * 10 + (moving ? Math.sin(t * 0.5 + seed) * 3 : 0);

  return (
    <g transform={`translate(${x} ${y}) scale(${facing * scale} ${scale})`}>
      <ellipse cx={0} cy={2} rx={110} ry={8} fill="#000" opacity={0.4} />

      {moving &&
        Array.from({length: 7}, (_, k) => {
          const age = (t + k * 4.3 + seed * 3) % 30;
          return (
            <circle
              key={`d${k}`}
              cx={-100 - age * 1.6}
              cy={-6 - age * 0.7}
              r={6 + age * 0.6}
              fill="#8a6c4e"
              opacity={0.3 * (1 - age / 30)}
            />
          );
        })}
      {(moving || !wreck) &&
        Array.from({length: 4}, (_, k) => {
          const age = (t * (moving ? 1.4 : 0.7) + k * 7 + seed * 5) % 28;
          return (
            <circle
              key={`e${k}`}
              cx={-98 - age * 1.2}
              cy={-52 - age * 1.1}
              r={4 + age * 0.45}
              fill="#3a3634"
              opacity={(moving ? 0.35 : 0.15) * (1 - age / 28)}
            />
          );
        })}

      {/* Running gear */}
      <path
        d="M -88 -36 L 90 -36 Q 106 -36 106 -20 Q 106 -2 88 -2 L -88 -2 Q -106 -2 -106 -20 Q -106 -36 -88 -36 Z"
        fill={p.track}
      />
      <line x1={-90} y1={-35} x2={90} y2={-35} stroke={p.trackLight} strokeWidth={4} strokeDasharray="6 5" strokeDashoffset={wreck ? 0 : -travel} />
      <line x1={-90} y1={-3} x2={90} y2={-3} stroke={p.trackLight} strokeWidth={4} strokeDasharray="6 5" strokeDashoffset={wreck ? 0 : travel} />
      {[
        {cx: 90, r: 13},
        {cx: -90, r: 12},
      ].map((s) => (
        <g key={s.cx} transform={`translate(${s.cx} -19) rotate(${wreck ? 0 : wheelRot})`}>
          <circle r={s.r} fill={`url(#wheel-${p.id})`} />
          {Array.from({length: 8}, (_, k) => (
            <rect key={k} x={-2} y={-s.r - 2} width={4} height={5} fill={p.wheelDark} transform={`rotate(${k * 45})`} />
          ))}
          <circle r={4} fill={p.hub} />
        </g>
      ))}
      {ROLLERS.map((rx) => (
        <circle key={rx} cx={rx} cy={-31} r={4} fill={p.wheelLight} />
      ))}
      {WHEELS.map((wx) => (
        <g key={wx} transform={`translate(${wx} -15) rotate(${wreck ? 0 : wheelRot})`}>
          <circle r={13} fill={`url(#wheel-${p.id})`} />
          <circle r={9} fill="none" stroke={p.wheelDark} strokeWidth={1.5} />
          <circle r={4.5} fill={p.hub} />
          {[0, 90, 180, 270].map((a) => (
            <circle key={a} cx={6.5} cy={0} r={1.2} fill={p.wheelDark} transform={`rotate(${a})`} />
          ))}
        </g>
      ))}

      <g transform={`translate(0 ${bob})`}>
        {/* Side skirt */}
        <path d="M -102 -46 L 104 -46 L 100 -27 L -98 -27 Z" fill={`url(#hull-${p.id})`} />
        <line x1={-98} y1={-27.5} x2={100} y2={-27.5} stroke={p.dark} strokeWidth={2} opacity={0.7} />
        {[-50, 0, 50].map((sx) => (
          <line key={sx} x1={sx} y1={-45} x2={sx} y2={-28} stroke={p.dark} strokeWidth={1.2} opacity={0.5} />
        ))}

        {/* Upper hull */}
        <path d="M -106 -46 L -100 -60 L 68 -62 L 112 -48 L 106 -46 Z" fill={`url(#hull-${p.id})`} />
        <line x1={-100} y1={-60} x2={68} y2={-62} stroke={p.highlight} strokeWidth={1.5} opacity={0.6} />
        <line x1={68} y1={-62} x2={112} y2={-48} stroke={p.rim} strokeWidth={2.5} opacity={wreck ? 0.3 : 0.85} />
        <rect x={98} y={-55} width={7} height={4} rx={1} fill={wreck ? p.dark : '#f4e2b0'} />
        {[-94, -88, -82].map((gx) => (
          <line key={gx} x1={gx} y1={-58} x2={gx} y2={-49} stroke={p.dark} strokeWidth={1.5} />
        ))}
        <line x1={-40} y1={-63} x2={10} y2={-64} stroke={p.dark} strokeWidth={2.5} strokeLinecap="round" />

        {/* Gun and turret */}
        <g transform={`translate(${-recoil * 3} 0)${wreck ? ' rotate(10 30 -70)' : ''}`}>
          <g transform={`translate(${-recoil * 16} 0)`}>
            <polygon points="62,-75 158,-73 158,-69 62,-67" fill={`url(#barrel-${p.id})`} />
            <rect x={96} y={-76} width={18} height={10} rx={4} fill={p.turretBottom} />
            <rect x={148} y={-76} width={12} height={10} rx={2} fill={p.dark} />
          </g>
          <rect x={52} y={-80} width={14} height={20} rx={4} fill={p.dark} />
          <path d="M -62 -60 L -56 -84 Q -52 -92 -40 -93 L 24 -94 Q 40 -92 50 -80 L 58 -68 L 54 -60 Z" fill={`url(#turret-${p.id})`} />
          <path d="M 24 -94 Q 40 -92 50 -80 L 58 -68" fill="none" stroke={p.rim} strokeWidth={2.5} opacity={wreck ? 0.3 : 0.85} />
          <line x1={-54} y1={-86} x2={22} y2={-93} stroke={p.highlight} strokeWidth={1.5} opacity={0.55} />
          <rect x={-78} y={-86} width={18} height={20} fill="none" stroke={p.dark} strokeWidth={2} />
          <line x1={-78} y1={-76} x2={-60} y2={-76} stroke={p.dark} strokeWidth={1.5} />
          {/* Team markings */}
          <polygon points="-34,-76 -22,-76 -16,-70 -22,-64 -34,-64 -28,-70" fill={p.team} />
          <polygon points="-50,-76 -38,-76 -32,-70 -38,-64 -50,-64 -44,-70" fill={p.team} opacity={0.8} />
          {/* Cupola, hatch, machine gun, smoke dischargers */}
          <path d="M -36 -93 Q -34 -105 -22 -106 Q -10 -105 -8 -93 Z" fill={p.turretBottom} />
          <rect x={-30} y={-110} width={10} height={5} rx={1} fill={p.dark} />
          {!wreck && <line x1={-16} y1={-101} x2={16} y2={-103} stroke={p.dark} strokeWidth={3} strokeLinecap="round" />}
          <ellipse cx={10} cy={-94} rx={11} ry={2.5} fill={p.dark} />
          {[34, 40, 46].map((dx, k) => (
            <circle key={dx} cx={dx} cy={-88 + k * 2} r={2.3} fill={p.dark} />
          ))}
          {!wreck && (
            <>
              <path d={`M -48 -92 Q ${-50 + sway * 0.3} -125 ${-54 + sway} -160`} fill="none" stroke="#1d1f18" strokeWidth={1.8} />
              <polygon points={`${-54 + sway},-160 ${-54 + sway - 16},-156 ${-54 + sway},-151`} fill={p.team} />
            </>
          )}
        </g>

        {/* Muzzle flash and smoke */}
        {shotAge < 3 && (
          <g transform="translate(164 -71)">
            <circle r={40} fill="url(#blastGlow)" />
            <polygon points="0,-13 40,0 0,13 9,0" fill="#fff4c2" />
            <polygon points="0,-7 26,-22 12,0 26,22 0,7" fill="#ffc861" />
          </g>
        )}
        {shotAge < 30 &&
          [0, 1, 2, 3].map((k) => {
            const a = shotAge - k * 2;
            if (a < 0) return null;
            return (
              <circle
                key={k}
                cx={166 + a * 1.6 + k * 7}
                cy={-71 - a * 1.1 + (k % 2) * 6}
                r={9 + a * 0.9}
                fill="#bdb0a4"
                opacity={0.55 * (1 - a / 30)}
              />
            );
          })}
      </g>
    </g>
  );
};

/* ----------------------------------------------------------------- Soldier */

const SKIN = '#c99a7a';

/** Two-segment leg from the hip: thigh angle and knee bend in radians. */
const leg = (thigh: number, bend: number) => {
  const knee = {x: Math.sin(thigh) * 13, y: -24 + Math.cos(thigh) * 13};
  const shin = thigh - bend;
  const foot = {x: knee.x + Math.sin(shin) * 13, y: knee.y + Math.cos(shin) * 13};
  return {knee, foot};
};

export const Soldier: FC<{
  x: number;
  y: number;
  moving: boolean;
  phase: number;
  firing: boolean;
  seed: number;
  facing?: 1 | -1;
  opacity?: number;
  down?: number;
}> = ({x, y, moving, phase, firing, seed, facing = 1, opacity = 1, down = 0}) => {
  const ally = facing === 1;
  const cloth = `url(#soldier-${ally ? 'ally' : 'enemy'})`;
  const ink = ally ? '#2a301c' : '#2c2427';
  const helmet = ally ? '#3f7fb0' : '#b0443c';
  const s = range(0.95, 1.08, seed, 3);
  const pose = moving && down === 0 ? 'walk' : 'kneel';

  let body: ReactElement;
  if (pose === 'walk') {
    const swing = Math.sin(phase) * 0.55;
    const bounce = Math.abs(Math.cos(phase)) * 1.5;
    const legs = [0, Math.PI].map((off) => {
      const a = Math.sin(phase + off) * 0.55;
      const bend = Math.max(0, Math.sin(phase + off + 1.2)) * 0.9;
      return leg(a, bend);
    });
    body = (
      <g transform={`translate(0 ${-bounce})`}>
        {legs.map(({knee, foot}, k) => (
          <g key={k} strokeOpacity={k === 1 ? 0.85 : 1} fillOpacity={k === 1 ? 0.85 : 1}>
            <path d={`M 0 -24 L ${knee.x} ${knee.y} L ${foot.x} ${foot.y}`} stroke={cloth} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <rect x={foot.x - 2} y={foot.y - 3} width={8} height={4} rx={1.5} fill={ink} />
          </g>
        ))}
        <rect x={-9} y={-43} width={7} height={13} rx={2} fill={ink} />
        <path d="M -3 -25 L 1 -43 L 8 -43 L 6 -25 Z" fill={cloth} />
        <rect x={-1} y={-36} width={8} height={4} fill={ink} opacity={0.6} />
        <path d={`M 4 -41 L ${10 + swing * 2} -33 L 17 -35`} stroke={cloth} strokeWidth={4} strokeLinecap="round" fill="none" />
        <line x1={-3} y1={-35} x2={24} y2={-38} stroke="#151711" strokeWidth={3} strokeLinecap="round" />
        <rect x={8} y={-37} width={3} height={6} fill="#151711" />
        <circle cx={6} cy={-48} r={5} fill={SKIN} />
        <path d="M -0.5 -48.5 Q 0 -56 6.5 -56 Q 13 -56 13 -48.5 Z" fill={helmet} />
        <line x1={-1.5} y1={-48.5} x2={14} y2={-48.5} stroke={ink} strokeWidth={1.5} />
      </g>
    );
  } else {
    body = (
      <g>
        <path d="M 0 -15 L 11 -15 L 13 0" stroke={cloth} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M 0 -15 L -7 -2 L 2 0" stroke={cloth} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <rect x={10} y={-3} width={8} height={4} rx={1.5} fill={ink} />
        <rect x={-9} y={-34} width={7} height={13} rx={2} fill={ink} />
        <path d="M -3 -15 L 1 -34 L 8 -34 L 6 -15 Z" fill={cloth} />
        <path d="M 5 -32 L 12 -28 L 18 -29" stroke={cloth} strokeWidth={4} strokeLinecap="round" fill="none" />
        <line x1={0} y1={-30} x2={27} y2={-31} stroke="#151711" strokeWidth={3} strokeLinecap="round" />
        <circle cx={7} cy={-39} r={5} fill={SKIN} />
        <path d="M 0.5 -39.5 Q 1 -47 7.5 -47 Q 14 -47 14 -39.5 Z" fill={helmet} />
        {firing && (
          <>
            <circle cx={30} cy={-31} r={7} fill="url(#blastGlow)" />
            <polygon points="27,-34 38,-31 27,-28" fill="#ffe08a" />
            <line x1={38} y1={-31} x2={100} y2={-34} stroke="#fff2b0" strokeWidth={1.5} opacity={0.7} />
          </>
        )}
      </g>
    );
  }

  return (
    <g opacity={opacity < 1 ? opacity : undefined} transform={`translate(${x} ${y}) scale(${facing * s} ${s})`}>
      <ellipse cx={2} cy={1} rx={12 + down * 14} ry={2.5} fill="#000" opacity={0.3} />
      <g transform={`rotate(${-82 * down} 0 0) translate(${-6 * down} 0)`}>{body}</g>
    </g>
  );
};
