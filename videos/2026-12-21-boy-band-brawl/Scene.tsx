import type {FrameProps} from '../../lib/video';
import {ease, interpolate} from '../../lib/anim';
import {Arena} from '../../lib/boy-band/Arena';
import {gold, ink, Mark, mint, pink, Popper, Spark, team, white} from '../../lib/boy-band/Cast';
import {Backdrop, Bust, Canvas, Encore, Winner} from '../../lib/boy-band/StageArt';
import {endCard, fps, podium, start} from '../../lib/boy-band/timeline';

function Select({t}:{t:number}) {
  return <>
    <Backdrop t={t}/>
    <g textAnchor="middle">
      <text x={240} y={23} fontSize={16} fill={white} letterSpacing={1.4}>BOY BAND BRAWL</text>
      {[0,1].map(id=>{
        const c=team(id), x=(id?354:126)+(id?1:-1)*interpolate(t,[0,.36],[40,0],ease.outCubic);
        return <g key={id} transform={`translate(${x} 37)`}>
          <path d="M-96 0H102L94 183H-104Z" fill={ink} stroke={white} strokeWidth={2}/>
          <path d="M-92 4H98L93 118H-97Z" fill={c}/>
          <path d="M-92 4H98L93 118H-97Z" fill="url(#dots)"/>
          <path d="M-88 96L-40 10H36L-5 96Z" fill={white} fillOpacity={.27}/>
          <g transform="translate(-76 19) scale(1.5)" fill={ink}><Mark id={id}/></g>
          <g transform="translate(78 17) rotate(9)" stroke={ink} strokeWidth={1.7} fill="none" strokeLinejoin="round">
            {id ? <path d="M-4 -8H5L0 -2H6L-5 9L-2 2H-8Z" fill={pink}/> :
              <path d="M-10 7C-8 -5 6 -8 5 0C4 9 -7 8 -7 0C-7 -8 0 -8 9 -7 M7 -9V-5"/>}
          </g>
          <Spark x={69} y={48+Math.sin(t*6)*3} r={10}/><Spark x={-58} y={63} r={5}/>
          <g transform="translate(0 59) scale(3.6)"><Bust id={id} t={t}/></g>
          <path d="M-99 102L95 94L92 181H-102Z" fill={ink}/>
          <g transform="translate(0 119) skewX(-11)" fill={c}><text fontSize={26}>{id?'ZIP':'LATCH'}</text></g>
          <text y={136} fill={white} fontSize={11.2} letterSpacing={1}>{id?'DANCE LEAD':'PRODUCER'}</text>
          <text y={151} fill={c} fontSize={10.2}>{id?'Freezes during toasts.':'Labels every cable.'}</text>
          <g transform="translate(-41 167) rotate(-12) scale(.96)"><Popper/></g>
          <text x={10} y={171} fill={white} fontSize={9.5}>FOAM POPPER</text>
        </g>;
      })}
      <g transform="translate(240 126) rotate(-7)"><path d="M-21 -13H24L17 13H-26Z" fill={pink} stroke={ink} strokeWidth={2}/><text y={7} fontSize={19} fill={white}>VS</text></g>
      <text x={240} y={249} fill={white} fontSize={13.5} letterSpacing={1.4}>AFTERPARTY TAG   /   3 v 3</text>
    </g>
  </>;
}
export function Scene({width,height,frame,flavor=false}:FrameProps & {flavor?:boolean}) {
  const t=Math.round(frame)/fps;
  return <Canvas width={width} height={height}>
    {t<start?<Select t={t}/>:t<podium?<Arena t={t} flavor={flavor}/>:t<endCard?<Winner t={t}/>:<Encore t={t}/>}
  </Canvas>;
}
