import {FORMATS, defineVideo} from '../../lib/video';
import {soundtrack} from './audio';
import {BattleFrame} from './BattleScene';
import {DURATION_FRAMES, FPS} from './timeline';

export default defineVideo({
  title: 'Battle victory',
  fps: FPS,
  durationFrames: DURATION_FRAMES,
  formats: {wide: FORMATS.wide, vertical: FORMATS.vertical},
  Frame: BattleFrame,
  soundtrack,
});
