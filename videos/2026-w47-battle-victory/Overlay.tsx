// Screen-space overlays drawn in pixels on top of the world: HUD, flash,
// vignette and the victory card. `u` scales everything with the frame size.

import type {FC, ReactNode} from 'react';
import {ease, interpolate, spring} from '../../lib/anim';
import {BASE_DESTROYED, FPS, VICTORY_CARD, simTime} from './timeline';
import {
  ALLY_BASE_X,
  ALLY_TANK_DESTROYED,
  BATTLEFIELD_LENGTH,
  DOOMED_TANK,
  ENEMY_BASE_X,
  ENEMY_TANK_DESTROYED,
  FLARES,
  GUN_BURSTS,
  LIFTOFF,
  NEW_SQUAD,
  NEW_TANK,
  ROCKETS,
  ROTOR_SPOOL,
  TANKS,
  TURRET,
  TURRET_DESTROYED,
  allySoldiers,
  cameraX,
  enemyBaseHealth,
  enemySoldiers,
  enemyTankX,
  heliPos,
  newTankX,
  rotorSpeed,
  tankX,
} from './world';

// System fonts, no font files bundled. Arial Black is the intended face; the
// rest are fallbacks for systems without it.
export const FONT = 'Arial Black, Arial, Helvetica, Liberation Sans, DejaVu Sans, sans-serif';
const WEIGHT = 900;
const BLUE = '#49a6e8';
const RED = '#e5483f';
const GOLD = '#ffd36b';
const TEXT = '#f3ead8';

export type Screen = {frame: number; width: number; height: number};
const scaleOf = ({width, height}: Screen) => Math.min(width, height) / 1080;

export const OverlayDefs: FC = () => (
  <>
    <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.75">
      <stop offset="0.6" stopColor="#000" stopOpacity="0" />
      <stop offset="1" stopColor="#000" stopOpacity="0.55" />
    </radialGradient>
    <linearGradient id="band" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#080810" stopOpacity="0" />
      <stop offset="0.2" stopColor="#080810" stopOpacity="0.72" />
      <stop offset="0.8" stopColor="#080810" stopOpacity="0.72" />
      <stop offset="1" stopColor="#080810" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="rule" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor={GOLD} stopOpacity="0" />
      <stop offset="0.5" stopColor={GOLD} stopOpacity="1" />
      <stop offset="1" stopColor={GOLD} stopOpacity="0" />
    </linearGradient>
    <filter id="glow" x="-20%" y="-50%" width="140%" height="200%">
      <feGaussianBlur stdDeviation="14" />
    </filter>
  </>
);

/** Text with a soft drop shadow. */
const Label: FC<{
  x: number;
  y: number;
  size: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  spacing?: number;
  children: ReactNode;
}> = ({x, y, size, fill = TEXT, anchor = 'start', spacing = 0.16, children}) => {
  const common = {fontFamily: FONT, fontWeight: WEIGHT, fontSize: size, letterSpacing: size * spacing, textAnchor: anchor};
  return (
    <>
      <text x={x + size * 0.06} y={y + size * 0.1} fill="#000" opacity={0.6} {...common}>
        {children}
      </text>
      <text x={x} y={y} fill={fill} {...common}>
        {children}
      </text>
    </>
  );
};

/* --------------------------------------------------------------------- HUD */

const BaseBar: FC<{x: number; y: number; label: string; value: number; color: string; right?: boolean; dim?: boolean; u: number}> = ({
  x,
  y,
  label,
  value,
  color,
  right = false,
  dim = false,
  u,
}) => {
  const w = 300 * u;
  const h = 16 * u;
  const fillW = Math.max(0, (w - 4 * u) * value);
  return (
    <g>
      <Label x={right ? x + w : x} y={y + 18 * u} size={18 * u} anchor={right ? 'end' : 'start'}>
        {label}
      </Label>
      <Label x={right ? x : x + w} y={y + 18 * u} size={18 * u} anchor={right ? 'start' : 'end'} fill={color} spacing={0.05}>
        {`${Math.round(value * 100)}%`}
      </Label>
      <rect x={x} y={y + 28 * u} width={w} height={h} rx={3 * u} fill="#0a0a10" fillOpacity={0.65} stroke="#fff" strokeOpacity={0.25} strokeWidth={2 * u} />
      <rect
        x={right ? x + w - 2 * u - fillW : x + 2 * u}
        y={y + 30 * u}
        width={fillW}
        height={h - 4 * u}
        rx={2 * u}
        fill={color}
        opacity={dim ? 0.45 : 1}
      />
    </g>
  );
};

