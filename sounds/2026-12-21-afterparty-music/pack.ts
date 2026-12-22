import {samples} from '../../lib/audio/dsp';
import {clip, oneShot} from '../../lib/boy-band/clips';
import {barSeconds, cues, score, scoreBar} from '../../lib/boy-band/sound';
import {duration, hit, start} from '../../lib/boy-band/timeline';
import {defineSoundPack} from '../../lib/sound-pack';

function loop(hook:boolean,description:string) {
  const length=samples(4*barSeconds);
  const mix=new Float32Array(length+samples(barSeconds));
  for(let i=0;i<4;i++) scoreBar(mix,i,()=>hook);
  // A complete extra bar captures the last pad, bass and delayed key releases.
  // Fold onto the start rather than shortening the beat grid with a crossfade.
  for(let i=length;i<mix.length;i++) mix[i-length]+=mix[i];
  return clip(mix.slice(0,length),description,true);
}

export default defineSoundPack({
  title:'Afterparty music',
  summary:'Two aligned four-bar loops at 120 BPM, three short score cues and the instrumental backing track.',
  clips:{
    spotlight:loop(true,'Bright hook with a delayed high key.'),
    rally:loop(false,'Same groove, leaving space for the action.'),
    tie:oneShot(1.66,cues.tie,'Three descending notes.'),
    win:oneShot(2.03,cues.win,'Four-note ascending flourish.'),
    encore:oneShot(1.64,cues.encore,'Descending answer from the title card.'),
    score:oneShot(duration+.5,mix=>score(mix,{duration,hit,start}),'Original backing track with clean releases and no gameplay cues.'),
  },
});
