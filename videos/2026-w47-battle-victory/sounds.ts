// When each sound effect plays, derived from the same battle data as the
// picture. Volume falls off with distance from the camera.

import {interpolate} from '../../lib/anim';
import {BASE_DESTROYED, simTime} from './timeline';
import {
  ALARM,
  ALLY,
  ALLY_TANK_DESTROYED,
  BLASTS,
  BUNKER_SHELLS,
  ENEMY_DOOR,
  ENEMY_SQUAD,
  ENEMY_TANK,
  ENEMY_TANK_SHELLS,
  FACTORY_DOOR,
  FLAK,
  FLARES,
  GUN_BURSTS,
  INCOMING,
  NEW_TANK,
  ROCKETS,
  SAM,
  SAM_SITE,
  SHELLS,
  cameraX,
  heliPos,
  rotorSpeed,
} from './world';

export type SoundName =
  | 'cannon'
  | 'explosion'
  | 'explosion-big'
  | 'rocket'
  | 'chaingun'
  | 'flak'
  | 'whistle'
  | 'engine'
  | 'door'
  | 'alarm'
  | 'missile'
  | 'flare'
  | 'rifle';
export type Cue = {frame: number; sound: SoundName; volume: number};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const falloff = (x: number, t: number) => clamp(1 - Math.abs(x - cameraX(t)) / 2600, 0.15, 1);

// All cues before the final explosion fall in normal-speed time, where
// simulation time equals the frame number.
const cue = (t: number, sound: SoundName, x: number, gain: number): Cue => ({
  frame: Math.round(t),
  sound,
  volume: gain * falloff(x, t),
});

/** Small-arms fire from both sides once the infantry are in position. */
const rifleCues: Cue[] = Array.from({length: 28}, (_, k) => {
  const t = 340 + k * 15 + ((k * 7) % 5);
  return cue(t, 'rifle', 2900 + ((k * 137) % 500), 0.2);
});

export const CUES: Cue[] = [
  // Allied base
  cue(FACTORY_DOOR.open, 'door', ALLY.factory.bay0, 0.5),
  cue(NEW_TANK.rollOut - 4, 'engine', ALLY.factory.bay1, 0.55),
  // The push
  ...SHELLS.flatMap((s) => [
    cue(s.fire, 'cannon', s.from.x, 0.5),
    cue(s.impact, 'explosion', s.to.x, s.target === 'ground' ? 0.35 : 0.45),
  ]),
  ...ROCKETS.flatMap((r) => [cue(r.fire, 'rocket', r.from.x, 0.5), cue(r.impact, 'explosion', r.to.x, 0.6)]),
  ...FLAK.map((f) => cue(f.fire, 'flak', f.from.x, 0.35)),
  ...INCOMING.flatMap((h) => [cue(h.impact - 24, 'whistle', h.x, 0.3), cue(h.impact, 'explosion', h.x, 0.55)]),
  ...GUN_BURSTS.map((b) => cue(b.start, 'chaingun', heliPos(b.start).x, 0.45)),
  ...rifleCues,
  // The enemy defends
  cue(ALARM, 'alarm', 3760, 0.4),
  cue(ALARM + 60, 'alarm', 3760, 0.3),
  cue(ENEMY_DOOR.open, 'door', 3650, 0.45),
  cue(ENEMY_TANK.rollOut - 2, 'engine', 3650, 0.45),
  ...[...BUNKER_SHELLS, ...ENEMY_TANK_SHELLS].flatMap((s) => [
    cue(s.fire, 'cannon', s.from.x, 0.4),
    cue(s.impact, 'explosion', s.to.x, 0.4),
  ]),
  ...ENEMY_SQUAD.map((s) => cue(s.spawn + 40, 'rifle', 3450, 0.25)),
  cue(SAM.fire, 'missile', SAM_SITE.x, 0.6),
  ...FLARES.filter((_, k) => k % 2 === 0).map((f) => cue(f.t0, 'flare', f.from.x, 0.45)),
  // Destructions (explosions without a shot of their own)
  ...BLASTS.filter((b) => b.seed >= 4000 && b.seed < 4100).map((b) =>
    cue(b.t, 'explosion', b.x, b.t === ALLY_TANK_DESTROYED + 3 ? 0.8 : 0.75),
  ),
  {frame: BASE_DESTROYED, sound: 'explosion-big', volume: 1},
];

/** Rotor loop playback: volume and speed (1 = normal pitch) at a given frame. */
export function rotorMix(frame: number): {volume: number; rate: number} {
  const t = simTime(frame);
  const spin = rotorSpeed(t);
  const near = clamp(1 - Math.abs(heliPos(t).x - cameraX(t)) / 1800, 0.25, 1);
  const duck = interpolate(frame, [BASE_DESTROYED, BASE_DESTROYED + 5, BASE_DESTROYED + 60], [1, 0.35, 0.6]);
  return {volume: 0.45 * Math.min(1, spin * 1.5) * near * duck, rate: 0.35 + 0.65 * spin};
}