const MiniMap: FC<{x: number; y: number; t: number; u: number; viewWidth: number; portrait: boolean}> = ({
  x,
  y,
  t,
  u,
  viewWidth,
  portrait,
}) => {
  const w = 340 * u;
  const h = 46 * u;
  const sx = (wx: number) => x + (wx / BATTLEFIELD_LENGTH) * w;
  const mid = y + h / 2;
  const cx = cameraX(t, portrait);
  const dot = (wx: number, size: number, color: string, key: string, dy = 0) => (
    <rect key={key} x={sx(wx) - size / 2} y={mid - size / 2 + dy} width={size} height={size} rx={size / 4} fill={color} />
  );
  const viewL = Math.max(x, sx(cx - viewWidth / 2));
  const viewR = Math.min(x + w, sx(cx + viewWidth / 2));
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={4 * u} fill="#0a0a10" fillOpacity={0.55} stroke="#fff" strokeOpacity={0.2} strokeWidth={2 * u} />
      <rect x={x} y={mid + 6 * u} width={w} height={2 * u} fill="#fff" opacity={0.18} />
      <rect x={viewL} y={y + 4 * u} width={viewR - viewL} height={h - 8 * u} rx={2 * u} fill="none" stroke="#fff" strokeOpacity={0.45} strokeWidth={1.5 * u} />
      {dot(ALLY_BASE_X, 12 * u, BLUE, 'ally')}
      {dot(ENEMY_BASE_X, 12 * u, t >= BASE_DESTROYED ? '#555' : RED, 'enemy')}
      {t < TURRET_DESTROYED && dot(TURRET.x, 6 * u, RED, 'turret')}
      {TANKS.map((_, i) => (i === DOOMED_TANK && t >= ALLY_TANK_DESTROYED ? null : dot(tankX(i, t), 7 * u, BLUE, `tank${i}`)))}
      {dot(newTankX(t), 7 * u, BLUE, 'newTank')}
      {t < ENEMY_TANK_DESTROYED && dot(enemyTankX(t), 7 * u, RED, 'enemyTank')}
      {allySoldiers(t).map((s, i) => dot(s.x, 3 * u, '#9fd2f5', `sol${i}`, 6 * u))}
      {enemySoldiers(t).map((s, i) => (s.down > 0 ? null : dot(s.x, 3 * u, '#f5a39f', `en${i}`, 6 * u)))}
      {dot(heliPos(t).x, 8 * u, GOLD, 'heli', -12 * u)}
    </g>
  );
};

const panel = (x: number, y: number, w: number, h: number, u: number) => (
  <rect x={x} y={y} width={w} height={h} rx={4 * u} fill="#0a0a10" fillOpacity={0.55} stroke="#fff" strokeOpacity={0.2} strokeWidth={2 * u} />
);

const gunshipStatus = (t: number) =>
  t < ROTOR_SPOOL.start ? 'ON PAD' : t < LIFTOFF ? 'SPOOLING UP' : t < 300 ? 'EN ROUTE' : 'ENGAGED';

export const GUNSHIP_PANEL = {w: 400, h: 172};

const GunshipPanel: FC<{x: number; y: number; t: number; u: number}> = ({x, y, t, u}) => {
  const rocketsLeft = ROCKETS.length - ROCKETS.filter((r) => r.fire <= t).length;
  const flaresLeft = FLARES.length - FLARES.filter((f) => f.t0 <= t).length;
  const burst = GUN_BURSTS.find((b) => t >= b.start - 4 && t < b.end + 30);
  const heat = burst ? interpolate(t, [burst.start, burst.end, burst.end + 30], [0, 0.85, 0.2]) : 0.15;
  const col = x + 136 * u;
  const pips = (count: number, left: number, row: number) =>
    Array.from({length: count}, (_, i) => (
      <rect
        key={row * 100 + i}
        x={col + i * 13 * u}
        y={y + row * u}
        width={7 * u}
        height={18 * u}
        rx={2 * u}
        fill={i < left ? GOLD : '#fff'}
        fillOpacity={i < left ? 1 : 0.15}
      />
    ));
  return (
    <g>
      {panel(x, y, GUNSHIP_PANEL.w * u, GUNSHIP_PANEL.h * u, u)}
      <Label x={x + 16 * u} y={y + 32 * u} size={18 * u} fill={GOLD}>
        GUNSHIP
      </Label>
      <Label x={x + (GUNSHIP_PANEL.w - 16) * u} y={y + 32 * u} size={14 * u} anchor="end" fill={t < 300 ? '#9fd2f5' : '#ff9a6a'}>
        {gunshipStatus(t)}
      </Label>
      <Label x={x + 16 * u} y={y + 66 * u} size={14 * u}>
        ROCKETS
      </Label>
      {pips(ROCKETS.length, rocketsLeft, 50)}
      <Label x={x + 16 * u} y={y + 100 * u} size={14 * u}>
        FLARES
      </Label>
      {pips(FLARES.length, flaresLeft, 84)}
      <Label x={x + 16 * u} y={y + 140 * u} size={14 * u}>
        GUN HEAT
      </Label>
      <rect x={col} y={y + 128 * u} width={200 * u} height={10 * u} rx={2 * u} fill="#fff" fillOpacity={0.15} />
      <rect x={col} y={y + 128 * u} width={200 * u * heat} height={10 * u} rx={2 * u} fill={heat > 0.7 ? '#ff7a45' : GOLD} />
    </g>
  );
};

