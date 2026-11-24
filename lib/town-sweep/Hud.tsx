// Town sweep's HUD, shared by the 2D and 3D videos. In the 2D video the town
// is a square playfield: in the wide format the score and status panels sit to
// its left and right, in the vertical format above and below, and in the
// square format a compact HUD is drawn over the playfield itself. The 3D video
// floats the same panels over its picture and uses the same cards.

import type {FC, ReactElement} from 'react';
import {interpolateColors, spring} from '../anim';
import {FONT, FONT_WEIGHT, Label} from '../text';
import {ARRIVALS, CLEAR_FRAME, ENEMY_TOTAL, ITEM_LOOK, ITEMS, KILLS, POWER_FRAMES, SPEC, TICKS, WAVES, type EnemyKind, type Tick} from './sim';
import {FPS, INTRO_FRAMES} from './timeline';

export const LEVEL = 3;
export const TITLE = 'TOWN SWEEP';

const INK = '#f4efe2';
const GOLD = '#ffd257';
const BLUE = '#5fb2ff';
const RED = '#ff5b4a';
const PANEL = '#121826';

export type Box = {x: number; y: number; w: number; h: number};
export type Layout = {field: {x: number; y: number; size: number}; info: Box | null; status: Box | null; u: number};

export function layoutFor(width: number, height: number): Layout {
  if (width > height * 1.2) {
    const size = height;
    const side = (width - size) / 2;
    return {field: {x: side, y: 0, size}, info: {x: 0, y: 0, w: side, h: height}, status: {x: side + size, y: 0, w: side, h: height}, u: height / 1080};
  }
  if (height > width * 1.2) {
    const size = width;
    const band = (height - size) / 2;
    return {field: {x: 0, y: band, size}, info: {x: 0, y: 0, w: width, h: band}, status: {x: 0, y: band + size, w: width, h: band}, u: width / 1080};
  }
  const size = Math.min(width, height);
  return {field: {x: (width - size) / 2, y: (height - size) / 2, size}, info: null, status: null, u: size / 1080};
}

/** Score shown on screen: counts up towards the real score over a few frames. */
const shownScore = (frame: number) => {
  const f = Math.max(0, Math.min(TICKS.length - 1, Math.round(frame)));
  let sum = 0;
  for (let k = 0; k < 10; k++) sum += TICKS[Math.max(0, f - k)].score;
  return Math.round(sum / 10 / 10) * 10;
};

const tickAt = (frame: number): Tick => TICKS[Math.max(0, Math.min(TICKS.length - 1, Math.round(frame)))];

/* ------------------------------------------------------------- Panel pieces */

const Bar: FC<{x: number; y: number; w: number; h: number; value: number; color: string; u: number}> = ({x, y, w, h, value, color, u}) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={h / 2} fill="#000" fillOpacity={0.45} stroke="#fff" strokeOpacity={0.18} strokeWidth={2 * u} />
    {value > 0.001 && <rect x={x + 3 * u} y={y + 3 * u} width={Math.max(h - 6 * u, (w - 6 * u) * value)} height={h - 6 * u} rx={(h - 6 * u) / 2} fill={color} />}
    {value > 0.001 && (
      <rect x={x + 3 * u} y={y + 3 * u} width={Math.max(h - 6 * u, (w - 6 * u) * value)} height={(h - 6 * u) * 0.4} rx={(h - 6 * u) * 0.2} fill="#fff" fillOpacity={0.25} />
    )}
  </g>
);

/** Small top-down silhouette of an enemy for the remaining-enemies grid. */
const EnemyPip: FC<{x: number; y: number; kind: EnemyKind; dead: boolean; flash: number; u: number}> = ({x, y, kind, dead, flash, u}) => {
  const color = dead ? '#3a3f4c' : RED;
  const s = u * (kind === 'tank' ? 0.85 : 0.8);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {flash > 0 && <circle r={20} fill="#fff" fillOpacity={0.5 * flash} />}
      {kind === 'tank' ? (
        <g fill={color}>
          <rect x={-14} y={-10} width={28} height={20} rx={3} />
          <circle r={6.5} fill={dead ? '#2c303a' : '#9c2c24'} />
          <rect x={4} y={-1.8} width={14} height={3.6} fill={dead ? '#2c303a' : '#9c2c24'} />
        </g>
      ) : (
        <g fill={color}>
          <rect x={-12} y={-7} width={24} height={14} rx={4} />
          {[[-8, -9], [-8, 9], [8, -9], [8, 9]].map(([px, py], i) => (
            <rect key={i} x={px - 3.5} y={py - 2} width={7} height={4} rx={1} fill={dead ? '#2c303a' : '#5a1a14'} />
          ))}
        </g>
      )}
      {dead && <path d="M-11,-11 L11,11 M11,-11 L-11,11" stroke="#7a8194" strokeWidth={3} strokeLinecap="round" />}
    </g>
  );
};

