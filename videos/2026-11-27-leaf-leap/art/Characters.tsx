// The kid and the chickens. The kid is a little puppet: limbs are two segments
// with angles set by a pose, drawn as outlined strokes. Both are drawn with
// their feet at the origin, facing right, in world units with y down.

import type {FC} from 'react';
import {ease, interpolate} from '../../../lib/anim';
import {C} from './palette';
import type {KidState} from '../timeline';

/* ------------------------------------------------------------------- The kid */

type Rig = {
  /** Body lean forward, degrees. */
  lean: number;
  /** Limb angles in degrees from hanging straight down; positive swings forward. */
  hipF: number;
  kneeF: number;
  hipB: number;
  kneeB: number;
  shF: number;
  elF: number;
  shB: number;
  elB: number;
  /** Head tilt forward, degrees. */
  nod: number;
  /** Lift the hips this far above where the legs would plant them (in the air). */
  lift: number;
};

const THIGH = 23;
const SHIN = 22;
const UPPER = 17;
const FORE = 16;
const TORSO = 30;

const rad = (d: number) => (d * Math.PI) / 180;
const at = (x: number, y: number, angle: number, len: number) => ({x: x + Math.sin(rad(angle)) * len, y: y + Math.cos(rad(angle)) * len});

const stand: Rig = {lean: 0, hipF: 4, kneeF: 2, hipB: -4, kneeB: 2, shF: 8, elF: 15, shB: -8, elB: 15, nod: 0, lift: 0};

function rigFor(k: KidState, frame: number): Rig {
  const s = Math.sin(k.phase);
  const c = Math.cos(k.phase);
  switch (k.pose) {
    case 'idle': {
      const b = Math.sin(frame * 0.12);
      return {...stand, shF: 8 + b * 3, shB: -8 - b * 3, nod: b * 2};
    }
    case 'run':
      return {
        lean: 12,
        hipF: 38 * s,
        kneeF: 12 + 60 * Math.max(0, -c),
        hipB: -38 * s,
        kneeB: 12 + 60 * Math.max(0, c),
        shF: -45 * s,
        elF: 80,
        shB: 45 * s,
        elB: 80,
        nod: 0,
        lift: Math.abs(c) * 4,
      };
    case 'crouch': {
      const b = Math.sin(frame * 0.2) * 3;
      return {lean: 24, hipF: 62, kneeF: 100, hipB: 48, kneeB: 96, shF: 35 + b, elF: 60, shB: 20 - b, elB: 70, nod: -6, lift: 0};
    }
    case 'look':
      return {...stand, lean: 14, nod: 22, shF: 140, elF: 125, shB: -10};
    case 'jump': {
      // Ledge jumps end reaching up for the eave; hops tuck the knees.
      const up = k.vy > 0;
      if (k.ledge && k.u > 0.5) return {lean: 4, hipF: 20, kneeF: 30, hipB: -10, kneeB: 25, shF: 172, elF: 0, shB: 178, elB: 0, nod: -12, lift: 8};
      if (up) return {lean: 10, hipF: 75, kneeF: 105, hipB: -15, kneeB: 40, shF: 160, elF: 10, shB: -40, elB: 60, nod: -8, lift: 8};
      return {lean: 6, hipF: 30, kneeF: 40, hipB: -5, kneeB: 20, shF: 110, elF: 20, shB: -100, elB: 20, nod: 4, lift: 8};
    }
    case 'mantle': {
      // Arms swing from overhead to pushing down; a knee comes up onto the roof.
      const u = k.u;
      const arm = interpolate(u, [0, 0.55, 1], [178, 120, 15], ease.inOutCubic);
      return {
        lean: interpolate(u, [0, 0.5, 1], [0, 35, 8]),
        hipF: interpolate(u, [0, 0.4, 0.8, 1], [10, 30, 95, 6]),
        kneeF: interpolate(u, [0, 0.4, 0.8, 1], [20, 40, 120, 2]),
        hipB: interpolate(u, [0, 1], [-10, -4]),
        kneeB: interpolate(u, [0, 0.6, 1], [20, 50, 2]),
        shF: arm,
        elF: interpolate(u, [0, 0.5, 1], [0, 70, 10]),
        shB: arm - 8,
        elB: interpolate(u, [0, 0.5, 1], [0, 70, 10]),
        nod: -10,
        lift: interpolate(u, [0, 0.8, 1], [8, 8, 0]),
      };
    }
    case 'leap': {
      const u = k.u;
      if (u < 0.35) return {lean: 38, hipF: 25, kneeF: 30, hipB: -40, kneeB: 70, shF: 150, elF: 0, shB: 135, elB: 10, nod: -15, lift: 10};
      if (u < 0.75) {
        const w = Math.sin(frame * 0.5);
        return {lean: 10, hipF: 40 + 25 * w, kneeF: 60, hipB: -20 - 25 * w, kneeB: 50, shF: 165, elF: 10, shB: -160, elB: 10, nod: -5, lift: 10};
      }
      // Cannonball into the pile.
      return {lean: 20, hipF: 95, kneeF: 150, hipB: 85, kneeB: 145, shF: 170, elF: 5, shB: 160, elB: 5, nod: 10, lift: 10};
    }
    case 'sink': {
      const w = Math.sin(frame * 0.6) * 12;
      return {...stand, shF: 165 + w, elF: 0, shB: -165 + w, elB: 0, nod: -10, lift: 0};
    }
    case 'cheer': {
      const w = Math.sin(frame * 0.35) * 10;
      return {...stand, shF: 155 + w, elF: -10, shB: -155 - w, elB: 10, nod: -10};
    }
  }
  return stand;
}

