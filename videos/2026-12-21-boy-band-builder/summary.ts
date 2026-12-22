import assert from 'node:assert/strict';
import {actor, ballX, fps, hit, names, roadCase as c, shots, start} from '../../lib/boy-band/timeline';
import {eliminations, firstShot, headline, offset, opening, openingCast, picks, profileAt, profiles, reset} from './plan';

assert.equal(profileAt(0).traits.length,0);
for(const p of picks) console.log(p.time, profileAt(p.time));
assert.deepEqual(profiles[0],{role:'Producer',traits:['Quiet','Wise'],habit:'Labels every cable'});
const contacts=[];
let separation=Infinity, clearance=Infinity;
for(let f=opening*fps;f<=(offset+hit)*fps;f++){
  const t=f/fps, first=t<reset, local=first?t:t-offset;
  const cast=first?openingCast(t):names.map((_,i)=>actor(i,local));
  for(const a of cast) {
    assert(a.x>30 && a.x<450 && a.y>74 && a.y<235);
    clearance=Math.min(clearance,Math.hypot(Math.max(0,Math.abs(a.x-c.x)-c.halfWidth),Math.max(0,Math.abs(a.y-c.y)-c.halfDepth)));
    for(const b of cast.slice(a.id+1)) separation=Math.min(separation,Math.hypot(b.x-a.x,b.y-a.y));
    for(const s of first?[firstShot]:shots) {
      if(local<s.time || local>s.until || a.id===s.from) continue;
      if(Math.hypot(ballX(s,local)-a.x,s.y-a.y)<=12) contacts.push({time:t,shooter:s.from,target:a.id});
    }
  }
}
console.log({separation,clearance,reset,offset});
assert(clearance>=10 && separation>24 && reset-offset===start);
assert.deepEqual(contacts,eliminations);
for(const e of contacts) console.log(e.time,names[e.shooter],'tagged',names[e.target],headline(e));