/** All enemies in spawn order, each marked off as it is destroyed. */
const ENEMY_ROSTER = ARRIVALS.map((a) => ({id: a.id, kind: a.kind, killed: KILLS.find((k) => k.id === a.id)?.frame ?? Infinity}));

const EnemyGrid: FC<{x: number; y: number; frame: number; u: number; perRow: number; gap: number}> = ({x, y, frame, u, perRow, gap}) => (
  <g>
    {ENEMY_ROSTER.map((e, i) => {
      const col = i % perRow;
      const row = Math.floor(i / perRow);
      const dead = frame >= e.killed;
      const age = frame - e.killed;
      return <EnemyPip key={e.id} x={x + col * gap} y={y + row * gap} kind={e.kind} dead={dead} flash={age >= 0 && age < 12 ? 1 - age / 12 : 0} u={u} />;
    })}
  </g>
);

/**
 * A panel's background: a solid column beside the playfield, or (`floating`) a
 * translucent rounded card over a picture, as in the 3D video.
 */
const PanelFrame: FC<{box: Box; u: number; floating?: boolean; children: ReactElement | ReactElement[]}> = ({box, u, floating, children}) =>
  floating ? (
    <g>
      <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={22 * u} fill={PANEL} fillOpacity={0.72} />
      <rect x={box.x + 8 * u} y={box.y + 8 * u} width={box.w - 16 * u} height={box.h - 16 * u} rx={16 * u} fill="none" stroke="#ffffff" strokeOpacity={0.1} strokeWidth={2 * u} />
      {children}
    </g>
  ) : (
    <g>
      <rect x={box.x} y={box.y} width={box.w} height={box.h} fill={PANEL} />
      <rect x={box.x} y={box.y} width={box.w} height={box.h} fill="url(#panelGrid)" />
      <rect x={box.x + 14 * u} y={box.y + 14 * u} width={box.w - 28 * u} height={box.h - 28 * u} rx={18 * u} fill="none" stroke="#ffffff" strokeOpacity={0.08} strokeWidth={2 * u} />
      {children}
    </g>
  );

type PanelProps = {box: Box; frame: number; u: number; floating?: boolean};

/** Title, level and score. */
export const InfoPanel: FC<PanelProps> = ({box, frame, u, floating}) => {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const t = tickAt(frame);
  const score = shownScore(frame);
  const bump = Math.max(0, 1 - (frame - lastScoreChange(frame)) / 8);
  return (
    <PanelFrame box={box} u={u} floating={floating}>
      <Label x={cx} y={cy - 120 * u} size={22 * u} anchor="middle" fill={BLUE} spacing={0.4}>
        {TITLE}
      </Label>
      <Label x={cx} y={cy - 62 * u} size={46 * u} anchor="middle" fill={INK} spacing={0.12}>
        {`LEVEL ${LEVEL}`}
      </Label>
      <rect x={cx - 120 * u} y={cy - 36 * u} width={240 * u} height={3 * u} fill={GOLD} fillOpacity={0.6} />
      <Label x={cx} y={cy + 10 * u} size={20 * u} anchor="middle" fill="#9aa3b8" spacing={0.4}>
        SCORE
      </Label>
      {/* Flashes white as points come in (a size bump would smear under motion blur). */}
      <Label x={cx} y={cy + 84 * u} size={68 * u} anchor="middle" fill={interpolateColors(bump, [0, 1], [GOLD, '#ffffff'])} spacing={0.06}>
        {String(score).padStart(6, '0')}
      </Label>
      <Label x={cx} y={cy + 136 * u} size={18 * u} anchor="middle" fill="#9aa3b8" spacing={0.25}>
        {`KILLS ${t.kills}   ITEMS ${ITEMS.filter((i) => i.taken && i.end <= frame).length}`}
      </Label>
    </PanelFrame>
  );
};

