import {H,T,W,WORLD_COLS,WORLD_ROWS,ctx} from './config.js';
import {getCurrentDistrict} from './districts.js';
import {frame,line,noise,rect,text,glowRect} from './draw-primitives.js';
import {PALETTE,paletteColor} from './render-theme.js';
import {createBuildingPresentation,PROP_ARCHETYPES,PROP_KINDS} from './environment-archetypes.js';

const E = PALETTE.exterior;
const G = E.ground;
const B = E.buildings;
const P = E.props;
const A = B.architecture;

export {PROP_KINDS};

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

export function drawGround(district=getCurrentDistrict()){
 const world=district.world||{cols:WORLD_COLS,rows:WORLD_ROWS};
 const worldWidth=world.cols*T,worldHeight=world.rows*T;
 rect(0,0,worldWidth,worldHeight,G.base);
 for(let y=0;y<world.rows;y++)for(let x=0;x<world.cols;x++){
  let px=x*T,py=y*T,v=noise(x,y);
  rect(px,py,16,16,G.tileShades[v<3?0:v<6?1:2]);
  if(v===1)rect(px+3,py+4,3,1,G.textureMarks[0]);
  if(v===4)rect(px+11,py+11,2,1,G.textureMarks[1]);
  if((x*3+y*5)%17===0)rect(px+6,py+7,4,1,G.textureMarks[2]);
 }
 // Roads are world-space district data; their coordinates never depend on the viewport.
 (district.map?.roads||[]).forEach(road=>{
  rect(road.x*T,road.y*T,road.w*T,road.h*T,G.road);
  if(road.axis==='vertical'){
   for(let y=0;y<road.h;y+=2)rect((road.x*T)+7,(road.y+y)*T+7,18,1,G.roadMark);
  }else if(road.axis==='horizontal'){
   const centerY=road.y+Math.floor(road.h/2);
   for(let x=road.x;x<road.x+road.w;x+=2)rect(x*T+7,centerY*T+7,3,1,G.roadMark);
  }
 });
 for(let i=0;i<Math.max(16,world.rows);i++){
  let x=(i*37+12)%worldWidth,y=(i*53+29)%worldHeight;rect(x,y,4,1,G.debris);
 }
}

function featureBounds(feature,bounds){
 return {
  x:Math.round(bounds.x+feature.x*bounds.w),
  y:Math.round(bounds.y+feature.y*bounds.h),
  w:Math.max(2,Math.round(feature.w*bounds.w)),
  h:Math.max(2,Math.round(feature.h*bounds.h))
 };
}

function drawRoofFeature(feature,bounds){
 const {x,y,w,h}=featureBounds(feature,bounds);
 switch(feature.kind){
  case 'vent':
   rect(x-1,y-1,w+2,h+2,A.shadow);
   rect(x,y,w,h,A.metal);
   rect(x+1,y+1,Math.max(1,w-2),1,A.highlight);
   for(let sx=x+2;sx<x+w-1;sx+=3)rect(sx,y+2,1,Math.max(1,h-3),A.shadow);
   break;
  case 'duct':
   rect(x,y,w,h,A.metal);
   rect(x,y,w,1,A.highlight);
   rect(x+w-2,y+1,2,Math.max(1,h-1),A.shadow);
   break;
  case 'antenna':
   rect(x,y,w,h,A.shadow);
   rect(x+Math.floor(w/2),y,Math.max(1,Math.floor(w/2)),h,A.highlight);
   rect(x-3,y+Math.max(1,Math.floor(h/3)),w+6,1,A.metal);
   break;
  case 'skylight':
   rect(x-1,y-1,w+2,h+2,A.shadow);
   rect(x,y,w,h,A.glass);
   rect(x+1,y+1,Math.max(1,w-2),1,A.glassHighlight);
   break;
  case 'dish':
   rect(x+Math.floor(w/2),y+Math.floor(h/2),2,Math.max(1,Math.floor(h/2)),A.metal);
   rect(x,y+1,w,Math.max(2,Math.floor(h/2)),A.shadow);
   rect(x+1,y,w-2,Math.max(1,Math.floor(h/2)-1),A.highlight);
   break;
  case 'tank':
   rect(x-1,y,w+2,h,A.shadow);
   rect(x,y,w,h-1,A.metal);
   rect(x+1,y+1,Math.max(1,w-2),1,A.highlight);
   rect(x,y+h-2,w,1,A.shadow);
   break;
  case 'solar':
   rect(x-1,y-1,w+2,h+2,A.shadow);
   rect(x,y,w,h,A.solar);
   for(let sx=x+Math.max(3,Math.floor(w/3));sx<x+w;sx+=Math.max(3,Math.floor(w/3)))rect(sx,y,1,h,A.glassHighlight);
   rect(x,y+Math.floor(h/2),w,1,A.glassHighlight);
   break;
  default: throw new RangeError('Unknown roof feature: '+String(feature.kind));
 }
}