/** Build queue shown while the base produces the new units. */
const ProductionPanel: FC<{x: number; y: number; t: number; u: number}> = ({x, y, t, u}) => {
  const rows = [
    {name: 'MAIN BATTLE TANK', progress: interpolate(t, [-40, 30], [0.4, 1]), status: t < 30 ? 'BUILDING' : t < NEW_TANK.rollOut + 40 ? 'ROLLING OUT' : 'DEPLOYED'},
    {name: 'RIFLE SQUAD', progress: interpolate(t, [0, NEW_SQUAD.spawn], [0.15, 1]), status: t < NEW_SQUAD.spawn ? 'TRAINING' : 'DEPLOYED'},
    {name: 'GUNSHIP', progress: rotorSpeed(t), status: gunshipStatus(t) === 'ON PAD' ? 'ARMED' : gunshipStatus(t)},
  ];
  const w = 400 * u;
  return (
    <g>
      {panel(x, y, w, 172 * u, u)}
      <Label x={x + 16 * u} y={y + 32 * u} size={18 * u} fill="#9fd2f5">
        PRODUCTION
      </Label>
      {rows.map((r, i) => {
        const ry = y + 66 * u + i * 38 * u;
        const done = r.progress >= 1;
        return (
          <g key={r.name}>
            <Label x={x + 16 * u} y={ry} size={13 * u} spacing={0.1}>
              {r.name}
            </Label>
            <Label x={x + w - 16 * u} y={ry} size={12 * u} anchor="end" spacing={0.1} fill={done ? '#8fe39a' : GOLD}>
              {r.status}
            </Label>
            <rect x={x + 16 * u} y={ry + 8 * u} width={w - 32 * u} height={6 * u} rx={2 * u} fill="#fff" fillOpacity={0.15} />
            <rect x={x + 16 * u} y={ry + 8 * u} width={(w - 32 * u) * Math.min(1, r.progress)} height={6 * u} rx={2 * u} fill={done ? '#8fe39a' : GOLD} />
          </g>
        );
      })}
    </g>
  );
};

