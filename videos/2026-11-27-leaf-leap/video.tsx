import {FORMATS, defineVideo} from '../../lib/video';
import {soundtrack} from './audio';
import {LeafLeapFrame} from './Scene';
import {DURATION_FRAMES, FPS} from './timeline';

export default defineVideo({
  title: 'Leaf Leap',
  fps: FPS,
  durationFrames: DURATION_FRAMES,
  formats: {wide: FORMATS.wide},
  Frame: LeafLeapFrame,
  soundtrack,
  summary:
    'A previs for a small side-scrolling game made from a one-line prompt: a kid climbs onto a chicken coop, then up onto the garage roof, runs to the far edge and jumps into a pile of dirt and leaves. The fence blocks the ground route, so the roofs are the only way across.',
  tags: ['game', 'side-scroller', 'previs', 'scripted', 'synth-music'],
  posterFrame: 478,
  doNotPublish: 'Reviewed and not liked; kept as an experiment in rewriting a video from its prompt.',
});