function drawFacadeFeature(feature,bounds){
 const {x,y,w,h}=featureBounds(feature,bounds);
 switch(feature.kind){
  case 'pilaster':
   rect(x,y,w,h,A.pilasterShadow);
   rect(x+1,y,w,h,A.pilaster);
   rect(x+1,y,1,h,A.pilasterHighlight);
   break;
  case 'pipe':
   rect(x,y,w,h,A.pipeShadow);
   rect(x+Math.max(1,Math.floor(w/2)),y,1,h,A.pipe);
   for(let py=y+4;py<y+h;py+=12)rect(x-1,py,w+2,1,A.pipeHighlight);
   break;
  case 'awning':
   rect(x-1,y-1,w+2,h+2,A.awningShadow);
   rect(x,y,w,h,A.awning);
   for(let sx=x+3;sx<x+w-1;sx+=6)rect(sx,y,2,h,A.awningStripe);
   break;
  case 'balcony':
   rect(x-1,y+h-2,w+2,3,A.balconyShadow);
   rect(x,y+h-3,w,1,A.balconyRail);
   rect(x,y+h-1,w,1,A.balconyHighlight);
   for(let sx=x+3;sx<x+w;sx+=5)rect(sx,y+h-3,1,3,A.balconyRail);
   break;
  case 'lamp':
   rect(x,y,w,h,A.lampHousing);
   rect(x+1,y+1,Math.max(1,w-2),Math.max(1,h-2),A.lampGlow);
   glowRect(x+Math.floor(w/2),y+h,2,2,A.lampGlow,3,0.28);
   break;
  default: throw new RangeError('Unknown facade feature: '+String(feature.kind));
 }
}

