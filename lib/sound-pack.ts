// The contract between a sound pack and the SFX exporter. Each folder in
// sounds/ has a `pack.ts` whose default export is a `SoundPack`: named mono
// sound-effect buffers rendered to WAV files by `npm run sfx`.

import type {Buf} from './audio/dsp';

/** One exported sound effect in a pack. */
export type SoundClip = {
  /** Builds the normalized mono float buffer at SAMPLE_RATE (44100 Hz). */
  render: () => Buf;
  /** Default playback gain (e.g. from the companion video's mixdown). */
  gain: number;
  /** Whether the clip is authored as a seamless loop rather than a one-shot. */
  loop?: boolean;
  /** Short description of the sound and its role. */
  description: string;
};

export type SoundPack = {
  title: string;
  /** Named clips, written as renders/<pack>/<clip>.wav. */
  clips: Record<string, SoundClip>;
  /** One to three sentences of Markdown describing the pack. */
  summary: string;
};

export const defineSoundPack = (pack: SoundPack): SoundPack => pack;
