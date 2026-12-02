// The HUD, in screen pixels for the wide format: score and leaf counter, lives,
// the route strip (with the ground route crossed out), and the one caption.

import type {FC, ReactNode} from 'react';
import {ease, interpolate} from '../../lib/anim';
import {FONT, FONT_WEIGHT} from '../../lib/text';
import {C} from './art/palette';
import {LeafShape} from './art/Yard';
import {LEAF_FRAMES, LEAVES, T, leavesCollected, progress, score} from './timeline';

const Text: FC<{x: number; y: number; size: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; children: ReactNode}> = ({x, y, size, fill = C.cream, anchor = 'start', children}) => (
  <text x={x} y={y} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={size} letterSpacing={size * 0.08} textAnchor={anchor} fill={fill}>
    {children}
  </text>
);

const Panel: FC<{x: number; y: number; w: number; h: number}> = ({x, y, w, h}) => (
  <>
    <rect x={x + 5} y={y + 6} width={w} height={h} rx={14} fill={C.ink} fillOpacity={0.25} />
    <rect x={x} y={y} width={w} height={h} rx={14} fill={C.hud} stroke={C.cream} strokeWidth={4} />
  </>
);

const Heart: FC<{x: number; y: number}> = ({x, y}) => (
  <path
    d={`M${x} ${y + 12} C ${x - 22} ${y - 2} ${x - 14} ${y - 22} ${x} ${y - 10} C ${x + 14} ${y - 22} ${x + 22} ${y - 2} ${x} ${y + 12} Z`}
    fill={C.red}
    stroke={C.cream}
    strokeWidth={3}
    strokeLinejoin="round"
  />
);

/** Frames since the last leaf was collected (for the counter's pop). */
const sinceLeaf = (f: number) => {
  const last = [...LEAF_FRAMES].reverse().find((lf) => lf <= f);
  return last === undefined ? Infinity : f - last;
};

const STOPS = ['START', 'COOP', 'GARAGE', 'PILE'];

export const Hud: FC<{frame: number}> = ({frame}) => {
  const f = Math.round(frame);
  const slide = interpolate(frame, [T.hudIn, T.hudIn + 30], [-220, 0], ease.outCubic);
  if (slide <= -219) return null;
  const pop = 1 + 0.25 * Math.max(0, 1 - sinceLeaf(f) / 8);
  const bonusPop = 1 + 0.25 * interpolate(f, [T.bonus, T.bonus + 4, T.bonus + 25, T.bonus + 33], [0, 1, 1, 0]);

  // The route strip.
  const x0 = 700;
  const x1 = 1220;
  const sx = (p: number) => x0 + ((x1 - x0) * p) / 3;
  const p = progress(frame);
  const blocked = sx(2);

  return (
    <g transform={`translate(0 ${slide.toFixed(1)})`}>
      {/* Score and leaves. */}
      <Panel x={36} y={32} w={300} h={70} />
      <Text x={60} y={80} size={32}>
        SCORE
      </Text>
      <g transform={`translate(312 80) scale(${Math.max(pop, bonusPop).toFixed(3)})`}>
        <Text x={0} y={0} size={34} fill={C.gold} anchor="end">
          {score(f)}
        </Text>
      </g>
      <Panel x={36} y={114} w={300} h={54} />
      <g transform={`translate(68 141) rotate(-30) scale(${(1.1 * pop).toFixed(3)})`}>
        <LeafShape color={C.amber} />
      </g>
      <Text x={96} y={152} size={26}>
        {`LEAVES ${leavesCollected(f)}/${LEAVES.length}`}
      </Text>

      {/* Lives. */}
      <Panel x={1640} y={32} w={244} h={70} />
      <Text x={1664} y={78} size={22}>
        LIVES
      </Text>
      {[0, 1, 2].map((i) => (
        <Heart key={i} x={1772 + i * 40} y={66} />
      ))}

      {/* The route: start, coop roof, garage roof, pile. The ground route below is crossed out. */}
      <Panel x={x0 - 70} y={26} w={x1 - x0 + 140} h={124} />
      <path d={`M${x0} 64 L${x1} 64`} stroke={C.cream} strokeOpacity={0.35} strokeWidth={8} strokeLinecap="round" />
      <path d={`M${x0} 64 L${sx(p).toFixed(1)} 64`} stroke={C.gold} strokeWidth={8} strokeLinecap="round" />
      {STOPS.map((name, i) => {
        const reached = p >= i - 0.001;
        return (
          <g key={name}>
            <circle cx={sx(i)} cy={64} r={12} fill={reached ? C.gold : C.hud} stroke={C.cream} strokeWidth={4} />
            <Text x={sx(i)} y={44} size={17} anchor="middle" fill={reached ? C.gold : C.cream}>
              {name}
            </Text>
          </g>
        );
      })}
      {/* The kid's marker on the route. */}
      <circle cx={sx(p)} cy={64} r={7} fill={C.shirt} stroke={C.ink} strokeWidth={3} />
      {/* Ground route: dashed, ending at the fence. */}
      <path d={`M${x0} 76 Q ${x0 + 20} 116 ${x0 + 60} 116 L${blocked - 20} 116`} stroke={C.cream} strokeOpacity={0.5} strokeWidth={4} strokeDasharray="10 9" fill="none" />
      <Text x={x0 + 70} y={140} size={16} fill={C.cream} anchor="start">
        GROUND
      </Text>
      <path d={`M${blocked - 14} 102 l28 28 M${blocked + 14} 102 l-28 28`} stroke={C.red} strokeWidth={7} strokeLinecap="round" />
      <Text x={blocked + 26} y={122} size={16} fill={C.red}>
        FENCE
      </Text>
    </g>
  );
};

/** The one caption, early on. */
export const Caption: FC<{frame: number}> = ({frame}) => {
  const a = interpolate(frame, [T.captionIn, T.captionIn + 10, T.captionOut - 12, T.captionOut], [0, 1, 1, 0]);
  if (a <= 0.01) return null;
  const y = 214 + (1 - a) * 12;
  const text = 'ONLY THE ROOFS GET YOU THERE.';
  const w = 720;
  return (
    <g fillOpacity={a} strokeOpacity={a}>
      <rect x={960 - w / 2} y={y - 44} width={w} height={64} rx={32} fill={C.cream} stroke={C.ink} strokeWidth={5} />
      <text x={960} y={y} fontFamily={FONT} fontWeight={FONT_WEIGHT} fontSize={32} letterSpacing={2} textAnchor="middle" fill={C.ink}>
        {text}
      </text>
    </g>
  );
};
