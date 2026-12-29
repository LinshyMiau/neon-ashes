import {H,T,W,WORLD_COLS,WORLD_ROWS,ctx} from './config.js';
import {getCurrentDistrict} from './districts.js';
import {frame,noise,poly,rect,text,glowRect} from './draw-primitives.js';
import {PALETTE,paletteColor} from './render-theme.js';
import {drawMaterialSurface} from './draw-textures.js';
import {createBuildingPresentation,validateBuildingArchitecture,PROP_ARCHETYPES,PROP_KINDS} from './environment-archetypes.js';

const E = PALETTE.exterior;
const G = E.ground;
const B = E.buildings;
const P = E.props;
const S = E.streetscape;
const A = B.architecture;

export {PROP_KINDS};

function materialSeed(x,y,salt=0){
 return Math.floor(x*73856093+y*19349663+salt*83492791)>>>0;
}

// Screen-space atmospheric rain. Defaults preserve the original field/combat look.
export function drawRain(options = {}) {
 const defaultCount=Math.max(30,Math.floor(W*H/2400));
 const rawCount=Number(options.count ?? defaultCount);
 const speedX=Number(options.speedX ?? 2),speedY=Number(options.speedY ?? 3);
 const opacity=Number(options.opacity ?? 1);
 const length=Math.max(1,Math.min(18,Math.floor(Number(options.length??4))));
 const slant=Math.max(-8,Math.min(8,Number(options.slant??0)));
 const strokeWidth=Math.max(1,Math.min(2,Number(options.width??1)));
 const seed=Number(options.seed??0);
 const count=Number.isFinite(rawCount)?Math.max(0,Math.min(800,Math.floor(rawCount))):defaultCount;
 if(![speedX,speedY,opacity,length,slant,strokeWidth,seed].every(Number.isFinite))throw new TypeError('Rain options must be finite numbers.');
 if(!count||opacity<=0)return 0;
 const spanX=W+Math.abs(slant)+2,spanY=H+length+2;
 ctx.save();
 ctx.globalAlpha*=Math.max(0,Math.min(1,opacity));
 ctx.strokeStyle=options.color||E.rain;
 ctx.lineWidth=strokeWidth;
 ctx.lineCap='butt';
 ctx.beginPath();
 for(let i=0;i<count;i++){
  const rawX=i*47+seed*19+frame*speedX;
  const rawY=i*29+seed*13+frame*speedY;
  const x=((rawX%spanX)+spanX)%spanX-Math.max(0,slant);
  const y=((rawY%spanY)+spanY)%spanY-length;
  ctx.moveTo(Math.round(x),Math.round(y));
  ctx.lineTo(Math.round(x+slant),Math.round(y+length));
 }
 ctx.stroke();
 ctx.restore();
 return count;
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
 (district.map?.roads||[]).forEach(road=>{
  rect(road.x*T,road.y*T,road.w*T,road.h*T,G.road);
  drawMaterialSurface(road.x*T,road.y*T,road.w*T,road.h*T,{
   material:road.material||'asphalt',
   seed:road.seed??materialSeed(road.x,road.y,road.w*31+road.h),
   wetness:road.wetness??0,opacity:road.textureOpacity??0.82
  });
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

function drawStreetSidewalk(sidewalk){
 const x=sidewalk.x*T,y=sidewalk.y*T,w=sidewalk.w*T,h=sidewalk.h*T;
 rect(x,y,w,h,S.pavement);
 rect(x+1,y+3,w-2,h-6,S.paving);
 drawMaterialSurface(x+1,y+3,w-2,h-6,{
  material:sidewalk.material||'pavement',
  seed:sidewalk.seed??materialSeed(sidewalk.x,sidewalk.y,sidewalk.w),
  wetness:sidewalk.wetness??0,opacity:sidewalk.textureOpacity??0.48
 });
 for(let tile=0;tile<sidewalk.w;tile++){
  const tileX=x+tile*T;
  if(tile>0)rect(tileX,y+3,1,h-6,S.pavingJoint);
  rect(tileX+4,y+7,T-8,1,S.pavingHighlight);
  if((tile+sidewalk.y)%4===0)rect(tileX+7,y+12,4,1,S.pavingJoint);
 }
 const curbY=sidewalk.roadEdge==='south'?y+h-2:y;
 rect(x,curbY,w,2,S.curbShadow);
 rect(x,sidewalk.roadEdge==='south'?curbY+1:curbY,w,1,S.curb);
}

function drawStreetFacadeWindow(x,y,style,accent){
 rect(x-1,y-1,12,9,B.windowFrame);
 rect(x,y,10,7,accent||style.window);
 rect(x+4,y,1,7,B.windowMullion);
 rect(x,y+3,10,1,B.windowCrossbar);
 rect(x-1,y+8,12,1,B.windowSill);
 rect(x+2,y+1,2,1,B.windowGlint);
}

function drawNeonSign({x,y,letters,color}){
 const tone=paletteColor(color,S.lampWarm),nx=x*T+3,nh=letters.length*6+3,ny=y*T-nh;
 glowRect(nx,ny,9,nh,tone,10,0.35);
 rect(nx,ny,9,nh,S.facadeShadow);
 rect(nx,ny,1,nh,tone);rect(nx+8,ny,1,nh,tone);
 [...letters].forEach((letter,i)=>text(letter,nx+4.5,ny+7+i*6,tone,6,'center'));
}

function drawLawn(lawn){
 const x=lawn.x*T,y=lawn.y*T,w=lawn.w*T,h=lawn.h*T;
 rect(x,y,w,h,S.lawn);
 for(let i=0;i<w*h/90;i++)rect(x+(i*37)%(w-2),y+(i*23)%(h-3),1,2,S.lawnTuft);
 // Timber fence behind the houses, iron railings along the front.
 for(let px=x;px<x+w;px+=4)rect(px,y-6,3,10,S.fence);
 rect(x,y+h-7,w,1,S.lampPole);
 for(let px=x;px<x+w;px+=5)rect(px,y+h-9,1,8,S.lampPole);
}

function drawStreetFacade(facade,district){
 // A twin reuses an authored house drawing, shifted sideways; it stays decorative.
 const source=facade.copyOf===undefined?null:district.buildings.find(b=>b.id===facade.copyOf);
 if(source){
  const shift=point=>({...point,x:point.x-source.x+facade.x}),door=source.door;
  drawBuilding({...source,x:facade.x,y:facade.y,door:{...door,threshold:shift(door.threshold),outsideSpawn:shift(door.outsideSpawn)}});
  return;
 }
 const style=B.styles[facade.style];
 if(!style)throw new RangeError('Unknown streetscape facade style: '+String(facade.style));
 const x=facade.x*T,y=facade.y*T,w=facade.w*T,h=facade.h*T;
 const wallTop=y+h-18,wallBottom=y+h-4;
 const centerX=x+w/2+(Number(facade.doorOffset)||0);
 const accent=paletteColor(facade.accent,style.window);
 // Compact footprint shadow; the roof itself is a plain two-plane saddle.
 poly([[x+3,y+8],[x+w-5,y+8],[x+w+2,wallBottom+3],[x+6,wallBottom+3],[x+1,wallBottom-2]],S.facadeShadow);
 drawSaddleRoof(x+6,y+7,w-12,y+15,wallTop-2,{ventX:x+w-23});
 rect(x+7,wallTop,w-14,wallBottom-wallTop,style.wall);
 drawMaterialSurface(x+7,wallTop,w-14,wallBottom-wallTop,{
  material:facade.material||'facade',
  seed:facade.seed??materialSeed(facade.x,facade.y,facade.w),
  wetness:facade.wetness??0,opacity:facade.textureOpacity??0.44
 });
 rect(x+7,wallTop,w-14,1,A.highlight);
 rect(x+8,wallBottom-5,w-16,3,S.facadeFoundation);
 const wearOffset=10+((facade.x*5+facade.y*3)%Math.max(1,Math.floor(w-30)));
 rect(x+wearOffset,wallBottom-4,4,1,S.facadeGrime);
 rect(x+w-16,wallBottom-5,3,2,S.facadeWear);
 rect(x+7,wallBottom-2,w-14,2,B.darkTrim);
 const signX=x+10,signY=wallTop+1;
 rect(signX-1,signY-1,10,4,S.facadeShadow);
 rect(signX,signY,8,2,S.facadeSign);
 glowRect(signX+3,signY,3,1,accent,6,0.22);
 rect(signX+1,signY,6,1,accent);
 drawStreetFacadeWindow(x+9,wallTop+4,style,accent);
 drawStreetFacadeWindow(x+w-21,wallTop+4,style,accent);
 const doorX=Math.max(x+15,Math.min(x+w-15,centerX));
 rect(doorX-6,wallTop+1,12,wallBottom-wallTop-1,B.doorFrame);
 rect(doorX-4,wallTop+3,8,wallBottom-wallTop-4,B.doorInset);
 rect(doorX+2,wallTop+7,1,2,B.doorLight);
 rect(doorX-7,wallBottom,14,2,A.highlight);
 rect(x+w-5,wallTop+2,2,wallBottom-wallTop-4,A.pipe);
}

function drawStreetCrossing(crossing){
 const x=crossing.x*T,y=crossing.y*T,w=crossing.w*T,h=crossing.h*T;
 // The bars run across the road rather than along the direction of car travel.
 for(let stripe=0;stripe<4;stripe++){
  const stripeX=x+4+stripe*14;
  rect(stripeX,y+3,4,h-6,S.crosswalk);
  rect(stripeX+4,y+5,1,h-10,S.curbShadow);
 }
}

function drawStreetDrain(drain){
 const x=drain.x*T,y=drain.y*T;
 rect(x+1,y+5,14,7,S.drain);
 rect(x+2,y+5,12,1,S.drainBar);
 for(let slot=0;slot<5;slot++)rect(x+3+slot*2,y+7,1,4,S.drainBar);
}

function drawStreetLamp(light){
 const x=light.x*T,y=light.y*T;
 const color=paletteColor(light.color,S.lampWarm);
 poly([[x+4,y+14],[x+13,y+14],[x+11,y+16],[x+5,y+16]],S.facadeShadow);
 rect(x+7,y+3,2,11,S.lampPole);
 rect(x+4,y+2,8,3,S.lampHousing);
 rect(x+5,y,6,3,S.lampHousing);
 rect(x+6,y+1,4,1,color);
 glowRect(x+6,y+1,4,1,color,8,0.24);
}

export function drawStreetComposition(district=getCurrentDistrict()){
 const scene=district.streetScene;
 if(!scene)return {facades:0,sidewalks:0,paths:0,crossings:0,puddles:0,drains:0,lights:0};
 (scene.sidewalks||[]).forEach(drawStreetSidewalk);
 (scene.lawns||[]).forEach(drawLawn);
 (scene.facades||[]).forEach(facade=>drawStreetFacade(facade,district));
 (scene.paths||[]).forEach(path=>{
  rect(path.x*T,path.y*T,path.w*T,path.h*T,S.pavement);
  rect(path.x*T+2,path.y*T,path.w*T-4,path.h*T,S.paving);
  rect(path.x*T+2,path.y*T+2,path.w*T-4,1,S.pavingHighlight);
 });
 // Porch steps and hand rails at the top of each path.
 (scene.paths||[]).forEach(path=>{
  const x=path.x*T,y=path.y*T;
  for(let step=0;step<4;step++){rect(x-1,y+step*4,T+2,3,S.pavement);rect(x-1,y+step*4,T+2,1,S.pavingHighlight)}
  rect(x-3,y-2,2,18,S.lampHousing);rect(x+T+1,y-2,2,18,S.lampHousing);
 });
 (scene.signs||[]).forEach(drawNeonSign);
 (scene.crossings||[]).forEach(drawStreetCrossing);
 (scene.drains||[]).forEach(drawStreetDrain);
 (scene.lights||[]).forEach(drawStreetLamp);
 return {facades:(scene.facades||[]).length,sidewalks:(scene.sidewalks||[]).length,paths:(scene.paths||[]).length,crossings:(scene.crossings||[]).length,puddles:(scene.puddles||[]).length,drains:(scene.drains||[]).length,lights:(scene.lights||[]).length};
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



// Ground-floor windows for the specialised street-house facade.
function drawFrontWindow(x,y,lit,style){
 const width=16,height=9;
 rect(x-2,y-2,width+4,height+5,B.windowFrame);
 rect(x,y,width,height,lit?style.window:B.unlitWindow);
 rect(x+Math.floor(width/2),y,1,height,B.windowMullion);
 rect(x,y+Math.floor(height/2),width,1,B.windowCrossbar);
 rect(x-2,y+height+1,width+4,2,B.windowSill);
 if(lit)rect(x+2,y+2,2,1,B.windowGlint);
}

function houseRoofOpacity(building,player){
 if(!player||!Number.isFinite(player.x)||!Number.isFinite(player.y))return 1;
 const dx=Math.max(building.x-player.x,0,player.x-(building.x+building.w-1));
 const dy=Math.max(building.y-player.y,0,player.y-(building.y+building.h-1));
 const distance=Math.max(dx,dy);
 if(distance<=1)return 0.16;
 if(distance<=2)return 0.3;
 if(distance<=4)return 0.58;
 return 1;
}

function drawHouseCutawayFloor(px,py,bw,wallTop,roofAlpha){
 if(roofAlpha>=0.99)return;
 const room=PALETTE.interiors.styles.residentialFlat;
 rect(px+11,py+15,bw-22,wallTop-py-15,room.floor);
 // A restrained floor plan beneath the transparent roof makes the reveal intentional.
 rect(px+17,py+24,bw-34,11,PALETTE.interiors.rug);
 rect(px+17,py+24,bw-34,1,PALETTE.interiors.rugEdge);
 rect(px+17,py+34,bw-34,1,PALETTE.interiors.rugEdge);
 rect(px+13,py+19,17,5,PALETTE.interiors.furnitureShadow);
 rect(px+14,py+18,15,4,PALETTE.interiors.bench);
 rect(px+bw-31,py+19,17,5,PALETTE.interiors.furnitureShadow);
 rect(px+bw-30,py+18,15,4,PALETTE.interiors.desk);
 rect(px+Math.floor(bw/2)-5,py+29,11,6,PALETTE.interiors.furnitureShadow);
 rect(px+Math.floor(bw/2)-4,py+28,9,5,PALETTE.interiors.deskTop);
}

export function drawSaddleRoof(left,top,width,ridgeY,frontY,options={}){
 const x=Number(left),y=Number(top),w=Number(width),ridge=Number(ridgeY),front=Number(frontY);
 if(![x,y,w,ridge,front].every(Number.isFinite)||w<24||ridge<=y||front<=ridge){
  throw new RangeError('Saddle roof requires finite bounds, width >= 24 and top < ridge < front eave.');
 }
 const alpha=Number(options.alpha??1);
 const requestedVentX=Number(options.ventX??(x+w*0.68));
 if(!Number.isFinite(alpha)||!Number.isFinite(requestedVentX))throw new TypeError('Saddle roof options must be finite.');
 const colors=S.houseRoof,right=x+w,ventX=Math.max(x+3,Math.min(right-12,requestedVentX));
 ctx.save();
 try{
  ctx.globalAlpha*=Math.max(0,Math.min(1,alpha));
  // Two continuous planes meet on one horizontal ridge. The rear plane is
  // deliberately short; the visible front pitch is broad but not steep.
  poly([[x-2,y-1],[right+2,y-1],[right+3,front+2],[x-3,front+2]],colors.shadow);
  poly([[x,y],[right,y],[right,ridge],[x,ridge]],colors.rear);
  poly([[x,ridge],[right,ridge],[right+2,front],[x-2,front]],colors.front);
  rect(x,ridge-1,w,2,colors.ridge);

  const depth=front-ridge;
  const courseCount=Math.max(2,Math.floor(depth/6));
  for(let row=1;row<courseCount;row++){
   const lineY=Math.round(ridge+depth*row/courseCount);
   const stagger=row%2?0:7;
   for(let sx=Math.round(x+5+stagger);sx<right-5;sx+=18){
    const length=Math.min(12,right-5-sx);
    if(length>2)rect(sx,lineY,length,1,row%3===0?colors.courseWear:colors.course);
   }
  }

  if(options.vent!==false){
   const ventY=Math.round(ridge+depth*0.56);
   rect(ventX-1,ventY-1,12,7,colors.ventShadow);
   rect(ventX,ventY,10,5,colors.ventFace);
   rect(ventX+1,ventY+1,8,1,colors.ventLip);
   rect(ventX+1,ventY+3,8,1,colors.ventSlat);
  }
 }finally{ctx.restore();}
 return Object.freeze({rearDepth:ridge-y,frontDepth:front-ridge});
}

function drawHouseRoof(px,py,bw,eaveY,roofAlpha){
 drawSaddleRoof(px+7,py+8,bw-14,py+15,eaveY-3,{alpha:roofAlpha,ventX:px+bw-27});
}

function drawStreetHouse(building,archetype,style,windowLights,player){
 const {x,y,w,h}=building,px=x*T,py=y*T,bw=w*T,bh=h*T;
 const centerX=building.door.threshold.x*T+T/2+4;
 const eaveY=py+bh-21;
 const wallTop=eaveY-1;
 const wallBottom=py+bh-4;
 const roofAlpha=houseRoofOpacity(building,player);

 // A tight ground-contact footprint, with no oversized dark side wings.
 poly([
  [px+5,py+15],[px+bw-8,py+8],[px+bw+2,py+17],
  [px+bw+2,wallBottom+3],[px+8,wallBottom+3],[px+2,wallBottom-2]
 ],B.shadow);
 rect(px+10,py+16,bw-22,wallBottom-py-16,PALETTE.interiors.styles.residentialFlat.floor);
 drawHouseCutawayFloor(px,py,bw,wallTop,roofAlpha);

 // Right-side depth is a narrow wall plane aligned to the roof edge.
 poly([
  [px+bw-13,py+18],[px+bw-5,py+14],[px+bw-2,wallBottom],
  [px+bw-10,wallBottom+2]
 ],B.inset);
 rect(px+bw-10,py+24,2,wallBottom-py-27,B.darkTrim);
 rect(px+bw-9,py+31,1,7,A.pipe);

 // The roof sits above the walls; its south eave overhangs the front wall consistently.
 drawHouseRoof(px,py,bw,eaveY,roofAlpha);

 // A shallow front wall is visible beneath the roof, not a full-height front elevation.
 poly([
  [px+7,wallTop],[px+bw-10,wallTop],[px+bw-10,wallBottom],
  [px+bw-7,wallBottom+2],[px+7,wallBottom+2]
 ],style.wall);
 drawMaterialSurface(px+8,wallTop+2,bw-20,wallBottom-wallTop-3,{
  material:'facade',seed:materialSeed(x,y,w),
  wetness:0,opacity:0.28
 });
 rect(px+8,wallTop,bw-19,2,A.highlight);
 rect(px+8,wallBottom-2,bw-18,3,B.darkTrim);
 rect(px+8,wallTop+3,2,wallBottom-wallTop-5,B.shadow);

 // Ground-floor openings are offset and sit on the south wall.
 drawFrontWindow(px+13,wallTop+4,windowLights[0],style);
 drawFrontWindow(px+bw-29,wallTop+6,windowLights[1],style);

 // Recessed doorway is attached directly to the south wall, just right of centre.
 const doorY=wallTop-1;
 rect(centerX-9,doorY-2,18,wallBottom-doorY+6,B.shadow);
 rect(centerX-7,doorY,14,wallBottom-doorY+3,B.doorFrame);
 rect(centerX-5,doorY+2,10,wallBottom-doorY,B.doorBase);
 rect(centerX-4,doorY+3,8,wallBottom-doorY-2,B.doorInset);
 rect(centerX-3,doorY+4,6,5,PALETTE.glass);
 rect(centerX-2,doorY+5,4,1,PALETTE.glassReflection);
 rect(centerX+2,doorY+11,2,2,B.doorLight);
 rect(centerX-9,wallBottom+1,18,2,A.highlight);

 // One wall-mounted lamp gives the entrance a deliberate focal point.
 rect(centerX-17,wallTop+1,4,6,B.shadow);
 rect(centerX-16,wallTop+2,2,3,A.lampGlow);
 glowRect(centerX-15,wallTop+4,2,2,A.lampGlow,6,0.3);

 // Porch is a small paving surface connected to a straight path out to the threshold.
 rect(centerX-16,py+bh-4,32,5,B.shadow);
 rect(centerX-14,py+bh-4,28,3,B.step);
 rect(centerX-11,py+bh-2,22,2,B.stepShadow);
 rect(centerX-8,py+bh,16,12,G.road);
 rect(centerX-7,py+bh+1,14,1,G.roadMark);
 rect(centerX-7,py+bh+8,14,1,G.roadMark);
 rect(centerX-8,py+bh+12,16,2,B.shadow);
}


export function drawBuilding(b,options={}){
 const {x,y,w,h}=b,px=x*T,py=y*T,bw=w*T,bh=h*T;
 const {archetype,windowLights}=createBuildingPresentation(b);
 const style=B.styles[archetype.style];
 if(!style)throw new RangeError('Unknown building palette style: '+String(archetype.style));
 validateBuildingArchitecture(b);
 if(archetype.form==='street-house'){
  drawStreetHouse(b,archetype,style,windowLights,options.player);
  return;
 }
 const threshold=b.door.threshold;
 const doorX=threshold.x*T+T/2;
 const northEntry=threshold.y<b.y;
 rect(px-3,py+7,bw+6,bh+5,B.shadow);
 rect(px-1,py+5,bw+2,bh-2,B.inset);
 rect(px,py+9,bw,bh-11,style.wall);
 rect(px+3,py+12,bw-6,bh-16,B.innerWall);
 drawMaterialSurface(px+3,py+12,bw-6,bh-16,{
  material:b.material||'facade',
  seed:b.textureSeed??materialSeed(x,y,w*31+h),
  wetness:b.wetness??0,opacity:b.textureOpacity??0.42
 });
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
   rect(signX+2,signY,signWidth-4,1,B.architecture.signGlow);
   glowRect(signX+2,signY,signWidth-4,1,B.architecture.signGlow,4,0.22);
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
 if(prop.kind==='vendingMachine'){
  const accent=paletteColor(prop.accent,P.vendingShelf);
  glowRect(x+6,y+4,4,3,accent,7,0.18);
  rect(x+6,y+4,4,1,accent);
  rect(x+6,y+6,2,1,P.vendingShelf);
  rect(x+9,y+6,1,1,P.vendingButton);
 }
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
