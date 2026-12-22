import {ease,interpolate} from '../../lib/anim';
import {Head, ink, mint, Popper, team, white} from '../../lib/boy-band/Cast';
import {names} from '../../lib/boy-band/timeline';
import {headline, profiles, type Tag} from './plan';

// Keep the order fixed when the point goes the other way: shooter, verb, target.
export function Feed({tag,t}:{tag:Tag;t:number}) {
  const age=t-tag.time, c=team(tag.shooter);
  return <g transform={`translate(240 ${interpolate(age,[0,.2],[24,41],ease.outCubic)})`} textAnchor="middle">
    <path d="M-194 0H194L187 76H-201Z" stroke={c} strokeWidth={1.7} fill={ink}/>
    <path d="M-58 -5H58L51 9H-65Z" fill={c}/>
    <text y={5} fontSize={8.5} letterSpacing={1.5} fill={ink}>KILL FEED</text>
    {[tag.shooter,tag.target].map((id,i)=>{
      const p=profiles[id], side=i?1:-1;
      return <g key={id} transform={`translate(${side*94} 0)`}>
        <g transform={`translate(${side*71} 28) scale(1.46)`}>
          <Head id={id} side={-side*.25} ouch={i===1}/>
        </g>
        <text y={21} fill={team(id)} fontSize={14}>{names[id].toUpperCase()}</text>
        <text y={34} fill={white} fontSize={10.8}>{p.role.toUpperCase()}</text>
        <text y={48} fill={team(id)} fontSize={10.3}>{p.traits.join(' + ')}</text>
      </g>;
    })}
    <g transform="translate(-3 19) scale(1.23)"><Popper/></g>
    <path d="M-33 29H22V26L34 36L22 46V43H-33Z" fill={white}/>
    <text x={-5} y={39} fill={ink} fontSize={9}>TAGGED</text>
    <path d="M-182 54H177" stroke="#584878" strokeWidth={1}/>
    <text y={69} fontSize={11.2} fill={white}>{headline(tag)}</text>
    {age>3.7 && <g transform="translate(0 208)">
      <path d="M-92 -8H92L87 9H-97Z" fill={mint}/>
      <text y={4} fill={ink} fontSize={10.5}>{tag.shooter===1?'2–2   /   MATCH POINT':'3–2   /   HOUSE KITES WIN'}</text>
    </g>}
  </g>;
}