const legHeight = (hip: number, knee: number) => Math.cos(rad(hip)) * THIGH + Math.cos(rad(hip - knee)) * SHIN;

const Limb: FC<{pts: {x: number; y: number}[]; colors: string[]; width: number}> = ({pts, colors, width}) => (
  <g strokeLinecap="round" strokeLinejoin="round" fill="none">
    <path d={`M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L')}`} stroke={C.ink} strokeWidth={width + 7} />
    {pts.slice(1).map((p, i) => (
      <path key={i} d={`M${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} L${p.x.toFixed(1)} ${p.y.toFixed(1)}`} stroke={colors[i]} strokeWidth={width} />
    ))}
  </g>
);

export const Kid: FC<{state: KidState; frame: number}> = ({state, frame}) => {
  const r = rigFor(state, frame);
  const plant = Math.max(legHeight(r.hipF, r.kneeF), legHeight(r.hipB, r.kneeB));
  const hip = {x: 0, y: -(plant + r.lift)};
  const shoulder = at(hip.x, hip.y, 180 - r.lean, TORSO);
  const neck = at(hip.x, hip.y, 180 - r.lean, TORSO + 6);
  const head = at(neck.x, neck.y, 180 - r.lean - r.nod, 13);

  const leg = (h: number, k: number) => {
    const knee = at(hip.x, hip.y, h, THIGH);
    const foot = at(knee.x, knee.y, h - k, SHIN);
    return {knee, foot};
  };
  const arm = (sh: number, el: number) => {
    const elbow = at(shoulder.x, shoulder.y, sh - r.lean, UPPER);
    const hand = at(elbow.x, elbow.y, sh - r.lean + el, FORE);
    return {elbow, hand};
  };
  const lf = leg(r.hipF, r.kneeF);
  const lb = leg(r.hipB, r.kneeB);
  const af = arm(r.shF, r.elF);
  const ab = arm(r.shB, r.elB);
  const shoe = (p: {x: number; y: number}, a: number) => (
    <ellipse cx={p.x + 5} cy={p.y} rx={10} ry={6} transform={`rotate(${(-a * 0.3).toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)})`} fill={C.red} stroke={C.ink} strokeWidth={3.5} />
  );
  const hand = (p: {x: number; y: number}) => <circle cx={p.x} cy={p.y} r={5.5} fill={C.skin} stroke={C.ink} strokeWidth={3} />;
  const headDeg = (-r.lean - r.nod).toFixed(1);

  return (
    <g transform={`scale(${state.facing} 1)`}>
      {/* Back limbs, a shade darker. */}
      <Limb pts={[shoulder, ab.elbow, ab.hand]} colors={['#b8442f', '#d9ad86']} width={9} />
      {hand(ab.hand)}
      <Limb pts={[hip, lb.knee, lb.foot]} colors={['#2b4366', '#d9ad86']} width={11} />
      {shoe(lb.foot, r.hipB - r.kneeB)}
      {/* Torso: a striped shirt over shorts. */}
      <Limb pts={[hip, shoulder]} colors={[C.shirt]} width={22} />
      <path d={`M${(hip.x - 8).toFixed(1)} ${(hip.y - 10).toFixed(1)} L${(hip.x + 8).toFixed(1)} ${(hip.y - 10).toFixed(1)}`} transform={`rotate(${(r.lean).toFixed(1)} ${hip.x} ${hip.y.toFixed(1)})`} stroke={C.cream} strokeWidth={5} strokeLinecap="round" />
      <path d={`M${(hip.x - 8).toFixed(1)} ${(hip.y - 20).toFixed(1)} L${(hip.x + 8).toFixed(1)} ${(hip.y - 20).toFixed(1)}`} transform={`rotate(${(r.lean).toFixed(1)} ${hip.x} ${hip.y.toFixed(1)})`} stroke={C.cream} strokeWidth={5} strokeLinecap="round" />
      <circle cx={hip.x} cy={hip.y} r={11} fill={C.denim} stroke={C.ink} strokeWidth={3.5} />
      {/* Front leg. */}
      <Limb pts={[hip, lf.knee, lf.foot]} colors={[C.denim, C.skin]} width={11} />
      {shoe(lf.foot, r.hipF - r.kneeF)}
      {/* Head and cap. */}
      <g transform={`translate(${head.x.toFixed(1)} ${head.y.toFixed(1)}) rotate(${headDeg})`}>
        <circle cx={0} cy={0} r={15} fill={C.skin} stroke={C.ink} strokeWidth={3.5} />
        <path d="M-15 -2 C -15 -22 15 -22 15 -2 Z" fill={C.cap} stroke={C.ink} strokeWidth={3.5} strokeLinejoin="round" />
        <path d="M10 -4 L26 -2" stroke={C.ink} strokeWidth={8} strokeLinecap="round" />
        <path d="M10 -4 L25 -2" stroke={C.cap} strokeWidth={3} strokeLinecap="round" />
        <circle cx={8} cy={2} r={2.6} fill={C.ink} />
        <path d="M5 8 Q 9 11 12 8" stroke={C.ink} strokeWidth={2} fill="none" strokeLinecap="round" />
      </g>
      {/* Front arm. */}
      <Limb pts={[shoulder, af.elbow, af.hand]} colors={[C.shirt, C.skin]} width={9} />
      {hand(af.hand)}
    </g>
  );
};

