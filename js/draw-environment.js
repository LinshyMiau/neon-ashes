import {H,T,W,WORLD_COLS,WORLD_ROWS,ctx} from './config.js';
import {getCurrentDistrict} from './districts.js';
import {frame,line,noise,poly,rect,text,glowRect} from './draw-primitives.js';
import {PALETTE,paletteColor} from './render-theme.js';
import {createBuildingPresentation,validateBuildingArchitecture,PROP_ARCHETYPES,PROP_KINDS} from './environment-archetypes.js';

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


function drawRoofWindow(x,y,lit){
 const glass=lit?PALETTE.windowWarm:B.unlitWindow;
 rect(x-2,y-2,16,13,B.shadow);
 rect(x,y,12,9,B.windowFrame);
 rect(x+1,y+1,10,7,glass);
 rect(x+5,y+1,1,7,B.windowMullion);
 rect(x+1,y+4,10,1,B.windowCrossbar);
 rect(x,y+9,12,2,A.highlight);
 if(lit)glowRect(x+2,y+2,8,4,glass,4,0.18);
}

function drawFrontWindow(x,y,lit,style){
 const glass=lit?style.window:B.unlitWindow;
 rect(x-2,y-2,15,14,B.shadow);
 rect(x,y,11,10,B.windowFrame);
 rect(x+1,y+1,9,8,glass);
 rect(x+5,y+1,1,8,B.windowMullion);
 rect(x+1,y+5,9,1,B.windowCrossbar);
 rect(x-1,y+10,13,2,A.highlight);
 if(lit)glowRect(x+2,y+2,7,5,glass,5,0.2);
}

function drawStreetHouse(building,archetype,style,windowLights){
 const {x,y,w,h}=building,px=x*T,py=y*T,bw=w*T,bh=h*T;
 const centerX=building.door.threshold.x*T+T/2;
 const frontageY=py+bh-23;
 const roofBottom=frontageY-2;

 // Foundation and dark contact shadow establish a separate building footprint.
 poly([
  [px-3,py+15],[centerX,py+3],[px+bw+3,py+15],
  [px+bw+1,py+bh-8],[centerX,py+bh+3],[px-1,py+bh-8]
 ],B.shadow);
 rect(px+6,py+13,bw-12,bh-15,B.inset);
 rect(px+8,py+15,bw-16,bh-18,style.wall);

 // Hip roof: two distinct planes, a visible ridge, eaves and staggered shingle seams.
 poly([
  [px+1,py+14],[centerX,py+2],[px+bw-1,py+14],
  [px+bw-8,roofBottom],[px+8,roofBottom]
 ],B.shadow);
 poly([
  [px+4,py+14],[centerX,py+6],[px+bw-4,py+14],
  [px+bw-11,roofBottom-2],[px+11,roofBottom-2]
 ],style.roof);
 poly([
  [px+4,py+14],[centerX,py+6],[centerX,roofBottom-2],[px+11,roofBottom-2]
 ],A.metal);
 poly([
  [centerX,py+6],[px+bw-4,py+14],[px+bw-11,roofBottom-2],[centerX,roofBottom-2]
 ],B.darkTrim);
 rect(centerX-1,py+7,2,roofBottom-py-8,A.highlight);
 rect(px+5,py+14,bw-10,2,A.highlight);
 rect(px+10,roofBottom-2,bw-20,3,A.shadow);
 for(let row=0;row<3;row++){
  const sy=py+19+row*6,inset=12+row*2;
  for(let sx=px+inset;sx<centerX-5;sx+=11)rect(sx,sy,7,1,A.highlight);
  for(let sx=centerX+5;sx<px+bw-inset-6;sx+=11)rect(sx,sy,7,1,A.shadow);
 }

 // Roof hardware and two roof windows read as details on the roof plane, not doors.
 rect(px+12,py+17,11,12,B.shadow);
 rect(px+14,py+18,7,9,A.metal);
 rect(px+14,py+18,7,2,A.highlight);
 rect(px+14,py+25,7,1,A.shadow);
 drawRoofWindow(px+27,py+22,windowLights[0]);
 drawRoofWindow(px+bw-43,py+22,windowLights[1]);
 rect(px+bw-18,py+17,7,9,B.shadow);
 rect(px+bw-17,py+18,5,7,A.glass);
 rect(px+bw-17,py+18,5,1,A.glassHighlight);

 // The south-facing ground-floor frontage is a distinct wall below the roof.
 const facadeHeight=py+bh-frontageY;
 rect(px+5,frontageY,bw-10,facadeHeight+2,B.shadow);
 rect(px+7,frontageY+2,bw-14,facadeHeight-4,style.wall);
 rect(px+7,frontageY+1,bw-14,3,A.highlight);
 rect(px+9,frontageY+5,bw-18,1,B.darkTrim);
 rect(px+9,frontageY+6,2,facadeHeight-9,A.shadow);
 rect(px+bw-11,frontageY+6,2,facadeHeight-9,A.shadow);
 rect(px+6,py+bh-4,bw-12,4,B.shadow);

 // Ground-floor windows sit in the same wall band as the entrance.
 drawFrontWindow(px+11,frontageY+8,windowLights[0],style);
 drawFrontWindow(px+bw-24,frontageY+8,windowLights[1],style);

 // The door is attached to the south wall and meets the pavement at the threshold.
 const doorY=py+bh-20;
 rect(centerX-9,doorY-2,18,21,B.shadow);
 rect(centerX-7,doorY,14,19,B.doorFrame);
 rect(centerX-5,doorY+2,10,16,B.doorBase);
 rect(centerX-4,doorY+3,8,14,B.doorInset);
 rect(centerX-1,doorY+4,1,12,B.darkTrim);
 rect(centerX+2,doorY+9,2,2,B.doorLight);
 rect(centerX-8,py+bh-2,16,3,A.highlight);

 // A short porch and two steps make the entrance visibly meet the street.
 rect(centerX-15,py+bh+1,30,6,B.shadow);
 rect(centerX-13,py+bh+1,26,3,B.step);
 rect(centerX-10,py+bh+4,20,3,B.stepShadow);
 rect(centerX-8,py+bh+2,16,1,A.highlight);
}

export function drawBuilding(b){
 const {x,y,w,h}=b,px=x*T,py=y*T,bw=w*T,bh=h*T;
 const {archetype,windowLights}=createBuildingPresentation(b);
 const style=B.styles[archetype.style];
 if(!style)throw new RangeError('Unknown building palette style: '+String(archetype.style));
 validateBuildingArchitecture(b);
 if(archetype.form==='street-house'){
  drawStreetHouse(b,archetype,style,windowLights);
  return;
 }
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
