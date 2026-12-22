import {hit, shots, type Actor} from './timeline';

export const ink='#16112f', white='#fff6df', mint='#4af9d5', gold='#ffbf39', pink='#ff458c';
export const team=(id:number)=>id%2 ? gold : mint;
const skins=['#ffc295','#d98459','#945348','#ffcb91','#f9ab75','#ae654f'];
const hair=['#22204a','#ec3856','#3d213c','#592239','#aa83ed','#ffd462'];
export function Mark({id}: {id:number}) {
  return id%2 ? <path d="M-6 -5 L0 -1 L6 -5 V1 L0 5 L-6 1Z"/> : <path fillRule="evenodd" d="M6 0A6 6 0 1 1 -6 0A6 6 0 1 1 6 0 M3 0A3 3 0 1 0 -3 0A3 3 0 1 0 3 0"/>;
}
export function Spark({x,y,r,fill=white}:{x:number;y:number;r:number;fill?:string}) {
  return <path transform={`translate(${x} ${y}) scale(${r})`} d="M0 -1 Q.12 -.12 1 0 Q.12 .12 0 1 Q-.12 .12 -1 0 Q-.12 -.12 0 -1" fill={fill} stroke="none"/>;
}
// The portrait and match share a head. Turn the face under the crown, not the entire sprite.
export function Head({id,side=0,away=false,blink=false,ouch=false}:{id:number;side?:number;away?:boolean;blink?:boolean;ouch?:boolean}) {
  const skin=skins[id], zip=id===1, latch=id===0, h=hair[id];
  return <g transform={`scale(${side<0?-1:1} 1)`} stroke={ink} strokeWidth={1.05} strokeLinejoin="round" strokeLinecap="round">
    <path d="M-9 3 Q-14 -9 -1 -10 Q12 -11 10 2 L6 7 L-6 7Z" fill={h}/>
    <g transform={`translate(${Math.abs(side)*3} ${away?-2:0}) scale(${1-Math.abs(side)*.18} 1)`}>
      <path d="M-8 -1 Q-8 -9 1 -8 Q9 -8 9 1 L8.6 5 Q8 8 2 9.2 Q-4 9 -6.7 5 Q-10 6 -10 2 Q-10 0 -8 1Z" fill={skin}/>
      {!away && <g transform={`translate(${1.85*Math.abs(side)} 0)`}>
        {[-1,1].map(k=><g key={k} transform={`translate(${k*3.55+.7} 3.1)`}>
          <path d="M-1.1 2.4h1.8" stroke="#da594c" strokeWidth={1.25} strokeOpacity={.65}/>
          {ouch ? <path d="M-1 -1L1 1 M-1 1L1 -1"/> : blink ? <path d="M-1.4 .25Q0 -1.4 1.4 .25" fill="none"/> : <>
            <ellipse rx={1.12} ry={1.74} fill={ink} stroke="none"/><circle cx={.29} cy={-.92} r={.45} fill={white} stroke="none"/>
            <path d={zip?'M-1.4 -2.6L1 -1.8':'M-1.4 -2.1L.9 -2.4'} transform={`scale(${-k} 1)`}/>
          </>}
        </g>)}
        <path d={ouch?'M-.5 6 Q1 4.8 2.6 6':zip?'M-1 5.6 L3.2 5 Q1.5 8.6 -1 5.6Z':'M0 6 Q1.2 6.6 2.2 5.8'} strokeWidth={.65} fill={zip?white:'none'}/>
      </g>}
    </g>
    <path d={zip?'M-9 6 L-13 2 L-10 1 L-14 -6 L-8 -5 L-10 -12 L-4 -10 L0 -15 L1 -11 L9 -13 L7 -9 L14 -8 L11 -5 L12 -2 L6 -2 L8 0 L1 -1 L-5 2 L-4 -2 L-8 4Z':
      id===2?'M-9 4 Q-15 0 -11 -4 Q-13 -9 -7 -9 Q-5 -14 0 -11 Q4 -15 8 -10 Q14 -10 11 -4 Q14 0 8 0 Q5 3 2 -1 Q-1 2 -5 0Z':
      id===5?'M-8 4 Q-14 -5 -9 -10 Q-8 -6 0 -11 Q10 -15 11 -6 Q10 -1 4 0 L6 -3 Q1 -1 -4 -2Z':
      'M-9 5 Q-13 -1 -10 -7 L-12 -7 Q-10 -10 -6 -10 Q-4 -13 2 -11 Q9 -11 11 -4 L10 0 L6 -2 L7 0 L2 -3 Q0 0 -5 2 L-4 -1Z'} fill={h}/>
    {away && <path d="M-10 -3 Q-12 7 -5 8 L-2 7 L0 9 L3 7 Q11 8 10 -3" stroke="none" fill={h}/>}
    {zip ? <path d="M-8 -7 L2 -10 L-1 -6 L9 -7 L-4 -.4 L-1 -4 L-7 -3Z" fill={gold} stroke="none"/> : <path d="M-8 -5 Q-3 -11 5 -8 L1 -7 L3 -6 Q0 -7 -5 -4 L-4 -6Z" fill={latch?'#565493':white} fillOpacity={.65} stroke="none"/>}
    {id===3 && <><path d="M-10 -3 Q-9 -14 3 -12 Q11 -10 10 -4Z" fill={gold}/><path d="M-3 -3L10 -5L15 -1L5 -1Z" fill={pink}/></>}
    {latch && <>
      <path d="M-10 0Q-10 -11 0 -11 Q10 -11 10 0" stroke={ink} strokeWidth={3.6} fill="none"/>
      <path d="M-10 0Q-10 -11 0 -11 Q10 -11 10 0" stroke={mint} strokeWidth={1.8} fill="none"/>
      {[-1,1].filter(k=>k<0 || Math.abs(side)<.6).map(k=><g key={k} transform={`translate(${k*10+Math.abs(side)*3} .7)`}>
        <rect x={-2.75} y={-4.5} width={5.5} height={9} rx={1.7} fill={mint}/><rect x={-1.45} y={-2.5} width={2.9} height={5} rx={1} fill="#21637b" strokeWidth={.55}/>
        <path d="M-.25 -1.4v2.6" stroke={white} strokeWidth={.65}/>
      </g>)}
    </>}
    {zip && <path d="M-8 4L-5 4L-7 6H-5L-9 10L-8 7H-10Z" fill={gold} strokeWidth={.65}/>}
  </g>;
}