/* -------------------------------------------------------------- The chickens */

export const Chicken: FC<{facing: 1 | -1; step: number; startle?: number; peck?: number; scale?: number}> = ({facing, step, startle = 0, peck = 0, scale = 1}) => {
  const bob = Math.sin(step * 2) * 3;
  const legA = Math.sin(step) * 8 * (1 - startle);
  const hop = startle * 10;
  const head = {x: 20 + bob - peck * 10, y: -54 + peck * 30};
  const wing = startle * 55;
  return (
    <g transform={`translate(0 ${-hop}) scale(${facing * scale} ${scale})`} strokeLinejoin="round" strokeLinecap="round">
      {/* Legs. */}
      <path d={`M-5 -14 L${-5 + legA} 0 M6 -14 L${6 - legA} 0`} stroke={C.orange} strokeWidth={4} />
      {/* Tail. */}
      <path d="M-22 -36 L-38 -58 L-32 -40 L-42 -46 L-26 -26 Z" fill={C.white} stroke={C.ink} strokeWidth={3.5} />
      {/* Body and neck. */}
      <path d={`M-26 -30 C -26 -10 14 -6 22 -24 C 26 -34 ${head.x - 2} ${head.y + 14} ${head.x} ${head.y + 8} L${head.x - 14} ${head.y + 6} C 0 -40 -26 -48 -26 -30 Z`} fill={C.white} stroke={C.ink} strokeWidth={3.5} />
      {/* Wing, raised when startled. */}
      <path d="M-14 -32 C -6 -40 8 -36 10 -26 C 0 -20 -10 -22 -14 -32 Z" transform={`rotate(${-wing} -12 -30)`} fill={C.creamShade} stroke={C.ink} strokeWidth={3} />
      {/* Head: comb, beak, wattle, eye. */}
      <circle cx={head.x} cy={head.y} r={10} fill={C.white} stroke={C.ink} strokeWidth={3.5} />
      <path d={`M${head.x - 7} ${head.y - 8} q 3 -9 6 -2 q 3 -9 6 -1 q 4 -6 4 3 Z`} fill={C.red} stroke={C.ink} strokeWidth={2.5} />
      <path d={`M${head.x + 8} ${head.y - 3} L${head.x + 18} ${head.y + 1} L${head.x + 8} ${head.y + 5} Z`} fill={C.amber} stroke={C.ink} strokeWidth={2.5} />
      <path d={`M${head.x + 5} ${head.y + 6} q 3 9 -3 7 Z`} fill={C.red} stroke={C.ink} strokeWidth={2} />
      <circle cx={head.x + 3} cy={head.y - 2} r={2.2} fill={C.ink} />
    </g>
  );
};
