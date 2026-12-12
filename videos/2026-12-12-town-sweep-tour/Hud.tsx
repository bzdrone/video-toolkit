// Multi-town HUD for Town sweep: World Tour, sharing the layout and visual
// language of lib/town-sweep/Hud.tsx while showing the active town's name,
// tour progress (Canal District -> Main Street USA), stage-clear banners, and
// cumulative tour tally.

import type {FC, ReactElement} from 'react';
import {interpolateColors, spring} from '../../lib/anim';
import {FONT, FONT_WEIGHT, Label} from '../../lib/text';
import {ITEM_LOOK, POWER_FRAMES, SPEC, type EnemyKind, type Tick} from '../../lib/town-sweep/sim';
import {HudDefs, layoutFor, type Box, type Layout} from '../../lib/town-sweep/Hud';
import {CANAL_STAGE, STAGE_INTRO_FRAMES, STAGES, TOUR_FPS, USA_STAGE, type StageData} from './sim';

export {HudDefs, layoutFor};

const INK = '#f4efe2';
const GOLD = '#ffd257';
const BLUE = '#5fb2ff';
const RED = '#ff5b4a';
const PANEL = '#121826';

const tickAt = (stage: StageData, localFrame: number): Tick =>
  stage.sim.ticks[Math.max(0, Math.min(stage.sim.ticks.length - 1, Math.round(localFrame)))];

const shownScore = (stage: StageData, localFrame: number) => {
  const f = Math.max(0, Math.min(stage.sim.ticks.length - 1, Math.round(localFrame)));
  let sum = 0;
  for (let k = 0; k < 10; k++) sum += stage.sim.ticks[Math.max(0, f - k)].score;
  return Math.round(sum / 10 / 10) * 10;
};

const lastScoreChange = (stage: StageData, localFrame: number) => {
  const f = Math.max(0, Math.min(stage.sim.ticks.length - 1, Math.round(localFrame)));
  for (let k = f; k > 0; k--) {
    if (stage.sim.ticks[k].score !== stage.sim.ticks[k - 1].score) return k;
  }
  return -999;
};

const Bar: FC<{x: number; y: number; w: number; h: number; value: number; color: string; u: number}> = ({x, y, w, h, value, color, u}) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={h / 2} fill="#000" fillOpacity={0.45} stroke="#fff" strokeOpacity={0.18} strokeWidth={2 * u} />
    {value > 0.001 && <rect x={x + 3 * u} y={y + 3 * u} width={Math.max(h - 6 * u, (w - 6 * u) * value)} height={h - 6 * u} rx={(h - 6 * u) / 2} fill={color} />}
    {value > 0.001 && (
      <rect x={x + 3 * u} y={y + 3 * u} width={Math.max(h - 6 * u, (w - 6 * u) * value)} height={(h - 6 * u) * 0.4} rx={(h - 6 * u) * 0.2} fill="#fff" fillOpacity={0.25} />
    )}
  </g>
);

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

const PanelFrame: FC<{box: Box; u: number; children: ReactElement | ReactElement[]}> = ({box, u, children}) => (
  <g>
    <rect x={box.x} y={box.y} width={box.w} height={box.h} fill={PANEL} />
    <rect x={box.x} y={box.y} width={box.w} height={box.h} fill="url(#panelGrid)" />
    <rect x={box.x + 14 * u} y={box.y + 14 * u} width={box.w - 28 * u} height={box.h - 28 * u} rx={18 * u} fill="none" stroke="#ffffff" strokeOpacity={0.08} strokeWidth={2 * u} />
    {children}
  </g>
);

