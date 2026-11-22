// The contract between a video and the shared renderer. Each folder in videos/
// has a `video.tsx` whose default export is a `Video`.

import type {FC} from 'react';

/** Output size of one format, in pixels. Keep both even for H.264. */
export type Format = {width: number; height: number};

/**
 * What the renderer passes to a frame component. `frame` may be fractional:
 * motion blur averages sub-frames a fraction of a frame apart. Sample discrete
 * things such as counters and on-screen numbers at `Math.round(frame)`, or the
 * blur will mix two values into a ghosted image.
 */
export type FrameProps = {frame: number; width: number; height: number};

export type Video = {
  /** Shown by the CLI; usually the same as the folder name without the date prefix. */
  title: string;
  fps: number;
  durationFrames: number;
  /** Named output formats; each renders to renders/<video>/<name>.mp4. */
  formats: Record<string, Format>;
  /** Returns one complete frame as an <svg> element of `width` x `height` pixels. */
  Frame: FC<FrameProps>;
  /** Optional mono soundtrack at `SAMPLE_RATE` (lib/audio/dsp.ts), covering the whole video. */
  soundtrack?: () => Float32Array;
};

/** Common output sizes. */
export const FORMATS = {
  wide: {width: 1920, height: 1080},
  vertical: {width: 1080, height: 1920},
  square: {width: 1080, height: 1080},
} satisfies Record<string, Format>;

export const defineVideo = (video: Video): Video => video;
