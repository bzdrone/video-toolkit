import type {FC} from 'react';
import {interpolate} from '../../../lib/anim';
import {hash, range} from '../../../lib/random';
import {BASE_DESTROYED} from '../timeline';
import {
  ALARM,
  ALLY,
  BASE_COLLAPSED,
  BASE_HITS,
  BUNKER1,
  BUNKER1_DESTROYED,
  BUNKER2,
  BUNKER2_DESTROYED,
  BUNKER_SHELLS,
  ENEMY_BAY,
  ENEMY_DOOR,
  FACTORY_DOOR,
  FLAK,
  NEW_SQUAD,
  SAM,
  SAM_DESTROYED,
  SAM_SITE,
  TURRET,
  TURRET_DESTROYED,
  bunkerAim,
  enemyBaseHealth,
  turretAim,
} from '../world';
import {TEAM_BLUE, TEAM_RED} from './Units';

const LIT = '#ffc56e';
const RIM = '#ffb370';

export const StructureDefs: FC = () => (
  <>
    <linearGradient id="concrete" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#6c6a62" />
      <stop offset="1" stopColor="#3a3934" />
    </linearGradient>
    <linearGradient id="allyMetal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#6d7a58" />
      <stop offset="1" stopColor="#3a4330" />
    </linearGradient>
    <linearGradient id="enemyWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#4d4248" />
      <stop offset="1" stopColor="#272125" />
    </linearGradient>
    <linearGradient id="bayGlowAlly" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stopColor="#ffcf8a" />
      <stop offset="1" stopColor="#4a3a2a" />
    </linearGradient>
    <linearGradient id="bayGlowEnemy" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stopColor="#ff8a5a" />
      <stop offset="1" stopColor="#2a1a1c" />
    </linearGradient>
    <linearGradient id="searchBeam" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#fff3c8" stopOpacity="0.55" />
      <stop offset="1" stopColor="#fff3c8" stopOpacity="0" />
    </linearGradient>
  </>
);

/** A team flag waving from a pole whose top is at (x, top). */
const Flag: FC<{x: number; top: number; color: string; t: number; dir?: 1 | -1}> = ({x, top, color, t, dir = 1}) => {
  const edge: string[] = [];
  const bottom: string[] = [];
  for (let i = 0; i <= 6; i++) {
    const wave = Math.sin(t * 0.25 - i * 0.8) * 5 * (i / 6);
    edge.push(`${x + dir * (2 + i * 13)},${top + 2 + wave}`);
    bottom.unshift(`${x + dir * (2 + i * 13)},${top + 46 + wave}`);
  }
  return <polygon points={[...edge, ...bottom].join(' ')} fill={color} />;
};

/** Rolling shutter covering [x0, x1] from `top` to the ground, rolled up by `open` (0..1). */
const Shutter: FC<{x0: number; x1: number; top: number; open: number; color: string}> = ({x0, x1, top, open, color}) => {
  const h = -top * (1 - open);
  if (h <= 1) return null;
  return (
    <g>
      <rect x={x0} y={top} width={x1 - x0} height={h} fill={color} />
      {Array.from({length: Math.floor(h / 9)}, (_, i) => (
        <rect key={i} x={x0} y={top + h - 9 * (i + 1)} width={x1 - x0} height={1.5} fill="#000" opacity={0.3} />
      ))}
    </g>
  );
};

const doorOpen = (t: number, door: {open: number; done: number}) => interpolate(t, [door.open, door.done], [0, 1]);

/* ------------------------------------------------------------- Allied base */

