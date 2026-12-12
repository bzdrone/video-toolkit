// Top-down units as Town sweep draws them: vehicles with their shadow,
// recoil, muzzle flash, hit flash and health pips, plus wrecks and bullets.
// Promoted from videos/2026-11-22-town-sweep/art/Units.tsx when the two-town
// tour video needed the same unit rendering. The vehicle parts themselves live
// in lib/topdown/vehicles.tsx (also used by the Town sweep sprite sheets).

import type {FC} from 'react';
import {BuggyBody, BuggyGun, PALETTE, TankHull, TankTurret, deg, shadowOffset} from '../topdown/vehicles';
import type {BulletSnap, EnemyKind, UnitSnap} from './sim';
import {SPEC, UNIT_SCALE} from './sim';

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
