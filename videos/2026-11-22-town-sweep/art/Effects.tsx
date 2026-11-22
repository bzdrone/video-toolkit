// Explosions, scorch marks, hit sparks, items, score pop-ups and incoming-enemy
// warnings, all in world units and driven by the simulation's event log.

import type {FC} from 'react';
import {hash, range} from '../../../lib/random';
import {FONT, FONT_WEIGHT} from '../../../lib/text';
import type {Arrival, Hit, Item, ItemKind, Kill} from '../sim';
import {ITEM_SCORE} from '../sim';
import {WORLD} from '../town';

/** Gradients used by the effects. */
export const EffectDefs: FC = () => (
  <>
    <radialGradient id="fireball">
      <stop offset="0" stopColor="#fff8d0" />
      <stop offset="0.35" stopColor="#ffd25a" />
      <stop offset="0.7" stopColor="#ff7a2a" />
      <stop offset="1" stopColor="#c8321e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="scorch">
      <stop offset="0" stopColor="#141210" stopOpacity="0.75" />
      <stop offset="0.6" stopColor="#1e1a16" stopOpacity="0.45" />
      <stop offset="1" stopColor="#1e1a16" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="itemGlow">
      <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
      <stop offset="1" stopColor="#fff" stopOpacity="0" />
    </radialGradient>
  </>
);

/** A dark burn mark left on the road where something exploded. */
export const Scorch: FC<{k: Kill; age: number}> = ({k, age}) => {
  if (age < 0) return null;
  const size = k.kind === 'tank' ? 40 : 30;
  const grow = Math.min(1, age / 6);
  return (
    <g>
      <ellipse cx={k.x} cy={k.y} rx={size * grow} ry={size * 0.85 * grow} fill="url(#scorch)" transform={`rotate(${hash(k.id) * 180} ${k.x} ${k.y})`} />
      {Array.from({length: 6}, (_, i) => {
        const a = hash(k.id, i) * Math.PI * 2;
        const d = size * (0.5 + hash(k.id, i, 1) * 0.6) * grow;
        return <circle key={i} cx={k.x + Math.cos(a) * d} cy={k.y + Math.sin(a) * d} r={2 + hash(k.id, i, 2) * 3} fill="#1a1612" fillOpacity={0.5} />;
      })}
    </g>
  );
};

/** A top-down explosion: flash, fireball, shockwave ring, flying debris, then rising smoke. */
export const Explosion: FC<{k: Kill; age: number}> = ({k, age}) => {
  if (age < 0 || age > 110) return null;
  const big = k.kind === 'tank' ? 1.3 : 1;
  const seed = k.id;
  const flash = Math.max(0, 1 - age / 5);
  const fire = Math.max(0, 1 - age / 26);
  const ring = Math.min(1, age / 14);
  return (
    <g>
      {/* Smoke drifts up and to the right as it spreads. */}
      {Array.from({length: 6}, (_, i) => {
        const start = 4 + i * 3;
        const a = age - start;
        if (a < 0) return null;
        const life = Math.min(1, a / 90);
        const fade = (1 - life) * Math.min(1, a / 8);
        if (fade <= 0) return null;
        const ang = hash(seed, i, 3) * Math.PI * 2;
        const dist = 10 * big * hash(seed, i, 4);
        return (
          <circle
            key={i}
            cx={k.x + Math.cos(ang) * dist + a * 0.35}
            cy={k.y + Math.sin(ang) * dist - a * 0.25}
            r={(10 + a * 0.35) * big}
            fill={i % 2 ? '#3d3a38' : '#55514d'}
            fillOpacity={0.55 * fade}
          />
        );
      })}
      {ring < 1 && (
        <circle cx={k.x} cy={k.y} r={20 + 90 * big * ring} fill="none" stroke="#fff2c0" strokeOpacity={0.7 * (1 - ring)} strokeWidth={4 * (1 - ring) + 1} />
      )}
      {fire > 0 &&
        Array.from({length: 7}, (_, i) => {
          const ang = (i / 7) * Math.PI * 2 + hash(seed, i) * 0.8;
          const dist = (i === 0 ? 0 : 10 + hash(seed, i, 1) * 14) * big * (0.6 + Math.min(1, age / 10) * 0.6);
          const r = (14 + hash(seed, i, 2) * 10) * big * (0.6 + Math.min(1, age / 6) * 0.6) * (0.4 + 0.6 * fire);
          return <circle key={i} cx={k.x + Math.cos(ang) * dist} cy={k.y + Math.sin(ang) * dist} r={r} fill="url(#fireball)" fillOpacity={Math.min(1, fire * 1.5)} />;
        })}
      {age < 22 &&
        Array.from({length: 12}, (_, i) => {
          const ang = hash(seed, i, 5) * Math.PI * 2;
          const speed = range(3, 7, seed, i, 6) * big;
          const d0 = age * speed;
          const d1 = d0 + 8;
          return (
            <line
              key={i}
              x1={k.x + Math.cos(ang) * d0}
              y1={k.y + Math.sin(ang) * d0}
              x2={k.x + Math.cos(ang) * d1}
              y2={k.y + Math.sin(ang) * d1}
              stroke={i % 3 ? '#ffd27a' : '#fff'}
              strokeOpacity={1 - age / 22}
              strokeWidth={2}
              strokeLinecap="round"
            />
          );
        })}
      {flash > 0 && <circle cx={k.x} cy={k.y} r={50 * big} fill="#fff8e0" fillOpacity={0.85 * flash} />}
    </g>
  );
};