export function Popper(){
  return <g stroke={ink} strokeWidth={1.15} strokeLinejoin="round">
    <path d="M-3 0L2 0L0 6H-4Z" fill={pink}/><rect x={-5} y={-3.2} width={15} height={6.4} rx={2.6} fill={white}/>
    <path d="M-2 -1H4 M-2 1H2" stroke="#604083"/><rect x={6} y={-4.2} width={4.5} height={8.4} rx={1} fill={pink}/>
    <circle cx={-4.5} r={2.1} fill={gold}/>
  </g>;
}
export function Member({a,t,scorer=0,contact=hit,fire=shots}:{a:Actor;t:number;scorer?:number;contact?:number;fire?:typeof shots}) {
  const {id,run,gait,move}=a, main=id<2;
  const aim=!main && t>=contact ? (id%2?Math.PI*.75:Math.PI*.25) : a.aim;
  const hurt=main && id!==scorer && t>=contact, cheer=id===scorer && t>contact+.24;
  const jump=hurt ? Math.sin(Math.min(1,(t-contact)*2.5)*Math.PI)*12 : cheer ? Math.max(0,Math.sin((t-contact-.24)*10))*6 : 0;
  const bob=run*Math.abs(Math.cos(gait))*2+.7*Math.sin(t*4*Math.PI+id);
  const dt=t-(fire.find(s=>s.from===id)?.time??-1), recoil=dt<0 ? 0 : Math.max(0,1-dt*5);
  return <g transform={`translate(${a.x} ${a.y})`} strokeLinejoin="round" strokeLinecap="round">
    <GroundMark id={id}/>
    <MemberSprite {...{id,run,gait,move,aim,hurt,cheer,jump,bob,recoil}} blink={cheer || (t+id*.41)%3<.09}/>
  </g>;
}

