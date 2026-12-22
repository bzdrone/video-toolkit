import type {ReactNode} from 'react';
import {defineStill, type PageProps, type Still} from '../../lib/still';
import {Ball, Burst, Case} from '../../lib/boy-band/Arena';
import {Badge} from '../../lib/boy-band/Badge';
import {GroundMark, Head, Kit, Mark, MemberSprite, team, white} from '../../lib/boy-band/Cast';
import {names} from '../../lib/boy-band/timeline';

export type Grid = {
  columns:number; rows:number; cell:number;
  draw:(frame:number)=>ReactNode;
  labels:string[];
};
const turns=['E','SE','S','SW','W','NW','N','NE'];
const traits=['Sporty','Quiet','Wise','Prankster','Foodie','Perfectionist'];
const heading=(n:number)=>n%8*Math.PI/4;
const reaction=['cheer','cheer-up','cheer-peak','tagged','tagged-up','tagged-peak'];

// All figure cells are centred on the same foot anchor, including airborne poses.
// Two sets of eight views per row keep the larger sheets under 8192 px.
export const grids:Record<string,Grid>={
  sheet:{columns:8,rows:6,cell:88,labels:names,draw:n=>
    <MemberSprite id={Math.floor(n/8)} aim={heading(n)}/>},
  walk:{columns:16,rows:24,cell:88,labels:names,draw:n=>{
    const gait=Math.floor(n/8)%8*Math.PI/4;
    return <MemberSprite id={Math.floor(n/64)} aim={heading(n)} run={1} gait={gait} bob={Math.abs(Math.cos(gait))*2}/>;
  }},
  fire:{columns:8,rows:4,cell:88,labels:['Latch kick','Latch return','Zip kick','Zip return'],draw:n=>
    <MemberSprite id={Math.floor(n/16)} aim={heading(n)} recoil={n%16<8?1:.5}/>},
  react:{columns:16,rows:18,cell:116,labels:reaction,draw:n=>{
    const pose=Math.floor(n/8)%6, hurt=pose>=3;
    return <MemberSprite id={Math.floor(n/48)} aim={heading(n)} hurt={hurt} cheer={!hurt}
      blink={!hurt} jump={(hurt?6:3)*(pose%3)}/>;
  }},
  portraits:{columns:6,rows:3,cell:36,labels:['open','blink','tagged'],draw:n=>
    <Head id={n%6} blink={n>=6 && n<12} ouch={n>=12}/>},
  badges:{columns:6,rows:1,cell:24,labels:traits,draw:n=>
    <g color={white}><Badge trait={traits[n]}/></g>},
  props:{columns:6,rows:2,cell:88,labels:['ring','chevron','small ring','small chevron','kite','comet',
    'popper','mint fan','amber fan','mint baton','amber baton','road case'],draw:n=>{
    if(n<4) return <GroundMark id={n}/>;
    if(n<6) return <g fill={team(n)}><Mark id={n}/></g>;
    if(n<11) return <Kit id={n===6?0:n-5}/>;
    return <Case/>;
  }},
  balls:{columns:2,rows:1,cell:80,labels:['mint','amber'],draw:n=><Ball color={team(n)}/>},
  bursts:{columns:6,rows:4,cell:96,labels:['mint hit','amber hit','mint miss','amber miss'],draw:n=>
    <Burst color={team(Math.floor(n/6))} dt={n%6/18} tagged={n<12}/>},
};
export const scales:Record<string,number>={stage:1,double:2};
export const gridSize=(grid:Grid,scale:number)=>({width:grid.columns*grid.cell*scale,height:grid.rows*grid.cell*scale});
export function cellArt(grid:Grid,n:number) {
  return <g strokeLinecap="round" strokeLinejoin="round">{grid.draw(n)}</g>;
}
function page(grid:Grid,preview:boolean) {
  const {width:w,height:h}=gridSize(grid,1);
  return function Page({width,height}:PageProps) {
    return <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${w} ${h}`}>
      {preview && <rect width={w} height={h} fill="#50457f"/>}
      {Array.from({length:grid.columns*grid.rows},(_,n)=>{
        const half=grid.cell/2;
        const x=n%grid.columns*grid.cell+half, y=Math.floor(n/grid.columns)*grid.cell+half;
        return <g key={n} transform={`translate(${x} ${y})`}>
          {preview && <g stroke="#978bc5" strokeWidth={.6} fill="none">
            <rect x={-half} y={-half} width={grid.cell} height={grid.cell}/>
            <path d="M-4 0H4M0 -4V4"/>
          </g>}
          {cellArt(grid,n)}
        </g>;
      })}
    </svg>;
  };
}
const pages:Still['pages']={};
for(const [name,grid] of Object.entries(grids)){
  pages[name]=page(grid,false);
  pages[name==='sheet'?'preview':name+'-preview']=page(grid,true);
}
const formats=Object.fromEntries(Object.entries(scales).map(([k,s])=>[k,gridSize(grids.sheet,s)]));
export default defineStill({
  title:'Afterparty sprites',formats,pages,
  summary:'Six foot-anchored performers in eight views, walk cycles, recoil, reactions, portraits, trait icons, props and foam effects.',
  pageSize:(name,format)=>gridSize(grids[name==='preview'?'sheet':name.replace('-preview','')],scales[format]),
});
