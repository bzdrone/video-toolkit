// The car and everything it throws up, each a pure function of the frame:
// tyre tracks (skids on tarmac, ruts in gravel, smears where gravel tyres
// slide on ice, and the stud scratches of spiked tyres), dust and snow spray,
// the snowbank hits, the fuel truck and its in-game explosion.

import type {FC, ReactElement} from 'react';
import {interpolate} from '../../../lib/anim';
import {hash, mulberry32} from '../../../lib/random';
import {Explosion, ExplosionDefs, Scorch} from '../../../lib/topdown/explosion';
import {FuelTruck} from '../../../lib/topdown/cars';
import {RallyCar, RallyShadow} from '../../../lib/topdown/rally';
import {deg} from '../../../lib/topdown/vehicles';
import {BLASTS, CLIPS, T, TRUCK, pose, type Clip, type Pose} from '../timeline';

export const EffectDefs: FC = () => (
  <>
    <ExplosionDefs />
    {(
      [
        ['dust', '#dcc89c', 0.8],
        ['snowPuff', '#ffffff', 0.95],
        ['smokeTyre', '#e8e6e2', 0.7],
        ['hazard', '#ffb020', 0.6],
      ] as const
    ).map(([id, c, o]) => (
      <radialGradient key={id} id={id} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={c} stopOpacity={o} />
        <stop offset="1" stopColor={c} stopOpacity={0} />
      </radialGradient>
    ))}
  </>
);

/* ------------------------------------------------------------- Wheels */

/** A point on the car in world units: `fwd` along it, `side` to its left. */
const onCar = (p: Pose, fwd: number, side: number) => ({
  x: p.x + Math.cos(p.heading) * fwd + Math.sin(p.heading) * side,
  y: p.y + Math.sin(p.heading) * fwd - Math.cos(p.heading) * side,
});

const REAR = -12;
const TRACK = 8.5;

type TrackKind = 'skid' | 'rut' | 'smear' | 'studs';
const TRACK_KIND: Record<Clip['id'], TrackKind> = {s1: 'skid', s2: 'rut', ice1: 'smear', ice2: 'studs'};

/** Whether a clip's wheels mark the ground at a frame. */
function marking(c: Clip, f: number, p: Pose): boolean {
  if (p.speed < 0.3 && !(c.id === 'ice1' && f > T.plow && f < T.timeUp)) return false;
  if (c.id === 's1') return p.slip > 0.09 || c.speed(f) - c.speed(f + 1) > 0.25;
  return true;
}

type Sample = {f: number; x: number; y: number; on: boolean};

/** Each clip's rear-wheel paths, sampled once per frame from before it is shown. */
const TRACKS = new Map<Clip['id'], Sample[][]>(
  CLIPS.map((c) => {
    const wheels: Sample[][] = [[], []];
    for (let f = c.from - 90; f < c.to; f++) {
      const p = pose(c, f);
      const on = marking(c, f, p);
      [-1, 1].forEach((side, i) => wheels[i].push({f, ...onCar(p, REAR, side * TRACK), on}));
    }
    return [c.id, wheels];
  }),
);

export const Tracks: FC<{c: Clip; frame: number}> = ({c, frame}) => {
  const kind = TRACK_KIND[c.id];
  const style: Record<TrackKind, Record<string, string | number>> = {
    skid: {stroke: '#1c1c1e', strokeOpacity: 0.4, strokeWidth: 4.5},
    rut: {stroke: '#7c6240', strokeOpacity: 0.55, strokeWidth: 5},
    smear: {stroke: '#f7fbfd', strokeOpacity: 0.85, strokeWidth: 8},
    studs: {stroke: '#7fa3bd', strokeOpacity: 0.85, strokeWidth: 3, strokeDasharray: '2.5 3.5'},
  };
  const runs: ReactElement[] = [];
  for (const [w, wheel] of TRACKS.get(c.id)!.entries()) {
    let run: Sample[] = [];
    const flush = (k: number) => {
      if (run.length > 1) runs.push(<polyline key={`${w}-${k}`} points={run.map((s) => `${s.x.toFixed(1)},${s.y.toFixed(1)}`).join(' ')} fill="none" strokeLinecap="round" strokeLinejoin="round" {...style[kind]} />);
      run = [];
    };
    wheel.forEach((s, k) => {
      if (s.f > frame) return;
      if (s.on) run.push(s);
      else flush(k);
    });
    flush(-1);
  }
  return <g>{runs}</g>;
};

