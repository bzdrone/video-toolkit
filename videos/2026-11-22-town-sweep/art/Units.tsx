// Top-down vehicles. Each is drawn facing +x around its centre and rotated by
// its heading; turrets rotate separately. Light comes from the top left, so
// shadows are offset to the bottom right.

import type {FC} from 'react';
import type {BulletSnap, EnemyKind, UnitSnap} from '../../../lib/town-sweep/sim';
import {SPEC, UNIT_SCALE} from '../../../lib/town-sweep/sim';
import {shade} from './Town';

const deg = (a: number) => (a * 180) / Math.PI;

/** Shadow offset for a unit, rotated into its local frame so it always falls bottom-right. */
const shadowOffset = (heading: number, dist: number) => {
  const sx = 0.55 * dist;
  const sy = 0.75 * dist;
  const c = Math.cos(-heading);
  const s = Math.sin(-heading);
  return {x: sx * c - sy * s, y: sx * s + sy * c};
};

const PALETTE = {
  player: {body: '#3b8fe2', dark: '#1f4f86', light: '#8cc8ff', accent: '#ffd257'},
  tank: {body: '#b8423a', dark: '#5f1f1b', light: '#e9806f', accent: '#2b2b2b'},
  buggy: {body: '#df5a34', dark: '#7a2a16', light: '#ff9a6e', accent: '#2b2b2b'},
  wreck: {body: '#3a3634', dark: '#1d1b1a', light: '#5a5450', accent: '#222'},
};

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

type Look = (typeof PALETTE)[keyof typeof PALETTE];