export function GroundMark({id}:{id:number}) {
  const accent=team(id), main=id<2;
  return <>
    <ellipse cy={1} rx={15} ry={6} fill="#100b29" fillOpacity={.65}/>
    <g stroke={accent} fill="none" strokeWidth={main?2.1:1.6}>{id%2 ? <path d="M-15 1L0 8L15 1 M-15 -1L0 -8L15 -1"/> : <ellipse rx={16} ry={7}/>}</g>
  </>;
}

export function Kit({id}:{id:number}) {
  const accent=team(id), main=id<2;
  return <>
    {main ? <Popper/> : id<4 ? <path d="M-3 0L6 -7Q12 0 6 7Z M1 0H7" fill={accent} stroke={ink} strokeWidth={1.3}/> : <><rect x={-4} y={-2} width={16} height={4} rx={2} fill={white} stroke={ink}/><rect x={1} y={-3} width={11} height={6} rx={2} fill={accent} stroke={ink}/></>}
  </>;
}

type Pose = {
  id:number; aim:number; move?:number; run?:number; gait?:number; bob?:number;
  hurt?:boolean; cheer?:boolean; jump?:number; recoil?:number; blink?:boolean;
};
// Feet at (0,0). The caller owns the ground marker and any timing or motion.
export function MemberSprite({id,aim,move=aim,run=0,gait=0,bob=0,hurt=false,cheer=false,jump=0,recoil=0,blink=false}:Pose) {
  const accent=team(id), main=id<2;
  const dir=Math.round(aim*4/Math.PI)*Math.PI/4, f=Math.cos(dir), g=Math.sin(dir);
  const prop=<g transform={`translate(${f*(14-4*recoil)} ${-12+g*9}) rotate(${dir*180/Math.PI})`}>
    <Kit id={id}/>
  </g>;
  return <g strokeLinejoin="round" strokeLinecap="round">
    <g transform={`translate(${hurt?-7:0} ${-jump}) scale(${main?1:.86}) rotate(${hurt?-19:0})`}>
      {[-1,1].map(k=>{
        const stride=Math.sin(gait)*run*k, footX=4*k+Math.cos(move)*stride*5, footY=Math.sin(move)*stride*4-Math.max(0,k*Math.cos(gait))*run*3;
        return <g key={k}><path d={`M${k*3} ${-10-bob}L${footX} ${footY}`} stroke={ink} strokeWidth={6}/>
          <path d={`M${footX-1.5} ${footY}h3.5`} stroke={white} strokeWidth={3.6}/></g>;
      })}
      <g transform={`translate(0 ${-bob})`}>
        {g<-.4 && prop}
        <path d="M-8 -17 Q0 -21 8 -17L6 -7 Q0 -5 -6 -7Z" fill={accent} stroke={ink} strokeWidth={1.7}/>
        <path d={id===1?'M-6 -8L6 -16L6 -11L-3 -7Z':'M-2 -17H2V-7H-2Z'} fill={ink}/>
        {[-1,1].map(k=><g key={k} transform={`translate(${k*6} -15) rotate(${(cheer||hurt)?k*145:k*-15-f*51+Math.sin(gait)*run*17})`}>
          <path d="M0 0V7" stroke={ink} strokeWidth={7}/><path d="M0 0V4" stroke={id===4?'#bca8ff':accent} strokeWidth={4.5}/><circle cy={7} r={2.1} fill={skins[id]}/>
        </g>)}
        <ellipse cy={-17} rx={5.5} ry={2.5} fill={white}/>
        <g transform={`translate(${f*2} ${-23+g*1.6}) rotate(${hurt?-15:run*Math.sin(gait)*4})`}><Head id={id} side={f} away={g<-.38} blink={blink} ouch={hurt}/></g>
        {g>=-.4 && !hurt && !cheer && prop}
      </g>
    </g>
  </g>;
}
