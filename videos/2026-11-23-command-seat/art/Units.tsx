// The hardware, seen from above and facing +x: the player's vehicle, the scout,
// the tank, the harvester, the enemy vehicles and the base. Each unit has a
// silhouette (drawn as its cast shadow) and its art. The player's bloc is
// teal, the rival bloc red.

import type {FC} from 'react';
import {C, LINE} from '../../../lib/command-seat/palette';

const deg = (rad: number) => ((rad * 180) / Math.PI).toFixed(2);

/* -------------------------------------------------------------- Player */

export const PlayerShadow: FC = () => (
  <>
    <rect x={-70} y={-52} width={140} height={104} rx={26} />
    <rect x={0} y={-8} width={80} height={16} />
  </>
);

/** Treads with marks that roll with distance travelled (`odo`, world units). */
const Treads: FC<{x0: number; x1: number; y: number; h: number; odo: number; fill?: string}> = ({x0, x1, y, h, odo, fill = C.ink}) => {
  const step = 16;
  const off = ((odo % step) + step) % step;
  const marks: number[] = [];
  for (let x = x0 + 8 - off; x < x1 - 4; x += step) if (x > x0 + 4) marks.push(x);
  return (
    <>
      {[y, -y - h].map((yy) => (
        <g key={yy}>
          <rect x={x0} y={yy} width={x1 - x0} height={h} rx={h / 2.2} fill={fill} />
          {marks.map((x) => (
            <rect key={x} x={x} y={yy + 3} width={5} height={h - 6} fill={C.navyLight} />
          ))}
        </g>
      ))}
    </>
  );
};

export const PlayerVehicle: FC<{turret: number; odo: number; flash?: number}> = ({turret, odo, flash = 0}) => (
  <g>
    <Treads x0={-70} x1={70} y={28} h={24} odo={odo} />
    <rect x={-62} y={-38} width={124} height={76} rx={28} fill={C.teal} stroke={C.ink} strokeWidth={LINE} />
    <rect x={-54} y={-30} width={60} height={60} rx={20} fill="url(#dots-teal)" fillOpacity={0.7} />
    <rect x={14} y={-36} width={14} height={72} fill={C.cream} />
    {/* player marker: an amber chevron on the rear deck */}
    <polygon points="-52,-18 -34,0 -52,18 -44,18 -26,0 -44,-18" fill={C.amber} stroke={C.ink} strokeWidth={2.5} />
    <circle cx={56} cy={-24} r={6} fill={C.amberLight} stroke={C.ink} strokeWidth={2.5} />
    <circle cx={56} cy={24} r={6} fill={C.amberLight} stroke={C.ink} strokeWidth={2.5} />
    <g transform={`rotate(${deg(turret)})`}>
      <rect x={10} y={-8} width={74} height={16} rx={4} fill={C.navy} stroke={C.ink} strokeWidth={3} />
      <rect x={72} y={-11} width={16} height={22} rx={3} fill={C.navy} stroke={C.ink} strokeWidth={3} />
      {flash > 0 && <MuzzleFlash x={92} size={flash} />}
      <circle r={30} fill={C.cream} stroke={C.ink} strokeWidth={LINE} />
      <circle r={30} fill="url(#dots-ink-fine)" fillOpacity={0.25} />
      <circle cx={-8} cy={-6} r={10} fill={C.navy} stroke={C.ink} strokeWidth={3} />
      <circle cx={-10} cy={-8} r={3.5} fill={C.tealLight} />
    </g>
  </g>
);

/* -------------------------------------------------------------- Scout */

const SCOUT_BODY = 'M -42,-26 L 18,-28 Q 52,-22 52,0 Q 52,22 18,28 L -42,26 Q -52,0 -42,-26 Z';

export const ScoutShadow: FC = () => (
  <>
    <path d={SCOUT_BODY} />
    <rect x={-40} y={-42} width={84} height={84} rx={20} />
  </>
);