const TankHull: FC<{look: Look; tread: number; enemy: boolean}> = ({look, tread, enemy}) => (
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

const TankTurret: FC<{look: Look; enemy: boolean; recoil: number}> = ({look, enemy, recoil}) => (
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

const BuggyBody: FC<{look: Look; wreck: boolean}> = ({look, wreck}) => (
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

const BuggyGun: FC<{look: Look; recoil: number}> = ({look, recoil}) => (
  <g>
    <rect x={-recoil} y={-1.5} width={15} height={3} rx={1} fill="#2a2a2a" />
    <circle r={4.2} fill={shade(look.body, -0.25)} stroke={look.dark} strokeWidth={1} />
  </g>
);

/** Brief white flash when hit, a muzzle flash when firing. */
const hitFlash = (frame: number, lastHit: number) => {
  const age = frame - lastHit;
  return age >= 0 && age < 5 ? 1 - age / 5 : 0;
};

export const UnitView: FC<{u: UnitSnap; frame: number; rapid: number; triple: number}> = ({u, frame, rapid, triple}) => {
  const enemy = u.kind !== 'player';
  const look = PALETTE[u.kind];
  const shotAge = frame - u.lastShot;
  const recoil = shotAge >= 0 && shotAge < 6 ? 4 * (1 - shotAge / 6) : 0;
  const flash = hitFlash(frame, u.lastHit);
  const sh = shadowOffset(u.heading, u.kind === 'buggy' ? 4 : 6);
  const relTurret = u.turret - u.heading;
  const muzzleLen = u.kind === 'buggy' ? 15 : enemy ? 28 : 32;
  return (
    <g transform={`translate(${u.x} ${u.y}) scale(${UNIT_SCALE})`}>
      {u.kind === 'player' && (rapid > 0 || triple > 0) && (
        <circle
          r={30 + Math.sin(frame * 0.4) * 2}
          fill={triple > 0 ? '#b56cff' : '#ff9a2e'}
          fillOpacity={0.18}
          stroke={triple > 0 ? '#d7a8ff' : '#ffc070'}
          strokeOpacity={0.7}
          strokeWidth={2}
        />
      )}
      <g transform={`rotate(${deg(u.heading)})`}>
        {u.kind === 'buggy' ? (
          <rect x={-15 + sh.x} y={-11 + sh.y} width={30} height={22} rx={5} fill="#000" fillOpacity={0.3} />
        ) : (
          <rect x={-23 + sh.x} y={-17 + sh.y} width={46} height={34} rx={6} fill="#000" fillOpacity={0.3} />
        )}
        {u.kind === 'buggy' ? <BuggyBody look={look} wreck={false} /> : <TankHull look={look} tread={u.tread} enemy={enemy} />}
        <g transform={`rotate(${deg(relTurret)})`}>
          {u.kind === 'buggy' ? <BuggyGun look={look} recoil={recoil} /> : <TankTurret look={look} enemy={enemy} recoil={recoil} />}
          {shotAge >= 0 && shotAge < 3 && (
            <g transform={`translate(${muzzleLen} 0)`}>
              <polygon points="0,-5 14,0 0,5 4,0" fill="#fff3b0" />
              <circle r={5 - shotAge} fill="#ffd25a" fillOpacity={0.8} />
            </g>
          )}
        </g>
        {flash > 0 && (
          <rect x={-22} y={-16} width={44} height={32} rx={6} fill="#fff" fillOpacity={0.65 * flash} />
        )}
      </g>
      {u.kind === 'player' && flash > 0 && (
        <circle r={34 - flash * 6} fill="none" stroke="#9feaff" strokeOpacity={flash} strokeWidth={3} />
      )}
      {enemy && u.hp < SPEC[u.kind as EnemyKind].hp && (
        <HealthPips hp={u.hp} max={SPEC[u.kind as EnemyKind].hp} />
      )}
    </g>
  );
};

const HealthPips: FC<{hp: number; max: number}> = ({hp, max}) => {
  const w = 6;
  const total = max * w + (max - 1) * 2;
  return (
    <g transform={`translate(${-total / 2} -30)`}>
      {Array.from({length: max}, (_, k) => (
        <rect key={k} x={k * (w + 2)} y={0} width={w} height={4} rx={1} fill={k < hp ? '#ff5b4a' : '#2a1513'} stroke="#000" strokeOpacity={0.5} strokeWidth={0.8} />
      ))}
    </g>
  );
};

/** A burnt-out wreck that cools and fades after a kill. */
export const WreckView: FC<{kind: EnemyKind; x: number; y: number; heading: number; turret: number; age: number}> = ({
  kind,
  x,
  y,
  heading,
  turret,
  age,
}) => {
  const fade = Math.max(0, Math.min(1, 1 - (age - 90) / 60));
  if (fade <= 0) return null;
  const look = PALETTE.wreck;
  const glow = Math.max(0, 1 - age / 45);
  return (
    <g transform={`translate(${x} ${y}) scale(${UNIT_SCALE}) rotate(${(heading * 180) / Math.PI})`}>
      <g fillOpacity={fade} strokeOpacity={fade}>
        {kind === 'buggy' ? <BuggyBody look={look} wreck /> : <TankHull look={look} tread={0} enemy />}
        {kind === 'tank' && (
          <g transform={`translate(-14 10) rotate(${((turret - heading) * 180) / Math.PI + 35})`}>
            <TankTurret look={look} enemy recoil={0} />
          </g>
        )}
        <circle r={9} fill="#ff7a2a" fillOpacity={0.6 * glow * fade} />
      </g>
    </g>
  );
};

export const BulletView: FC<{b: BulletSnap}> = ({b}) => {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  if (b.owner === 'player') {
    const color = b.power ? '#e2b4ff' : '#9ff4ff';
    const glow = b.power ? '#b56cff' : '#38c8ff';
    return (
      <g>
        <line x1={b.x - c * 22} y1={b.y - s * 22} x2={b.x} y2={b.y} stroke={glow} strokeOpacity={0.35} strokeWidth={9} strokeLinecap="round" />
        <line x1={b.x - c * 16} y1={b.y - s * 16} x2={b.x} y2={b.y} stroke={color} strokeWidth={3.5} strokeLinecap="round" />
      </g>
    );
  }
  return (
    <g>
      <line x1={b.x - c * 14} y1={b.y - s * 14} x2={b.x} y2={b.y} stroke="#ff8a3a" strokeOpacity={0.4} strokeWidth={5} strokeLinecap="round" />
      <circle cx={b.x} cy={b.y} r={8} fill="#ff6a2a" fillOpacity={0.3} />
      <circle cx={b.x} cy={b.y} r={4} fill="#ffd27a" stroke="#ff7a2a" strokeWidth={1.5} />
    </g>
  );
};
