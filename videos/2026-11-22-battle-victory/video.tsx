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
  summary:
    'A side-scrolling war game at dusk, inspired by Rescue Raiders (Sir-Tech, 1984, Apple II): the base builds a tank and a squad, the gunship flies to the front, the enemy fights back with bunkers, a tank and a missile, and the final assault brings the base down in slow motion.',
  tags: ['game', 'side-scroller', 'scripted', 'inspiration', 'synth-music'],
  posterFrame: 700,
});