/** Sparks where a round strikes armour. */
export const HitSpark: FC<{h: Hit; age: number}> = ({h, age}) => {
  if (age < 0 || age > 8) return null;
  const u = age / 8;
  const color = h.target === 'player' ? '#9feaff' : '#fff1a8';
  return (
    <g>
      <circle cx={h.x} cy={h.y} r={4 + u * 10} fill={color} fillOpacity={0.6 * (1 - u)} />
      {Array.from({length: 6}, (_, i) => {
        const a = hash(h.frame, i, h.x) * Math.PI * 2;
        const d0 = 3 + u * 14;
        return (
          <line
            key={i}
            x1={h.x + Math.cos(a) * d0}
            y1={h.y + Math.sin(a) * d0}
            x2={h.x + Math.cos(a) * (d0 + 5)}
            y2={h.y + Math.sin(a) * (d0 + 5)}
            stroke={color}
            strokeOpacity={1 - u}
            strokeWidth={1.6}
            strokeLinecap="round"
          />
        );
      })}
    </g>
  );
};

/* -------------------------------------------------------------------- Items */

export const ITEM_LOOK: Record<ItemKind, {color: string; light: string; label: string}> = {
  rapid: {color: '#ff9a2e', light: '#ffd39a', label: 'RAPID FIRE'},
  triple: {color: '#b56cff', light: '#e2c4ff', label: 'TRIPLE SHOT'},
  star: {color: '#ffcf2e', light: '#fff0a8', label: 'BONUS STAR'},
};

const ItemIcon: FC<{kind: ItemKind}> = ({kind}) => {
  if (kind === 'rapid') return <polygon points="2,-9 -5,1 0,1 -2,9 5,-1 0,-1" fill="#fff" />;
  if (kind === 'triple')
    return (
      <g fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <polyline points="-6,-2 0,-8 6,-2" />
        <polyline points="-6,4 0,-2 6,4" />
        <polyline points="-6,10 0,4 6,10" transform="translate(0 -3)" />
      </g>
    );
  const pts = Array.from({length: 10}, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 4 : 9.5;
    return `${Math.cos(a) * r},${Math.sin(a) * r}`;
  }).join(' ');
  return <polygon points={pts} fill="#fff" />;
};

