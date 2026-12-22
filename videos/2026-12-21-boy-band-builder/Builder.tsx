import {interpolate, ease} from '../../lib/anim';
import {Badge} from '../../lib/boy-band/Badge';
import {Backdrop, Bust} from '../../lib/boy-band/StageArt';
import {gold, ink, Mark, mint, pink, Popper, Spark, team, white} from '../../lib/boy-band/Cast';
import {names} from '../../lib/boy-band/timeline';
import {focus, options, pages, picks, profileAt, profiles, ready, tabs} from './plan';

// Character notes, not hints about buffs or passives.
const lines=[
  ['Owns the high note.','Leads the dance break.','Stays up mixing the demo.','Writes the verses.','Talks the band through it.','First to grab the mic.'],
  ['Warms up before warm-ups.','Lets the music do the talking.','Everyone asks for advice.','Never leave your mic unattended.','Knows every late-night diner.','One more take. Again.'],
];
function Card({id,t,building=false}:{id:number;t:number;building?:boolean}) {
  const {role,traits,habit}=building?profileAt(t):profiles[id], color=team(id);
  return <g textAnchor="middle">
    <path d="M-87 0H87V188L77 198H-87Z" fill={ink} stroke={white} strokeWidth={2}/>
    <path d="M-84 3H84V95L-84 104Z" fill={color}/>
    <path d="M-84 3H84V95L-84 104Z" fill="url(#dots)"/>
    <path d="M-84 90L-27 3H32L-28 101H-84Z" fill={white} fillOpacity={.25}/>
    <g transform="translate(-68 18) scale(1.4)" fill={ink}><Mark id={id}/></g>
    <Spark x={63} y={25+Math.sin(t*6)*3} r={9}/><Spark x={-56} y={62} r={5}/>
    <g transform="translate(0 52) scale(3.2)"><Bust id={id} t={t}/></g>
    <path d="M-85 100L85 92V142H-85Z" fill={ink}/>
    <g transform="translate(0 115) skewX(-10)"><text fill={white} fontSize={23}>{names[id].toUpperCase()}</text></g>
    <text y={131} fontSize={11.5} fill={color} letterSpacing={1.2}>{role?.toUpperCase()??'CHOOSE A ROLE'}</text>
    {[0,1].map(i=>{
      const trait=traits[i];
      return <g key={i} transform={`translate(${i?41:-41} 149)`}>
        <rect x={-39} y={-10} width={78} height={20} rx={3} fill={trait?color:'#332a54'}/>
        {trait && <g color={ink} transform="translate(-29 0) scale(.81)"><Badge trait={trait}/></g>}
        <text x={trait?8:0} y={3.6} fontSize={10} fill={trait?ink:'#9e92bd'}>{trait??'+ Trait'}</text>
      </g>;
    })}
    <text y={181} fontSize={10.6} fill={habit?white:'#9e92bd'}>{habit??'+ Offstage habit'}</text>
  </g>;
}
export function Builder({t}:{t:number}) {
  const tab=t<pages[1]?0:t<pages[2]?1:2, list=options[tab];
  const chosen=picks.filter(p=>p.tab===tab && p.time<=t).map(p=>p.index);
  const hover=focus[tab].filter(([at])=>at<=t).at(-1)![1];
  const complete=chosen.length===(tab===1?2:1);
  const confirm=t>=ready;
  const lastClick=[...picks.map(p=>p.time),ready].filter(at=>at<=t).at(-1)??-1;
  const pulse=interpolate(t-lastClick,[0,.11,.36],[.84,1.25,1]);
  const x=(n:number)=>tab===2?211:211+n%2*126;
  const y=(n:number)=>tab===2?75+n*31:78+Math.floor(n/2)*38;
  // Start moving a little before each rollover, landing on the highlighted option.
  const motion=focus[tab].map(([at,n])=>[at,x(n)+(tab===2?202:96),y(n)+(tab===2?16:23)]);
  motion.push([(pages[tab+1]??ready)-.45,400,232]);
  const cursor=(axis:number)=>motion.reduce((pos,[at,px,py])=>
    interpolate(t,[at-.36,at],[pos,axis===1?px:py],ease.inOutCubic),motion[0][axis]);
  return <>
    <Backdrop t={t}/>
    <path d="M0 0H480V31H0Z" fill={ink}/>
    <text x={18} y={21} fontSize={13.6} fill={white}>CREATE A MEMBER</text>
    {tabs.map((label,i)=><g key={label} transform={`translate(${202+i*87} 6)`}>
      <path d="M0 0H87L80 19H-7Z" fill={tab===i?mint:i<tab?'#327275':'#352c57'}/>
      <text x={40} y={13} fill={tab===i?ink:white} fontSize={9.2} textAnchor="middle">{label}</text>
    </g>)}
    <g transform="translate(106 48)"><Card id={0} t={t} building/></g>
    <rect x={201} y={41} width={267} height={213} rx={6} fill={ink} stroke="#594884" strokeWidth={1.5}/>
    <text x={212} y={63} fontSize={14.2} fill={white}>{['Pick your stage role','Pick two traits','Pick an offstage habit'][tab]}</text>
    <text x={455} y={62} textAnchor="end" fontSize={11} fill={mint}>{chosen.length} / {tab===1?2:1}</text>
    {list.map((label,i)=>{
      const active=hover===i, picked=chosen.includes(i), width=tab===2?246:120, h=tab===2?25:31;
      const fg=picked?ink:active?gold:white;
      return <g key={label} transform={`translate(${x(i)} ${y(i)})`}>
        <rect width={width} height={h} rx={3} fill={picked?mint:active?'#4b334e':'#31284d'} stroke={picked?mint:active?gold:'#594884'} strokeWidth={active?2:1}/>
        {tab===1 && <g transform="translate(14 15.5) scale(.88)" color={fg}><Badge trait={label}/></g>}
        <text x={tab===1?27:9} y={h/2+4} fontSize={label.length>11?10.1:11.2} fill={fg}>{label}</text>
        {picked && <path d="M-4 0L-1 3L5 -4" transform={`translate(${width-11} ${h/2}) scale(${active?pulse:1})`} stroke={ink} fill="none" strokeWidth={2.4}/>}
      </g>;
    })}
    {tab<2 && <text x={212} y={204} fontSize={10.8} fill={gold}>{lines[tab][hover]}</text>}
    <g transform="translate(211 215)">
      <path d="M0 0H246L239 28H-7Z" fill={complete?confirm?mint:pink:'#40365d'}/>
      <text x={120} y={19} fill={complete?ink:'#b7acd6'} fontSize={12} textAnchor="middle" letterSpacing={1}>{confirm?'LOCKED IN':tab===2?'LOCK IN':'NEXT  >'}</text>
    </g>
    {!confirm && <g transform={`translate(${cursor(1)} ${cursor(2)}) scale(${pulse})`}>
      <path d="M0 0L16 10L9 11L13 19L9 21L5 13L0 18Z" fill={white} stroke={ink} strokeWidth={1.6}/>
    </g>}
  </>;
}
export function Matchup({t}:{t:number}) {
  return <><Backdrop t={t}/>
    <text x={240} y={24} fill={white} fontSize={15} letterSpacing={1.3} textAnchor="middle">BOY BAND BRAWL</text>
    {[0,1].map(i=><g key={i} transform={`translate(${i?350:130} 34)`}><Card id={i} t={t}/></g>)}
    <g transform={`translate(240 131) rotate(-8) scale(${interpolate(t,[20,20.3],[.35,1],ease.outCubic)})`}>
      <path d="M-22 -14H25L18 14H-28Z" fill={pink} stroke={ink} strokeWidth={2}/><text textAnchor="middle" y={7} fontSize={18} fill={white}>VS</text>
    </g>
    <g transform="translate(145 251) rotate(-9) scale(1.3)"><Popper/></g>
    <text x={257} y={255} textAnchor="middle" fontSize={12.5} fill={white}>BOTH USE FOAM POPPERS</text>
  </>;
}