/* ------------------------------------------------------------- Spray */

/** Dust, snow or ice thrown up behind the rear wheels: puffs emitted each frame, drifting back and fading. */
export const Spray: FC<{c: Clip; frame: number}> = ({c, frame}) => {
  const out: ReactElement[] = [];
  const LIFE = c.id === 's2' ? 30 : 20;
  for (let e = Math.floor(frame) - LIFE; e <= frame; e++) {
    if (e < c.from - 4) continue;
    const age = frame - e;
    const p = pose(c, e);
    const stuck = c.id === 'ice1' && e > T.plow && e < T.timeUp;
    const sliding = p.slip > 0.14;
    const amount =
      c.id === 's2' ? Math.min(1, p.speed / 6) : c.id === 'ice1' ? (stuck ? 1 : sliding ? 0.8 : p.speed > 3 ? 0.25 : 0) : c.id === 'ice2' ? Math.min(1, p.speed / 8) * (sliding ? 1 : 0.55) : 0;
    if (amount <= 0) continue;
    const u = age / LIFE;
    for (const side of [-1, 1]) {
      const h = hash(e, side + 3);
      const w = onCar(p, REAR - 4, side * TRACK);
      // Thrown backwards (forwards and up when stuck, wheels spinning against the bank).
      const back = p.heading + Math.PI + (h - 0.5) * (stuck ? 1.4 : 0.8) + side * 0.25;
      const v = (stuck ? 3.2 : 0.6 + p.speed * 0.35) * (0.7 + hash(e, side + 7) * 0.6);
      const x = w.x + Math.cos(back) * v * age;
      const y = w.y + Math.sin(back) * v * age;
      if (c.id === 's2') {
        out.push(<circle key={`${e}${side}`} cx={x + age * 0.8} cy={y - age * 0.5} r={8 + u * 36} fill="url(#dust)" fillOpacity={(1 - u) * amount} />);
        if (age < 8 && h < 0.6) out.push(<circle key={`g${e}${side}`} cx={x + (h - 0.3) * 10} cy={y + (hash(e, side) - 0.5) * 10} r={1.6} fill="#8d7148" />);
      } else {
        out.push(<circle key={`${e}${side}`} cx={x} cy={y} r={(stuck ? 6 : 4) + u * (stuck ? 22 : 16)} fill="url(#snowPuff)" fillOpacity={(1 - u) * amount} />);
        if (c.id === 'ice2' && age < 10) {
          // Ice chips flicked out by the studs.
          for (let k = 0; k < 2; k++) {
            const a = back + (hash(e, k, side) - 0.5) * 1.6;
            const d = age * (2 + hash(e, k + 4, side) * 3);
            out.push(<rect key={`c${e}${side}${k}`} x={w.x + Math.cos(a) * d - 1} y={w.y + Math.sin(a) * d - 1} width={2.2} height={2.2} fill="#ffffff" fillOpacity={1 - age / 10} />);
          }
        }
      }
    }
  }
  return <g>{out}</g>;
};