/** Everything at the allied base drawn behind the new tank. */
export const AllyBaseBack: FC<{t: number}> = ({t}) => {
  const {factory: f, barracks: b, pad} = ALLY;
  const blink = Math.floor(t / 10) % 2 === 0;
  const barracksLit = t > NEW_SQUAD.spawn - 10 && t < NEW_SQUAD.spawn + NEW_SQUAD.every * NEW_SQUAD.size + 20;
  return (
    <g>
      {/* HQ */}
      <rect x={40} y={-128} width={190} height={128} fill="url(#concrete)" />
      <rect x={34} y={-136} width={202} height={10} fill="#4a4943" />
      <rect x={226} y={-128} width={4} height={128} fill={RIM} opacity={0.5} />
      {[60, 105, 150, 195].map((wx) => (
        <rect key={wx} x={wx} y={-104} width={26} height={14} fill={LIT} opacity={0.85} />
      ))}
      <rect x={110} y={-56} width={34} height={56} fill="#22231f" />
      <rect x={40} y={-30} width={190} height={6} fill={TEAM_BLUE} />
      <line x1={200} y1={-136} x2={200} y2={-270} stroke="#2a2a26" strokeWidth={3} />
      <circle cx={200} cy={-270} r={3} fill={blink ? '#ff4a3d' : '#5a1b17'} />
      <g transform="translate(80 -144)">
        <ellipse rx={20 * Math.abs(Math.cos(t * 0.05))} ry={12} fill="#7d7c74" />
        <rect x={-2} y={0} width={4} height={10} fill="#3a3934" />
      </g>
      <rect x={250} y={-300} width={4} height={300} fill="#2a2a26" />
      <Flag x={254} top={-298} color={TEAM_BLUE} t={t} />

      {/* Factory interior, seen through the open bay */}
      <rect x={f.bay0} y={-112} width={f.bay1 - f.bay0} height={112} fill="url(#bayGlowAlly)" />
      <rect x={f.bay0} y={-112} width={f.bay1 - f.bay0} height={14} fill="#2a2520" />

      {/* Barracks: a Quonset hut */}
      <path d={`M ${b.x0} 0 L ${b.x0} -40 Q ${b.x0} -104 ${(b.x0 + b.x1) / 2} -104 Q ${b.x1} -104 ${b.x1} -40 L ${b.x1} 0 Z`} fill="url(#allyMetal)" />
      {Array.from({length: 9}, (_, i) => {
        const x = b.x0 + 12 + i * 18;
        return <line key={i} x1={x} y1={-4} x2={x} y2={-40 - 58 * Math.sin((Math.PI * (x - b.x0)) / (b.x1 - b.x0))} stroke="#2a3020" strokeWidth={1.5} opacity={0.5} />;
      })}
      <path d={`M ${(b.x0 + b.x1) / 2} -104 Q ${b.x1} -104 ${b.x1} -40`} fill="none" stroke={RIM} strokeWidth={2.5} opacity={0.6} />
      <rect x={b.door - 16} y={-50} width={32} height={50} fill={barracksLit ? '#ffcf8a' : '#1e2118'} />
      <rect x={b.door - 20} y={-54} width={40} height={5} fill="#2a3020" />
      <rect x={b.x0 + 20} y={-30} width={b.x1 - b.x0 - 40} height={5} fill={TEAM_BLUE} opacity={0.8} />

      {/* Helipad */}
      <polygon points={`${pad.x - 96},${pad.y + 10} ${pad.x + 96},${pad.y + 10} ${pad.x + 84},${pad.y - 2} ${pad.x - 84},${pad.y - 2}`} fill="#4c4a44" />
      <g fill="#e8e2d0" fillOpacity={0.85}>
        <rect x={pad.x - 22} y={pad.y + 1} width={6} height={7} />
        <rect x={pad.x + 16} y={pad.y + 1} width={6} height={7} />
        <rect x={pad.x - 16} y={pad.y + 3.5} width={32} height={2} />
      </g>
      {[-86, -43, 0, 43, 86].map((dx, i) => (
        <circle key={dx} cx={pad.x + dx} cy={pad.y + 9} r={2.5} fill={(Math.floor(t / 6) + i) % 5 === 0 ? '#ffe08a' : '#6a5a2a'} />
      ))}

      {/* Floodlight mast and fuel tanks */}
      <line x1={1140} y1={0} x2={1140} y2={-210} stroke="#2a2a26" strokeWidth={4} />
      <rect x={1126} y={-218} width={28} height={10} fill="#3a3934" />
      <circle cx={1140} cy={-206} r={30} fill="url(#fireGlow)" opacity={0.5} />
      {[1200, 1280].map((x) => (
        <g key={x}>
          <rect x={x - 34} y={-46} width={68} height={40} rx={20} fill="url(#concrete)" />
          <rect x={x - 30} y={-8} width={6} height={8} fill="#2a2a26" />
          <rect x={x + 24} y={-8} width={6} height={8} fill="#2a2a26" />
        </g>
      ))}
    </g>
  );
};

