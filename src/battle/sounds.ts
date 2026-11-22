// When each sound effect plays, derived from the same battle data as the
// picture. Volume falls off with distance from the camera.

import {interpolate} from './anim';
import {BASE_DESTROYED, simTime} from './timeline';
import {
  FLAK,
  GUN_BURSTS,
  HELI_ENTERS,
  INCOMING,
  ROCKETS,
  SHELLS,
  TURRET,
  TURRET_DESTROYED,
  cameraX,
  heliPos,
} from './world';

export type SoundName = 'cannon' | 'explosion' | 'explosion-big' | 'rocket' | 'chaingun' | 'flak' | 'whistle';
export type Cue = {frame: number; sound: SoundName; volume: number};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const falloff = (x: number, t: number) => clamp(1 - Math.abs(x - cameraX(t)) / 2600, 0.3, 1);

// All cues before the final explosion fall in normal-speed time, where
// simulation time equals the frame number.
const cue = (t: number, sound: SoundName, x: number, gain: number): Cue => ({
  frame: Math.round(t),
  sound,
  volume: gain * falloff(x, t),
});

export const CUES: Cue[] = [
  ...SHELLS.flatMap((s) => [
    cue(s.fire, 'cannon', s.from.x, 0.5),
    cue(s.impact, 'explosion', s.to.x, s.target === 'base' ? 0.45 : 0.35),
  ]),
  ...ROCKETS.flatMap((r) => [cue(r.fire, 'rocket', r.from.x, 0.5), cue(r.impact, 'explosion', r.to.x, 0.6)]),
  ...FLAK.map((f) => cue(f.fire, 'flak', f.from.x, 0.35)),
  ...INCOMING.flatMap((h) => [
    ...(h.impact >= 24 ? [cue(h.impact - 24, 'whistle', h.x, 0.3)] : []),
    cue(h.impact, 'explosion', h.x, 0.55),
  ]),
  ...GUN_BURSTS.map((b) => cue(b.start, 'chaingun', heliPos(b.start).x, 0.45)),
  cue(TURRET_DESTROYED + 2, 'explosion', TURRET.x, 0.85),
  {frame: BASE_DESTROYED, sound: 'explosion-big', volume: 1},
];

/** Rotor loop: fades in as the gunship arrives, louder when it is near centre. */
export function rotorVolume(frame: number): number {
  const t = simTime(frame);
  const fade = interpolate(frame, [HELI_ENTERS, HELI_ENTERS + 30], [0, 1]);
  const near = clamp(1 - Math.abs(heliPos(t).x - cameraX(t)) / 1800, 0.25, 1);
  const duck = interpolate(frame, [BASE_DESTROYED, BASE_DESTROYED + 5, BASE_DESTROYED + 60], [1, 0.35, 0.6]);
  return 0.32 * fade * near * duck;
}
