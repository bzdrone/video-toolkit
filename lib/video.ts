// The contract between a video and the shared renderer. Each folder in videos/
// has a `video.tsx` whose default export is a `Video`.

import type {FC} from 'react';
import type {Tag} from './tags';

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

  /* For the video log (site/). The date comes from the folder name. */

  /** One to three sentences of Markdown for the video log entry. */
  summary: string;
  /** Curated tags from lib/tags.ts. */
  tags: Tag[];
  /** Frame used for the poster image shown before the video plays. */
  posterFrame: number;
  /**
   * Set when the video didn't work out and shouldn't be published: why, in a
   * sentence. The video stays in the repository and still renders, but the
   * video log leaves it out (and removes any media it published before).
   */
  doNotPublish?: string;
};

/** Common output sizes. */
export const FORMATS = {
  wide: {width: 1920, height: 1080},
  vertical: {width: 1080, height: 1920},
  square: {width: 1080, height: 1080},
} satisfies Record<string, Format>;

export const defineVideo = (video: Video): Video => video;
