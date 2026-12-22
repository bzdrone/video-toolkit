import {normalize, peak, samples, type Buf} from '../audio/dsp';
import type {SoundClip} from '../sound-pack';

// Preserve the relative level of every pre-master part after normalizing each WAV.
// At the suggested gains, summing the clips restores the raw mix at half level.
export function clip(audio:Buf, description:string, loop=false):SoundClip {
  if(!loop) {
    const fade=Math.min(samples(.08),Math.floor(audio.length/4));
    for(let i=0;i<fade;i++) audio[audio.length-1-i]*=(i/fade)**2;
  }
  const gain=peak(audio)*.5/.89;
  return {description,loop,gain,render:()=>normalize(audio.slice())};
}

export function oneShot(duration:number, play:(mix:Buf,time:number)=>void, description:string, seedTime=0) {
  // The percussion noise generator takes its seed from the placement time.
  const audio=new Float32Array(samples(seedTime)+samples(duration));
  play(audio,seedTime);
  return clip(audio.slice(samples(seedTime)),description);
}
