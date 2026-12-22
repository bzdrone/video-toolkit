import {defineVideo, FORMATS} from '../../lib/video';
import {soundtrack} from '../../lib/boy-band/sound';
import {Scene} from './Scene';
import {duration, fps} from '../../lib/boy-band/timeline';

export default defineVideo({
  title:'Boy Band Brawl: Afterparty Tag', fps, durationFrames:duration*fps,
  formats:{wide:FORMATS.wide}, Frame:Scene, soundtrack, posterFrame:60,
  summary:'Two rival bands, two identical foam poppers and a 2–2 tie. Can Latch, the producer who labels every cable, outmaneuver dance lead Zip on a light-up rehearsal stage?',
  tags:['game','top-down','scripted','previs','synth-music'],
});
