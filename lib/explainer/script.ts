// An explainer is a short scene: the otter host beside a chalkboard, talking in
// speech bubbles while the board fills up. A video supplies the script; the
// scene (Scene.tsx) and soundtrack (audio.ts) are built from it.

import type {Expression, Outfit, Pose} from '../otter/Otter';
import type {Print} from '../otter/Prints';

/**
 * One beat of the host's performance. `mood` marks the beats the soundtrack
 * and a few details follow: `hurry` (the tune doubles its pace), `lost` (it
 * goes out of tune; question marks pop), `stop` (silence, slow blinks) and
 * `close` (one warm chord).
 */
export type Beat = {
  start: number;
  pose: Pose;
  expr: Expression;
  /** Head tilt in degrees, eased in at the start of the beat. */
  tilt?: number;
  /** Speech bubble lines (about 28 characters each), typed out from the start of the beat. */
  say?: string[];
  /** Characters typed per frame; 1.8 by default. */
  rate?: number;
  mood?: 'hurry' | 'lost' | 'stop' | 'close';
};

export type ExplainerScript = {
  fps: number;
  durationFrames: number;
  outfit: Outfit;
  print?: Print;
  /** The board's heading, two lines. */
  title: [string, string];
  beats: Beat[];
  /** Exactly five board lines, each written from frame `at`. */
  board: {at: number; tag: string; text: string}[];
  /** When the chalk arrows tangle across the board. */
  tangle: {start: number; end: number};
  /** When each of the three question marks pops beside his head. */
  questions: [number, number, number];
  /** A closing note (facts as of a date, and the source), shown from `at`. */
  note: {at: number; lines: string[]};
};

export const defineExplainer = (script: ExplainerScript): ExplainerScript => script;

/** The beat playing at a frame, the one before it, and its index. */
export function beatAt(script: ExplainerScript, frame: number): {beat: Beat; prev: Beat; index: number} {
  const {beats} = script;
  let i = 0;
  while (i + 1 < beats.length && frame >= beats[i + 1].start) i++;
  return {beat: beats[i], prev: beats[Math.max(0, i - 1)], index: i};
}

export const beatEnd = (script: ExplainerScript, index: number) =>
  index + 1 < script.beats.length ? script.beats[index + 1].start : script.durationFrames;

/** The first beat with a mood, and where the beat after it starts. */
export function moodSpan(script: ExplainerScript, mood: NonNullable<Beat['mood']>): {start: number; end: number} {
  const i = script.beats.findIndex((b) => b.mood === mood);
  if (i < 0) throw new Error(`The explainer script has no "${mood}" beat.`);
  return {start: script.beats[i].start, end: beatEnd(script, i)};
}
