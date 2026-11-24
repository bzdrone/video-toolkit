import {FORMATS, defineVideo} from '../../lib/video';
import {soundtrack} from '../../lib/town-sweep/audio';
import {TownFrame} from './Scene';
import {DURATION_FRAMES} from '../../lib/town-sweep/sim';
import {FPS} from '../../lib/town-sweep/timeline';

export default defineVideo({
  title: 'Town sweep',
  fps: FPS,
  durationFrames: DURATION_FRAMES,
  formats: {square: FORMATS.square, wide: FORMATS.wide, vertical: FORMATS.vertical},
  Frame: TownFrame,
  soundtrack,
  summary:
    'A top-down arcade level in a gridded town, inspired by Crossfire (Jay Sullivan, On-Line Systems, 1981, Apple II). Five waves of enemies drive in from three sides; the player clears them all and grabs power-ups near the fountain. The level is played out by a small game simulation, not animated by hand.',
  tags: ['game', 'top-down', 'simulation', 'inspiration', 'synth-music'],
  posterFrame: 330,
});
