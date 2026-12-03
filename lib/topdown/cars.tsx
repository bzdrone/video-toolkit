// Top-down road vehicles for sandbox games in the Town sweep look: a muscle
// car, everyday traffic, a police cruiser, a military police jeep and a fuel
// truck. First drawn for Wheels Up. Like vehicles.tsx, each is drawn facing +x
// around its centre, in world units (a car is about 44 long), and callers
// rotate and place it. Light comes from the top left of the drawing.

import type {FC} from 'react';
import {shade} from '../color';
import {shadowOffset} from './vehicles';

/** Sizes, for collision checks and shadows. */
export const CAR_SIZE = {
  muscle: {len: 46, wid: 21},
  sedan: {len: 42, wid: 19},
  police: {len: 44, wid: 20},
  jeep: {len: 38, wid: 21},
  fuel: {len: 78, wid: 24},
} as const;

export type CarKind = keyof typeof CAR_SIZE;

const TYRE = '#1b1c20';
const GLASS = '#25384c';
const GLASS_LIGHT = '#4f6e8c';

/** Four tyres poking out from under the body; front ones steer. */
const Wheels: FC<{len: number; wid: number; steer?: number; inset?: number}> = ({len, wid, steer = 0, inset = 8}) => {
  const fx = len / 2 - inset;
  const rx = -len / 2 + inset;
  const y = wid / 2 - 1.5;
  const tyre = (x: number, yy: number, a: number, k: number) => (
    <rect key={k} x={-4.5} y={-2.6} width={9} height={5.2} rx={1.6} fill={TYRE} transform={`translate(${x} ${yy}) rotate(${a})`} />
  );
  const a = steer * 28;
  return <g>{[tyre(fx, -y, a, 0), tyre(fx, y, a, 1), tyre(rx, -y, 0, 2), tyre(rx, y, 0, 3)]}</g>;
};

/** Head- and tail-lights. `brake` brightens the tail-lights. */
const Lights: FC<{len: number; wid: number; brake?: number}> = ({len, wid, brake = 0}) => (
  <g>
    <rect x={len / 2 - 2.2} y={-wid / 2 + 2} width={2} height={4} rx={0.8} fill="#fff4c4" />
    <rect x={len / 2 - 2.2} y={wid / 2 - 6} width={2} height={4} rx={0.8} fill="#fff4c4" />
    <rect x={-len / 2 + 0.2} y={-wid / 2 + 2} width={2} height={4} rx={0.6} fill={brake > 0.5 ? '#ff4a3a' : '#a3241e'} />
    <rect x={-len / 2 + 0.2} y={wid / 2 - 6} width={2} height={4} rx={0.6} fill={brake > 0.5 ? '#ff4a3a' : '#a3241e'} />
  </g>
);

/** A car-shaped drop shadow, offset bottom-right on screen whatever the heading. */
export const CarShadow: FC<{kind: CarKind; heading: number; lift?: number}> = ({kind, heading, lift = 0}) => {
  const {len, wid} = CAR_SIZE[kind];
  const sh = shadowOffset(heading, 4 + lift);
  return <rect x={-len / 2 - 1 + sh.x} y={-wid / 2 - 1 + sh.y} width={len + 2} height={wid + 2} rx={6} fill="#000" fillOpacity={0.32} />;
};

/* ------------------------------------------------------------- Muscle car */

export const MUSCLE_LOOK = {body: '#d9622b', dark: '#7a2c10', light: '#ff9b62', stripe: '#1d1d22'};

/**
 * A long-hooded muscle car with twin racing stripes, a hood scoop and twin
 * exhausts. `steer` turns the front wheels (-1..1); `brake` lights the tail.
 */
