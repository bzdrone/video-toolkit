import type {FC} from 'react';
import {hash, range} from '../random';
import {BASE_DESTROYED} from '../timeline';
import {
  BASE_COLLAPSED,
  BASE_HITS,
  FLAK,
  TURRET,
  TURRET_DESTROYED,
  enemyBaseHealth,
  turretAim,
} from '../world';

const ENEMY_RED = '#d6453d';
const WALL = '#3b3238';
const WALL_DARK = '#2a2328';
const RIM = '#c56a42';
const LIT = '#ffb35c';

/* -------------------------------------------------------------- AA turret */

export const Turret: FC<{t: number}> = ({t}) => {
  const dead = t >= TURRET_DESTROYED;
  const aim = turretAim(t);
  const lastFlak = Math.max(-Infinity, ...FLAK.filter((f) => f.fire <= t).map((f) => f.fire));
  const flash = !dead && t - lastFlak < 3;
  return (
    <g transform={`translate(${TURRET.x} ${TURRET.y})`}>
      <ellipse cx={0} cy={2} rx={84} ry={7} fill="#000" opacity={0.35} />
      {/* Sandbag ring */}
      {Array.from({length: 7}, (_, i) => (
        <ellipse key={i} cx={-66 + i * 22} cy={-8} rx={14} ry={9} fill={i % 2 ? '#6a5a44' : '#5c4d3a'} />
      ))}
      {Array.from({length: 6}, (_, i) => (
        <ellipse key={i} cx={-55 + i * 22} cy={-22} rx={14} ry={9} fill={i % 2 ? '#5c4d3a' : '#6a5a44'} />
      ))}
      <rect x={-22} y={-50} width={44} height={26} fill={dead ? '#221c1e' : WALL} />
      <g transform={`translate(0 -58) rotate(${aim})`}>
        <rect x={0} y={-7} width={64} height={4} fill={dead ? '#1d1819' : '#2a2326'} />
        <rect x={0} y={3} width={64} height={4} fill={dead ? '#1d1819' : '#2a2326'} />
        <rect x={-15} y={-12} width={30} height={24} rx={4} fill={dead ? '#2a2224' : '#4a3b40'} />
        {!dead && <rect x={-15} y={-2} width={30} height={4} fill={ENEMY_RED} />}
        {flash && (
          <g transform="translate(68 0)">
            <circle r={20} fill="url(#blastGlow)" />
            <polygon points="0,-6 18,0 0,6" fill="#fff4c2" />
          </g>
        )}
      </g>
    </g>
  );
};

/* ------------------------------------------------------------- Enemy base */

const RUBBLE = (() => {
  const pts = ['3530,4'];
  for (let x = 3540, i = 0; x <= 3995; x += 18, i++) {
    const tower = x > 3820 && x < 3905;
    const h = tower ? range(90, 150, i, 2) : range(18, 72, i, 1);
    pts.push(`${x},${(-h).toFixed(1)}`);
  }
  pts.push('4005,4');
  return pts.join(' ');
})();

const Flag: FC<{t: number}> = ({t}) => {
  const top: string[] = [];
  const bottom: string[] = [];
  for (let i = 0; i <= 6; i++) {
    const wave = Math.sin(t * 0.25 - i * 0.8) * 5 * (i / 6);
    top.push(`${3962 + i * 13},${-378 + wave}`);
    bottom.unshift(`${3962 + i * 13},${-334 + wave}`);
  }
  return <polygon points={[...top, ...bottom].join(' ')} fill={ENEMY_RED} />;
};