/** Snow bursts where the car meets the bank: a brush at the first switchback, then the plough. */
export const SnowHits: FC<{c: Clip; frame: number}> = ({c, frame}) => {
  if (c.id !== 'ice1') return null;
  const out: ReactElement[] = [];
  const burst = (at: number, size: number, fwd: number, side: number, seed: number) => {
    const age = frame - at;
    if (age < 0 || age > 40) return;
    const p = pose(c, at);
    const o = onCar(p, fwd, side);
    const r = mulberry32(seed);
    for (let k = 0; k < 18 * size; k++) {
      const a = p.heading + (r() - 0.5) * 3.2 + (side > 0 ? -0.8 : side < 0 ? 0.8 : 0);
      const v = (1.5 + r() * 4.5) * size;
      const d = v * Math.min(age, 18) * (1 - Math.min(age, 18) / 40);
      const rad = (5 + r() * 8) * size * (0.6 + age / 30);
      out.push(<circle key={`${seed}-${k}`} cx={o.x + Math.cos(a) * d} cy={o.y + Math.sin(a) * d} r={rad} fill="#ffffff" fillOpacity={Math.max(0, 0.95 - age / 40)} />);
    }
  };
  burst(T.bank1, 0.8, 4, 12, 11);
  burst(T.plow, 1.6, 18, 0, 12);
  return <g>{out}</g>;
};

/* ------------------------------------------------------------- The car */

export const CarView: FC<{c: Clip; frame: number}> = ({c, frame}) => {
  const p = pose(c, frame);
  const braking = c.speed(frame) - c.speed(frame + 2) > 0.2;
  const dirt = c.id === 's2' ? interpolate(frame, [c.from, c.end], [0.2, 0.9]) : c.id === 'ice1' || c.id === 'ice2' ? 0.5 : 0;
  const frost = c.id === 'ice1' || c.id === 'ice2' ? 0.7 : 0;
  const buried = c.id === 'ice1' ? interpolate(frame, [T.plow - 2, T.plow + 6], [0, 1]) : 0;
  const spin = c.id === 'ice1' && frame > T.plow && frame < T.timeUp ? Math.sin(frame * 5.1) * 0.6 : 0;
  return (
    <g transform={`translate(${p.x} ${p.y}) rotate(${deg(p.heading)})`}>
      <g transform={`rotate(${-deg(p.heading)})`}>
        <RallyShadow heading={p.heading} />
      </g>
      <RallyCar steer={p.steer + spin} brake={braking ? 1 : 0} lamps={c.stage.surface === 'ice' ? 1 : 0} dirt={dirt} frost={frost} />
      {buried > 0 && (
        // Snow heaped over the nose once it is in the bank.
        <g fillOpacity={buried}>
          <ellipse cx={20} cy={0} rx={16} ry={16} fill="#c9d8e4" />
          <ellipse cx={18} cy={-2} rx={13} ry={13} fill="#f7fafc" />
          <circle cx={12} cy={-9} r={6} fill="#ffffff" />
          <circle cx={13} cy={9} r={5} fill="#eef4f8" />
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------- The truck */

/** The fuel truck nose-in in the bank at the checkpoint, hazard lights blinking, until it goes up. */
export const TruckView: FC<{frame: number}> = ({frame}) => {
  const b = BLASTS[0];
  const wreck = frame >= b.f + 2;
  const blink = !wreck && Math.floor(frame / 9) % 2 === 0;
  return (
    <g>
      {blink && <circle cx={TRUCK.x} cy={TRUCK.y} r={60} fill="url(#hazard)" />}
      <g transform={`translate(${TRUCK.x} ${TRUCK.y}) rotate(${deg(TRUCK.heading)})`}>
        <rect x={-38} y={-11} width={80} height={26} rx={6} fill="#000" fillOpacity={0.3} transform="translate(4 6)" />
        <FuelTruck wreck={wreck} />
        {!wreck && (
          <g>
            {[
              [37, -10],
              [37, 10],
              [-38, -10],
              [-38, 10],
            ].map(([x, y]) => (
              <circle key={`${x}${y}`} cx={x} cy={y} r={2.2} fill={blink ? '#ffd24a' : '#7a5a10'} />
            ))}
            {/* Snow piled against the cab. */}
            <ellipse cx={42} cy={0} rx={10} ry={16} fill="#f4f8fb" />
          </g>
        )}
      </g>
    </g>
  );
};

export const TruckBlast: FC<{frame: number}> = ({frame}) => <Explosion frame={frame} blasts={BLASTS} />;
export const TruckScorch: FC<{frame: number}> = ({frame}) => <Scorch frame={frame} blasts={BLASTS} />;
