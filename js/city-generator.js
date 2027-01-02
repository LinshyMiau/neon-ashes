// Seeded city planner: streets first, then blocks, buildings and greenery.
// Pure data out. Lots use the format generateDistrictLayout() already accepts.
import {createSeededRandom} from './district-generation.js';

// Archetype and footprint pairs: [archetype, width, height].
const HOMES=[['floodline-street-house',5,4],['closed-residential',5,4],['closed-residential',3,4],
 ['kit-residential-block',5,4],['kit-residential-block',3,3]];
const WORK=[['neon-shopfront',3,4],['neon-motel',5,4],['records-annex',5,4],['kit-civic-office',5,3],
 ['medical-clinic',5,4],['closed-workshop',5,4],['closed-market',3,4],['closed-substation',3,4],['closed-storage',3,3]];

export function generateCity({seed='city-1',cols=32,rows=48,parks=1}={}){
 if(cols<20||rows<22)throw new RangeError('A city needs at least 20 by 22 tiles.');
 const random=createSeededRandom(seed);
 const int=(min,max)=>min+Math.floor(random()*(max-min+1));
 const tiles=Array.from({length:rows},()=>Array(cols).fill('grass'));
 const at=(x,y)=>tiles[y]?.[x];
 const paint=(x,y,w,h,kind)=>{
  for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(at(i,j)!==undefined)tiles[j][i]=kind;
 };
 const roads=[],lots=[],blocks=[];
 const road=(x,y,w,h,axis)=>{
  paint(x,y,w,h,'road');
  roads.push({x,y,w,h,axis,material:'asphalt',wetness:0,textureOpacity:0.82,lightResponse:0,seed:900+roads.length});
 };

 // Streets: one avenue, cross streets below every block, and staggered side lanes.
 const count=Math.max(1,Math.floor(rows/11));
 const usable=rows-2*count;
 const depths=Array.from({length:count},(_,i)=>Math.floor(usable/count)+(i<usable%count?1:0));
 for(let i=0;i+1<count;i++){const shift=int(-1,1);depths[i]+=shift;depths[i+1]-=shift;}
 const avenue=Math.max(8,Math.min(cols-10,int((cols>>1)-5,(cols>>1)+3)));
 road(avenue,0,2,rows,'vertical');
 let top=0;
 for(const depth of depths){
  for(const [x0,x1] of [[0,avenue],[avenue+2,cols]]){
   const width=x1-x0;
   if(width>=18){
    const lane=x0+int(8,width-10);
    road(lane,top,2,depth,'vertical');
    blocks.push({x:x0,y:top,w:lane-x0,h:depth},{x:lane+2,y:top,w:x1-lane-2,h:depth});
   }else blocks.push({x:x0,y:top,w:width,h:depth});
  }
  road(0,top+depth,cols,2,'horizontal');
  top+=depth+2;
 }
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  if(tiles[y][x]==='grass'&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>at(x+dx,y+dy)==='road'))tiles[y][x]='pavement';
 }

 // Natural clumps with breathing room, only on the requested ground type.
 function scatter(area,kind,amount,gap,on){
  if(area.w<1||area.h<1)return;
  let placed=0;
  for(let tries=0;tries<amount*10&&placed<amount;tries++){
   const x=area.x+int(0,area.w-1),y=area.y+int(0,area.h-1);
   if(at(x,y)!==on)continue;
   let crowded=false;
   for(let j=-gap;j<=gap;j++)for(let i=-gap;i<=gap;i++)if(at(x+i,y+j)===kind)crowded=true;
   if(crowded)continue;
   tiles[y][x]=kind;placed++;
  }
 }

 function park(area){
  paint(area.x,area.y,area.w,area.h,'park');
  paint(area.x+(area.w>>1),area.y,1,area.h,'path');
  paint(area.x,area.y+(area.h>>1),area.w,1,'path');
  if(area.w>=7&&area.h>=7)paint(area.x,area.y,3,2,'pond');
  scatter(area,'tree',Math.round(area.w*area.h/7),1,'park');
  scatter(area,'bush',Math.round(area.w*area.h/10),0,'park');
 }

 // Every building faces south, so each one fronts the street below its block.
 function develop(area){
  const pool=random()<0.65?HOMES:WORK;
  const end=area.x+area.w,bottom=area.y+area.h;
  let x=area.x;
  while(end-x>=3){
   const fits=pool.filter(([,w,h])=>w<=end-x&&h+1<=area.h);
   if(!fits.length)break;
   const [archetype,w,h]=fits[int(0,fits.length-1)];
   const bx=x+int(0,Math.min(2,end-x-w));
   const front=area.h>=h+4?int(1,2):1;
   const by=bottom-front-h;
   const door=bx+(w>>1);
   paint(bx,by,w,h,'building');
   paint(door,by+h,1,front,'path');
   scatter({x:bx,y:by+h,w,h:front},'bush',2,0,'grass');
   const yard={x:bx,y:area.y,w,h:by-area.y};
   if(yard.h>0){
    paint(yard.x,yard.y,yard.w,yard.h,'yard');
    if(pool===HOMES&&w>=5&&yard.h>=3&&random()<0.5)paint(bx+1,area.y+int(0,yard.h-3),3,2,'pool');
    else paint(bx+1,by-1,w-2,1,'patio');
    scatter(yard,'tree',int(0,2),1,'yard');
    scatter(yard,'bush',int(1,3),0,'yard');
    if(bx+w<end)for(let y=area.y;y<by;y++)if(at(bx+w,y)==='grass')tiles[y][bx+w]='bush';
   }
   lots.push({id:'city-'+lots.length,x:bx,y:by,w,h,chance:1,archetypes:[archetype],
    doorSides:['south'],showLabel:false,name:'City building '+(lots.length+1)});
   x=bx+w+1;
  }
  scatter(area,'tree',int(2,4),1,'grass');
  scatter(area,'bush',int(2,5),0,'grass');
 }

 const parkBlocks=new Set();
 while(parkBlocks.size<Math.min(parks,blocks.length-1))parkBlocks.add(int(0,blocks.length-1));
 blocks.forEach((block,index)=>{
  const inner={x:block.x+1,y:block.y+1,w:block.w-2,h:block.h-2};
  if(parkBlocks.has(index))park(inner);else develop(inner);
 });
 return {seed,cols,rows,tiles,roads,lots,entry:{x:avenue,y:1}};
}