const lastScoreChange = (frame: number) => {
  const f = Math.max(0, Math.min(TICKS.length - 1, Math.round(frame)));
  for (let k = f; k > 0; k--) if (TICKS[k].score !== TICKS[k - 1].score) return k;
  return -999;
};

/** Armour, active power-up and remaining enemies. */
export const StatusPanel: FC<PanelProps> = ({box, frame, u, floating}) => {
  const t = tickAt(frame);
  const cx = box.x + box.w / 2;
  // The content sits a little above the middle; a floating card is sized to fit it, so centre it.
  const cy = box.y + box.h / 2 + (floating ? 25 * u : 0);
  const w = 320 * u;
  const x = cx - w / 2;
  const remaining = ENEMY_TOTAL - t.kills;
  const power = t.triple > 0 ? {kind: 'triple' as const, left: t.triple} : t.rapid > 0 ? {kind: 'rapid' as const, left: t.rapid} : null;
  return (
    <PanelFrame box={box} u={u} floating={floating}>
      <Label x={x} y={cy - 128 * u} size={18 * u} fill="#9aa3b8" spacing={0.35}>
        ARMOR
      </Label>
      <Bar x={x} y={cy - 116 * u} w={w} h={20 * u} value={t.hp / SPEC.player.hp} color={t.hp > 50 ? '#4fd27a' : '#ffb03a'} u={u} />
      <Label x={x} y={cy - 64 * u} size={18 * u} fill="#9aa3b8" spacing={0.35}>
        POWER
      </Label>
      {power ? (
        <>
          <Label x={x + w} y={cy - 64 * u} size={18 * u} anchor="end" fill={ITEM_LOOK[power.kind].light} spacing={0.15}>
            {ITEM_LOOK[power.kind].label}
          </Label>
          <Bar x={x} y={cy - 52 * u} w={w} h={20 * u} value={power.left / POWER_FRAMES} color={ITEM_LOOK[power.kind].color} u={u} />
        </>
      ) : (
        <>
          <Label x={x + w} y={cy - 64 * u} size={18 * u} anchor="end" fill="#5c6478" spacing={0.15}>
            NONE
          </Label>
          <Bar x={x} y={cy - 52 * u} w={w} h={20 * u} value={0} color="#fff" u={u} />
        </>
      )}
      <Label x={x} y={cy + 2 * u} size={18 * u} fill="#9aa3b8" spacing={0.35}>
        ENEMIES
      </Label>
      <Label x={x + w} y={cy + 2 * u} size={18 * u} anchor="end" fill={remaining ? RED : '#4fd27a'} spacing={0.15}>
        {remaining ? `${remaining} LEFT` : 'ALL CLEAR'}
      </Label>
      <EnemyGrid x={x + 20 * u} y={cy + 40 * u} frame={frame} u={u} perRow={8} gap={40 * u} />
    </PanelFrame>
  );
};

/** Compact HUD drawn over the playfield in the square format. */
const OverlayHud: FC<{size: number; x: number; y: number; frame: number; u: number}> = ({size, x, y, frame, u}) => {
  const t = tickAt(frame);
  const remaining = ENEMY_TOTAL - t.kills;
  const power = t.triple > 0 ? 'triple' : t.rapid > 0 ? 'rapid' : null;
  return (
    <g>
      <rect x={x} y={y} width={size} height={70 * u} fill="url(#topShade)" />
      <Label x={x + 24 * u} y={y + 44 * u} size={30 * u} fill={GOLD} spacing={0.06}>
        {String(shownScore(frame)).padStart(6, '0')}
      </Label>
      <Label x={x + size / 2} y={y + 42 * u} size={24 * u} anchor="middle" fill={INK} spacing={0.2}>
        {`LEVEL ${LEVEL}`}
      </Label>
      <Label x={x + size - 24 * u} y={y + 42 * u} size={22 * u} anchor="end" fill={remaining ? RED : '#4fd27a'} spacing={0.12}>
        {remaining ? `ENEMIES ${remaining}` : 'ALL CLEAR'}
      </Label>
      <Bar x={x + 24 * u} y={y + size - 44 * u} w={220 * u} h={18 * u} value={t.hp / SPEC.player.hp} color={t.hp > 50 ? '#4fd27a' : '#ffb03a'} u={u} />
      {power && (
        <>
          <Bar x={x + size - 244 * u} y={y + size - 44 * u} w={220 * u} h={18 * u} value={(power === 'triple' ? t.triple : t.rapid) / POWER_FRAMES} color={ITEM_LOOK[power].color} u={u} />
          <Label x={x + size - 24 * u} y={y + size - 54 * u} size={16 * u} anchor="end" fill={ITEM_LOOK[power].light} spacing={0.15}>
            {ITEM_LOOK[power].label}
          </Label>
        </>
      )}
    </g>
  );
};

