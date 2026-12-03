// Effects, each a pure function of the frame: the gate barrier and its
// debris, skid marks and tyre smoke, alarm beacons, light-bar glows, the jet's
// blast, the fuel truck's in-game explosion and fire, and clouds. Seeded
// randomness keeps every frame reproducible on its own.

import type {FC, ReactElement} from 'react';
import {hash, mulberry32} from '../../../lib/random';
import {deg} from '../../../lib/topdown/vehicles';
import {BLASTS, BLAST, CAR, JEEPS, POLICE, T, altitude, carDrift, jetPose, pose, type Mover} from '../timeline';
import {BEACONS, BOOM, CLOUDS, type Cloud} from '../world';
import {Boom} from './World';

export const EffectDefs: FC = () => (
  <>
    {(
      [
        ['glowRed', '#ff3b3b'],
        ['glowBlue', '#3b8dff'],
        ['glowAmber', '#ffb020'],
        ['beam', '#ff4436'],
      ] as const
    ).map(([id, c]) => (
      <radialGradient key={id} id={id} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={c} stopOpacity={0.55} />
        <stop offset="1" stopColor={c} stopOpacity={0} />
      </radialGradient>
    ))}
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
    <radialGradient id="dust" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#e9e2cf" stopOpacity={0.8} />
      <stop offset="1" stopColor="#e9e2cf" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="cloud" cx="0.42" cy="0.4" r="0.6">
      <stop offset="0" stopColor="#ffffff" />
      <stop offset="0.75" stopColor="#f1f4f8" />
      <stop offset="1" stopColor="#dfe6ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="heat" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#ffb35a" stopOpacity={0.5} />
      <stop offset="1" stopColor="#ffb35a" stopOpacity={0} />
    </radialGradient>
  </>
);

/* ------------------------------------------------------------- Light bars */

/** A soft pool of red and blue (or red and amber) light under a flashing light bar. */
export const SirenGlow: FC<{m: Mover; frame: number}> = ({m, frame}) => {
  if (frame < m.from || frame > m.to || (m.kind !== 'police' && m.kind !== 'jeep')) return null;
  const on = m.lights ? m.lights(frame) : 1;
  if (on <= 0) return null;
  const p = pose(m, frame);
  const phase = Math.floor((Math.round(frame) + (m.kind === 'jeep' ? 2 : 0)) / 4) % 2;
  const fill = phase === 0 ? 'url(#glowRed)' : m.kind === 'jeep' ? 'url(#glowAmber)' : 'url(#glowBlue)';
  const side = phase === 0 ? -1 : 1;
  const ox = Math.cos(p.heading + Math.PI / 2) * side * 12;
  const oy = Math.sin(p.heading + Math.PI / 2) * side * 12;
  return <circle cx={p.x + ox} cy={p.y + oy} r={78} fill={fill} />;
};

/* ------------------------------------------------------------- The gate */

/**
 * The inbound boom: down until the car hits it, then snapped. The stub swings
 * up on its pivot; the outer piece cartwheels away down the road.
 */
export const GateBoom: FC<{frame: number}> = ({frame}) => {
  const age = frame - T.gate;
  if (age < 0) return <Boom x={BOOM.x} y={BOOM.y} angle={90} len={BOOM.len} />;
  const stub = 90 - Math.min(1, age / 4) * 70 + Math.sin(Math.min(age, 40) * 0.6) * 8 * Math.max(0, 1 - age / 40);
  const fly = Math.min(age, 26);
  const u = 1 - (1 - fly / 26) ** 2;
  const px = BOOM.x + 24 + u * 150;
  const py = BOOM.y + 30 + u * 40;
  return (
    <g>
      <Boom x={BOOM.x} y={BOOM.y} angle={stub} len={20} />
      <g transform={`translate(${px} ${py}) rotate(${70 + u * 470})`}>
        <Boom x={-18} y={0} angle={0} len={36} />
      </g>
    </g>
  );
};

/** Sparks and splinters where the car meets the boom. */
export const GateSparks: FC<{frame: number}> = ({frame}) => {
  const age = frame - T.gate;
  if (age < 0 || age > 14) return null;
  const r = mulberry32(600);
  const out: ReactElement[] = [];
  for (let k = 0; k < 16; k++) {
    const a = -0.9 + r() * 1.8;
    const v = 6 + r() * 10;
    const d0 = age * v;
    const d1 = Math.max(0, (age - 1.5) * v);
    const x = BOOM.x + 6;
    const y = BOOM.y + 26;
    out.push(
      <line
        key={k}
        x1={x + Math.cos(a) * d1}
        y1={y + Math.sin(a) * d1}
        x2={x + Math.cos(a) * d0}
        y2={y + Math.sin(a) * d0}
        stroke={k % 3 === 0 ? '#ffffff' : '#ffd25a'}
        strokeWidth={2.2}
        strokeOpacity={1 - age / 14}
        strokeLinecap="round"
      />,
    );
  }
  return <g>{out}</g>;
};

