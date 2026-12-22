import type {ReactNode} from 'react';
import {ease, interpolate} from '../anim';
import {Confetti} from './Arena';
import {gold, Head, ink, Mark, mint, pink, Spark, team, white} from './Cast';
import {podium, endCard} from './timeline';

export function Backdrop({t}:{t:number}) {
  return <>
    <rect width={480} height={270} fill={ink}/>
    <g transform={`translate(240 135) rotate(${t*3})`} fill="#2c2251">
      {Array.from({length:18},(_,i)=><path key={i} d="M0 0L-26 -300H26Z" transform={`rotate(${i*20})`}/>)}</g>
    <rect width={480} height={270} fill="url(#dots)"/>
    {[-1,1].map(k=><g key={k} transform={k===1?'translate(480 270) rotate(180)':''}>
      <path d="M0 0H97L0 44Z" fill={pink}/><path d="M-4 47L63 20L30 38L76 32L-4 72Z" fill={gold}/>
    </g>)}
  </>;
}
export function Bust({id,t}:{id:number;t:number}) {
  const c=team(id), lift=Math.sin(t*4*Math.PI+id)*.48;
  return <g transform={`translate(0 ${lift})`} stroke={ink} strokeWidth={1.1} strokeLinejoin="round">
    <path d="M-16 24 L-14 14 Q-13 10 -6 9 L-5 6H5L6 9 Q13 10 14 14L16 24Z" fill={c}/>
    <path d="M-6 9L0 21L6 9" fill={ink}/>
    <path d="M-10 7L-3 9L0 20L-9 14L-7 12Z M10 7L3 9L0 20L9 14L7 12Z" fill={id?pink:white}/>
    <path d="M-10 15L-11 22 M10 15L11 22" strokeWidth={.7}/>
    <g transform={`translate(-6 18) scale(.34)`} stroke="none" fill={ink}><Mark id={id}/></g>
    <g transform={`rotate(${(id?-7:4)+lift*4})`}><Head id={id} side={id?-.23:.18} blink={(t+.41*id)%2.5<.11}/></g>
  </g>;
}
export function Winner({t}:{t:number}) {
  return <>
    <Backdrop t={t}/>
    <path d="M0 0H230L151 270H0Z" fill={mint}/><path d="M0 0H230L151 270H0Z" fill="url(#dots)"/>
    <Confetti t={t}/>
    <g transform={`translate(105 ${128+interpolate(t,[podium,podium+.45],[65,0],ease.outCubic)}) scale(7.15)`}><Bust id={0} t={t}/></g>
    <path d="M222 31H462L452 61H212Z" fill={mint}/>
    <g textAnchor="middle">
      <text x={339} y={51} fontSize={15} fill={ink}>HOUSE KITES WIN   3–2</text>
      <g transform="translate(329 111) skewX(-10)"><text fill={white} fontSize={44}>LATCH</text></g>
      <text x={328} y={132} fill={mint} fontSize={12.5} letterSpacing={1.6}>MVP   /   PRODUCER</text>
      <text x={327} y={163} fill={white} fontSize={15}>Quiet on mic. Loud on cue.</text>
    </g>
    <g transform={`translate(${interpolate(t,[21.4,21.95],[305,0],ease.outCubic)} 0)`}>
      <path d="M188 275 Q150 212 205 212 C255 212 204 255 189 226 Q171 189 257 219 L412 219" fill="none" stroke={ink} strokeWidth={9}/>
      <path d="M188 275 Q150 212 205 212 C255 212 204 255 189 226 Q171 189 257 219 L412 219" fill="none" stroke={mint} strokeWidth={4}/>
      <path d="M400 215H448V223H400Z" fill={gold} stroke={ink}/><rect x={389} y={211} width={36} height={16} rx={3} fill={pink} stroke={ink} strokeWidth={2}/>
      <g transform="translate(309 217) rotate(-5)"><path d="M-68 -16H68L65 16H-71Z" fill={white} stroke={ink} strokeWidth={2}/><text textAnchor="middle" y={5} fill={ink} fontSize={12.5}>MIC 01 · MVP</text></g>
    </g>
  </>;
}
export function Encore({t}:{t:number}) {
  return <>
    <Backdrop t={t}/><Confetti t={t}/>
    <g transform={`translate(240 133) rotate(-5) skewX(-10) scale(${interpolate(t,[endCard,endCard+.18,endCard+.33],[.73,1.065,1])})`} textAnchor="middle" strokeLinejoin="round">
      <path d="M-199 -25L-130 -28L-154 -77L0 -46L155 -83L136 -25L204 -44L172 6L202 57L88 48L-52 89L-162 54L-205 62L-166 11Z" fill={pink} stroke={ink} strokeWidth={5}/>
      {[1,0].map(i=><g key={i} transform={`translate(0 ${i*6})`} stroke={ink} strokeWidth={8} paintOrder="stroke" fill={i?ink:white}>
        <text y={-6} fontSize={44}>BOY BAND</text><text y={56} fontSize={71} fill={i?ink:gold}>BRAWL</text>
      </g>)}
      <Spark x={-166} y={-38} r={16}/><Spark x={160} y={44} r={14}/>
    </g>
    <text x={240} y={32} textAnchor="middle" fill={mint} fontSize={12} letterSpacing={3}>AFTERPARTY TAG</text>
    <text x={240} y={247} textAnchor="middle" fill={white} fontSize={15}>ZIP WANTS AN ENCORE.</text>
  </>;
}

export function Canvas({width,height,children}:{width:number;height:number;children:ReactNode}) {
  return <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox="0 0 480 270" fontFamily="Arial Black, Arial, sans-serif" fontWeight={900}>
    <defs>
      <pattern id="tile" patternUnits="userSpaceOnUse" width={32} height={32} x={0} y={11}>
        <path d="M32 0H0V32" fill="none" stroke="#13132f" strokeOpacity={.57} strokeWidth={1.15}/><path d="M1 31V1H31" fill="none" stroke="#d0bbff" strokeOpacity={.12} strokeWidth={.7}/>
      </pattern>
      <pattern id="dots" patternUnits="userSpaceOnUse" width={6} height={6}><circle cx={3} cy={3} r={1.15} fill={ink} fillOpacity={.26}/></pattern>
      <radialGradient id="floor" r="65%"><stop stopColor="#7766ab"/><stop offset="1" stopColor="#403774"/></radialGradient>
    </defs>
    {children}
  </svg>;
}