export function drawBuilding(b){
 const {x,y,w,h}=b,px=x*T,py=y*T,bw=w*T,bh=h*T;
 const {archetype,windowLights}=createBuildingPresentation(b);
 const style=B.styles[archetype.style];
 if(!style)throw new RangeError('Unknown building palette style: '+String(archetype.style));
 const threshold=b.door.threshold;
 const doorX=threshold.x*T+T/2;
 const northEntry=threshold.y<b.y;
 rect(px-3,py+7,bw+6,bh+5,B.shadow);
 rect(px-1,py+5,bw+2,bh-2,B.inset);
 rect(px,py+9,bw,bh-11,style.wall);
 rect(px+3,py+12,bw-6,bh-16,B.innerWall);
 rect(px-2,py+5,bw+4,5,B.roofEdge);
 rect(px+1,py+3,bw-2,3,style.roof);
 rect(px+5,py+1,bw-10,3,B.roofHighlight);
 rect(px+8,py+7,bw-16,2,B.darkTrim);
 rect(px+8,py+bh-5,bw-16,2,B.trim);

 // Each archetype supplies roof hardware and facade treatment as compact visual recipes.
 const roofBounds={x:px+5,y:py+2,w:bw-10,h:7};
 archetype.roof.forEach(feature=>drawRoofFeature(feature,roofBounds));
 const facadeBounds={x:px+4,y:py+11,w:bw-8,h:bh-20};
 archetype.facade.forEach(feature=>drawFacadeFeature(feature,facadeBounds));

 const windowY=northEntry?py+bh-15:py+15;
 const columns=archetype.windows.columns;
 const usableWidth=bw-18;
 for(let index=0;index<columns;index++){
  const center=px+9+(index+1)*usableWidth/(columns+1);
  const windowWidth=archetype.windows.width;
  const windowHeight=archetype.windows.height;
  const wx=Math.round(center-(windowWidth+4)/2);
  if(Math.abs((wx+(windowWidth+4)/2)-doorX)<10)continue;
  rect(wx-2,windowY-2,windowWidth+4,windowHeight+5,B.windowFrame);
  rect(wx,windowY,windowWidth,windowHeight,windowLights[index]?style.window:B.unlitWindow);
  rect(wx+Math.floor(windowWidth/2),windowY,1,windowHeight,B.windowMullion);
  rect(wx,windowY+Math.floor(windowHeight/2),windowWidth,1,B.windowCrossbar);
  rect(wx-2,windowY+windowHeight+1,windowWidth+4,2,B.windowSill);
  if(windowLights[index])rect(wx+2,windowY+2,2,1,B.windowGlint);
 }

 const doorY=northEntry?py+10:py+bh-23;
 rect(doorX-8,doorY,16,24,B.doorFrame);
 rect(doorX-6,doorY+2,12,22,B.doorBase);
 rect(doorX-4,doorY+3,8,19,B.doorInset);
 if(b.access==='sealed'){
  // Exterior shells are intentionally non-enterable; show a barred shutter, not a lit door.
  rect(doorX-6,doorY+7,12,2,B.windowSill);
  rect(doorX-6,doorY+15,12,2,B.windowSill);
  rect(doorX-1,doorY+10,2,4,B.doorFrame);
 }else{
  rect(doorX+2,doorY+12,1,2,B.doorLight);
  rect(doorX-10,doorY+22,20,3,B.threshold);
 }
 const stepY=northEntry?py-2:py+bh-2;
 rect(doorX-10,stepY,20,4,b.access==='sealed'?B.stepShadow:B.step);
 rect(doorX-7,stepY+1,14,2,B.stepShadow);

 if(archetype.sign){
  const signWidth=Math.min(archetype.sign.width,bw-18);
  const signX=px+bw/2-signWidth/2,signY=py-9;
  rect(signX-1,signY,signWidth+2,archetype.sign.height+1,B.architecture.signEdge);
  rect(signX,signY+1,signWidth,archetype.sign.height-1,B.sign);
  if(archetype.sign.kind==='lightbox'){
   rect(signX+2,signY+2,signWidth-4,2,B.architecture.signGlow);
   glowRect(signX+2,signY+2,signWidth-4,2,B.architecture.signGlow,4,0.22);
  }
  text(b.exteriorLabel,px+bw/2,signY+archetype.sign.height-1,B.signText,5,'center');
 }
 rect(px+9,py+7,11,2,B.facadeMark);
 rect(px+bw-20,py+7,11,2,B.facadeMark);
 rect(px+4,py+bh-8,2,2,B.accent);
 rect(px+bw-6,py+bh-8,2,2,B.accent);
}

function drawProp(prop){
 const archetype=PROP_ARCHETYPES[prop.kind];
 if(!archetype)throw new RangeError('Unknown environment prop kind: '+String(prop.kind));
 const x=prop.x*T,y=prop.y*T;
 archetype.elements.forEach(element=>{
  const color=paletteColor(element.color,P.detail);
  rect(x+element.x,y+element.y,element.w,element.h,color);
 });
}

export function drawProps(district=getCurrentDistrict()){
 const props=district.props||[];
 const world=district.world||{cols:WORLD_COLS,rows:WORLD_ROWS};
 const worldWidth=world.cols*T,worldHeight=world.rows*T;
 for(const prop of props)drawProp(prop);
 for(let i=0;i<Math.max(8,Math.floor(world.rows/2));i++){
  let x=(i*61+21)%Math.max(1,worldWidth),y=(i*43+45)%Math.max(1,worldHeight);
  rect(x,y,7,2,P.detail);rect(x+2,y-1,3,1,P.detailHighlight);
 }
}
