import {actor, names, shots, start, hit, type Actor} from '../../lib/boy-band/timeline';

export const duration=62, versus=20, opening=26, reset=34, mvp=53, encore=58;
export const offset=reset-start;
export const options=[
  ['Main vocal','Dance lead','Producer','Rapper','Leader','Frontman'],
  ['Sporty','Quiet','Wise','Prankster','Foodie','Perfectionist'],
  ['Packs soup for everyone','Knits during breaks','Labels every cable','Reviews tour snacks'],
] as const;
export const tabs=['Stage role','Personality','Offstage'];
export const pages=[0,5,14];
export const focus=[
  [[0,1],[1.7,2]], [[5,0],[6.6,1],[9,3],[10.9,2]], [[14,0],[15.3,1],[16.6,2]],
];
// A menu selection is a profile change only. No trait is consulted by an actor or a shot.
export const picks=[
  {time:3,tab:0,index:2},{time:8,tab:1,index:1},{time:12,tab:1,index:2},{time:18,tab:2,index:2},
];
export const ready=19.5;
export function profileAt(t:number) {
  const fields=(tab:number)=>picks.filter(p=>p.tab===tab && p.time<=t).map(p=>options[p.tab][p.index]);
  return {role:fields(0)[0], traits:fields(1), habit:fields(2)[0]};
}
export const profiles=[profileAt(ready),{role:'Dance lead',traits:['Sporty','Prankster'],habit:'Freezes during toasts'}];

export const firstShot={from:1,time:28.25,until:29,x:323,end:147,y:202,dir:-1};
export const eliminations=[
  {time:firstShot.until,shooter:firstShot.from,target:0},
  {time:offset+hit,shooter:shots[1].from,target:1},
];
export type Tag = typeof eliminations[number];
export function headline({shooter,target}:Tag) {
  const a=profiles[shooter], b=profiles[target];
  if(a.traits.includes('Prankster') && b.traits.includes('Wise')) return 'Even the wise one fell for that fake-out.';
  if(a.traits.includes('Quiet') && b.traits.includes('Prankster')) return `The quiet ${a.role.toLowerCase()} put the prankster on mute.`;
  return names[shooter]+' got the last laugh.';
}
export const music={
  duration,start:opening,podium:mvp,endCard:encore,hit:eliminations[1].time,tie:firstShot.until,
  shots:[firstShot,...shots.map(s=>({time:s.time+offset}))],miss:shots[0].until+offset,
  clicks:[...picks.map(p=>p.time),ready,versus,reset],
};
// Zip feints upstage before settling in the same lane as Latch.
export function openingCast(t:number):Actor[] {
  return names.map((_,id)=>{
    const u=Math.max(0,Math.min(1,(t-opening)/2)), f=(1-Math.cos(u*Math.PI))/2;
    const step=Math.sin(f*Math.PI), facing=id===1?Math.PI:0;
    if(id>=4) return {...actor(id,5),x:id===4?49:431,y:218,aim:id===4?0:Math.PI};
    if(id>=2) return actor(id,5+Math.min(2,Math.max(0,t-opening)));
    return {id,x:id?387-41*f:92+43*f,y:202-(id?39:9)*step,aim:facing,
      run:Math.sin(u*Math.PI),move:Math.atan2(-(id?39:9)*Math.PI*Math.cos(f*Math.PI),id?-41:43),
      gait:(id?92:47)*f*Math.PI/19};
  });
}