export const Scout: FC<{turret: number; frame: number; flash?: number}> = ({turret, frame, flash = 0}) => (
  <g>
    {[-28, 28].map((x) =>
      [-36, 36].map((y) => <rect key={`${x},${y}`} x={x - 13} y={y - 8} width={26} height={16} rx={7} fill={C.ink} />),
    )}
    <path d={SCOUT_BODY} fill={C.teal} stroke={C.ink} strokeWidth={LINE} />
    <path d="M -42,-26 L -10,-27 L -10,27 L -42,26 Q -52,0 -42,-26 Z" fill="url(#dots-teal)" fillOpacity={0.7} />
    <ellipse cx={26} cy={0} rx={15} ry={17} fill={C.amberLight} stroke={C.ink} strokeWidth={3} />
    <path d="M 20,-10 Q 30,-8 34,0" fill="none" stroke={C.white} strokeWidth={3} strokeLinecap="round" />
    {/* the sensor dish, always turning */}
    <g transform={`translate(-22 0) rotate(${(frame * 9) % 360})`}>
      <circle r={15} fill={C.cream} stroke={C.ink} strokeWidth={3} />
      <rect x={-2} y={-15} width={4} height={30} fill={C.ink} />
      <circle r={4} fill={C.red} />
    </g>
    <g transform={`rotate(${deg(turret)})`}>
      <rect x={20} y={-4} width={44} height={8} rx={3} fill={C.navy} stroke={C.ink} strokeWidth={2.5} />
      {flash > 0 && <MuzzleFlash x={66} size={flash * 0.7} />}
    </g>
  </g>
);

/* --------------------------------------------------------------- Tank */

export const TankShadow: FC = () => (
  <>
    <rect x={-78} y={-58} width={156} height={116} rx={22} />
    <rect x={0} y={-9} width={104} height={18} />
  </>
);

export const Tank: FC<{turret: number; odo: number; flash?: number}> = ({turret, odo, flash = 0}) => (
  <g>
    <Treads x0={-78} x1={78} y={32} h={26} odo={odo} />
    <rect x={-70} y={-42} width={140} height={84} rx={18} fill={C.tealDark} stroke={C.ink} strokeWidth={LINE} />
    <rect x={-60} y={-32} width={120} height={64} rx={12} fill={C.teal} />
    <rect x={-60} y={-32} width={50} height={64} rx={12} fill="url(#dots-teal)" fillOpacity={0.7} />
    <g transform={`rotate(${deg(turret)})`}>
      <rect x={14} y={-9} width={88} height={18} rx={4} fill={C.navy} stroke={C.ink} strokeWidth={3} />
      <rect x={90} y={-12} width={16} height={24} rx={3} fill={C.navy} stroke={C.ink} strokeWidth={3} />
      {flash > 0 && <MuzzleFlash x={110} size={flash} />}
      <rect x={-32} y={-30} width={64} height={60} rx={18} fill={C.tealLight} stroke={C.ink} strokeWidth={LINE} />
      <rect x={-24} y={-22} width={18} height={44} rx={6} fill={C.cream} />
    </g>
  </g>
);

/* ---------------------------------------------------------- Harvester */

export const HarvesterShadow: FC = () => (
  <>
    <rect x={-80} y={-58} width={160} height={116} rx={20} />
    <rect x={70} y={-40} width={34} height={80} />
  </>
);

/** `load` is how full the hopper is (0..1); `dig` animates the scoop while mining. */
export const Harvester: FC<{load: number; dig: number}> = ({load, dig}) => (
  <g>
    {[-52, -8, 36].map((x) =>
      [-48, 48].map((y) => <circle key={`${x},${y}`} cx={x} cy={y} r={15} fill={C.ink} stroke={C.navyLight} strokeWidth={4} />),
    )}
    {/* the scoop */}
    <g transform={`translate(${82 + Math.sin(dig) * 6} 0)`}>
      <rect x={0} y={-42} width={18} height={84} rx={5} fill={C.amber} stroke={C.ink} strokeWidth={3.5} />
      {[-30, -15, 0, 15, 30].map((y) => (
        <polygon key={y} points={`18,${y - 5} 28,${y} 18,${y + 5}`} fill={C.cream} stroke={C.ink} strokeWidth={2} />
      ))}
    </g>
    <rect x={-74} y={-44} width={132} height={88} rx={16} fill={C.cream} stroke={C.ink} strokeWidth={LINE} />
    <rect x={-74} y={-44} width={132} height={14} rx={6} fill="url(#dots-teal)" fillOpacity={0.6} />
    <rect x={-74} y={30} width={132} height={14} rx={6} fill="url(#dots-teal)" fillOpacity={0.6} />
    {/* the hopper, filling with ore */}
    <rect x={-64} y={-28} width={78} height={56} rx={8} fill={C.navy} stroke={C.ink} strokeWidth={3} />
    {load > 0.02 && <rect x={-60} y={-24} width={70 * Math.min(1, load)} height={48} rx={5} fill={C.amber} />}
    {load > 0.02 && <rect x={-60} y={-24} width={70 * Math.min(1, load)} height={48} rx={5} fill="url(#dots-cream)" fillOpacity={0.5} />}
    {/* the cab */}
    <rect x={34} y={-36} width={46} height={72} rx={14} fill={C.teal} stroke={C.ink} strokeWidth={LINE} />
    <rect x={56} y={-24} width={16} height={48} rx={6} fill={C.amberLight} stroke={C.ink} strokeWidth={3} />
  </g>
);

