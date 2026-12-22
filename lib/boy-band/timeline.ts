// Arena coordinates are feet, not the centres of the portraits. Time in seconds.
export const fps = 30, duration = 30, start = 5, podium = 20.5, endCard = 26;
export const names = ['Latch', 'Zip', 'Kettle', 'Fizz', 'Purl', 'Noon'];
type Key = [time: number, x: number, y: number];
const tracks: Key[][] = [
  [[5,110,154],[6,110,154],[7.5,171,185],[9,240,177],[10.5,323,163],[11.5,355,181],
    [12.5,355,181],[13.1,348,224],[14,309,223],[15,278,196],[16,321,181],[17,352,202],[18,352,202]],
  [[5,370,154],[6,370,154],[7.5,307,111],[9,240,113],[10.5,157,119],[11.5,122,181],
    [13,122,181],[14,145,159],[15,179,179],[16,145,210],[17.3,200,202],[18,200,202]],
  [[5,65,91],[7.3,119,85],[9.4,85,116],[11,58,95],[13,101,102],[16,130,82],[18,86,111]],
  [[5,415,91],[7,356,80],[9,401,113],[11,428,87],[13,374,87],[16,390,120],[18,421,90]],
  [[5,71,228],[7,122,214],[10,63,209],[12,60,156],[14,63,197],[16,78,225],[18,109,198]],
  [[5,409,228],[7,362,217],[9,401,192],[11,419,220],[13,426,144],[16,395,163],[18,416,215]],
];
export const roadCase = {x:240, y:137, halfWidth:35, halfDepth:9};
export const shots = [
  {from:1, time:12.5, until:13.8, x:145, end:460, y:181, dir:1},
  {from:0, time:17.5, until:18, x:329, end:212, y:202, dir:-1},
];
export const hit = shots[1].until;
export const ballX = (s:typeof shots[number], t:number) => s.x+(s.end-s.x)*(t-s.time)/(s.until-s.time);
export const score = (t:number) => t >= hit ? 3 : 2;
export function actor(id:number, t:number) {
  const keys = tracks[id];
  let distance = 0;
  for (let i=1;i<keys.length;i++) {
    const [a,x,y] = keys[i-1], [b,X,Y] = keys[i];
    const dx=X-x, dy=Y-y, d=Math.hypot(dx,dy);
    if (t<=b || i===keys.length-1) {
      // Short ease at each corner, constant speed between them.
      const u=Math.max(0,Math.min(1,(t-a)/(b-a))), k=.14;
      const f=(u<k ? u*u/(2*k) : u>1-k ? 1-k-(1-u)**2/(2*k) : u-k/2)/(1-k);
      const run=d===0 ? 0 : Math.min(1, u/k, (1-u)/k);
      const aim = id===0 && t>=11.5 ? Math.PI : id===1 && t>=11.5 ? 0 :
        !d ? (id ? Math.PI*.75 : Math.PI*.25) : Math.atan2(dy,dx);
      return {x:x+dx*f, y:y+dy*f, id, aim, run, gait:(distance+d*f)*Math.PI/19, move:Math.atan2(dy,dx)};
    }
    distance+=d;
  }
  throw Error('Missing waypoint');
}
export type Actor = ReturnType<typeof actor>;
