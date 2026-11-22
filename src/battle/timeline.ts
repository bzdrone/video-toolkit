// Timing shared by the picture and the generated music. No imports, so the
// audio generator (plain Node) can load it too.

export const FPS = 30;
export const DURATION_FRAMES = 450; // 15 seconds

export const BPM = 120;
export const FRAMES_PER_BEAT = (FPS * 60) / BPM; // 15

/** The enemy base explodes on beat 24: the downbeat the music builds to. */
export const BASE_DESTROYED = 24 * FRAMES_PER_BEAT; // frame 360
/** The victory card lands with the fanfare on beat 26. */
export const VICTORY_CARD = 26 * FRAMES_PER_BEAT; // frame 390

// After the base explodes, the action slows down, holds, then eases back to
// normal speed. Everything in the world is animated on "sim time".
const SLOW_RATE = 0.3;
const SLOW_HOLD = 20;
const SLOW_RAMP = 30;

/** Maps a video frame to simulation time (identical before the explosion). */
export function simTime(frame: number): number {
  const s = BASE_DESTROYED;
  if (frame <= s) return frame;
  if (frame <= s + SLOW_HOLD) return s + (frame - s) * SLOW_RATE;
  const holdEnd = s + SLOW_HOLD * SLOW_RATE;
  if (frame <= s + SLOW_HOLD + SLOW_RAMP) {
    const u = frame - s - SLOW_HOLD;
    return holdEnd + SLOW_RATE * u + ((1 - SLOW_RATE) * u * u) / (2 * SLOW_RAMP);
  }
  const rampEnd = holdEnd + SLOW_RATE * SLOW_RAMP + ((1 - SLOW_RATE) * SLOW_RAMP) / 2;
  return rampEnd + (frame - s - SLOW_HOLD - SLOW_RAMP);
}
