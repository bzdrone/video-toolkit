// World-space effects: in-game explosions, shells, dust, the landing burn,
// order markers, selection brackets and the beacon. Each is a pure function of
// its age in frames.

import type {FC} from 'react';
import {ease, interpolate} from '../../../lib/anim';
import {hash} from '../../../lib/random';
import {C} from './palette';

const star = (n: number, r0: number, r1: number, seed: number) =>
  Array.from({length: n * 2}, (_, k) => {
    const a = (k / (n * 2)) * Math.PI * 2 + hash(seed, k) * 0.25;
    const r = k % 2 ? r0 * (0.8 + hash(seed, k, 1) * 0.3) : r1 * (0.75 + hash(seed, k, 2) * 0.45);
    return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');

/** Poster-style explosion: a spiky fireball, a shock ring, smoke and debris. */
export const Blast: FC<{age: number; size: number; seed: number}> = ({age, size, seed}) => {
  const life = 26 + 26 * size;
  if (age < 0 || age > life) return null;
  const fire = interpolate(age, [0, 4, 10 + 6 * size, 18 + 10 * size], [0.35, 1.05, 1, 0], ease.outCubic);
  const R = 90 * size;
  const ring = ease.outCubic(Math.min(1, age / (12 + 6 * size)));
  const ringFade = 1 - Math.min(1, age / (14 + 6 * size));
  return (
    <g>
      {ringFade > 0.02 && (
        <circle r={R * (0.4 + 1.6 * ring)} fill="none" stroke={C.creamLight} strokeWidth={10 * size * ringFade + 1} strokeOpacity={ringFade} />
      )}
      {/* smoke, drifting out and fading */}
      {Array.from({length: 7}, (_, k) => {
        const a = hash(seed, k, 3) * Math.PI * 2;
        const u = Math.min(1, age / life);
        const d = R * (0.3 + 0.9 * ease.outCubic(u)) * (0.6 + hash(seed, k, 4) * 0.5);
        const r = R * (0.25 + 0.45 * u) * (0.7 + hash(seed, k, 5) * 0.5);
        const o = interpolate(age, [4, 10, life], [0, 0.9, 0]);
        if (o < 0.02) return null;
        return (
          <g key={k} transform={`translate(${(Math.cos(a) * d).toFixed(1)} ${(Math.sin(a) * d + 0.3 * age).toFixed(1)})`}>
            <circle r={r} fill={C.navy} fillOpacity={o * 0.75} />
            <circle r={r} fill="url(#dots-cream)" fillOpacity={o * 0.35} />
          </g>
        );
      })}
      {fire > 0.02 && (
        <g transform={`scale(${fire.toFixed(3)}) rotate(${(hash(seed) * 360 + age * 2).toFixed(1)})`}>
          <polygon points={star(9, R * 0.55, R * 1.05, seed)} fill={C.red} stroke={C.ink} strokeWidth={4} strokeLinejoin="round" />
          <polygon points={star(8, R * 0.42, R * 0.78, seed + 1)} fill={C.amber} />
          <polygon points={star(7, R * 0.25, R * 0.5, seed + 2)} fill={C.amberLight} />
          {age < 5 && <circle r={R * 0.28} fill={C.white} />}
        </g>
      )}
      {/* debris */}
      {size > 1 &&
        Array.from({length: 9}, (_, k) => {
          const a = hash(seed, k, 6) * Math.PI * 2;
          const d = R * 1.8 * ease.outCubic(Math.min(1, age / 20)) * (0.5 + hash(seed, k, 7));
          const o = interpolate(age, [0, 20, 30], [1, 1, 0]);
          if (o < 0.02) return null;
          return (
            <rect
              key={k}
              x={-7}
              y={-5}
              width={14}
              height={10}
              fill={C.ink}
              fillOpacity={o}
              transform={`translate(${(Math.cos(a) * d).toFixed(1)} ${(Math.sin(a) * d).toFixed(1)}) rotate(${(age * 25 + k * 40) % 360})`}
            />
          );
        })}
    </g>
  );
};

/** A shell in flight, with a short trail. `dir` is the travel direction. */
export const Shell: FC<{dir: number; enemy?: boolean}> = ({dir, enemy}) => (
  <g transform={`rotate(${((dir * 180) / Math.PI).toFixed(2)})`}>
    <rect x={-70} y={-4} width={70} height={8} rx={4} fill={enemy ? C.redLight : C.amberLight} fillOpacity={0.7} />
    <circle r={9} fill={enemy ? C.red : C.amber} stroke={C.ink} strokeWidth={3} />
  </g>
);

/** Dust kicked up behind a vehicle, `age` frames old. */
export const DustPuff: FC<{age: number; seed: number}> = ({age, seed}) => {
  const u = age / 24;
  if (u <= 0 || u >= 1) return null;
  const r = 10 + 26 * u * (0.7 + hash(seed) * 0.6);
  return <circle r={r} fill={C.creamLight} fillOpacity={0.75 * (1 - u)} />;
};

/** The retro burn under the player's vehicle while it drops, `h` = height (1 at the top, 0 landed). */
export const LandingBurn: FC<{h: number; frame: number}> = ({h, frame}) => {
  if (h <= 0.01) return null;
  const flick = 0.85 + 0.15 * Math.sin(frame * 2.3);
  return (
    <g>
      <circle r={150 * h * flick + 40} fill={C.amber} fillOpacity={0.35 * Math.min(1, h * 3)} />
      <circle r={150 * h * flick + 40} fill="url(#dots-amber)" fillOpacity={0.8 * Math.min(1, h * 3)} />
      <circle r={70 * flick + 30 * h} fill={C.amberLight} fillOpacity={0.55 * Math.min(1, h * 3)} />
    </g>
  );
};

/** The dust ring thrown out by the touchdown. */
export const TouchdownDust: FC<{age: number}> = ({age}) => {
  if (age < 0 || age > 50) return null;
  const u = ease.outCubic(age / 50);
  const o = 1 - age / 50;
  return (
    <g>
      {Array.from({length: 14}, (_, k) => {
        const a = (k / 14) * Math.PI * 2 + hash(k, 8) * 0.3;
        const d = 90 + 260 * u * (0.8 + hash(k, 9) * 0.4);
        return <circle key={k} cx={Math.cos(a) * d} cy={Math.sin(a) * d} r={26 + 40 * u} fill={C.creamLight} fillOpacity={0.85 * o} />;
      })}
      <circle r={100 + 300 * u} fill="none" stroke={C.creamLight} strokeWidth={14 * o + 1} strokeOpacity={o} />
    </g>
  );
};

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

/** A destination marker: a pin with pulsing rings. `t` = frames since it dropped. */
export const OrderMarker: FC<{t: number; color?: string}> = ({t, color = C.amber}) => {
  const drop = interpolate(t, [0, 7], [-80, 0], ease.outCubic);
  return (
    <g>
      {[0, 20].map((d) => {
        const u = ((t + d) % 40) / 40;
        return <circle key={d} r={30 + 70 * u} fill="none" stroke={color} strokeWidth={6} strokeOpacity={1 - u} />;
      })}
      <ellipse rx={22} ry={12} fill={C.ink} fillOpacity={0.3} />
      <g transform={`translate(0 ${drop.toFixed(1)})`}>
        <path d="M 0,0 L -18,-40 A 22 22 0 1 1 18,-40 Z" fill={color} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
        <circle cy={-52} r={9} fill={C.white} stroke={C.ink} strokeWidth={3} />
      </g>
    </g>
  );
};

/** The beacon the player plants on the ridge. `t` = frames since it went up. */
export const Beacon: FC<{t: number}> = ({t}) => {
  if (t < 0) return null;
  const rise = interpolate(t, [0, 16], [0, 1], ease.outCubic);
  return (
    <g>
      {[0, 30].map((d) => {
        const u = ((t + d) % 60) / 60;
        return <circle key={d} r={60 + 340 * u} fill="none" stroke={C.teal} strokeWidth={10} strokeOpacity={(1 - u) * 0.9} />;
      })}
      <circle r={44} fill={C.navy} stroke={C.ink} strokeWidth={5} />
      <circle r={30} fill={C.teal} stroke={C.ink} strokeWidth={3} />
      {/* the mast and flag lean towards the lower right, like the shadows */}
      <g transform={`scale(${Math.max(0.05, rise).toFixed(3)})`}>
        <rect x={-6} y={-170} width={12} height={170} fill={C.cream} stroke={C.ink} strokeWidth={4} />
        <path d={`M 6,-168 Q 60,${-180 + 8 * Math.sin(t * 0.25)} 120,-160 L 120,-100 Q 60,${-112 + 8 * Math.sin(t * 0.25 + 1)} 6,-108 Z`} fill={C.teal} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
        <circle cx={62} cy={-136} r={17} fill={C.cream} stroke={C.ink} strokeWidth={3} />
        <ellipse cx={62} cy={-136} rx={26} ry={9} fill="none" stroke={C.ink} strokeWidth={3} transform="rotate(-25 62 -136)" />
        <circle cx={0} cy={-176} r={10} fill={Math.floor(t / 8) % 2 ? C.amberLight : C.amber} stroke={C.ink} strokeWidth={3} />
      </g>
    </g>
  );
};