/** An item on the road: beams in, pulses, blinks before it expires, bursts when collected. */
export const ItemView: FC<{item: Item; frame: number}> = ({item, frame}) => {
  const look = ITEM_LOOK[item.kind];
  const age = frame - item.spawn;
  if (age < 0) return null;
  const sinceEnd = frame - item.end;
  if (sinceEnd >= 0) {
    if (!item.taken || sinceEnd > 30) return null;
    // Collected: an expanding ring and a burst of light.
    const u = sinceEnd / 30;
    return (
      <g>
        <circle cx={item.x} cy={item.y} r={16 + u * 60} fill="none" stroke={look.light} strokeOpacity={1 - u} strokeWidth={5 * (1 - u) + 1} />
        <circle cx={item.x} cy={item.y} r={30 * (1 - u)} fill="url(#itemGlow)" fillOpacity={1 - u} />
      </g>
    );
  }
  const appear = Math.min(1, age / 14);
  const left = item.end - frame;
  const blink = left < 60 && Math.floor(frame / 4) % 2 === 0 ? 0.35 : 1;
  const pulse = 1 + Math.sin(frame * 0.25) * 0.08;
  const spin = Math.cos(frame * 0.12);
  return (
    <g transform={`translate(${item.x} ${item.y})`}>
      {age < 20 && (
        <circle r={10 + (age / 20) * 50} fill="none" stroke={look.light} strokeOpacity={1 - age / 20} strokeWidth={3} />
      )}
      <circle r={30 * pulse * appear} fill={look.color} fillOpacity={0.22 * blink} />
      <ellipse cx={4} cy={6} rx={13 * appear} ry={11 * appear} fill="#000" fillOpacity={0.3 * blink} />
      <g transform={`scale(${appear * Math.max(0.15, Math.abs(spin))} ${appear})`}>
        <polygon
          points="0,-15 13,-7.5 13,7.5 0,15 -13,7.5 -13,-7.5"
          fill={look.color}
          fillOpacity={blink}
          stroke={look.light}
          strokeOpacity={blink}
          strokeWidth={2.5}
        />
        <g fillOpacity={blink} strokeOpacity={blink}>
          <ItemIcon kind={item.kind} />
        </g>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ Pop-ups */

/** Points floating up from where they were earned. */
export const ScorePopup: FC<{x: number; y: number; text: string; sub?: string; color: string; age: number}> = ({x, y, text, sub, color, age}) => {
  if (age < 0 || age > 45) return null;
  const u = age / 45;
  const fade = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
  const rise = 30 * (1 - (1 - u) ** 2);
  const pop = age < 6 ? 0.6 + (age / 6) * 0.5 : 1.1 - Math.min(0.1, (age - 6) / 40);
  const common = {fontFamily: FONT, fontWeight: FONT_WEIGHT, textAnchor: 'middle' as const};
  const cx = Math.max(60, Math.min(WORLD - 60, x));
  return (
    <g transform={`translate(${cx} ${y - 34 - rise}) scale(${pop})`}>
      <text x={1.5} y={2} fontSize={22} fill="#000" fillOpacity={0.5 * fade} {...common}>
        {text}
      </text>
      <text fontSize={22} fill={color} fillOpacity={fade} stroke="#1a1a1a" strokeOpacity={fade} strokeWidth={0.8} {...common}>
        {text}
      </text>
      {sub && (
        <text y={20} fontSize={13} fill="#fff" fillOpacity={fade} letterSpacing={1.5} {...common}>
          {sub}
        </text>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ Warnings */

/** Blinking chevrons on the map edge where enemies are about to drive in. */
export const IncomingWarning: FC<{a: Arrival; frame: number}> = ({a, frame}) => {
  const age = frame - (a.frame - 20);
  if (age < 0 || age > 50) return null;
  const blink = Math.floor(age / 5) % 2 === 0 ? 1 : 0.45;
  const fade = Math.min(1, age / 6) * Math.min(1, (50 - age) / 10);
  const rot = a.side === 'left' ? 0 : a.side === 'right' ? 180 : 90;
  const x = a.side === 'left' ? 4 : a.side === 'right' ? WORLD - 4 : a.x;
  const y = a.side === 'top' ? 4 : a.y;
  const nudge = (age % 15) / 15;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-4} y={-28} width={10} height={56} fill="#ff3b30" fillOpacity={0.35 * fade} />
      {[0, 1].map((k) => (
        <polyline
          key={k}
          points={`${12 + k * 14 + nudge * 6},-12 ${24 + k * 14 + nudge * 6},0 ${12 + k * 14 + nudge * 6},12`}
          fill="none"
          stroke="#ff4a3a"
          strokeOpacity={fade * blink * (k === 0 ? 1 : 0.6)}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </g>
  );
};

export const itemPopupText = (item: Item) => ({text: `+${ITEM_SCORE[item.kind]}`, sub: ITEM_LOOK[item.kind].label, color: ITEM_LOOK[item.kind].light});