const InfoPanel: FC<{box: Box; stage: StageData; localFrame: number; u: number}> = ({box, stage, localFrame, u}) => {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const t = tickAt(stage, localFrame);
  const score = shownScore(stage, localFrame);
  const bump = Math.max(0, 1 - (localFrame - lastScoreChange(stage, localFrame)) / 8);
  const itemsTaken =
    (stage.id === 'main-street' ? CANAL_STAGE.sim.items.filter((i) => i.taken).length : 0) +
    stage.sim.items.filter((i) => i.taken && i.end <= localFrame).length;
  const totalKills = (stage.id === 'main-street' ? CANAL_STAGE.sim.kills.length : 0) + t.kills;

  return (
    <PanelFrame box={box} u={u}>
      <Label x={cx} y={cy - 175 * u} size={20 * u} anchor="middle" fill={BLUE} spacing={0.35}>
        TOWN SWEEP
      </Label>
      <Label x={cx} y={cy - 122 * u} size={42 * u} anchor="middle" fill={INK} spacing={0.12}>
        {`LEVEL ${stage.level}`}
      </Label>
      {/* Active town pill */}
      <rect x={cx - 142 * u} y={cy - 98 * u} width={284 * u} height={34 * u} rx={17 * u} fill={stage.accent} fillOpacity={0.18} stroke={stage.accent} strokeOpacity={0.75} strokeWidth={2 * u} />
      <Label x={cx} y={cy - 75 * u} size={17 * u} anchor="middle" fill={stage.accent} spacing={0.18}>
        {stage.name}
      </Label>
      <rect x={cx - 120 * u} y={cy - 44 * u} width={240 * u} height={3 * u} fill={GOLD} fillOpacity={0.6} />
      <Label x={cx} y={cy + 2 * u} size={20 * u} anchor="middle" fill="#9aa3b8" spacing={0.4}>
        SCORE
      </Label>
      <Label x={cx} y={cy + 74 * u} size={66 * u} anchor="middle" fill={interpolateColors(bump, [0, 1], [GOLD, '#ffffff'])} spacing={0.06}>
        {String(score).padStart(6, '0')}
      </Label>
      <Label x={cx} y={cy + 124 * u} size={17 * u} anchor="middle" fill="#9aa3b8" spacing={0.22}>
        {`KILLS ${totalKills}   ITEMS ${itemsTaken}`}
      </Label>
      {/* Two-stop tour tracker */}
      <g transform={`translate(${cx} ${cy + 195 * u})`}>
        {STAGES.map((st, idx) => {
          const active = st.id === stage.id;
          const cleared = stage.id === 'main-street' && idx === 0;
          const y = idx * 34 * u;
          return (
            <g key={st.id}>
              <circle cx={-110 * u} cy={y - 6 * u} r={6 * u} fill={active ? st.accent : cleared ? '#4fd27a' : '#3a4254'} />
              <Label x={-94 * u} y={y} size={14 * u} fill={active ? INK : cleared ? '#7cdba0' : '#6c758a'} spacing={0.14}>
                {`${st.level}. ${st.name}`}
              </Label>
            </g>
          );
        })}
      </g>
    </PanelFrame>
  );
};

const StatusPanel: FC<{box: Box; stage: StageData; localFrame: number; u: number}> = ({box, stage, localFrame, u}) => {
  const t = tickAt(stage, localFrame);
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const w = 320 * u;
  const x = cx - w / 2;
  const remaining = stage.enemyTotal - t.kills;
  const power = t.triple > 0 ? {kind: 'triple' as const, left: t.triple} : t.rapid > 0 ? {kind: 'rapid' as const, left: t.rapid} : null;
  const roster = stage.sim.arrivals.map((a) => ({
    id: a.id,
    kind: a.kind,
    killed: stage.sim.kills.find((k) => k.id === a.id)?.frame ?? Infinity,
  }));

  return (
    <PanelFrame box={box} u={u}>
      <Label x={x} y={cy - 140 * u} size={18 * u} fill="#9aa3b8" spacing={0.35}>
        ARMOR
      </Label>
      <Bar x={x} y={cy - 128 * u} w={w} h={20 * u} value={t.hp / SPEC.player.hp} color={t.hp > 50 ? '#4fd27a' : '#ffb03a'} u={u} />
      <Label x={x} y={cy - 76 * u} size={18 * u} fill="#9aa3b8" spacing={0.35}>
        POWER
      </Label>
      {power ? (
        <>
          <Label x={x + w} y={cy - 76 * u} size={18 * u} anchor="end" fill={ITEM_LOOK[power.kind].light} spacing={0.15}>
            {ITEM_LOOK[power.kind].label}
          </Label>
          <Bar x={x} y={cy - 64 * u} w={w} h={20 * u} value={power.left / POWER_FRAMES} color={ITEM_LOOK[power.kind].color} u={u} />
        </>
      ) : (
        <>
          <Label x={x + w} y={cy - 76 * u} size={18 * u} anchor="end" fill="#5c6478" spacing={0.15}>
            NONE
          </Label>
          <Bar x={x} y={cy - 64 * u} w={w} h={20 * u} value={0} color="#fff" u={u} />
        </>
      )}
      <Label x={x} y={cy - 10 * u} size={18 * u} fill="#9aa3b8" spacing={0.35}>
        ENEMIES
      </Label>
      <Label x={x + w} y={cy - 10 * u} size={18 * u} anchor="end" fill={remaining ? RED : '#4fd27a'} spacing={0.15}>
        {remaining ? `${remaining} LEFT` : 'ALL CLEAR'}
      </Label>
      <g>
        {roster.map((e, i) => {
          const col = i % 6;
          const row = Math.floor(i / 6);
          const dead = localFrame >= e.killed;
          const age = localFrame - e.killed;
          return (
            <EnemyPip
              key={e.id}
              x={x + 26 * u + col * 52 * u}
              y={cy + 34 * u + row * 48 * u}
              kind={e.kind}
              dead={dead}
              flash={age >= 0 && age < 12 ? 1 - age / 12 : 0}
              u={u}
            />
          );
        })}
      </g>
    </PanelFrame>
  );
};

