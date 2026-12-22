import assert from 'node:assert/strict';
import {actor, names, start, hit, shots, ballX, score, roadCase as c, podium, endCard, fps} from '../../lib/boy-band/timeline';

let closest=Infinity, prop=Infinity;
const nearest=shots.map(()=>Infinity);
for(let frame=start*fps;frame<=hit*fps;frame++){
  const t=frame/fps, cast=names.map((_,id)=>actor(id,t));
  for (const a of cast) {
    assert(a.x>=30 && a.x<=450 && a.y>=74 && a.y<=232);
    prop=Math.min(prop,Math.hypot(Math.max(0,Math.abs(a.x-c.x)-c.halfWidth),Math.max(0,Math.abs(a.y-c.y)-c.halfDepth)));
    for (const b of cast.slice(a.id+1)) closest=Math.min(closest,Math.hypot(b.x-a.x,b.y-a.y));
    shots.forEach((s,i)=>{
      if(t<s.time || t>s.until || a.id===s.from) return;
      const d=Math.hypot(ballX(s,t)-a.x,s.y-a.y);
      nearest[i]=Math.min(nearest[i],d);
      if(d<=12) assert(t===hit && a.id===1);
    });
  }
}
console.log({closest,prop,nearest});
assert(closest>24 && prop>=10 && nearest[0]>12 && nearest[1]===12);
assert(score(hit-1/fps)===2 && score(hit)===3);
console.table({select:0, arena:start, miss:shots[0].time, reply:shots[1].time, tag:hit, MVP:podium, rematch:endCard});
