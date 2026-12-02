// Pickups and effects, in world units: leaves waiting to be collected, the
// sparkle and "+10" when one is, the burst of leaves when the kid lands in the
// pile, and puffs of dust.

import type {FC} from 'react';
import {ease, interpolate} from '../../../lib/anim';
import {hash, range} from '../../../lib/random';
import {FONT, FONT_WEIGHT} from '../../../lib/text';
import {C} from './palette';
import {LeafShape} from './Yard';

/** A leaf pickup, bobbing and turning, with a soft glow; it pops when collected at `collect`. */
export const Pickup: FC<{x: number; y: number; collect: number; frame: number; seed: number}> = ({x, y, collect, frame, seed}) => {
  const age = frame - collect;
  if (age > 22) return null;
  const bob = Math.sin(frame * 0.12 + seed) * 6;
  const turn = Math.sin(frame * 0.08 + seed * 2) * 25;
  const pop = age > 0 ? interpolate(age, [0, 6], [1, 1.6], ease.outCubic) : 1;
  const fade = age > 0 ? interpolate(age, [0, 6], [1, 0]) : 1;
  const rise = age > 0 ? interpolate(age, [0, 22], [0, 70], ease.outCubic) : 0;
  const textFade = age > 0 ? interpolate(age, [0, 4, 16, 22], [0, 1, 1, 0]) : 0;
  return (
    <g>
      {fade > 0.01 && (
        <g transform={`translate(${x.toFixed(1)} ${(-y + bob).toFixed(1)})`} fillOpacity={fade} strokeOpacity={fade}>
          <circle cx={0} cy={0} r={34 * pop} fill={C.gold} fillOpacity={0.3 * fade} />
          <g transform={`rotate(${(turn - 30).toFixed(1)}) scale(${(1.25 * pop).toFixed(3)})`}>
            <LeafShape color={C.amber} />
          </g>
        </g>
      )}
      {age > 0 &&
        [0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2 + seed;
          const d = interpolate(age, [0, 10], [10, 46], ease.outCubic);
          const s = interpolate(age, [0, 10], [7, 0]);
          if (s <= 0.2) return null;
          return <circle key={i} cx={x + Math.cos(a) * d} cy={-y + Math.sin(a) * d} r={s} fill={C.gold} stroke={C.ink} strokeWidth={2} />;
        })}
      {textFade > 0.01 && (
        <text
          x={x}
          y={-y - 40 - rise}
          fontFamily={FONT}
          fontWeight={FONT_WEIGHT}
          fontSize={34}
          textAnchor="middle"
          fill={C.gold}
          stroke={C.ink}
          strokeWidth={6}
          paintOrder="stroke"
          fillOpacity={textFade}
          strokeOpacity={textFade}
        >
          +10
        </text>
      )}
    </g>
  );
};

/** Leaves thrown up when the kid lands in the pile, falling and turning. */
export const LeafBurst: FC<{x: number; y: number; start: number; frame: number}> = ({x, y, start, frame}) => {
  const age = frame - start;
  if (age < 0 || age > 110) return null;
  const t = age / 30; // seconds
  return (
    <g>
      {Array.from({length: 36}, (_, i) => {
        const a = range(-Math.PI * 0.9, -Math.PI * 0.1, i, 41);
        const v = range(180, 460, i, 42);
        const vx = Math.cos(a) * v;
        const vy = Math.sin(a) * v;
        // Leaves fall slowly: strong drag after the first moment, with a sideways flutter.
        const drag = 1 - Math.exp(-t * 2.2);
        const px = x + (vx / 2.2) * drag + Math.sin(t * 5 + i) * 14 * Math.min(1, t);
        const py = -y + (vy / 2.2) * drag + 60 * Math.max(0, t - 0.3) ** 1.2 * 1.4;
        const fade = interpolate(age, [70, 110], [1, 0]);
        const col = [C.amber, C.orange, C.leafRed, C.gold][Math.floor(hash(i, 43) * 4)];
        return (
          <g key={i} transform={`translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${(range(0, 360, i, 44) + t * range(-300, 300, i, 45)).toFixed(0)}) scale(${range(0.8, 1.3, i, 46).toFixed(2)})`} fillOpacity={fade} strokeOpacity={fade}>
            <LeafShape color={col} />
          </g>
        );
      })}
    </g>
  );
};

/** A puff of dust or dirt at a landing. */
export const Puff: FC<{x: number; y: number; start: number; frame: number; size?: number; color?: string}> = ({x, y, start, frame, size = 1, color = C.creamShade}) => {
  const age = frame - start;
  if (age < 0 || age > 20) return null;
  const u = age / 20;
  const fade = 1 - u;
  return (
    <g fillOpacity={fade * 0.85}>
      {[-1, -0.4, 0.4, 1].map((d, i) => (
        <circle key={i} cx={x + d * (20 + u * 50) * size} cy={-y - (4 + u * 16) * size} r={(10 + u * 14) * size * (1 - Math.abs(d) * 0.25)} fill={color} />
      ))}
    </g>
  );
};

/** Feathers drifting off the startled chicken. */
export const Feathers: FC<{x: number; y: number; start: number; frame: number}> = ({x, y, start, frame}) => {
  const age = frame - start;
  if (age < 0 || age > 45) return null;
  const fade = interpolate(age, [25, 45], [1, 0]);
  return (
    <g fillOpacity={fade} strokeOpacity={fade}>
      {[0, 1, 2, 3].map((i) => {
        const px = x + range(-40, 40, i, 51) * (age / 45) + Math.sin(age * 0.25 + i) * 8;
        const py = -y - 40 - range(20, 50, i, 52) * Math.sin((Math.min(age, 30) / 30) * Math.PI * 0.6) + age * 0.6;
        return <ellipse key={i} cx={px} cy={py} rx={8} ry={3.5} transform={`rotate(${(age * 8 + i * 70) % 360} ${px.toFixed(1)} ${py.toFixed(1)})`} fill={C.white} stroke={C.ink} strokeWidth={2} />;
      })}
    </g>
  );
};
