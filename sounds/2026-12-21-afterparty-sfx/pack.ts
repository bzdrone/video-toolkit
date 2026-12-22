import {defineSoundPack} from '../../lib/sound-pack';
import {oneShot} from '../../lib/boy-band/clips';
import {cues} from '../../lib/boy-band/sound';
import {hit, shots, start} from '../../lib/boy-band/timeline';

export default defineSoundPack({
  title:'Afterparty effects',
  summary:'Menu confirmation, two foam popper takes, miss and impact drums, and separate transition layers.',
  clips:{
    select:oneShot(.52,cues.select,'Two-note selection confirmation.'),
    'pop-a':oneShot(.24,cues.pop,'Falling foam pop with a short hat.',shots[0].time),
    'pop-b':oneShot(.24,cues.pop,'Same pitch sweep with the return shot’s noise seed.',shots[1].time),
    miss:oneShot(.6,cues.miss,'Low, hollow miss.',shots[0].until),
    impact:oneShot(.6,cues.impact,'Higher tag impact without the score melody.',hit),
    rise:oneShot(.48,cues.rise,'Short sweep ending just before a cut.',start-.48),
    crash:oneShot(2.2,cues.crash,'Cymbal on the downbeat.',start),
  },
});