export const Hud: FC<Screen & {viewWidth: number}> = (props) => {
  const {frame, width, height, viewWidth} = props;
  const u = scaleOf(props);
  const t = simTime(frame);
  const opacity = interpolate(frame, [BASE_DESTROYED + 4, BASE_DESTROYED + 22], [1, 0]);
  if (opacity <= 0) return null;
  const hp = enemyBaseHealth(t);
  const margin = 36 * u;
  const production = interpolate(t, [250, 280], [1, 0]);
  return (
    <g opacity={opacity}>
      <BaseBar x={margin} y={28 * u} label="ALLIED BASE" value={1} color={BLUE} u={u} />
      <MiniMap x={width / 2 - 170 * u} y={28 * u} t={t} u={u} viewWidth={viewWidth} portrait={height > width} />
      <BaseBar
        x={width - margin - 300 * u}
        y={28 * u}
        label="ENEMY BASE"
        value={hp}
        color={RED}
        right
        u={u}
        dim={hp < 0.2 && Math.floor(frame / 4) % 2 === 0}
      />
      <GunshipPanel x={margin} y={height - margin - GUNSHIP_PANEL.h * u} t={t} u={u} />
      {production > 0 && (
        <g opacity={production}>
          <ProductionPanel x={width - margin - 400 * u} y={height - margin - 172 * u} t={t} u={u} />
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------ Flash, vignette, card */

export const Flash: FC<Screen> = ({frame, width, height}) => {
  const big = interpolate(frame, [BASE_DESTROYED, BASE_DESTROYED + 1, BASE_DESTROYED + 14], [0, 0.9, 0]);
  const small = interpolate(frame, [TURRET_DESTROYED + 2, TURRET_DESTROYED + 3, TURRET_DESTROYED + 10], [0, 0.25, 0]);
  const opacity = Math.max(big, small);
  if (opacity <= 0) return null;
  return <rect width={width} height={height} fill="#fff6e0" opacity={opacity} />;
};

export const Vignette: FC<Screen> = ({width, height}) => <rect width={width} height={height} fill="url(#vignette)" />;

export const VictoryCard: FC<Screen> = (props) => {
  const {frame, width, height} = props;
  const local = frame - VICTORY_CARD;
  // Nothing is visible at local 0, and a zero-height transform crashes resvg.
  if (local <= 0) return null;
  const u = scaleOf(props);
  const portrait = height > width;

  const pop = spring(local, FPS, {damping: 13, stiffness: 120, mass: 0.8});
  const fade = Math.min(1, local / 4);
  const band = interpolate(local, [0, 8], [0, 1], ease.outCubic);
  const sub = interpolate(local, [12, 22], [0, 1]);
  const tracking = interpolate(local, [0, 30], [0.55, 0.2], ease.outCubic);
  const cy = height * (portrait ? 0.32 : 0.44);
  const bandH = 300 * u;
  const size = (portrait ? 128 : 168) * u;
  const spacing = size * tracking;
  // letter-spacing also trails the last glyph; shift right to stay centred.
  const titleX = width / 2 + spacing / 2;
  const titleY = cy - 20 * u;
  const titleProps = {
    x: titleX,
    y: titleY,
    fontFamily: FONT,
    fontWeight: WEIGHT,
    fontSize: size,
    letterSpacing: spacing,
    textAnchor: 'middle' as const,
  };
  const subSize = 34 * u;

  return (
    <g>
      <g transform={`translate(0 ${cy}) scale(1 ${band}) translate(0 ${-cy})`}>
        <rect x={0} y={cy - bandH / 2} width={width} height={bandH} fill="url(#band)" />
      </g>
      <g
        transform={`translate(${width / 2} ${titleY - size * 0.35}) scale(${0.6 + 0.4 * pop}) translate(${-width / 2} ${-(titleY - size * 0.35)})`}
      >
        {/* Fade each text, not the group: resvg crashes on a blur filter inside a nearly transparent group. */}
        {fade > 0.25 && (
          <text {...titleProps} fill="#ff9a3c" opacity={0.8 * fade} filter="url(#glow)">
            VICTORY
          </text>
        )}
        <text {...titleProps} y={titleY + 6 * u} fill="#8a4a12" opacity={fade}>
          VICTORY
        </text>
        <text {...titleProps} fill="#ffe6a3" opacity={fade}>
          VICTORY
        </text>
      </g>
      <rect x={width / 2 - sub * 280 * u} y={cy + 18 * u} width={sub * 560 * u} height={4 * u} fill="url(#rule)" />
      <g opacity={sub} transform={`translate(0 ${(1 - sub) * 12 * u})`}>
        <Label x={width / 2 + subSize * 0.2} y={cy + 76 * u} size={subSize} anchor="middle" spacing={0.4}>
          ENEMY BASE DESTROYED
        </Label>
      </g>
    </g>
  );
};

/** Opening title over the allied base. */
export const TitleCard: FC<Screen> = (props) => {
  const {frame, width, height} = props;
  const opacity = interpolate(frame, [8, 24, 110, 135], [0, 1, 1, 0]);
  if (opacity <= 0) return null;
  const u = scaleOf(props);
  const portrait = height > width;
  const cy = height * (portrait ? 0.24 : 0.3);
  const drift = interpolate(frame, [8, 135], [0, -16 * u]);
  const tracking = interpolate(frame, [8, 135], portrait ? [0.22, 0.28] : [0.32, 0.4]);
  const size = (portrait ? 42 : 72) * u;
  return (
    <g opacity={opacity} transform={`translate(0 ${drift})`}>
      <rect x={width / 2 - 60 * u} y={cy - size - 22 * u} width={120 * u} height={3 * u} fill={GOLD} />
      <Label x={width / 2 + (size * tracking) / 2} y={cy} size={size} anchor="middle" spacing={tracking}>
        OPERATION DUSKFALL
      </Label>
      <Label x={width / 2 + 22 * u * 0.25} y={cy + 46 * u} size={(portrait ? 18 : 22) * u} anchor="middle" spacing={portrait ? 0.35 : 0.5} fill={GOLD}>
        SECTOR 7 · THE FINAL PUSH
      </Label>
    </g>
  );
};