/* ------------------------------------------------------------- Beacons */

/** Red beacons that spin up when the alarm sounds. */
export const Beacons: FC<{frame: number}> = ({frame}) => {
  const on = frame >= T.alarm;
  return (
    <g>
      {BEACONS.map((b, i) => {
        const a = frame * 14 + i * 50;
        return (
          <g key={i} transform={`translate(${b.x} ${b.y})`}>
            {on && (
              <g transform={`rotate(${a})`}>
                <path d="M0 0 L150 -38 A155 155 0 0 1 150 38 Z" fill="url(#beam)" />
                <path d="M0 0 L-150 -38 A155 155 0 0 0 -150 38 Z" fill="url(#beam)" />
              </g>
            )}
            <circle r={8} fill="#3a3a3a" />
            <circle r={5.5} fill={on && Math.floor(frame / 3) % 2 === 0 ? '#ff6a5a' : '#8a1f18'} />
          </g>
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------- Skids */

export type Skid = {f: number; ax: number; ay: number; bx: number; by: number};

/** Rear-wheel tracks of a vehicle at frames where it is sliding. */
function skids(m: Mover, sliding: (f: number) => boolean, from: number, to: number): Skid[] {
  const out: Skid[] = [];
  for (let f = from; f < to; f++) {
    if (!sliding(f) || m.speed(f) < 0.6) continue;
    const a = pose(m, f);
    const b = pose(m, f + 1);
    for (const side of [-1, 1]) {
      const off = (p: typeof a) => ({
        x: p.x + Math.cos(p.heading) * -15 + Math.cos(p.heading + Math.PI / 2) * side * 9,
        y: p.y + Math.sin(p.heading) * -15 + Math.sin(p.heading + Math.PI / 2) * side * 9,
      });
      const pa = off(a);
      const pb = off(b);
      out.push({f, ax: pa.x, ay: pa.y, bx: pb.x, by: pb.y});
    }
  }
  return out;
}

const brakingHard = (m: Mover) => (f: number) => m.speed(f) - m.speed(f + 1) > 0.28;

export const SKIDS: Skid[] = [
  ...skids(CAR, (f) => Math.abs(carDrift(f)) > 0.14 || brakingHard(CAR)(f) || (f > T.carStop - 34 && f < T.carStop), 100, T.carStop + 2),
  ...skids(POLICE, (f) => f > 585 || brakingHard(POLICE)(f), 100, 640),
  ...JEEPS.flatMap((m) => skids(m, (f) => (m.yaw ? Math.abs(m.yaw(f + 1) - m.yaw(f)) > 0.02 : false) || brakingHard(m)(f), 600, 1100)),
];

export const SkidMarks: FC<{frame: number}> = ({frame}) => (
  <g>
    {SKIDS.filter((s) => s.f <= frame - 1).map((s, i) => (
      <line key={i} x1={s.ax} y1={s.ay} x2={s.bx} y2={s.by} stroke="#1c1c1e" strokeOpacity={0.42} strokeWidth={4.5} strokeLinecap="round" />
    ))}
  </g>
);

/** Tyre smoke: a puff from each skid sample, growing and fading. */
export const TyreSmoke: FC<{frame: number}> = ({frame}) => (
  <g>
    {SKIDS.filter((s, i) => i % 4 === 0 && frame - s.f >= 0 && frame - s.f < 26).map((s, i) => {
      const age = frame - s.f;
      const u = age / 26;
      return <circle key={i} cx={s.bx + age * 0.6} cy={s.by - age * 0.4} r={8 + u * 22} fill="url(#dust)" fillOpacity={0.9 * (1 - u)} />;
    })}
  </g>
);

/* ------------------------------------------------------------- The jet */

/** Dust kicked up behind the nozzle while the afterburner is lit on the ground. */
export const JetBlast: FC<{frame: number}> = ({frame}) => {
  const out: ReactElement[] = [];
  for (let s = Math.max(T.burner, Math.floor(frame) - 24); s <= Math.min(frame, T.liftoff + 10); s += 2) {
    const age = frame - s;
    const j = jetPose(s);
    const back = j.heading + Math.PI;
    const spread = (hash(s, 3) - 0.5) * 0.7;
    const d = 70 + age * (9 + hash(s, 4) * 6);
    const x = j.x + Math.cos(back + spread) * d;
    const y = j.y + Math.sin(back + spread) * d;
    const u = age / 24;
    out.push(<circle key={s} cx={x} cy={y} r={14 + u * 46} fill="url(#dust)" fillOpacity={(1 - u) * 0.85} />);
  }
  const j = jetPose(frame);
  return (
    <g>
      {out}
      {j.burner > 0.5 && j.alt < 0.3 && (
        <ellipse
          cx={j.x - Math.cos(j.heading) * 110}
          cy={j.y - Math.sin(j.heading) * 110}
          rx={80}
          ry={34}
          fill="url(#heat)"
          transform={`rotate(${deg(j.heading)} ${j.x - Math.cos(j.heading) * 110} ${j.y - Math.sin(j.heading) * 110})`}
        />
      )}
    </g>
  );
};

/* ------------------------------------------------------------- Blasts */

/** Scorch left on the ground. */
export const Scorch: FC<{frame: number}> = ({frame}) => (
  <g>
    {BLASTS.filter((b) => frame >= b.f + 2).map((b) => (
      <g key={b.id}>
        <ellipse cx={b.x} cy={b.y} rx={110 * b.size} ry={90 * b.size} fill="#1b1a18" fillOpacity={0.45} />
        <ellipse cx={b.x + 10} cy={b.y - 5} rx={60 * b.size} ry={48 * b.size} fill="#121110" fillOpacity={0.5} />
      </g>
    ))}
  </g>
);

/** The fuel truck going up: flash, fireballs, a shock ring, debris, then fire and a smoke plume that drifts. */
export const Explosion: FC<{frame: number}> = ({frame}) => (
  <g>
    {BLASTS.map((b) => {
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
            fill={k % 3 === 0 ? '#d8b032' : '#2b2a28'}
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

/** Push from the afterburner: the jeep's wreck isn't moved here, only its smoke trail as it spins. */
export const BlastTrail: FC<{frame: number}> = ({frame}) => {
  const out: ReactElement[] = [];
  const m = JEEPS[0];
  for (let s = BLAST.start; s <= Math.min(frame, BLAST.hit); s += 2) {
    const age = frame - s;
    if (age > 30) continue;
    const p = pose(m, s);
    out.push(<circle key={s} cx={p.x} cy={p.y} r={10 + age * 1.6} fill="url(#dust)" fillOpacity={0.8 * (1 - age / 30)} />);
  }
  return <g>{out}</g>;
};

/* ------------------------------------------------------------- Clouds */

const cloudPuffs = (c: Cloud) => {
  const r = mulberry32(c.seed);
  return Array.from({length: 7}, () => ({dx: (r() - 0.5) * c.r * 1.6, dy: (r() - 0.5) * c.r * 0.8, rr: c.r * (0.4 + r() * 0.35)}));
};
const PUFFS = CLOUDS.map(cloudPuffs);

/** How strongly the clouds show: only once the jet is up among them. */
export const cloudLevel = (frame: number) => Math.min(1, Math.max(0, (altitude(frame) - 0.35) / 0.4));

/** Clouds are nearer the camera than the ground: they move `PARALLAX` times as fast across the screen. */
export const PARALLAX = 1.7;

/** Cloud shadows on the ground (world coordinates). */
export const CloudShadows: FC<{frame: number}> = ({frame}) => {
  const k = cloudLevel(frame);
  if (k <= 0) return null;
  return (
    <g opacity={0.16 * k}>
      {CLOUDS.map((c, i) =>
        PUFFS[i].map((p, j) => <circle key={`${i}-${j}`} cx={c.x + p.dx + 300} cy={c.y + p.dy + 420} r={p.rr} fill="#1a2430" />),
      )}
    </g>
  );
};

/**
 * Clouds drawn in screen space around the camera: `cam` and `z` place them
 * with parallax, so they slide past faster than the ground.
 */
export const Clouds: FC<{frame: number; cam: {x: number; y: number}; z: number; width: number; height: number}> = ({frame, cam, z, width, height}) => {
  const k = cloudLevel(frame);
  if (k <= 0) return null;
  const zz = z * PARALLAX;
  return (
    <g opacity={0.82 * k}>
      {CLOUDS.map((c, i) => {
        const sx = width / 2 + (c.x - cam.x) * zz;
        const sy = height / 2 + (c.y - cam.y) * zz;
        if (sx < -c.r * 2 * zz || sx > width + c.r * 2 * zz || sy < -c.r * 2 * zz || sy > height + c.r * 2 * zz) return null;
        return (
          <g key={i} transform={`translate(${sx} ${sy}) scale(${zz})`}>
            {PUFFS[i].map((p, j) => (
              <circle key={j} cx={p.dx} cy={p.dy} r={p.rr} fill="url(#cloud)" />
            ))}
          </g>
        );
      })}
    </g>
  );
};