export const MuscleCar: FC<{look?: typeof MUSCLE_LOOK; steer?: number; brake?: number; wreck?: boolean}> = ({
  look = MUSCLE_LOOK,
  steer = 0,
  brake = 0,
  wreck = false,
}) => {
  const {len, wid} = CAR_SIZE.muscle;
  const body = wreck ? '#3a3634' : look.body;
  const dark = wreck ? '#1d1b1a' : look.dark;
  return (
    <g>
      <Wheels len={len} wid={wid} steer={steer} inset={9} />
      {/* Exhaust tips. */}
      <rect x={-len / 2 - 2.5} y={-6} width={4} height={2.4} rx={1} fill="#8d8f94" />
      <rect x={-len / 2 - 2.5} y={3.6} width={4} height={2.4} rx={1} fill="#8d8f94" />
      {/* Body: a little wider over the rear arches. */}
      <path
        d={`M${-len / 2 + 3} ${-wid / 2} L${len / 2 - 5} ${-wid / 2 + 1} Q${len / 2} ${-wid / 2 + 1.5} ${len / 2} ${-wid / 2 + 5} L${len / 2} ${wid / 2 - 5} Q${len / 2} ${wid / 2 - 1.5} ${len / 2 - 5} ${wid / 2 - 1} L${-len / 2 + 3} ${wid / 2} Q${-len / 2} ${wid / 2} ${-len / 2} ${wid / 2 - 3} L${-len / 2} ${-wid / 2 + 3} Q${-len / 2} ${-wid / 2} ${-len / 2 + 3} ${-wid / 2} Z`}
        fill={body}
        stroke={dark}
        strokeWidth={1.3}
      />
      {!wreck && <rect x={-len / 2 + 3} y={-wid / 2 + 1.6} width={len - 8} height={3.4} rx={1.5} fill={look.light} fillOpacity={0.45} />}
      {/* Racing stripes over the hood, roof and boot. */}
      {!wreck &&
        [-3.4, 1.4].map((y) => <rect key={y} x={-len / 2 + 1} y={y} width={len - 2} height={2} fill={look.stripe} fillOpacity={0.9} />)}
      {/* Rear window, roof, windscreen. */}
      <path d={`M-9 ${-wid / 2 + 3} L-4 ${-wid / 2 + 2.6} L-4 ${wid / 2 - 2.6} L-9 ${wid / 2 - 3} Z`} fill={wreck ? '#151515' : GLASS} />
      <rect x={-4} y={-wid / 2 + 2.4} width={10} height={wid - 4.8} rx={1.5} fill={shade(body, -0.12)} />
      {!wreck && [-3.4, 1.4].map((y) => <rect key={`r${y}`} x={-4} y={y} width={10} height={2} fill={look.stripe} fillOpacity={0.9} />)}
      <path d={`M6 ${-wid / 2 + 2.4} L11 ${-wid / 2 + 3.6} L11 ${wid / 2 - 3.6} L6 ${wid / 2 - 2.4} Z`} fill={wreck ? '#151515' : GLASS} />
      {!wreck && <path d={`M7 ${-wid / 2 + 3.2} L9.6 ${-wid / 2 + 3.8} L9.6 -2 L7 -2 Z`} fill={GLASS_LIGHT} fillOpacity={0.7} />}
      {/* Hood scoop. */}
      <rect x={13} y={-3} width={7} height={6} rx={1.4} fill={shade(body, -0.25)} stroke={dark} strokeWidth={0.7} />
      <rect x={18.2} y={-2.2} width={1.6} height={4.4} fill="#111" />
      <Lights len={len} wid={wid} brake={brake} />
    </g>
  );
};

/* ----------------------------------------------------------------- Sedan */

/** An everyday four-door car for traffic and parking, in any colour. */
export const Sedan: FC<{color: string; steer?: number; brake?: number}> = ({color, steer = 0, brake = 0}) => {
  const {len, wid} = CAR_SIZE.sedan;
  const dark = shade(color, -0.42);
  return (
    <g>
      <Wheels len={len} wid={wid} steer={steer} />
      <rect x={-len / 2} y={-wid / 2} width={len} height={wid} rx={6} fill={color} stroke={dark} strokeWidth={1.2} />
      <rect x={-len / 2 + 3} y={-wid / 2 + 1.6} width={len - 6} height={3} rx={1.5} fill={shade(color, 0.35)} fillOpacity={0.5} />
      <path d={`M-12 ${-wid / 2 + 2.8} L-7 ${-wid / 2 + 2.4} L-7 ${wid / 2 - 2.4} L-12 ${wid / 2 - 2.8} Z`} fill={GLASS} />
      <rect x={-7} y={-wid / 2 + 2.2} width={12} height={wid - 4.4} rx={2} fill={shade(color, -0.1)} />
      <path d={`M5 ${-wid / 2 + 2.2} L10.5 ${-wid / 2 + 3.4} L10.5 ${wid / 2 - 3.4} L5 ${wid / 2 - 2.2} Z`} fill={GLASS} />
      <path d={`M6 ${-wid / 2 + 3} L9 ${-wid / 2 + 3.6} L9 -2 L6 -2 Z`} fill={GLASS_LIGHT} fillOpacity={0.6} />
      <Lights len={len} wid={wid} brake={brake} />
    </g>
  );
};

/* ---------------------------------------------------------- Light bars */