export const EnemyBase: FC<{t: number}> = ({t}) => {
  if (t >= BASE_COLLAPSED) {
    return (
      <g>
        <polygon points={RUBBLE} fill="#2a2224" />
        <polygon points="3600,0 3640,-46 3700,-30 3760,-58 3800,-20 3820,0" fill="#3a2f33" />
        <g stroke="#1a1416" strokeWidth={6} strokeLinecap="round">
          <line x1={3640} y1={-20} x2={3690} y2={-96} />
          <line x1={3720} y1={-10} x2={3700} y2={-84} />
          <line x1={3760} y1={-30} x2={3800} y2={-110} />
        </g>
        <line x1={3960} y1={0} x2={4010} y2={-150} stroke="#2a2328" strokeWidth={6} />
      </g>
    );
  }

  const hp = enemyBaseHealth(t);
  const sink = t > BASE_DESTROYED ? (t - BASE_DESTROYED) * 8 : 0;
  const alarm = Math.floor(t / 6) % 2 === 0;
  const scorches = BASE_HITS.filter((h) => h.impact <= t);

  return (
    <g transform={`translate(0 ${sink})`}>
      <ellipse cx={3770} cy={4} rx={260} ry={10} fill="#000" opacity={0.35} />

      {/* Outer walls */}
      <polygon points="3540,0 3548,-58 3600,-58 3604,0" fill={WALL_DARK} />
      {[3548, 3566, 3584].map((x) => (
        <rect key={x} x={x} y={-68} width={10} height={10} fill={WALL_DARK} />
      ))}
      <rect x={3900} y={-50} width={92} height={50} fill={WALL_DARK} />

      {/* Factory block */}
      <rect x={3600} y={-140} width={210} height={140} fill={WALL} />
      <polygon points="3594,-140 3700,-168 3816,-140" fill={WALL_DARK} />
      <line x1={3700} y1={-168} x2={3816} y2={-140} stroke={RIM} strokeWidth={3} opacity={0.7} />
      <rect x={3806} y={-140} width={4} height={140} fill={RIM} opacity={0.6} />
      {Array.from({length: 8}, (_, i) => (
        <rect
          key={i}
          x={3614 + i * 24}
          y={-128}
          width={14}
          height={9}
          fill={LIT}
          opacity={hash(i, Math.floor(t / 4)) < 1 - hp * 0.2 && hash(i, 3) > 0.62 - hp ? 0.15 : 0.9}
        />
      ))}
      <rect x={3640} y={-96} width={110} height={96} fill="#1a1416" />
      {Array.from({length: 7}, (_, i) => (
        <line key={i} x1={3640} y1={-84 + i * 13} x2={3750} y2={-84 + i * 13} stroke="#2c2428" strokeWidth={3} />
      ))}
      {Array.from({length: 11}, (_, i) => (
        <polygon
          key={i}
          points={`${3640 + i * 10},-104 ${3648 + i * 10},-104 ${3644 + i * 10},-96 ${3636 + i * 10},-96`}
          fill={i % 2 ? '#1a1416' : '#e0b33a'}
        />
      ))}
      <circle cx={3695} cy={-114} r={5} fill={alarm ? '#ff3b30' : '#5a1b17'} />
      {alarm && <circle cx={3695} cy={-114} r={22} fill="url(#fireGlow)" />}
      <rect x={3600} y={-40} width={210} height={8} fill="#b13a33" />

      {/* Command tower */}
      <polygon points="3830,0 3838,-290 3892,-290 3900,0" fill={WALL} />
      <polygon points="3888,-290 3892,-290 3900,0 3895,0" fill={RIM} opacity={0.6} />
      <rect x={3824} y={-330} width={82} height={40} fill={WALL_DARK} />
      <rect x={3830} y={-318} width={70} height={12} fill={LIT} opacity={hp > 0.2 ? 0.9 : alarm ? 0.6 : 0.15} />
      <line x1={3884} y1={-330} x2={3884} y2={-392} stroke={WALL_DARK} strokeWidth={3} />
      <ellipse cx={3846} cy={-338} rx={18 * Math.abs(Math.cos(t * 0.08))} ry={10} fill="#56484e" />
      <rect x={3840} y={-200} width={50} height={8} fill="#b13a33" />

      {/* Flag */}
      <rect x={3958} y={-380} width={4} height={330} fill="#2a2328" />
      <Flag t={t} />

      {/* Battle damage */}
      {scorches.map((h, i) => (
        <circle
          key={i}
          cx={h.to.x}
          cy={h.to.y}
          r={range(12, 24, h.seed, 9)}
          fill="#0f0b0b"
          opacity={0.6}
        />
      ))}
    </g>
  );
};