/** Factory front: drawn over the new tank so it rolls out of the bay. */
export const AllyFactoryFront: FC<{t: number}> = ({t}) => {
  const f = ALLY.factory;
  const open = doorOpen(t, FACTORY_DOOR);
  const beacon = t < 130 && Math.floor(t / 5) % 2 === 0;
  const teeth: string[] = [];
  for (let x = f.x0, i = 0; x < f.x1; x += 40, i++) teeth.push(`${x},${-f.height} ${x + 30},${-f.height - 26} ${x + 40},${-f.height}`);
  return (
    <g>
      <rect x={320} y={-260} width={24} height={110} fill="#4a4943" />
      <rect x={316} y={-266} width={32} height={8} fill="#3a3934" />
      <polygon points={teeth.join(' ')} fill="#4f5a40" />
      <path d={`M ${f.x0} 0 L ${f.x0} ${-f.height} L ${f.x1} ${-f.height} L ${f.x1} 0 L ${f.bay1} 0 L ${f.bay1} -112 L ${f.bay0} -112 L ${f.bay0} 0 Z`} fill="url(#allyMetal)" />
      <rect x={f.x1 - 4} y={-f.height} width={4} height={f.height} fill={RIM} opacity={0.6} />
      {Array.from({length: 6}, (_, i) => (
        <line key={i} x1={f.x0} y1={-20 - i * 22} x2={f.bay0} y2={-20 - i * 22} stroke="#2a3020" strokeWidth={1.2} opacity={0.5} />
      ))}
      {[300, 350, 400].map((x) => (
        <rect key={x} x={x} y={-130} width={26} height={12} fill={LIT} opacity={0.8} />
      ))}
      <rect x={f.x0} y={-48} width={f.bay0 - f.x0} height={8} fill={TEAM_BLUE} />
      <polygon points={`${f.bay0 + 8},-122 ${f.bay1 - 8},-122 ${f.bay1 - 8},-116 ${f.bay0 + 8},-116`} fill="#e0b33a" />
      <Shutter x0={f.bay0} x1={f.bay1} top={-112} open={open} color="#59634a" />
      <circle cx={(f.bay0 + f.bay1) / 2} cy={-132} r={6} fill={beacon ? '#ffb020' : '#6a4a10'} />
      {beacon && <circle cx={(f.bay0 + f.bay1) / 2} cy={-132} r={34} fill="url(#fireGlow)" />}
    </g>
  );
};

/* -------------------------------------------------------------- AA turret */