/**
 * A roof light bar across the car. The two halves flash in turn, `frame`
 * drives the pattern; `on` = 0 leaves them dark.
 */
const LightBar: FC<{x: number; wid: number; frame: number; on: number; colors: [string, string]}> = ({x, wid, frame, on, colors}) => {
  const phase = Math.floor(frame / 4) % 4;
  const left = on > 0 && (phase === 0 || phase === 2);
  const right = on > 0 && (phase === 1 || phase === 3);
  const half = wid / 2 - 2;
  return (
    <g>
      <rect x={x - 2.6} y={-half - 0.6} width={5.2} height={half * 2 + 1.2} rx={1.4} fill="#2a2c31" />
      <rect x={x - 2} y={-half} width={4} height={half - 0.6} rx={1} fill={left ? colors[0] : shade(colors[0], -0.55)} />
      <rect x={x - 2} y={0.6} width={4} height={half - 0.6} rx={1} fill={right ? colors[1] : shade(colors[1], -0.55)} />
    </g>
  );
};

/** The glow a flashing light bar throws on the road; draw it under the car. */
export const LightBarGlow: FC<{frame: number; on: number; colors: [string, string]; r?: number}> = ({frame, on, colors, r = 46}) => {
  if (on <= 0) return null;
  const phase = Math.floor(frame / 4) % 4;
  const c = phase % 2 === 0 ? colors[0] : colors[1];
  const y = phase % 2 === 0 ? -8 : 8;
  return <circle cx={0} cy={y} r={r} fill={c} fillOpacity={0.16 * on} />;
};

export const POLICE_LIGHTS: [string, string] = ['#ff3b3b', '#3b8dff'];
export const MP_LIGHTS: [string, string] = ['#ff3b3b', '#ffb020'];

/* ------------------------------------------------------------- Police */

/** A city patrol cruiser: navy with white doors and a roof light bar. */
export const PoliceCar: FC<{frame: number; lights?: number; steer?: number; brake?: number}> = ({frame, lights = 1, steer = 0, brake = 0}) => {
  const {len, wid} = CAR_SIZE.police;
  const navy = '#22324f';
  return (
    <g>
      <Wheels len={len} wid={wid} steer={steer} />
      <rect x={-len / 2} y={-wid / 2} width={len} height={wid} rx={6} fill={navy} stroke="#0f1726" strokeWidth={1.2} />
      {/* White doors and roof. */}
      <rect x={-10} y={-wid / 2 - 0.2} width={18} height={wid + 0.4} fill="#eef0f2" />
      <rect x={-10} y={-wid / 2 - 0.2} width={18} height={wid + 0.4} fill="none" stroke="#0f1726" strokeWidth={0.8} />
      <path d={`M-13 ${-wid / 2 + 2.8} L-8 ${-wid / 2 + 2.4} L-8 ${wid / 2 - 2.4} L-13 ${wid / 2 - 2.8} Z`} fill={GLASS} />
      <path d={`M5 ${-wid / 2 + 2.2} L10.5 ${-wid / 2 + 3.4} L10.5 ${wid / 2 - 3.4} L5 ${wid / 2 - 2.2} Z`} fill={GLASS} />
      {/* Push bar. */}
      <rect x={len / 2 - 0.5} y={-wid / 2 + 3} width={3} height={wid - 6} rx={1} fill="#26282c" />
      <LightBar x={-2} wid={wid} frame={frame} on={lights} colors={POLICE_LIGHTS} />
      <Lights len={len} wid={wid} brake={brake} />
    </g>
  );
};

/* ---------------------------------------------------------------- Jeep */

export const JEEP_LOOK = {body: '#5d6b3d', dark: '#2e3520', light: '#8b9a62'};

/**
 * A boxy open-topped military police jeep with a roll bar, spare wheel, a
 * light bar and "MP" on the bonnet.
 */
