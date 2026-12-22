import {defineVideo, FORMATS, type FrameProps} from '../../lib/video';
import {Arena} from '../../lib/boy-band/Arena';
import {Canvas, Encore, Winner} from '../../lib/boy-band/StageArt';
import {endCard, fps, podium} from '../../lib/boy-band/timeline';
import {arrange} from '../../lib/boy-band/sound';
import {Builder, Matchup} from './Builder';
import {Feed} from './Feed';
import {duration, eliminations, encore, firstShot, music, mvp, offset, opening, openingCast, reset, versus} from './plan';

function Match({t}:{t:number}) {
  const first=t<reset, tag=eliminations[first?0:1];
  return <>
    <Arena t={first?t:t-offset} customFeed opening={first?{cast:openingCast(t),shot:firstShot}:undefined}/>
    {t>=tag.time && <Feed t={t} tag={tag}/>}
  </>;
}
function Frame({frame,width,height}:FrameProps) {
  const t=Math.round(frame)/fps;
  return <Canvas width={width} height={height}>
    {t<versus?<Builder t={t}/>:t<opening?<Matchup t={t}/>:t<mvp?<Match t={t}/>:
      t<encore?<Winner t={podium+t-mvp}/>:<Encore t={endCard+t-encore}/>}
  </Canvas>;
}
export default defineVideo({
  title:'Boy Band Brawl: Pick Your Persona',fps,durationFrames:duration*fps,formats:{wide:FORMATS.wide},
  Frame,soundtrack:()=>arrange(music),posterFrame:380,
  summary:'Build Latch’s stage persona, then see the match through the kill feed. Zip and Latch trade tags with identical foam poppers, but a prankster and a quiet producer get different punchlines.',
  tags:['game','top-down','scripted','previs','synth-music'],
});