export const HudDefs: FC = () => (
  <>
    <pattern id="panelGrid" width={36} height={36} patternUnits="userSpaceOnUse">
      <path d="M0 0.5 H36 M0.5 0 V36" stroke="#ffffff" strokeOpacity={0.035} strokeWidth={1} />
    </pattern>
    <linearGradient id="topShade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#000" stopOpacity="0.55" />
      <stop offset="1" stopColor="#000" stopOpacity="0" />
    </linearGradient>
    <radialGradient id="fieldVignette" cx="0.5" cy="0.5" r="0.72">
      <stop offset="0.7" stopColor="#000" stopOpacity="0" />
      <stop offset="1" stopColor="#000" stopOpacity="0.35" />
    </radialGradient>
    <linearGradient id="cardBand" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#0b0f18" stopOpacity="0" />
      <stop offset="0.15" stopColor="#0b0f18" stopOpacity="0.82" />
      <stop offset="0.85" stopColor="#0b0f18" stopOpacity="0.82" />
      <stop offset="1" stopColor="#0b0f18" stopOpacity="0" />
    </linearGradient>
  </>
);

export const Panels: FC<{layout: Layout; frame: number}> = ({layout, frame}) => {
  const {info, status, field, u} = layout;
  if (!info || !status) return <OverlayHud size={field.size} x={field.x} y={field.y} frame={frame} u={u} />;
  return (
    <g>
      <InfoPanel box={info} frame={frame} u={u} />
      <StatusPanel box={status} frame={frame} u={u} />
    </g>
  );
};

/* -------------------------------------------------------------------- Cards */

