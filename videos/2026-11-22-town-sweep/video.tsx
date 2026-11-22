import {FORMATS, defineVideo} from '../../lib/video';
import {soundtrack} from './audio';
import {TownFrame} from './Scene';
import {DURATION_FRAMES} from './sim';
import {FPS} from './timeline';

export default defineVideo({
  title: 'Town sweep',
  fps: FPS,
  durationFrames: DURATION_FRAMES,
  formats: {square: FORMATS.square, wide: FORMATS.wide, vertical: FORMATS.vertical},
  Frame: TownFrame,
  soundtrack,
});
