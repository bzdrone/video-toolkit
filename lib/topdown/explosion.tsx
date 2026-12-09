// An in-game explosion seen from above, first drawn for Wheels Up's fuel
// truck: a white flash, fireballs, a shock ring and flung debris, then fire
// and a drifting smoke column, and a scorch left on the ground. Each is a pure
// function of the frame. Draw `ExplosionDefs` once inside the frame's <defs>.

import type {FC, ReactElement} from 'react';
import {hash, mulberry32} from '../random';

/** One explosion: when (frame), where (world units), how big (1 = a car). `debris` colours a third of the flung pieces. */
export type Blast = {id: string; f: number; x: number; y: number; size: number; debris?: string};

/** The gradients the explosion fills with: `fireball` and `smoke`. */
export const ExplosionDefs: FC = () => (
  <>
    <radialGradient id="fireball" cx="0.45" cy="0.45" r="0.55">
      <stop offset="0" stopColor="#fffbe0" />
      <stop offset="0.35" stopColor="#ffd24a" />
      <stop offset="0.7" stopColor="#ff7a1f" />
      <stop offset="1" stopColor="#c2321a" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="smoke" cx="0.45" cy="0.42" r="0.55">
      <stop offset="0" stopColor="#5d5a57" />
      <stop offset="0.7" stopColor="#47443f" />
      <stop offset="1" stopColor="#3b3834" stopOpacity={0} />
    </radialGradient>
  </>
);

/** Scorch left on the ground. Draw it on the ground layer. */
export const Scorch: FC<{frame: number; blasts: Blast[]}> = ({frame, blasts}) => (
  <g>
    {blasts
      .filter((b) => frame >= b.f + 2)
      .map((b) => (
        <g key={b.id}>
          <ellipse cx={b.x} cy={b.y} rx={110 * b.size} ry={90 * b.size} fill="#1b1a18" fillOpacity={0.45} />
          <ellipse cx={b.x + 10} cy={b.y - 5} rx={60 * b.size} ry={48 * b.size} fill="#121110" fillOpacity={0.5} />
        </g>
      ))}
  </g>
);

/** Flash, fireballs, a shock ring, debris, then fire and a smoke plume that drifts. Draw it above vehicles. */
export const Explosion: FC<{frame: number; blasts: Blast[]}> = ({frame, blasts}) => (
  <g>
    {blasts.map((b) => {
      const age = frame - b.f;
      if (age < 0) return null;
      const s = b.size;
      const r = mulberry32(b.f * 7 + 3);
      const out: ReactElement[] = [];
      // Lingering fire and a smoke column, puffs emitted every few frames.
      for (let e = Math.max(0, Math.floor(age) - 120); e <= age; e += 4) {
        const pa = age - e;
        if (pa > 120) continue;
        const u = pa / 120;
        const jx = (hash(e, b.f) - 0.5) * 30;
        out.push(
          <circle
            key={`s${e}`}
            cx={b.x + jx + pa * 2.2}
            cy={b.y - pa * 1.6}
            r={(26 + u * 90) * s * 0.8}
            fill="url(#smoke)"
            fillOpacity={0.75 * (1 - u) * Math.min(1, pa / 6)}
          />,
        );
      }
      if (age > 10) {
        for (let k = 0; k < 5; k++) {
          const fl = 0.6 + 0.4 * Math.sin(frame * 0.9 + k * 2.1);
          out.push(<circle key={`f${k}`} cx={b.x + (hash(k, 11) - 0.5) * 70} cy={b.y + (hash(k, 12) - 0.5) * 40} r={(14 + 10 * fl) * s * 0.8} fill="url(#fireball)" fillOpacity={0.9} />);
        }
      }
      // Shock ring.
      if (age < 14) {
        out.push(<circle key="ring" cx={b.x} cy={b.y} r={(30 + age * 26) * s} fill="none" stroke="#fff3d0" strokeWidth={10 * (1 - age / 14)} strokeOpacity={0.8 * (1 - age / 14)} />);
      }
      // Fireballs.
      for (let k = 0; k < 11; k++) {
        const a = r() * Math.PI * 2;
        const dist = (20 + r() * 70) * s;
        const life = 22 + r() * 16;
        const rad = (30 + r() * 34) * s;
        if (age > life) continue;
        const u = age / life;
        const grow = 1 - (1 - Math.min(1, age / 6)) ** 2;
        out.push(
          <circle key={`b${k}`} cx={b.x + Math.cos(a) * dist * grow} cy={b.y + Math.sin(a) * dist * grow - age * 0.8} r={rad * (0.5 + grow * 0.7)} fill="url(#fireball)" fillOpacity={1 - u * u} />,
        );
      }
      // Debris flung out.
      for (let k = 0; k < 12; k++) {
        const a = r() * Math.PI * 2;
        const v = 8 + r() * 12;
        const t = Math.min(age, 30);
        const d = v * t - 0.13 * v * t * t * 0.5;
        out.push(
          <rect
            key={`d${k}`}
            x={-4}
            y={-2.5}
            width={8}
            height={5}
            fill={k % 3 === 0 ? (b.debris ?? '#d8b032') : '#2b2a28'}
            transform={`translate(${b.x + Math.cos(a) * d} ${b.y + Math.sin(a) * d}) rotate(${t * (20 + k * 9)})`}
          />,
        );
      }
      // White flash.
      if (age < 5) out.push(<circle key="flash" cx={b.x} cy={b.y} r={(80 + age * 50) * s} fill="#fffdf0" fillOpacity={0.9 * (1 - age / 5)} />);
      return <g key={b.id}>{out}</g>;
    })}
  </g>
);