/** Cards drawn over the playfield, in its pixel space (0..size). */
export const Cards: FC<{size: number; frame: number}> = ({size, frame}) => {
  const u = size / 1080;
  const els: ReactElement[] = [];

  // Level intro.
  if (frame < INTRO_FRAMES) {
    const inS = spring(frame - 4, FPS, {damping: 12, stiffness: 140});
    const out = Math.max(0, Math.min(1, (frame - (INTRO_FRAMES - 16)) / 16));
    const vis = Math.max(0, 1 - out);
    if (vis > 0.01) {
      els.push(
        <g key="intro">
          <rect x={0} y={size / 2 - 130 * u} width={size} height={250 * u} fill="url(#cardBand)" fillOpacity={vis} />
          <g transform={`translate(${size / 2} ${size / 2 - 20 * u}) scale(${0.6 + 0.4 * inS})`}>
            <text x={0} y={0} textAnchor="middle" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={110 * u} letterSpacing={12 * u} fill={GOLD} fillOpacity={vis * Math.min(1, inS)} stroke="#3a2a00" strokeOpacity={vis} strokeWidth={2 * u}>
              {`LEVEL ${LEVEL}`}
            </text>
          </g>
          <text x={size / 2} y={size / 2 + 50 * u} textAnchor="middle" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={30 * u} letterSpacing={10 * u} fill={INK} fillOpacity={vis * Math.min(1, Math.max(0, (frame - 14) / 10))}>
            CLEAR THE TOWN
          </text>
          <text x={size / 2} y={size / 2 + 92 * u} textAnchor="middle" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={18 * u} letterSpacing={5 * u} fill="#9aa3b8" fillOpacity={vis * Math.min(1, Math.max(0, (frame - 26) / 10))}>
            {`DESTROY ALL ${ENEMY_TOTAL} ENEMIES`}
          </text>
        </g>,
      );
    }
  }

  // Wave banners.
  WAVES.forEach((w, i) => {
    const age = frame - w.frame;
    if (age < 0 || age > 45) return;
    const inS = Math.min(1, age / 6);
    const vis = inS * Math.min(1, (45 - age) / 8);
    const sides = [...new Set(w.spawns.map((s) => s.side))].map((s) => s.toUpperCase()).join(' + ');
    els.push(
      <g key={`wave${i}`}>
        <rect x={size / 2 - 190 * u} y={96 * u} width={380 * u} height={84 * u} rx={14 * u} fill="#0b0f18" fillOpacity={0.75 * vis} />
        <text x={size / 2} y={140 * u} textAnchor="middle" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={34 * u} letterSpacing={8 * u} fill={RED} fillOpacity={vis}>
          {`WAVE ${i + 1}/${WAVES.length}`}
        </text>
        <text x={size / 2} y={166 * u} textAnchor="middle" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={15 * u} letterSpacing={4 * u} fill={INK} fillOpacity={vis * 0.85}>
          {`INCOMING: ${sides}`}
        </text>
      </g>,
    );
  });

  // Level clear and tally.
  const age = frame - (CLEAR_FRAME + 10);
  if (age >= 0) {
    const s = spring(age, FPS, {damping: 11, stiffness: 150});
    const dim = Math.min(1, age / 15);
    const taken = ITEMS.filter((i) => i.taken).length;
    const final = TICKS[TICKS.length - 1].score;
    const lines = [
      {label: 'ENEMIES DESTROYED', value: `${KILLS.length}/${ENEMY_TOTAL}`, at: 22},
      {label: 'ITEMS COLLECTED', value: `${taken}/${ITEMS.length}`, at: 34},
      {label: 'SCORE', value: String(Math.round((final * Math.min(1, Math.max(0, (Math.round(age) - 46) / 24))) / 10) * 10), at: 46},
    ];
    els.push(
      <g key="clear">
        <rect x={0} y={0} width={size} height={size} fill="#05070c" fillOpacity={0.45 * dim} />
        <rect x={0} y={size / 2 - 230 * u} width={size} height={430 * u} fill="url(#cardBand)" fillOpacity={dim} />
        <g transform={`translate(${size / 2} ${size / 2 - 110 * u}) scale(${Math.max(0.01, s)})`}>
          <text x={0} y={0} textAnchor="middle" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={96 * u} letterSpacing={8 * u} fill={GOLD} stroke="#3a2a00" strokeWidth={2 * u}>
            LEVEL CLEAR
          </text>
        </g>
        {lines.map((l, i) => {
          const v = Math.min(1, Math.max(0, (age - l.at) / 8));
          if (v <= 0) return null;
          const y = size / 2 - 20 * u + i * 52 * u;
          return (
            <g key={i}>
              <text x={size / 2 - 300 * u + (1 - v) * 30 * u} y={y} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={26 * u} letterSpacing={3 * u} fill={INK} fillOpacity={v}>
                {l.label}
              </text>
              <text x={size / 2 + 300 * u} y={y} textAnchor="end" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={30 * u} letterSpacing={2 * u} fill={i === 2 ? GOLD : '#4fd27a'} fillOpacity={v}>
                {l.value}
              </text>
            </g>
          );
        })}
        {[0, 1, 2].map((k) => {
          const a = age - 74 - k * 6;
          if (a < 0) return null;
          const sc = spring(a, FPS, {damping: 9, stiffness: 180});
          const pts = Array.from({length: 10}, (_, i) => {
            const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
            const r = (i % 2 ? 14 : 32) * u;
            return `${Math.cos(ang) * r},${Math.sin(ang) * r}`;
          }).join(' ');
          return (
            <g key={`star${k}`} transform={`translate(${size / 2 + (k - 1) * 90 * u} ${size / 2 + 160 * u}) scale(${Math.max(0.01, sc)})`}>
              <polygon points={pts} fill={GOLD} stroke="#8a5a00" strokeWidth={3 * u} />
            </g>
          );
        })}
      </g>,
    );
  }
  return <g>{els}</g>;
};