export const MpJeep: FC<{frame: number; lights?: number; steer?: number; brake?: number; wreck?: boolean}> = ({
  frame,
  lights = 1,
  steer = 0,
  brake = 0,
  wreck = false,
}) => {
  const {len, wid} = CAR_SIZE.jeep;
  const body = wreck ? '#3a3634' : JEEP_LOOK.body;
  const dark = wreck ? '#1d1b1a' : JEEP_LOOK.dark;
  return (
    <g>
      <Wheels len={len} wid={wid + 1} steer={steer} inset={7} />
      {/* Spare wheel on the tailgate. */}
      <circle cx={-len / 2 - 1.5} cy={0} r={4.6} fill={TYRE} />
      <rect x={-len / 2} y={-wid / 2} width={len} height={wid} rx={2.5} fill={body} stroke={dark} strokeWidth={1.3} />
      {!wreck && <rect x={-len / 2 + 2} y={-wid / 2 + 1.5} width={len - 4} height={3} rx={1} fill={JEEP_LOOK.light} fillOpacity={0.45} />}
      {/* Open tub with seats. */}
      <rect x={-14} y={-wid / 2 + 3} width={18} height={wid - 6} rx={1.5} fill={shade(body, -0.35)} />
      {!wreck && (
        <>
          <rect x={-3} y={-7} width={5} height={5} rx={1} fill="#3b3226" />
          <rect x={-3} y={2} width={5} height={5} rx={1} fill="#3b3226" />
          <rect x={-12} y={-6.5} width={6} height={13} rx={1} fill="#3b3226" />
        </>
      )}
      {/* Windscreen frame and roll bar. */}
      <rect x={4} y={-wid / 2 + 1} width={2.2} height={wid - 2} fill={dark} />
      <rect x={-6} y={-wid / 2 + 1} width={1.8} height={wid - 2} fill={dark} />
      {!wreck && (
        <text x={12} y={0} fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={7} fill="#f2efe2" textAnchor="middle" dominantBaseline="central" transform="rotate(90 12 0)">
          MP
        </text>
      )}
      {!wreck && <LightBar x={-5} wid={wid} frame={frame + 2} on={lights} colors={MP_LIGHTS} />}
      <Lights len={len} wid={wid} brake={brake} />
    </g>
  );
};

/* ---------------------------------------------------------- Fuel truck */

/** An airfield fuel bowser: a cab and a long silver tank. */
export const FuelTruck: FC<{wreck?: boolean}> = ({wreck = false}) => {
  const {len, wid} = CAR_SIZE.fuel;
  const tank = wreck ? '#2f2c2a' : '#c9ccd0';
  return (
    <g>
      {[-30, -18, 24].map((x) => (
        <g key={x}>
          <rect x={x - 5} y={-wid / 2 - 1} width={10} height={5} rx={1.6} fill={TYRE} />
          <rect x={x - 5} y={wid / 2 - 4} width={10} height={5} rx={1.6} fill={TYRE} />
        </g>
      ))}
      {/* Tank, with a lit top and ribs. */}
      <rect x={-len / 2} y={-wid / 2 + 1} width={len - 22} height={wid - 2} rx={8} fill={tank} stroke={wreck ? '#151515' : '#7b7f86'} strokeWidth={1.3} />
      {!wreck && <rect x={-len / 2 + 3} y={-wid / 2 + 3} width={len - 28} height={5} rx={2.5} fill="#f2f4f6" fillOpacity={0.8} />}
      {[-28, -12, 4].map((x) => (
        <line key={x} x1={x} y1={-wid / 2 + 1.5} x2={x} y2={wid / 2 - 1.5} stroke={wreck ? '#151515' : '#9a9ea5'} strokeWidth={1.4} />
      ))}
      {!wreck && <rect x={-22} y={-2.5} width={22} height={5} fill="#d8b032" />}
      {/* Cab. */}
      <rect x={len / 2 - 20} y={-wid / 2} width={20} height={wid} rx={3} fill={wreck ? '#3a3634' : '#d8b032'} stroke={wreck ? '#151515' : '#7a6110'} strokeWidth={1.2} />
      <rect x={len / 2 - 8} y={-wid / 2 + 2.5} width={4.5} height={wid - 5} rx={1} fill={wreck ? '#151515' : GLASS} />
      <Lights len={len} wid={wid} />
    </g>
  );
};

/** The car to draw for a kind, for callers that keep a list of mixed vehicles. */
export const RoadVehicle: FC<{kind: CarKind; frame: number; color?: string; lights?: number; steer?: number; brake?: number; wreck?: boolean}> = ({
  kind,
  frame,
  color = '#8aa0b8',
  lights = 1,
  steer = 0,
  brake = 0,
  wreck = false,
}) => {
  switch (kind) {
    case 'muscle':
      return <MuscleCar steer={steer} brake={brake} wreck={wreck} />;
    case 'sedan':
      return <Sedan color={color} steer={steer} brake={brake} />;
    case 'police':
      return <PoliceCar frame={frame} lights={lights} steer={steer} brake={brake} />;
    case 'jeep':
      return <MpJeep frame={frame} lights={lights} steer={steer} brake={brake} wreck={wreck} />;
    case 'fuel':
      return <FuelTruck wreck={wreck} />;
  }
};
