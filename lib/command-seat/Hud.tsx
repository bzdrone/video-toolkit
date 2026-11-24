// The heads-up display, in screen space: the reticle, the order menu, armour
// and ammo, the ore counter and build queue, the radar with its fog of war,
// and the two captions.

import type {FC, ReactNode} from 'react';
import {ease, interpolate} from '../anim';
import {FONT, FONT_WEIGHT} from '../text';
import {C} from './palette';
import {
  BASE,
  COMMANDS,
  CRATER,
  T,
  TANK_COST,
  UNITS,
  alive,
  ammo,
  armour,
  buildProgress,
  ore,
  unit,
  type Camera,
  type Vec,
} from './timeline';

export type ToScreen = (p: Vec) => Vec;

const Text: FC<{x: number; y: number; size: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; spacing?: number; children: ReactNode}> = ({
  x,
  y,
  size,
  fill = C.cream,
  anchor = 'start',
  spacing = 0.08,
  children,
}) => (
  <text x={x} y={y} fill={fill} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={size} letterSpacing={size * spacing} textAnchor={anchor}>
    {children}
  </text>
);

/** A poster-style panel: navy with a cream keyline and a hard ink drop shadow. */
const Panel: FC<{x: number; y: number; w: number; h: number; r?: number}> = ({x, y, w, h, r = 16}) => (
  <>
    <rect x={x + 7} y={y + 8} width={w} height={h} rx={r} fill={C.ink} fillOpacity={0.55} />
    <rect x={x} y={y} width={w} height={h} rx={r} fill={C.navy} stroke={C.ink} strokeWidth={4} />
    <rect x={x + 7} y={y + 7} width={w - 14} height={h - 14} rx={r - 5} fill="none" stroke={C.cream} strokeOpacity={0.5} strokeWidth={2} />
  </>
);

/* ------------------------------------------------------------- Reticle */

export const Reticle: FC<{p: Vec; frame: number; locked: boolean}> = ({p, frame, locked}) => {
  const r = locked ? 26 : 34;
  const spin = locked ? 45 : (frame * 1.5) % 360;
  return (
    <g transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
      <circle r={r} fill="none" stroke={C.ink} strokeWidth={10} />
      <circle r={r} fill="none" stroke={C.amber} strokeWidth={5} />
      <g transform={`rotate(${spin.toFixed(1)})`}>
        {[0, 90, 180, 270].map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <rect x={r - 4} y={-4} width={22} height={8} rx={3} fill={C.ink} />
            <rect x={r - 2} y={-2} width={18} height={4} rx={2} fill={C.amber} />
          </g>
        ))}
      </g>
      <circle r={5} fill={C.amberLight} stroke={C.ink} strokeWidth={2.5} />
    </g>
  );
};

/* ------------------------------------------------------------ Brackets */

/** Amber corner brackets around a selected unit. `t` is frames since selection. */
export const SelectBrackets: FC<{t: number; r: number}> = ({t, r}) => {
  const pop = interpolate(t, [0, 8], [1.6, 1], ease.outCubic);
  const s = r * pop * (1 + 0.04 * Math.sin(t * 0.4));
  const l = s * 0.45;
  const corner = (sx: number, sy: number) => `M ${sx * s},${sy * (s - l)} L ${sx * s},${sy * s} L ${sx * (s - l)},${sy * s}`;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {[
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([sx, sy]) => (
        <g key={`${sx}${sy}`}>
          <path d={corner(sx, sy)} stroke={C.ink} strokeWidth={14} />
          <path d={corner(sx, sy)} stroke={C.amber} strokeWidth={7} />
        </g>
      ))}
    </g>
  );
};

/* ---------------------------------------------------------------- Menu */

/** Screen pixels per world unit at a point in the world (the camera's zoom in 2D, smaller with distance in 3D). */
export type ScaleAt = (p: Vec) => number;

