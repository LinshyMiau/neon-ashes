import {H,MAP_OFFSET,T,W,cols,portraitLayout,rows,ctx} from './config.js';
import {getCurrentDistrict} from './districts.js';
import {frame,line,noise,rect,text} from './draw-primitives.js';
import {PALETTE} from './render-theme.js';
import {drawMaterialSurface} from './draw-textures.js';

const E = PALETTE.exterior;
const G = E.ground;
const B = E.buildings;
const P = E.props;

// Screen-space atmospheric rain. Defaults preserve the original field/combat look.
export function drawRain(options = {}) {
 const defaultCount=Math.max(30,Math.floor(W*H/2400));
 const rawCount=Number(options.count ?? defaultCount);
 const speedX=Number(options.speedX ?? 2),speedY=Number(options.speedY ?? 3);
 const opacity=Number(options.opacity ?? 1);
 const count=Number.isFinite(rawCount)?Math.max(0,Math.min(800,Math.floor(rawCount))):defaultCount;
 if(!Number.isFinite(speedX)||!Number.isFinite(speedY)||!Number.isFinite(opacity))throw new TypeError('Rain options must be finite numbers.');
 ctx.save();ctx.globalAlpha*=Math.max(0,Math.min(1,opacity));
 for(let i=0;i<count;i++){let x=(i*47+frame*speedX)%W,y=(i*29+frame*speedY)%H;line(x,y,1,4,options.color||E.rain)}
 ctx.restore();
}

export function drawGround(){
 rect(0,0,W,H,G.base);
 drawMaterialSurface(0,0,W,H,{material:'concrete',seed:904,opacity:0.34});
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  let px=x*T,py=y*T,v=noise(x,y);
  rect(px,py,16,16,G.tileShades[v<3?0:v<6?1:2]);
  if(v===1)rect(px+3,py+4,3,1,G.textureMarks[0]);
  if(v===4)rect(px+11,py+11,2,1,G.textureMarks[1]);
  if((x*3+y*5)%17===0)rect(px+6,py+7,4,1,G.textureMarks[2]);
 }
 // Road rectangles are district data, so new districts do not inherit Floodline street positions.
 (getCurrentDistrict().map?.roads||[]).forEach((road,roadIndex)=>{
  rect(road.x*T,road.y*T,road.w*T,road.h*T,G.road);
  drawMaterialSurface(road.x*T,road.y*T,road.w*T,road.h*T,{
   material:road.material||'asphalt',seed:road.seed??roadIndex,
   wetness:road.wetness??0.18,opacity:road.textureOpacity??0.9
  });
  if(road.axis==='vertical'){
   for(let y=0;y<road.h;y+=2)rect((road.x*T)+7,(road.y+y)*T+7,18,1,G.roadMark);
  }else if(road.axis==='horizontal'){
   const centerY=road.y+Math.floor(road.h/2);
   for(let x=road.x;x<road.x+road.w;x+=2)rect(x*T+7,centerY*T+7,3,1,G.roadMark);
  }
 });
 for(let i=0;i<Math.max(16,rows);i++){let x=(i*37+12)%W,y=(i*53+29)%H;rect(x,y,4,1,G.debris)}
}

