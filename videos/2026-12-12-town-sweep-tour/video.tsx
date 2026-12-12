import {FORMATS, defineVideo} from '../../lib/video';
import {soundtrack} from './audio';
import {TourFrame} from './Scene';
import {TOUR_DURATION_FRAMES, TOUR_FPS} from './sim';

export default defineVideo({
  title: 'Town sweep: World Tour',
  fps: TOUR_FPS,
  durationFrames: TOUR_DURATION_FRAMES,
  formats: {wide: FORMATS.wide},
  Frame: TourFrame,
  soundtrack,
  summary:
    'A two-town Town sweep gameplay previs inspired by Crossfire (Jay Sullivan, On-Line Systems, 1981, Apple II), pitting the player tank against enemy waves across a European Canal City and Main Street USA.',
  tags: ['game', 'top-down', 'simulation', 'previs', 'inspiration', 'synth-music'],
  posterFrame: 420,
});
