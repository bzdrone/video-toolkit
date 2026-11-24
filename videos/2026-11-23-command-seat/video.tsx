import {FORMATS, defineVideo} from '../../lib/video';
import {soundtrack} from '../../lib/command-seat/audio';
import {CommandSeatFrame} from './Scene';
import {DURATION_FRAMES, FPS} from '../../lib/command-seat/timeline';

export default defineVideo({
  title: 'Command Seat',
  fps: FPS,
  durationFrames: DURATION_FRAMES,
  formats: {wide: FORMATS.wide},
  Frame: CommandSeatFrame,
  soundtrack,
  summary:
    'A previs for a game style inspired by *Battlezone* (Activision, 1998): you drive a combat vehicle yourself and command other vehicles from the same seat, by pointing at them. Set in a Cold War fought on the Moon and drawn like a 1960s space-race poster, it shows a landing, sending out the scout and the harvester, the ore-to-tank economy and a flanking attack that takes the ridge.',
  tags: ['game', 'inspiration', 'previs', 'top-down', 'scripted', 'synth-music'],
  posterFrame: 1300,
});