export function drawBuilding(b){
 const {x,y,w,h,style:styleId}=b,px=x*T,py=y*T,bw=w*T,bh=h*T;
 const style=B.styles[styleId];
 if(!style)throw new RangeError('Unknown building style: '+String(styleId));
 const threshold=b.door.threshold;
 const doorX=threshold.x*T+T/2;
 const northEntry=threshold.y<b.y;
 rect(px-3,py+7,bw+6,bh+5,B.shadow);
 rect(px-1,py+5,bw+2,bh-2,B.inset);
 rect(px,py+9,bw,bh-11,style.wall);
 rect(px+3,py+12,bw-6,bh-16,B.innerWall);
 drawMaterialSurface(px+3,py+12,bw-6,bh-16,{
  material:'facade',seed:100+Number(b.id??0),opacity:0.48,wetness:0.025
 });
 rect(px-2,py+5,bw+4,5,B.roofEdge);
 rect(px+1,py+3,bw-2,3,style.roof);
 rect(px+5,py+1,bw-10,3,B.roofHighlight);
 rect(px+8,py+7,bw-16,2,B.darkTrim);
 rect(px+8,py+bh-5,bw-16,2,B.trim);
 const windowY=northEntry?py+bh-15:py+15;
 const windowXs=[px+8,px+bw/2-5,px+bw-18];
 windowXs.forEach(wx=>{
  if(Math.abs((wx+5)-doorX)<10)return;
  rect(wx-2,windowY-2,14,13,B.windowFrame);
  rect(wx,windowY,10,8,style.window);
  rect(wx+4,windowY,2,8,B.windowMullion);
  rect(wx,windowY+4,10,1,B.windowCrossbar);
  rect(wx-2,windowY+9,14,2,B.windowSill);
 });
 const doorY=northEntry?py+10:py+bh-23;
 rect(doorX-8,doorY,16,24,B.doorFrame);
 rect(doorX-6,doorY+2,12,22,B.doorBase);
 rect(doorX-4,doorY+3,8,19,B.doorInset);
 rect(doorX+2,doorY+12,1,2,B.doorLight);
 rect(doorX-10,doorY+22,20,3,B.threshold);
 const stepY=northEntry?py-2:py+bh-2;
 rect(doorX-10,stepY,20,4,B.step);
 rect(doorX-7,stepY+1,14,2,B.stepShadow);
 rect(px+bw/2-27,py-9,54,7,B.sign);
 text(b.exteriorLabel,px+bw/2,py-3,B.signText,5,'center');
 rect(px+9,py+7,11,2,B.facadeMark);
 rect(px+bw-20,py+7,11,2,B.facadeMark);
 rect(px+4,py+bh-8,2,2,B.accent);
 rect(px+bw-6,py+bh-8,2,2,B.accent);
}

const PROP_DRAWERS=Object.freeze({
 planter:(x,y)=>{rect(x+4,y+8,8,7,P.planter);rect(x+5,y+5,6,4,P.foliage);rect(x+7,y+2,3,5,P.leafHighlight)},
 container:(x,y)=>{rect(x+3,y+7,10,8,P.container);rect(x+4,y+5,8,2,P.containerHighlight);rect(x+5,y+9,6,1,P.containerShadow)},
 litSign:(x,y)=>{rect(x+7,y+3,2,10,P.pole);rect(x+4,y+4,8,5,P.signFrame);rect(x+5,y+5,6,3,P.signLight)},
 crate:(x,y)=>{rect(x+4,y+7,9,8,P.crate);rect(x+5,y+5,7,3,P.crateTop);rect(x+5,y+10,7,1,P.crateShadow)},
 relaySign:(x,y)=>{rect(x+7,y+3,2,10,P.markerPole);rect(x+3,y+5,10,6,P.markerBase);rect(x+5,y+6,6,3,P.markerLight)}
});
export const PROP_KINDS=Object.freeze(Object.keys(PROP_DRAWERS));

export function drawProps(){
 const props=(getCurrentDistrict().props||[]).slice();
 if(portraitLayout)props.push(
  {x:4,y:rows-5-MAP_OFFSET,kind:'planter'},{x:16,y:rows-7-MAP_OFFSET,kind:'container'},
  {x:6,y:rows-4-MAP_OFFSET,kind:'litSign'},{x:14,y:rows-3-MAP_OFFSET,kind:'relaySign'},
  {x:3,y:5,kind:'crate'},{x:16,y:4,kind:'planter'}
 );
 for(const prop of props){
  const draw=PROP_DRAWERS[prop.kind];
  if(!draw)throw new RangeError('Unknown environment prop kind: '+String(prop.kind));
  draw(prop.x*T,(prop.y+MAP_OFFSET)*T);
 }
 for(let i=0;i<Math.max(8,Math.floor(rows/2));i++){let x=(i*61+21)%300,y=(i*43+45)%H;rect(x,y,7,2,P.detail);rect(x+2,y-1,3,1,P.detailHighlight)}
}