/* -------------------------------------------------------------- Enemy */

const ENEMY_HULL = '-66,-40 38,-40 68,-14 68,14 38,40 -66,40';

export const EnemyShadow: FC = () => (
  <>
    <rect x={-72} y={-56} width={144} height={112} rx={8} />
    <rect x={0} y={-12} width={96} height={24} />
  </>
);

export const Enemy: FC<{turret: number; odo: number; flash?: number}> = ({turret, odo, flash = 0}) => (
  <g>
    <Treads x0={-72} x1={64} y={32} h={24} odo={odo} />
    <polygon points={ENEMY_HULL} fill={C.red} stroke={C.ink} strokeWidth={LINE} strokeLinejoin="round" />
    <polygon points="-58,-32 -10,-32 -10,32 -58,32" fill="url(#dots-red)" fillOpacity={0.8} />
    <polygon points="44,-22 60,-8 60,8 44,22" fill={C.redDark} />
    <g transform={`rotate(${deg(turret)})`}>
      {[-10, 10].map((y) => (
        <rect key={y} x={16} y={y - 5} width={78} height={10} rx={3} fill={C.ink} />
      ))}
      {flash > 0 && <MuzzleFlash x={98} size={flash} hot={C.redLight} />}
      <polygon points="-30,-18 -14,-32 18,-32 32,-14 32,14 18,32 -14,32 -30,18" fill={C.redDark} stroke={C.ink} strokeWidth={LINE} strokeLinejoin="round" />
      {/* the rival bloc's mark: a cream triangle */}
      <polygon points="-14,-14 14,0 -14,14" fill={C.cream} />
    </g>
  </g>
);

/* --------------------------------------------------------------- Wreck */

export const Wreck: FC<{seed: number}> = ({seed}) => (
  <g>
    <circle r={96} fill={C.ink} fillOpacity={0.18} />
    <circle r={96} fill="url(#dots-ink)" fillOpacity={0.55} />
    <g transform={`rotate(${(seed * 47) % 360})`}>
      <polygon points="-60,-34 30,-38 58,-6 34,36 -56,30" fill={C.navyDeep} stroke={C.ink} strokeWidth={LINE} strokeLinejoin="round" />
      <polygon points="-40,-20 0,-24 6,10 -36,16" fill={C.redDark} />
      <rect x={20} y={-30} width={70} height={10} rx={3} fill={C.ink} transform="rotate(28)" />
    </g>
  </g>
);

/* ------------------------------------------------------- Muzzle flash */

export const MuzzleFlash: FC<{x: number; size: number; hot?: string}> = ({x, size, hot = C.amberLight}) => {
  const s = 26 * size;
  return (
    <g transform={`translate(${x} 0)`}>
      <polygon points={`0,${-s * 0.6} ${s * 1.6},0 0,${s * 0.6} ${s * 0.3},0`} fill={C.amber} stroke={C.ink} strokeWidth={2.5} />
      <polygon points={`${s * 0.1},${-s * 0.3} ${s},0 ${s * 0.1},${s * 0.3}`} fill={hot} />
    </g>
  );
};

/* ---------------------------------------------------------------- Base */

