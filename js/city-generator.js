// Seeded town planner: winding streets, buildings that front them, then greenery.
// Pure data out. Lots use the format generateDistrictLayout() already accepts.
import {createSeededRandom} from './district-generation.js';

// Archetype and footprint pairs: [archetype, width, height].
const HOMES=[['floodline-street-house',5,4],['closed-residential',5,4],['closed-residential',3,4],
 ['kit-residential-block',5,4],['kit-residential-block',3,3]];
const WORK=[['neon-shopfront',3,4],['neon-motel',5,4],['records-annex',5,4],['kit-civic-office',5,3],
 ['medical-clinic',5,4],['closed-workshop',5,4],['closed-market',3,4],['closed-substation',3,4],['closed-storage',3,3]];

export function generateCity({seed='city-1',cols=32,rows=48}={}){
 if(cols<24||rows<32)throw new RangeError('A city needs at least 24 by 32 tiles.');
 const random=createSeededRandom(seed);
 const int=(min,max)=>min+Math.floor(random()*(max-min+1));
 const shuffle=list=>{
  for(let i=list.length-1;i>0;i--){const j=int(0,i);[list[i],list[j]]=[list[j],list[i]];}
  return list;
 };
 const tiles=Array.from({length:rows},()=>Array(cols).fill('grass'));
 const at=(x,y)=>tiles[y]?.[x];
 const paint=(x,y,w,h,kind)=>{
  for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(at(i,j)!==undefined)tiles[j][i]=kind;
 };
 const free=(x,y,w,h)=>{
  for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(at(i,j)!=='grass')return false;
  return true;
 };
 const roads=[],lots=[],pools=[],ponds=[],plants=[],taken=new Set();
 const road=(x,y,w,h,axis)=>{
  paint(x,y,w,h,'road');
  roads.push({x,y,w,h,axis,material:'asphalt',wetness:0,textureOpacity:0.82,lightResponse:0,seed:900+roads.length});
 };

 // Cross streets bend up and down as they go, so blocks differ in depth.
 const count=Math.max(2,Math.floor(rows/11));
 const streets=[];
 for(let k=1;k<=count;k++){
  const base=Math.round(k*(rows-4)/count),level=[];
  let x=0,y=base+int(-2,2);
  while(x<cols){
   let end=x+int(7,11);
   if(end>cols-6)end=cols;
   road(x,y,end-x,2,'horizontal');
   for(let i=x;i<end;i++)level[i]=y;
   if(end===cols)break;
   const next=base+int(-2,2);
   x=end-2;
   if(next!==y)road(x,Math.min(y,next),2,Math.abs(next-y)+2,'vertical');
   y=next;
  }
  streets.push(level);
 }

 // Side streets avoid lining up between blocks, and a few are dead ends.
 let previous=[];
 for(let k=0;k<count;k++){
  const used=[],wanted=int(1,2);
  for(let tries=0;tries<40&&used.length<wanted;tries++){
   const x=int(3,cols-5);
   if(used.some(u=>Math.abs(u-x)<10)||(tries<25&&previous.some(u=>Math.abs(u-x)<5)))continue;
   let top=k?Math.min(streets[k-1][x],streets[k-1][x+1]):0;
   const bottom=Math.max(streets[k][x],streets[k][x+1])+2;
   if(used.length&&random()<0.4)top=bottom-Math.ceil((bottom-top)*0.6);
   road(x,top,2,bottom-top,'vertical');
   used.push(x);
  }
  previous=used;
 }
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  if(tiles[y][x]!=='grass')continue;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(at(x+dx,y+dy)==='road')tiles[y][x]='pavement';
 }

 // One park, in the largest size that still has room.
 for(const [w,h] of [[10,8],[8,7],[7,6],[6,5]]){
  const spots=[];
  for(let y=0;y<=rows-h;y++)for(let x=0;x<=cols-w;x++)if(free(x,y,w,h))spots.push([x,y]);
  if(!spots.length)continue;
  const [px,py]=spots[int(0,spots.length-1)];
  paint(px,py,w,h,'park');
  paint(px+1,py+1,3,2,'pond');
  ponds.push({x:px+1,y:py+1,w:3,h:2});
  let walk=py+(h>>1);
  for(let i=px;i<px+w;i++){
   if(at(i,walk)==='park')tiles[walk][i]='path';
   if(i%2){
    walk=Math.max(py+1,Math.min(py+h-2,walk+int(-1,1)));
    if(at(i,walk)==='park')tiles[walk][i]='path';
   }
  }
  break;
 }

 // Every building faces south, onto pavement one or two tiles below its door.
 const spots=[];
 for(let y=1;y<rows;y++)for(let x=0;x<cols;x++)if(tiles[y][x]==='pavement'&&at(x,y-1)==='grass')spots.push([x,y]);
 for(const [sx,sy] of shuffle(spots)){
  const home=random()<0.65;
  for(const [archetype,w,h] of shuffle([...(home?HOMES:WORK)]).slice(0,3)){
   const gap=int(1,2),bx=sx-(w>>1),by=sy-gap-h;
   if(bx<1||bx+w>cols-1||by<1||by+h>rows-3||!free(bx,by,w,h+gap))continue;
   let crowded=false;
   for(let j=by-1;j<=by+h;j++)for(let i=bx-1;i<=bx+w;i++)if(at(i,j)==='building')crowded=true;
   if(crowded)continue;
   paint(bx,by,w,h,'building');
   paint(sx,by+h,1,gap,'path');
   lots.push({id:'city-'+lots.length,x:bx,y:by,w,h,home,chance:1,archetypes:[archetype],
    doorSides:['south'],showLabel:false,name:'City building '+(lots.length+1)});
   break;
  }
 }

 // Backyards, hedges and the occasional pool (never more than two).
 const plant=(x,y,kind)=>{plants.push({x,y,kind});taken.add(x+','+y);};
 for(const lot of lots){
  let depth=0;
  while(depth<5&&free(lot.x,lot.y-depth-1,lot.w,1))depth++;
  if(!depth)continue;
  paint(lot.x,lot.y-depth,lot.w,depth,'yard');
  if(lot.home&&depth>=3&&pools.length<2&&random()<0.12){
   const pool={x:lot.x+(lot.w>3?1:0),y:lot.y-depth,w:3,h:2};
   paint(pool.x,pool.y,pool.w,pool.h,'pool');
   pools.push(pool);
  }else paint(lot.x+1,lot.y-1,lot.w-2,1,'patio');
  for(let y=lot.y-depth;y<lot.y;y++)if(at(lot.x-1,y)==='grass')plant(lot.x-1,y,'hedge');
 }

 const scatter=(on,kind,amount)=>{
  const open=[];
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(tiles[y][x]===on&&!taken.has(x+','+y))open.push([x,y]);
  for(const [x,y] of shuffle(open)){
   if(!amount)break;
   let near=false;
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(taken.has((x+i)+','+(y+j)))near=true;
   if(near)continue;
   plant(x,y,kind);amount--;
  }
 };
 scatter('park','tree',14);scatter('park','bush',6);
 scatter('yard','tree',8);scatter('yard','bush',12);
 scatter('grass','tree',40);scatter('grass','bush',25);
 return {seed,cols,rows,tiles,roads,lots,pools,ponds,plants,entry:{x:2,y:streets[0][2]}};
}