export const Turret: FC<{t: number}> = ({t}) => {
  const dead = t >= TURRET_DESTROYED;
  const aim = turretAim(t);
  const lastFlak = Math.max(-Infinity, ...FLAK.filter((f) => f.fire <= t).map((f) => f.fire));
  const flash = !dead && t - lastFlak < 3;
  return (
    <g transform={`translate(${TURRET.x} ${TURRET.y})`}>
      <ellipse cx={0} cy={2} rx={84} ry={7} fill="#000" opacity={0.35} />
      {Array.from({length: 7}, (_, i) => (
        <ellipse key={i} cx={-66 + i * 22} cy={-8} rx={14} ry={9} fill={i % 2 ? '#6e5e46' : '#5c4d3a'} />
      ))}
      {Array.from({length: 6}, (_, i) => (
        <ellipse key={i} cx={-55 + i * 22} cy={-22} rx={14} ry={9} fill={i % 2 ? '#5c4d3a' : '#6e5e46'} />
      ))}
      <rect x={-24} y={-52} width={48} height={28} rx={3} fill={dead ? '#221c1e' : 'url(#enemyWall)'} />
      <g transform={`translate(0 -58) rotate(${aim})`}>
        <rect x={0} y={-7} width={66} height={4} fill={dead ? '#1d1819' : '#2a2326'} />
        <rect x={0} y={3} width={66} height={4} fill={dead ? '#1d1819' : '#2a2326'} />
        <rect x={-16} y={-13} width={32} height={26} rx={5} fill={dead ? '#2a2224' : '#4f4247'} />
        {!dead && <rect x={-16} y={-2} width={32} height={4} fill={TEAM_RED} />}
        {flash && (
          <g transform="translate(70 0)">
            <circle r={22} fill="url(#blastGlow)" />
            <polygon points="0,-6 20,0 0,6" fill="#fff4c2" />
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

/** The enemy factory interior, drawn behind the enemy tank and infantry. */
export const EnemyBaseBack: FC<{t: number}> = ({t}) =>
  t >= BASE_COLLAPSED ? null : (
    <g>
      <rect x={ENEMY_BAY.x0} y={-110} width={ENEMY_BAY.x1 - ENEMY_BAY.x0} height={110} fill="url(#bayGlowEnemy)" />
    </g>
  );

const Bunker: FC<{x: number; y: number; t: number; destroyed: number; seedBase: number}> = ({x, y, t, destroyed, seedBase}) => {
  const dead = t >= destroyed;
  const last = Math.max(-Infinity, ...BUNKER_SHELLS.filter((s) => s.seed >= seedBase && s.seed < seedBase + 100 && s.fire <= t).map((s) => s.fire));
  const age = t - last;
  const recoil = !dead && age < 6 ? (1 - age / 6) * 6 : 0;
  const aim = dead ? 200 : bunkerAim({x, y});
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform={`rotate(${aim}) translate(${recoil} 0)`}>
        <rect x={0} y={-3} width={40} height={6} fill={dead ? '#1a1516' : '#2a2326'} />
        <rect x={34} y={-4} width={8} height={8} fill={dead ? '#1a1516' : '#211b1d'} />
      </g>
      <path d="M -22 14 L -22 -6 Q -20 -14 -8 -15 L 16 -15 Q 22 -14 22 -6 L 22 14 Z" fill={dead ? '#1f1a1c' : 'url(#enemyWall)'} />
      <rect x={-16} y={-4} width={22} height={4} fill="#120e10" />
      {!dead && <rect x={-22} y={6} width={44} height={3} fill={TEAM_RED} />}
      {!dead && age < 3 && (
        <g transform={`rotate(${aim}) translate(46 0)`}>
          <circle r={24} fill="url(#blastGlow)" />
          <polygon points="0,-6 22,0 0,6" fill="#fff4c2" />
        </g>
      )}
    </g>
  );
};

const SamLauncher: FC<{t: number}> = ({t}) => {
  const dead = t >= SAM_DESTROYED;
  const fired = t >= SAM.fire;
  return (
    <g transform={`translate(${SAM_SITE.x} ${SAM_SITE.y + 8})${dead ? ' rotate(14)' : ''}`}>
      <rect x={-20} y={-8} width={40} height={10} fill={dead ? '#1f1a1c' : '#3e3539'} />
      <g transform="rotate(-38)">
        <rect x={-6} y={-22} width={46} height={10} rx={3} fill={dead ? '#1f1a1c' : '#5a4e53'} />
        <rect x={-6} y={-10} width={46} height={10} rx={3} fill={dead ? '#1f1a1c' : '#5a4e53'} />
        {!fired && <polygon points="40,-20 48,-17 40,-14" fill={TEAM_RED} />}
        <polygon points="40,-8 48,-5 40,-2" fill={dead ? '#1f1a1c' : TEAM_RED} />
      </g>
    </g>
  );
};

export const EnemyBaseFront: FC<{t: number}> = ({t}) => {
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
  const alarmOn = t >= ALARM && Math.floor(t / 6) % 2 === 0;
  const open = doorOpen(t, ENEMY_DOOR);
  const searchAngle = 200 + Math.sin(t * 0.03) * 22;
  const scorches = BASE_HITS.filter((h) => h.impact <= t);

  return (
    <g transform={`translate(0 ${sink})`}>
      <ellipse cx={3770} cy={4} rx={260} ry={10} fill="#000" opacity={0.35} />

      {/* Searchlight from the tower */}
      {t < SAM_DESTROYED && (
        <g transform={`translate(3832 -300) rotate(${searchAngle})`}>
          <polygon points="0,0 700,-70 700,70" fill="url(#searchBeam)" />
        </g>
      )}

      {/* Factory block with its bay facing the allies */}
      <path d="M 3600 0 L 3600 -140 L 3810 -140 L 3810 0 L 3700 0 L 3700 -110 L 3606 -110 L 3606 0 Z" fill="url(#enemyWall)" />
      <polygon points="3594,-140 3700,-168 3816,-140" fill="#2f282c" />
      <line x1={3700} y1={-168} x2={3816} y2={-140} stroke={RIM} strokeWidth={3} opacity={0.7} />
      <rect x={3806} y={-140} width={4} height={140} fill={RIM} opacity={0.55} />
      {Array.from({length: 7}, (_, i) => (
        <rect
          key={i}
          x={3614 + i * 26}
          y={-130}
          width={14}
          height={9}
          fill={LIT}
          opacity={hash(i, Math.floor(t / 4)) < 1 - hp * 0.3 && hash(i, 3) > 0.7 - hp ? 0.15 : 0.9}
        />
      ))}
      <Shutter x0={ENEMY_BAY.x0} x1={ENEMY_BAY.x1} top={-110} open={open} color="#4a4045" />
      {Array.from({length: 9}, (_, i) => (
        <polygon
          key={i}
          points={`${3606 + i * 10.4},-118 ${3614 + i * 10.4},-118 ${3610 + i * 10.4},-110 ${3602 + i * 10.4},-110`}
          fill={i % 2 ? '#1a1416' : '#e0b33a'}
        />
      ))}
      <rect x={3700} y={-40} width={110} height={8} fill="#b13a33" />
      {[3640, 3780].map((x) => (
        <g key={x}>
          <circle cx={x} cy={-146} r={5} fill={alarmOn ? '#ff3b30' : '#5a1b17'} />
          {alarmOn && <circle cx={x} cy={-146} r={30} fill="url(#fireGlow)" />}
        </g>
      ))}

      {/* Outer walls */}
      <polygon points="3540,0 3548,-58 3600,-58 3604,0" fill="url(#enemyWall)" />
      <rect x={3900} y={-50} width={92} height={50} fill="url(#enemyWall)" />
      <rect x={3988} y={-50} width={4} height={50} fill={RIM} opacity={0.5} />

      {/* Command tower */}
      <polygon points="3830,0 3838,-290 3892,-290 3900,0" fill="url(#enemyWall)" />
      <polygon points="3888,-290 3892,-290 3900,0 3895,0" fill={RIM} opacity={0.6} />
      <rect x={3824} y={-334} width={84} height={44} fill="#2f282c" />
      <rect x={3830} y={-322} width={72} height={12} fill={LIT} opacity={hp > 0.2 ? 0.9 : alarmOn ? 0.6 : 0.15} />
      <line x1={3896} y1={-334} x2={3896} y2={-396} stroke="#2f282c" strokeWidth={3} />
      <rect x={3840} y={-200} width={50} height={8} fill="#b13a33" />
      <circle cx={3832} cy={-300} r={7} fill="#fff3c8" opacity={t < SAM_DESTROYED ? 1 : 0.2} />

      {/* Flag */}
      <rect x={3958} y={-380} width={4} height={330} fill="#2a2328" />
      <Flag x={3962} top={-380} color={TEAM_RED} t={t} />

      {/* Defences */}
      <Bunker x={BUNKER1.x} y={BUNKER1.y} t={t} destroyed={BUNKER1_DESTROYED} seedBase={800} />
      <Bunker x={BUNKER2.x} y={BUNKER2.y} t={t} destroyed={BUNKER2_DESTROYED} seedBase={900} />
      <SamLauncher t={t} />

      {/* Battle damage */}
      {scorches.map((h, i) => (
        <circle key={i} cx={h.to.x} cy={h.to.y} r={range(12, 24, h.seed, 9)} fill="#0f0b0b" opacity={0.6} />
      ))}
    </g>
  );
};