/** The forward base, centred on the factory. `door` is how far the factory door is open (0..1). */
export const Base: FC<{door: number; frame: number; build: number}> = ({door, frame, build}) => (
  <g>
    {/* cast shadows */}
    <g fill={C.ink} fillOpacity={0.25} transform="translate(22 28)">
      <rect x={-160} y={-120} width={320} height={240} rx={34} />
      <circle cx={-150} cy={-170} r={78} />
      <circle cx={-250} cy={70} r={62} />
      <rect x={30} y={-250} width={20} height={130} />
    </g>
    {/* walkway tubes between the modules */}
    <rect x={-250} y={50} width={110} height={36} rx={14} fill={C.creamDark} stroke={C.ink} strokeWidth={LINE} />
    <rect x={-168} y={-190} width={36} height={100} rx={14} fill={C.creamDark} stroke={C.ink} strokeWidth={LINE} />
    {/* domes */}
    <circle cx={-150} cy={-170} r={78} fill={C.cream} stroke={C.ink} strokeWidth={LINE} />
    <circle cx={-150} cy={-170} r={78} fill="url(#dots-ink-fine)" fillOpacity={0.25} />
    <circle cx={-170} cy={-190} r={46} fill={C.creamLight} />
    <circle cx={-182} cy={-202} r={14} fill={C.white} />
    <circle cx={-250} cy={70} r={62} fill={C.tealLight} stroke={C.ink} strokeWidth={LINE} />
    <circle cx={-266} cy={54} r={34} fill={C.white} fillOpacity={0.5} />
    {/* the factory */}
    <rect x={-160} y={-120} width={320} height={240} rx={34} fill={C.navy} stroke={C.ink} strokeWidth={LINE} />
    <rect x={-138} y={-98} width={250} height={196} rx={22} fill={C.teal} />
    {[-70, -10, 50].map((y) => (
      <rect key={y} x={-138} y={y - 16} width={250} height={14} fill="url(#dots-teal)" fillOpacity={0.9} />
    ))}
    {/* the player's bloc emblem: a circle with an orbit */}
    <circle cx={-14} cy={0} r={50} fill={C.cream} stroke={C.ink} strokeWidth={LINE} />
    <circle cx={-14} cy={0} r={22} fill={C.teal} stroke={C.ink} strokeWidth={3} />
    <ellipse cx={-14} cy={0} rx={46} ry={16} fill="none" stroke={C.ink} strokeWidth={4} transform="rotate(-25 -14 0)" />
    <circle cx={26} cy={-18} r={6} fill={C.amber} stroke={C.ink} strokeWidth={2} />
    {/* the door on the east side, sliding open */}
    <rect x={124} y={-62} width={44} height={124} rx={6} fill={C.navyDeep} stroke={C.ink} strokeWidth={LINE} />
    {build > 0 && build < 1 && <rect x={128} y={-58} width={36} height={116} fill={C.amber} fillOpacity={0.35 + 0.25 * Math.sin(frame * 0.6)} />}
    <rect x={126} y={-60} width={40} height={60 * (1 - door)} fill={C.amber} />
    <rect x={126} y={0 + 60 * door} width={40} height={60 * (1 - door)} fill={C.amber} />
    <rect x={126} y={-60} width={40} height={60 * (1 - door)} fill="url(#dots-ink-fine)" fillOpacity={0.3} />
    <rect x={126} y={0 + 60 * door} width={40} height={60 * (1 - door)} fill="url(#dots-ink-fine)" fillOpacity={0.3} />
    {/* radio mast with a turning dish */}
    <rect x={30} y={-250} width={20} height={130} fill={C.cream} stroke={C.ink} strokeWidth={4} />
    <g transform={`translate(40 -250) rotate(${(frame * 2) % 360})`}>
      <ellipse rx={36} ry={14} fill={C.creamLight} stroke={C.ink} strokeWidth={4} />
      <circle r={5} fill={C.red} />
    </g>
    {/* a beacon light that blinks on the beat */}
    <circle cx={-150} cy={-170} r={9} fill={Math.floor(frame / 15) % 2 ? C.red : C.redDark} stroke={C.ink} strokeWidth={2.5} />
  </g>
);

/** The landing pad the player's vehicle drops onto. */
export const Pad: FC = () => (
  <g>
    <circle r={130} fill={C.creamDark} stroke={C.ink} strokeOpacity={0.6} strokeWidth={4} />
    <circle r={104} fill="none" stroke={C.amber} strokeWidth={10} strokeDasharray="34 20" />
    <circle r={130} fill="url(#dots-ink-fine)" fillOpacity={0.15} />
  </g>
);
