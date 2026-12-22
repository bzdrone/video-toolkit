import {actor, ballX, hit, names, roadCase, score, shots} from './timeline';
import {gold, ink, Mark, Member, mint, pink, Spark, team, white} from './Cast';

const star='M0 -1 L.23 -.32 L.96 -.31 L.38 .13 L.59 .83 L0 .41 L-.59 .83 L-.38 .13 L-.96 -.31 L-.23 -.32Z';
function Stage({t}:{t:number}) {
  return <>
    <rect width={480} height={270} fill={ink}/>
    <rect x={13} y={32} width={454} height={214} rx={18} fill="url(#floor)" stroke="#7865bd" strokeWidth={3}/>
    <rect x={17} y={36} width={446} height={206} rx={15} fill="url(#tile)" stroke="#292041" strokeWidth={2}/>
    {Array.from({length:14},(_,i)=>{
      const x=32+(i%7)*64, y=i<7?43:203;
      return <rect key={i} x={x+2} y={y+2} width={28} height={28} fill={x<224?mint:gold}
        fillOpacity={.12*Math.max(0,Math.cos(t*2*Math.PI+i*1.3))}/>;
    })}
    <g fill="none" stroke="#ae99f9" strokeOpacity={.32}>
      <circle cx={240} cy={139} r={85} strokeDasharray="2 4" strokeWidth={3}/><circle cx={240} cy={139} r={77} strokeWidth={1.3}/>
      <path d={star} transform="translate(240 139) scale(70)" strokeWidth={.042}/>
      <path d="M240 40V235 M23 139H150 M330 139H457" strokeDasharray="7 5"/>
    </g>
    {[0,1].map(k=><g key={k} transform={k?'translate(480 0) scale(-1 1)':''}>
      <path d="M26 108V62L37 49H108 M26 169V221L39 233H108" stroke={team(k)} strokeWidth={1.8} fill="none"/>
      <path d="M21 84H25V195H21Z" fill={team(k)}/>
      <g fill={team(k)} fillOpacity={.24} transform="translate(61 139) scale(3)"><Mark id={k}/></g>
      {[0,1,2].map(i=><path key={i} d="M0 -6L5 0L0 6" stroke={team(k)} strokeOpacity={.46} strokeWidth={2} fill="none" transform={`translate(${124+i*8} 139)`}/>)}
      {Array.from({length:14},(_,i)=><rect key={i} x={4} y={52+i*13} width={4} height={10} rx={1} fill={(i+Math.floor(t*8))%7<3?team(k):'#443673'}/>)}
      <g transform="translate(36 258)"><rect x={-29} y={-9} width={58} height={18} rx={3} fill="#392f59"/>{[-18,0,18].map(i=><g key={i}><circle cx={i} r={7.2} fill={ink}/><circle cx={i} r={4} stroke="#7863aa" fill="#392f59"/></g>)}</g>
    </g>)}
    {Array.from({length:49},(_,i)=>{
      const h=3+11*Math.abs(Math.sin(i*.37+t*4)*Math.cos(i*1.2+t*6));
      return <rect key={i} x={74+i*6.8} y={265-h} width={4.6} height={h} fill={i<24?mint:gold} fillOpacity={.58}/>;
    })}
  </>;
}
export function Case(){
  return <g>
    <rect x={-36} y={-6} width={74} height={20} rx={5} fill="#110e32" fillOpacity={.64}/>
    {[-27,27].map(x=><rect key={x} x={x-3} y={4} width={7} height={8} rx={2} fill={ink} stroke="#9688c5"/>)}
    <rect x={-35} y={-19} width={70} height={25} rx={2} fill="#262042" stroke={ink} strokeWidth={2}/>
    <rect x={-35} y={-20} width={70} height={16} rx={2} fill="#65559a" stroke="#b7a7da" strokeWidth={1.6}/>
    {[-24,24].map(x=><path key={x} d={`M${x} -20v26`} stroke="#beb2e7" strokeWidth={3}/>)}
    <path d="M-10 0v3h20V0" stroke="#8778ae" strokeWidth={2} fill="none"/>
    <path d="M-7 -16L2 -16L-1 -13H8L-4 -7L-2 -11H-10Z" fill={white}/>
  </g>;
}
function Score({points}:{points:number[]}) {
  return <g textAnchor="middle">
    <path d="M0 0H480V31H0Z" fill={ink}/>
    {[0,1].map(k=><g key={k}>
      <path d="M16 4H205L195 30H26Z" transform={k?'translate(480 0) scale(-1 1)':''} fill={team(k)}/>
      <g transform={`translate(${k?438:42} 17) scale(1.25)`} fill={ink}><Mark id={k}/></g>
      <text x={k?368:112} y={21} fill={ink} fontSize={10.6}>{k?'STATIC COMETS':'HOUSE KITES'}</text>
      <text x={k?299:181} y={25} fontSize={21} fill={ink}>{points[k]}</text>
    </g>)}
    <text x={240} y={15} fontSize={9} fill={white}>FIRST TO</text><text x={240} y={28} fontSize={14} fill={white}>3</text>
  </g>;
}
export function Ball({color}:{color:string}) {
  return <>
        <path d="M0 -4L-37 0L0 4Z" fill={color}/><path d="M0 0H-22" stroke={white} strokeWidth={1.8}/>
        <circle r={6.3} fill={color} stroke={ink} strokeWidth={1.6}/><circle r={3} fill={white}/>
  </>;
}
export function Burst({color,dt,tagged}:{color:string;dt:number;tagged:boolean}) {
  return <g strokeOpacity={1-dt*3}>
        <circle r={(tagged?12:6)+dt*90} fill="none" stroke={color} strokeWidth={4}/>
        {Array.from({length:10},(_,n)=><path key={n} d={`M${9+dt*70} 0h${tagged?12:4}`} transform={`rotate(${n*36})`} stroke={white} strokeWidth={3}/>)}
      </g>;
}
function Shots({t,fire,contact}:{t:number;fire:typeof shots;contact:number}) {
  return <>{fire.map((s,i)=>{
    const tagged=s.until===contact;
    if(t<s.time||t>s.until+.33) return null;
    const x=ballX(s,Math.min(t,s.until)), color=team(s.from), dt=t-s.until;
    return <g key={i} transform={`translate(${x} ${s.y-12}) scale(${s.dir} 1)`}>
      {dt<0 ? <>
        <ellipse cy={13} rx={6} ry={2} fill={ink} fillOpacity={.6}/>
        <Ball color={color}/>
      </> : <Burst color={color} dt={dt} tagged={tagged}/>}
    </g>;
  })}</>;
}
export function Confetti({t}:{t:number}) {
  return <>{Array.from({length:48},(_,i)=>{
    const x=(i*151.7+17*Math.sin(i+t*4)+480)%480, y=((i*93.5+t*(66+i%6*12))%330)-30;
    return i%6===0?<Spark key={i} x={x} y={y} r={4}/>:<path key={i} d="M-1 -3H1V3H-1Z" transform={`translate(${x} ${y}) rotate(${i*32+t*250})`} fill={[mint,gold,pink,white][i%4]}/>;
  })}</>;
}
type ArenaProps = {
  t:number; flavor?:boolean; customFeed?:boolean;
  opening?:{cast:ReturnType<typeof actor>[]; shot:typeof shots[number]};
};
export function Arena({t,flavor=false,customFeed=false,opening}:ArenaProps) {
  const cast=opening?.cast ?? names.map((_,i)=>actor(i,t));
  const fire=opening ? [opening.shot] : shots;
  const contact=opening?.shot.until ?? hit, scorer=opening?.shot.from ?? 0;
  const won=t>=contact;
  return <>
    <Stage t={t}/>
    {fire.map(s=>t>=s.time-.57 && t<s.time ? <path key={s.from} d={`M${s.x} ${s.y}H${s.end}`}
      stroke={team(s.from)} strokeWidth={1.5} strokeDasharray="6 5" strokeDashoffset={-30*t*s.dir}
      strokeOpacity={.68}/> : null)}
    {[...cast.map(a=>({y:a.y,node:<Member key={a.id} a={a} t={t} scorer={scorer} contact={contact} fire={fire}/>})),{y:roadCase.y,node:<g key="case" transform={`translate(${roadCase.x} ${roadCase.y})`}><Case/></g>}].sort((a,b)=>a.y-b.y).map(a=>a.node)}
    {cast.slice(0,2).map(a=>{
      const tagged=won && a.id!==scorer;
      if(!opening && a.id===0 && t>=12.53 && t<13.8) return null;
      return <g key={a.id} transform={`translate(${a.x} ${a.y-(tagged?70:won?61:56)})`}>
        <path d="M-24 0H24V13H4L0 17L-4 13H-24Z" stroke={ink} strokeWidth={1.7} fill={tagged?pink:team(a.id)}/>
        {a.id===0 && <path d="M-24 6L-34 -1V13Z" stroke={ink} strokeWidth={1.5} fill={white}/>}
        <text x={0} y={10} fontSize={9.7} textAnchor="middle" fill={ink}>{tagged?'TAG!':a.id?'ZIP':'LATCH'}</text>
      </g>;
    })}
    <Shots t={t} fire={fire} contact={contact}/>
    {!opening && t>=shots[0].until && t<14.7 && <text x={423} y={189} fill={gold} stroke={ink} strokeWidth={3.5} paintOrder="stroke" fontSize={13}>MISS</text>}
    {won && !opening && <Confetti t={t}/>}
    {won && !customFeed && <g textAnchor="middle">
      <path d="M113 42H367L354 73H100Z" fill={ink} stroke={mint} strokeWidth={1.3}/>
      <text x={235} y={62} fontSize={13} fill={white}><tspan fill={mint}>LATCH</tspan> tagged <tspan fill={gold}>ZIP</tspan> · Popper</text>
      {flavor && <text x={233} y={89} fontSize={11} fill={white}>Quiet on mic. Loud on cue.</text>}
    </g>}
    <Score points={opening ? [2,won?2:1] : [score(t),2]}/>
  </>;
}
