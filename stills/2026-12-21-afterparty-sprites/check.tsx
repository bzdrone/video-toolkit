// Run after the still CLI. Inspect decoded PNGs, not just the SVG; independently
// draw each pose on a roomy 3x canvas to test reach and registration at the pivot.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {rasterizeSvg} from '../../lib/render/rasterize';
import {names} from '../../lib/boy-band/timeline';
import {cellArt,gridSize,grids,scales} from './still';

const dir='renders/2026-12-21-afterparty-sprites';
const pages=[];
function bounds(px:Uint8Array,stride:number,x0:number,y0:number,size:number,scale:number){
  let left=size,right=-1,top=size,bottom=-1,radius=0;
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    if(!px[((y0+y)*stride+x0+x)*4+3]) continue;
    left=Math.min(x,left);right=Math.max(x,right);
    top=Math.min(y,top);bottom=Math.max(y,bottom);
    radius=Math.max(radius,Math.hypot(x+.5-size/2,y+.5-size/2));
  }
  assert(right>=0,'Empty cell');
  assert(left>0 && top>0 && right<size-1 && bottom<size-1,'Nontransparent cell edge');
  return {reach:radius/scale,box:[left,top,right+1,bottom+1].map(v=>(v-size/2)/scale)};
}
for(const [name,g] of Object.entries(grids)){
  const count=g.columns*g.rows;
  const reference=Array.from({length:count},(_,n)=>{
    const half=g.cell*3, size=2*half;
    const image=rasterizeSvg(renderToStaticMarkup(<svg xmlns="http://www.w3.org/2000/svg" width={size} height={size}>
      <g transform={`translate(${half} ${half}) scale(3)`}>{cellArt(g,n)}</g>
    </svg>));
    return bounds(image.pixels,size,0,0,size,3);
  });
  const reach=Math.max(...reference.map(r=>r.reach));
  console.log(name,count,'cells; max radius',reach.toFixed(2),'of',g.cell/2);
  assert(reach<g.cell/2);
  for(const [format,scale] of Object.entries(scales)){
    const file=name+'-'+format+'.png', path=dir+'/'+file;
    const {width,height}=gridSize(g,scale),cell=g.cell*scale;
    const png=readFileSync(path);
    assert.equal(png.readUInt32BE(16),width);
    assert.equal(png.readUInt32BE(20),height);
    assert.equal(png[25],6,'Expected RGBA');
    const rgba=execFileSync(process.env.FFMPEG??'ffmpeg',['-v','error','-i',path,'-pix_fmt','rgba','-f','rawvideo','pipe:1'],{maxBuffer:width*height*4+1024});
    assert.equal(rgba.length,width*height*4);
    for(let i=0;i<count;i++) {
      const {box}=bounds(rgba,width,i%g.columns*cell,Math.floor(i/g.columns)*cell,cell,scale);
      for(let j=0;j<4;j++) assert(Math.abs(box[j]-reference[i].box[j])*scale<=1.5,
        `${file} shifted cell ${i}: ${box} vs ${reference[i].box}`);
    }
    pages.push({file,page:name,scale,width,height,columns:g.columns,rows:g.rows,cell,pivot:[cell/2,cell/2],labels:g.labels});
  }
}
const animations=Object.entries({sheet:1,walk:8,fire:2,react:6}).map(([page,phases])=>({
  page,phases,frames:names.slice(0,page==='fire'?2:6).map((member,id)=>({
    member,firstFrame:id*phases*8,phaseStride:8,
  })),
}));
writeFileSync(dir+'/atlas.json',JSON.stringify({
  indexBase:0,order:'row-major',directions:['E','SE','S','SW','W','NW','N','NE'],members:names,
  animations,pages,
},null,2)+'\n');
console.log('Verified all cells and wrote atlas.json');