/** The order menu next to the selected unit. */
export const OrderMenus: FC<{frame: number; toScreen: ToScreen; scaleAt: ScaleAt}> = ({frame, toScreen, scaleAt}) => (
  <>
    {COMMANDS.map((c, ci) => {
      const t = frame - c.menu;
      const close = frame - (c.choose + 10);
      if (t < 0 || close > 8) return null;
      const pop = Math.max(0.05, close > 0 ? 1 - close / 8 : ease.outCubic(Math.min(1, t / 7)));
      const u = unit(c.unit, frame);
      const s = toScreen(u);
      const x = s.x + 120 * scaleAt(u) + 30;
      const y = s.y - 92;
      const rowH = 44;
      const w = 210;
      const hover = frame >= c.menu + 6;
      const confirmed = frame >= c.choose;
      const flash = confirmed && frame < c.choose + 4;
      return (
        <g key={ci} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${pop.toFixed(3)})`}>
          <Panel x={0} y={0} w={w} h={c.options.length * rowH + 20} r={14} />
          {c.options.map((o, i) => {
            const on = hover && i === c.chosen;
            return (
              <g key={o}>
                {on && <rect x={10} y={10 + i * rowH} width={w - 20} height={rowH - 4} rx={8} fill={flash ? C.white : C.amber} />}
                <Text x={26} y={10 + i * rowH + 29} size={21} fill={on ? C.navy : C.cream} spacing={0.12}>
                  {o}
                </Text>
                {on && confirmed && <polygon points={`${w - 40},${14 + i * rowH + 8} ${w - 22},${14 + i * rowH + 18} ${w - 40},${14 + i * rowH + 28}`} fill={C.navy} />}
              </g>
            );
          })}
        </g>
      );
    })}
  </>
);

/* ------------------------------------------------------------- Gauges */

const slideIn = (frame: number, delay: number) => interpolate(frame, [T.hudOn + delay, T.hudOn + delay + 16], [1, 0], ease.outCubic);

const Gauges: FC<{frame: number}> = ({frame}) => {
  const a = armour(frame);
  const hitFlash = interpolate(frame - (1330 + 9), [0, 3, 14], [0, 1, 0]);
  const shells = ammo(frame);
  const off = slideIn(frame, 0) * -420;
  return (
    <g transform={`translate(${off.toFixed(1)} 0)`}>
      <Panel x={40} y={36} w={380} h={124} />
      <Text x={66} y={80} size={20} fill={C.amber} spacing={0.16}>
        ARMOUR
      </Text>
      {Array.from({length: 10}, (_, i) => {
        const on = i < Math.round(a * 10);
        return <rect key={i} x={66 + i * 33} y={92} width={26} height={22} rx={4} fill={on ? (hitFlash > 0.5 ? C.white : C.teal) : C.navyDeep} stroke={C.ink} strokeWidth={2} />;
      })}
      <Text x={66} y={146} size={18} fill={C.amber} spacing={0.16}>
        AMMO
      </Text>
      {Array.from({length: 24}, (_, i) => (
        <rect key={i} x={150 + i * 10.5} y={131} width={6} height={18} rx={2} fill={i < shells ? C.amberLight : C.navyDeep} />
      ))}
    </g>
  );
};

/** The ore counter and the build queue. */
const Economy: FC<{frame: number}> = ({frame}) => {
  const f = Math.round(frame);
  const value = ore(f);
  const off = slideIn(frame, 4) * 460;
  const tick = f >= 800 && f <= 960 && f % 3 < 2;
  const spend = frame - T.build;
  const b = buildProgress(frame);
  const queue = frame >= T.build - 4 && frame < T.buildDone + 70;
  return (
    <g transform={`translate(${off.toFixed(1)} 0)`}>
      <Panel x={1500} y={36} w={380} h={92} />
      <g transform="translate(1546 82)">
        <polygon points="0,-24 16,0 0,24 -16,0" fill={tick ? C.amberLight : C.amber} stroke={C.ink} strokeWidth={3} />
        <polygon points="0,-24 16,0 0,0" fill={C.amberLight} />
      </g>
      <Text x={1580} y={98} size={46} fill={tick ? C.amberLight : C.cream} spacing={0.06}>
        {String(Math.max(0, value)).padStart(4, '0')}
      </Text>
      <Text x={1850} y={74} size={16} fill={C.amber} anchor="end" spacing={0.16}>
        ORE
      </Text>
      {spend >= 0 && spend < 36 && (
        <Text x={1850} y={170 - spend * 0.8} size={30} fill={C.redLight} anchor="end" spacing={0.06}>
          {`-${TANK_COST}`}
        </Text>
      )}
      {queue && (
        <g>
          <Panel x={1640} y={142} w={240} h={70} r={12} />
          <g transform="translate(1688 177) scale(0.32)">
            <rect x={-78} y={-58} width={156} height={116} rx={22} fill={C.teal} stroke={C.ink} strokeWidth={10} />
            <rect x={0} y={-10} width={110} height={20} fill={C.cream} stroke={C.ink} strokeWidth={6} />
            <circle r={34} fill={C.tealLight} stroke={C.ink} strokeWidth={8} />
          </g>
          <rect x={1728} y={168} width={132} height={18} rx={6} fill={C.navyDeep} stroke={C.ink} strokeWidth={2} />
          <rect x={1730} y={170} width={128 * b} height={14} rx={5} fill={b >= 1 ? C.teal : C.amber} />
        </g>
      )}
    </g>
  );
};

/* --------------------------------------------------------------- Radar */

const RADAR_R = 150;
const RADAR_RANGE = 2600; // world units from the player to the radar's edge
const REVEAL = 800; // sensor range of each friendly unit, in world units

/** Positions the friendly units have sensed from, sampled along their history. */
function sensed(frame: number): Vec[] {
  const pts: Vec[] = [BASE, {x: 0, y: 0}];
  for (const u of UNITS) {
    if (u.kind === 'enemy') continue;
    for (let f = Math.max(T.titleEnd, u.from ?? 0); f <= frame; f += 12) pts.push(unit(u.id, f));
    if (alive(u.id, frame)) pts.push(unit(u.id, frame));
  }
  return pts;
}

const Radar: FC<{frame: number}> = ({frame}) => {
  const cx = 1920 - 40 - RADAR_R - 10;
  const cy = 1080 - 40 - RADAR_R - 10;
  const off = slideIn(frame, 8) * 420;
  const me = unit('player', frame);
  const k = RADAR_R / RADAR_RANGE;
  const r = (p: Vec) => ({x: (p.x - me.x) * k, y: (p.y - me.y) * k});
  const sweep = ((frame - T.hudOn) * 6) % 360;
  const reveal = sensed(frame);
  return (
    <g transform={`translate(${(cx + off).toFixed(1)} ${cy})`}>
      <defs>
        <clipPath id="radar-clip">
          <circle r={RADAR_R} />
        </clipPath>
        <clipPath id="reveal-clip">
          {reveal.map((p, i) => {
            const q = r(p);
            return <circle key={i} cx={q.x.toFixed(1)} cy={q.y.toFixed(1)} r={REVEAL * k} />;
          })}
        </clipPath>
      </defs>
      <circle r={RADAR_R + 16} fill={C.ink} fillOpacity={0.55} transform="translate(7 8)" />
      <circle r={RADAR_R + 16} fill={C.navy} stroke={C.ink} strokeWidth={4} />
      <g clipPath="url(#radar-clip)">
        {/* fog: unknown ground stays dark, sensed ground is lit */}
        <circle r={RADAR_R} fill={C.navyDeep} />
        <circle r={RADAR_R} fill="url(#dots-navy)" fillOpacity={0.6} />
        <g clipPath="url(#reveal-clip)">
          <circle r={RADAR_R} fill={C.navyLight} />
        </g>
        {[0.33, 0.66].map((s) => (
          <circle key={s} r={RADAR_R * s} fill="none" stroke={C.tealLight} strokeOpacity={0.35} strokeWidth={2} />
        ))}
        <rect x={-RADAR_R} y={-1} width={RADAR_R * 2} height={2} fill={C.tealLight} fillOpacity={0.3} />
        <rect x={-1} y={-RADAR_R} width={2} height={RADAR_R * 2} fill={C.tealLight} fillOpacity={0.3} />
        {/* the sweep */}
        <g transform={`rotate(${sweep.toFixed(1)})`}>
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={`M 0,0 L ${RADAR_R},0 A ${RADAR_R} ${RADAR_R} 0 0 0 ${(RADAR_R * Math.cos(-0.12)).toFixed(1)},${(RADAR_R * Math.sin(-0.12)).toFixed(1)} Z`}
              transform={`rotate(${-i * 7})`}
              fill={C.tealLight}
              fillOpacity={0.28 - i * 0.05}
            />
          ))}
          <rect x={0} y={-1.5} width={RADAR_R} height={3} fill={C.tealLight} />
        </g>
        {/* the base and the ore crater */}
        {(() => {
          const b = r(BASE);
          const o = r(CRATER);
          return (
            <>
              <rect x={b.x - 9} y={b.y - 9} width={18} height={18} rx={3} fill={C.teal} stroke={C.ink} strokeWidth={2} />
              <polygon points={`${o.x},${o.y - 9} ${o.x + 7},${o.y} ${o.x},${o.y + 9} ${o.x - 7},${o.y}`} fill={C.amber} stroke={C.ink} strokeWidth={2} />
            </>
          );
        })()}
        {/* friendly units */}
        {UNITS.filter((u) => u.kind !== 'enemy' && u.kind !== 'player' && alive(u.id, frame)).map((u) => {
          const q = r(unit(u.id, frame));
          const sel = COMMANDS.some((c) => c.unit === u.id && frame >= c.select && frame < c.dest + 24);
          return (
            <g key={u.id}>
              {sel && <circle cx={q.x} cy={q.y} r={13} fill="none" stroke={C.amber} strokeWidth={3} />}
              <circle cx={q.x} cy={q.y} r={6.5} fill={C.tealLight} stroke={C.ink} strokeWidth={2} />
            </g>
          );
        })}
        {/* enemy blips: shown once sensed, pinging when they first appear */}
        {frame >= T.blips &&
          UNITS.filter((u) => u.kind === 'enemy' && alive(u.id, frame)).map((u) => {
            const q = r(unit(u.id, frame));
            const age = frame - T.blips;
            const ping = (age % 30) / 30;
            return (
              <g key={u.id}>
                {age < 120 && <circle cx={q.x} cy={q.y} r={8 + 22 * ping} fill="none" stroke={C.red} strokeWidth={3} strokeOpacity={1 - ping} />}
                <circle cx={q.x} cy={q.y} r={7} fill={Math.floor(frame / 8) % 2 ? C.red : C.redLight} stroke={C.ink} strokeWidth={2} />
              </g>
            );
          })}
        {/* you, in the middle */}
        <g transform={`rotate(${((me.heading * 180) / Math.PI).toFixed(1)})`}>
          <polygon points="12,0 -8,-8 -4,0 -8,8" fill={C.white} stroke={C.ink} strokeWidth={2} />
        </g>
      </g>
      <circle r={RADAR_R} fill="none" stroke={C.cream} strokeOpacity={0.5} strokeWidth={2} />
    </g>
  );
};

/* ------------------------------------------------------------- Caption */

/** One of the two captions, poster style, rising in and out. */
const Caption: FC<{frame: number; span: readonly [number, number]; text: string}> = ({frame, span, text}) => {
  const [a, b] = span;
  if (frame < a || frame > b) return null;
  const inU = ease.outCubic(Math.min(1, (frame - a) / 10));
  const outU = Math.max(0, (frame - (b - 10)) / 10);
  const y = 200 - 30 * (1 - inU) - 20 * outU;
  const o = Math.min(inU, 1 - outU);
  if (o < 0.02) return null;
  return (
    <g fillOpacity={o}>
      <Text x={960 + 8} y={y + 8} size={92} fill={C.red} anchor="middle" spacing={0.04}>
        {text}
      </Text>
      <text x={960} y={y} fill={C.cream} stroke={C.ink} strokeWidth={6} paintOrder="stroke" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={92} letterSpacing={92 * 0.04} textAnchor="middle">
        {text}
      </text>
    </g>
  );
};

/* ---------------------------------------------------------------- HUD */

/** The whole HUD. `scaleAt` overrides the camera's zoom for placing order menus (for a 3D camera). */
export const Hud: FC<{frame: number; cam: Camera; toScreen: ToScreen; aimScreen: Vec; locked: boolean; scaleAt?: ScaleAt}> = ({
  frame,
  cam,
  toScreen,
  aimScreen,
  locked,
  scaleAt = () => cam.zoom,
}) => {
  const on = frame >= T.hudOn;
  return (
    <g>
      <OrderMenus frame={frame} toScreen={toScreen} scaleAt={scaleAt} />
      {on && <Reticle p={aimScreen} frame={frame} locked={locked} />}
      {on && <Gauges frame={frame} />}
      {on && <Economy frame={frame} />}
      {on && <Radar frame={frame} />}
      <Caption frame={frame} span={T.captionDrive} text="YOU DRIVE." />
      <Caption frame={frame} span={T.captionCommand} text="YOU COMMAND." />
    </g>
  );
};
