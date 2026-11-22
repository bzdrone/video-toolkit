// Timing shared by the picture and the generated music. No imports, so it can
// be loaded from anywhere.

export const FPS = 30;
export const DURATION_FRAMES = 900; // 30 seconds

export const BPM = 120;
export const FRAMES_PER_BEAT = (FPS * 60) / BPM; // 15; a bar of 4/4 is 60 frames

/** The gunship lifts off as the main groove starts (beat 12, bar 3). */
export const GROOVE_START = 12 * FRAMES_PER_BEAT; // frame 180
/** The final assault starts on bar 8, where the music intensifies. */
export const ASSAULT_START = 32 * FRAMES_PER_BEAT; // frame 480
/** The enemy base explodes on beat 52: the downbeat the music builds to. */
export const BASE_DESTROYED = 52 * FRAMES_PER_BEAT; // frame 780
/** The victory card lands with the fanfare on beat 54. */
export const VICTORY_CARD = 54 * FRAMES_PER_BEAT; // frame 810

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
