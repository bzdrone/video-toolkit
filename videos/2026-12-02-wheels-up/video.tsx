import {FORMATS, defineVideo} from '../../lib/video';
import {soundtrack} from '../../lib/wheels-up/audio';
import {WheelsUpFrame} from './Scene';
import {DURATION_FRAMES, FPS} from '../../lib/wheels-up/timeline';

export default defineVideo({
  title: 'Wheels Up',
  fps: FPS,
  durationFrames: DURATION_FRAMES,
  formats: {wide: FORMATS.wide},
  Frame: WheelsUpFrame,
  soundtrack,
  summary:
    'A previs for an open-world sandbox game inspired by *Grand Theft Auto* (DMA Design, 1997): a stolen muscle car, police on its tail, crashes the gate of an air base, and the driver jumps into a jet and takes off with the alarm blaring and military police in pursuit. The flight is the payoff.',
  tags: ['game', 'top-down', 'scripted', 'previs', 'inspiration', 'synth-music'],
  posterFrame: 1236,
});
