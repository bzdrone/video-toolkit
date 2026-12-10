import {FORMATS, defineVideo} from '../../lib/video';
import {soundtrack} from '../../lib/time-to-spare/audio';
import {TimeToSpareFrame} from './Scene';
import {DURATION_FRAMES, FPS} from '../../lib/time-to-spare/timeline';

export default defineVideo({
  title: 'Time to Spare',
  fps: FPS,
  durationFrames: DURATION_FRAMES,
  formats: {wide: FORMATS.wide},
  Frame: TimeToSpareFrame,
  soundtrack,
  summary:
    "A previs for a top-down rally game against the clock, inspired by a late-1980s arcade racer whose name the person doesn't remember: every stage has a new surface, and the time left at the finish buys the tyres for the next. On ice with gravel tyres the car slides into a snowbank and runs out of time; after a continue it buys spiked tyres and takes the same corners clean.",
  tags: ['game', 'top-down', 'scripted', 'previs', 'inspiration', 'synth-music'],
  posterFrame: 1165,
});
