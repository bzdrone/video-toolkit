// Timing shared by the game simulation, the picture and the music.

export const FPS = 30;
export const BPM = 150;
export const FRAMES_PER_BEAT = (FPS * 60) / BPM; // 12; a bar of 4/4 is 48 frames

/** The level title shows for the first two bars; the player rolls out at the end of it. */
export const INTRO_FRAMES = 2 * 4 * FRAMES_PER_BEAT; // 96
/** Seconds the video runs on after the last enemy dies (the level-clear card). */
export const OUTRO_SECONDS = 5;
