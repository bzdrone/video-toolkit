import {env, master, mixInto, samples, shape, sine, type Buf} from '../audio/dsp';
import {bass, crash, hat, kick, midiHz, pad, riser, snare, tom} from '../audio/instruments';
import {duration, endCard, hit, podium, shots, start} from './timeline';

function key(mix:Buf, at:number, note:number, amp:number, decay=.14) {
  for(const [ratio,level] of [[1,1],[2,.28],[3.01,.13]]) {
    mixInto(mix,sine(decay*6,midiHz(note)*ratio,t=>env(t,.004,decay/ratio)),at,amp*level);
  }
}

export const cues = {
  pop(mix:Buf,t:number) {
    mixInto(mix,sine(.24,t=>135+990*Math.exp(-t/.039),t=>env(t,.001,.061)),t,.75);
    hat(mix,t,.55);
  },
  select(mix:Buf,t:number) { key(mix,t,79,.24,.045); key(mix,t+.08,86,.2,.072); },
  miss(mix:Buf,t:number) { tom(mix,t,142,.28); },
  impact(mix:Buf,t:number) { tom(mix,t,250,.43); },
  rise(mix:Buf,t:number) { riser(mix,t,.44,.08); },
  crash(mix:Buf,t:number) { crash(mix,t,.09); },
  tie(mix:Buf,t:number) { [81,78,74].forEach((n,i)=>key(mix,t+i*.11,n,.29,.24)); },
  win(mix:Buf,t:number) { [74,78,81,86].forEach((n,i)=>key(mix,t+i*.095,n,.32,.29)); },
  encore(mix:Buf,t:number) { [86,81,78,74].forEach((n,i)=>key(mix,t+i*.125,n,.22,.21)); },
};

export const barSeconds=2;
const chords=[[50,54,57,61],[52,56,59,62],[49,52,56,59],[54,57,61,64]];
export function scoreBar(mix:Buf,bar:number,hookAt:(t:number)=>boolean,restAt:(t:number)=>boolean=()=>false,resolve=false) {
  const time=bar*barSeconds, chord=chords[resolve?0:bar%4];
  pad(mix,time,1.5,chord,.16);
  for(let step=0;step<16;step++) {
    const at=time+step/8;
    if(restAt(at)) continue;
    if(step%4===0) kick(mix,at,.62);
    if(step%8===4) snare(mix,at,.36);
    if(step%2===0 || step===15) hat(mix,at,step%4===2?.45:.19);
    if([0,3,6,10,12,15].includes(step)) bass(mix,at,step===0?.26:.103,chord[0]-(step===10?0:12),.33);
    if([2,7,10,14].includes(step)) chord.forEach(n=>key(mix,at,n+12,.065,.093));
    if(hookAt(at) && [0,3,5,10,12].includes(step)) {
      const n=chord[step===10?3:step===5?1:2]+(step===12?12:24);
      key(mix,at,n,.17); key(mix,at+.1875,n,.043);
    }
  }
}

// 120 BPM. Give the poppers room in the groove, then put the hook back on the tag.
export function soundtrack() {
  return arrange({duration,start,hit,podium,endCard,shots,miss:shots[0].until,clicks:[]});
}
type Arrangement = {
  duration:number; start:number; hit:number; podium:number; endCard:number;
  shots:{time:number}[]; miss:number; clicks:number[]; tie?:number;
};
export function score(mix:Buf,{duration,start,hit}:{duration:number;start:number;hit:number}) {
  const bars=duration/barSeconds;
  for(let bar=0;bar<bars;bar++) {
    scoreBar(mix,bar,at=>at<start || at>=hit,at=>at>=duration-.75 || (at>=hit-.75 && at<hit),bar===bars-1);
  }
}
export function arrange({duration,start,hit,podium,endCard,shots,miss,clicks,tie}:Arrangement) {
  const mix=new Float32Array(samples(duration));
  score(mix,{duration,start,hit});
  for(const cue of [start,hit,podium,endCard]) {
    cues.rise(mix,cue-.48); cues.crash(mix,cue);
  }
  for(const s of shots) cues.pop(mix,s.time);
  for(const t of clicks) cues.select(mix,t);
  if(tie!==undefined) {
    cues.impact(mix,tie);
    cues.tie(mix,tie);
  }
  cues.miss(mix,miss);
  cues.impact(mix,hit);
  cues.win(mix,hit);
  cues.encore(mix,endCard);
  // Leave inter-sample headroom for AAC.
  return shape(master(shape(mix,t=>Math.min(1,(duration-t)/.57)),-18),()=>.8);
}
