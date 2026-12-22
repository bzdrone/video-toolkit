// Render a small-screen comparison directly from the video art, including the optional joke.
import {mkdirSync, writeFileSync} from 'node:fs';
import {rasterize, rasterizeSvg} from '../../lib/render/rasterize';
import {Scene} from './Scene';
import video from './video';

const target='renders/2026-12-21-boy-band-brawl';
mkdirSync(target,{recursive:true});
const views=[['cards',60,false],['cross',270,false],['plain',570,false],['flavor',570,true]] as const;
const panels=views.map(([,frame,flavor],i)=>{
  const still={...video,Frame:(props:Parameters<typeof Scene>[0])=><Scene {...props} flavor={flavor}/>};
  const png=rasterize(still,frame,480,270).asPng().toString('base64');
  return `<image x="${(i%2)*480}" y="${Math.floor(i/2)*270}" width="480" height="270" href="data:image/png;base64,${png}"/>`;
});
const sheet='<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540">'+panels.join('')+'</svg>';
writeFileSync(target+'/review.png',rasterizeSvg(sheet).asPng());