export const TourPanels: FC<{layout: Layout; stage: StageData; localFrame: number}> = ({layout, stage, localFrame}) => {
  const {info, status, u} = layout;
  if (!info || !status) return null;
  return (
    <g>
      <InfoPanel box={info} stage={stage} localFrame={localFrame} u={u} />
      <StatusPanel box={status} stage={stage} localFrame={localFrame} u={u} />
    </g>
  );
};

export const TourCards: FC<{size: number; stage: StageData; localFrame: number}> = ({size, stage, localFrame}) => {
  const u = size / 1080;
  const els: ReactElement[] = [];

  // Stage intro card.
  if (localFrame < STAGE_INTRO_FRAMES) {
    const inS = spring(localFrame - 4, TOUR_FPS, {damping: 12, stiffness: 140});
    const out = Math.max(0, Math.min(1, (localFrame - (STAGE_INTRO_FRAMES - 14)) / 14));
    const vis = Math.max(0, 1 - out);
    if (vis > 0.01) {
      els.push(
        <g key="intro">
          <rect x={0} y={size / 2 - 140 * u} width={size} height={270 * u} fill="url(#cardBand)" fillOpacity={vis} />
          <text x={size / 2} y={size / 2 - 78 * u} textAnchor="middle" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={26 * u} letterSpacing={8 * u} fill={stage.accent} fillOpacity={vis}>
            {`LEVEL ${stage.level}`}
          </text>
          <g transform={`translate(${size / 2} ${size / 2 + 4 * u}) scale(${Math.max(0.05, 0.65 + 0.35 * inS)})`}>
            <text x={0} y={0} textAnchor="middle" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={84 * u} letterSpacing={6 * u} fill={GOLD} fillOpacity={vis * Math.min(1, inS)} stroke="#3a2a00" strokeOpacity={vis} strokeWidth={2 * u}>
              {stage.name}
            </text>
          </g>
          <text x={size / 2} y={size / 2 + 64 * u} textAnchor="middle" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={24 * u} letterSpacing={7 * u} fill={INK} fillOpacity={vis * Math.min(1, Math.max(0, (localFrame - 12) / 10))}>
            {stage.subtitle}
          </text>
          <text x={size / 2} y={size / 2 + 102 * u} textAnchor="middle" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={17 * u} letterSpacing={4 * u} fill="#9aa3b8" fillOpacity={vis * Math.min(1, Math.max(0, (localFrame - 22) / 10))}>
            {`DESTROY ALL ${stage.enemyTotal} ENEMIES`}
          </text>
        </g>,
      );
    }
  }

  // Wave banners.
  stage.waves.forEach((w, i) => {
    const age = localFrame - w.frame;
    if (age < 0 || age > 44) return;
    const inS = Math.min(1, age / 6);
    const vis = inS * Math.min(1, (44 - age) / 8);
    const sides = [...new Set(w.spawns.map((s) => s.side))].map((s) => s.toUpperCase()).join(' + ');
    els.push(
      <g key={`wave${i}`}>
        <rect x={size / 2 - 200 * u} y={88 * u} width={400 * u} height={82 * u} rx={14 * u} fill="#0b0f18" fillOpacity={0.78 * vis} />
        <text x={size / 2} y={132 * u} textAnchor="middle" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={32 * u} letterSpacing={7 * u} fill={RED} fillOpacity={vis}>
          {`WAVE ${i + 1}/${stage.waves.length}`}
        </text>
        <text x={size / 2} y={158 * u} textAnchor="middle" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={15 * u} letterSpacing={4 * u} fill={INK} fillOpacity={vis * 0.85}>
          {`INCOMING: ${sides}`}
        </text>
      </g>,
    );
  });

  // Clear banner / final tally.
  const clearAge = localFrame - (stage.sim.clearFrame + 8);
  if (clearAge >= 0) {
    const s = spring(clearAge, TOUR_FPS, {damping: 11, stiffness: 150});
    const dim = Math.min(1, clearAge / 14);
    if (stage.id === 'canal') {
      els.push(
        <g key="canal-clear">
          <rect x={0} y={0} width={size} height={size} fill="#05070c" fillOpacity={0.35 * dim} />
          <rect x={0} y={size / 2 - 140 * u} width={size} height={270 * u} fill="url(#cardBand)" fillOpacity={dim} />
          <g transform={`translate(${size / 2} ${size / 2 - 18 * u}) scale(${Math.max(0.05, s)})`}>
            <text x={0} y={0} textAnchor="middle" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={86 * u} letterSpacing={7 * u} fill={GOLD} stroke="#3a2a00" strokeWidth={2 * u}>
              TOWN CLEAR
            </text>
          </g>
          <text x={size / 2} y={size / 2 + 48 * u} textAnchor="middle" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={24 * u} letterSpacing={6 * u} fill={USA_STAGE.accent} fillOpacity={Math.min(1, Math.max(0, (clearAge - 18) / 10))}>
            NEXT STOP: MAIN STREET USA
          </text>
          <text x={size / 2} y={size / 2 + 88 * u} textAnchor="middle" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={18 * u} letterSpacing={4 * u} fill={INK} fillOpacity={Math.min(1, Math.max(0, (clearAge - 26) / 10))}>
            {`SCORE ${stage.sim.ticks[stage.sim.ticks.length - 1].score}`}
          </text>
        </g>,
      );
    } else {
      const totalEnemies = CANAL_STAGE.enemyTotal + USA_STAGE.enemyTotal;
      const totalKills = CANAL_STAGE.sim.kills.length + USA_STAGE.sim.kills.length;
      const totalItems = CANAL_STAGE.sim.items.length + USA_STAGE.sim.items.length;
      const totalTaken =
        CANAL_STAGE.sim.items.filter((i) => i.taken).length + USA_STAGE.sim.items.filter((i) => i.taken).length;
      const finalScore = USA_STAGE.sim.ticks[USA_STAGE.sim.ticks.length - 1].score;
      const lines = [
        {label: 'TOWNS CLEARED', value: '2 / 2', at: 16},
        {label: 'ENEMIES DESTROYED', value: `${totalKills}/${totalEnemies}`, at: 26},
        {label: 'ITEMS COLLECTED', value: `${totalTaken}/${totalItems}`, at: 36},
        {label: 'TOTAL SCORE', value: String(Math.round((finalScore * Math.min(1, Math.max(0, (Math.round(clearAge) - 46) / 20))) / 10) * 10), at: 46},
      ];
      els.push(
        <g key="tour-clear">
          <rect x={0} y={0} width={size} height={size} fill="#05070c" fillOpacity={0.48 * dim} />
          <rect x={0} y={size / 2 - 245 * u} width={size} height={470 * u} fill="url(#cardBand)" fillOpacity={dim} />
          <g transform={`translate(${size / 2} ${size / 2 - 135 * u}) scale(${Math.max(0.05, s)})`}>
            <text x={0} y={0} textAnchor="middle" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={92 * u} letterSpacing={8 * u} fill={GOLD} stroke="#3a2a00" strokeWidth={2 * u}>
              TOUR CLEAR
            </text>
          </g>
          {lines.map((l, i) => {
            const v = Math.min(1, Math.max(0, (clearAge - l.at) / 8));
            if (v <= 0) return null;
            const y = size / 2 - 52 * u + i * 48 * u;
            return (
              <g key={i}>
                <text x={size / 2 - 300 * u + (1 - v) * 28 * u} y={y} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={24 * u} letterSpacing={3 * u} fill={INK} fillOpacity={v}>
                  {l.label}
                </text>
                <text x={size / 2 + 300 * u} y={y} textAnchor="end" fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={28 * u} letterSpacing={2 * u} fill={i === 3 ? GOLD : '#4fd27a'} fillOpacity={v}>
                  {l.value}
                </text>
              </g>
            );
          })}
          {[0, 1, 2].map((k) => {
            const a = clearAge - 58 - k * 6;
            if (a < 0) return null;
            const sc = spring(a, TOUR_FPS, {damping: 9, stiffness: 180});
            const pts = Array.from({length: 10}, (_, i) => {
              const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
              const r = (i % 2 ? 14 : 32) * u;
              return `${Math.cos(ang) * r},${Math.sin(ang) * r}`;
            }).join(' ');
            return (
              <g key={`star${k}`} transform={`translate(${size / 2 + (k - 1) * 90 * u} ${size / 2 + 175 * u}) scale(${Math.max(0.05, sc)})`}>
                <polygon points={pts} fill={GOLD} stroke="#8a5a00" strokeWidth={3 * u} />
              </g>
            );
          })}
        </g>,
      );
    }
  }

  return <g>{els}</g>;
};
