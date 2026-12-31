import {H,T,W,WORLD_COLS,WORLD_ROWS,ctx} from './config.js';
import {getCurrentDistrict} from './districts.js';
import {animationTime,noise,poly,rect,text,glowRect} from './draw-primitives.js';
import {drawTerraceHouse} from './draw-house.js';
import {drawBuildingKit,BUILDING_RECIPES} from './building-kit.js';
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

function hash32(value){
 let n=Math.imul((value>>>0)^0x9e3779b9,0x85ebca6b);
 n^=n>>>13;
 n=Math.imul(n,0xc2b2ae35);
 return (n^(n>>>16))>>>0;
}

function positionHash(x,y,salt=0){
 return hash32(Math.imul(x+1,0x27d4eb2d)^Math.imul(y+1,0x165667b1)^salt);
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
 const elapsedFrames=animationTime*60;
 const seedValue=Math.trunc(seed);
 ctx.save();
 ctx.globalAlpha*=Math.max(0,Math.min(1,opacity));
 ctx.strokeStyle=options.color||E.rain;
 ctx.lineWidth=strokeWidth;
 ctx.lineCap='butt';
 ctx.beginPath();
 for(let i=0;i<count;i++){
  const startX=positionHash(i,seedValue,0x45d9f3b)/4294967296*spanX;
  const startY=positionHash(i,seedValue,0x27d4eb2d)/4294967296*spanY;
  const rawX=startX+elapsedFrames*speedX;
  const rawY=startY+elapsedFrames*speedY;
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
  if(positionHash(x,y,17)%17===0)rect(px+6,py+7,4,1,G.textureMarks[2]);
 }
 // Small ground flecks use a stable scatter so they do not form diagonal rows.
 for(let i=0;i<Math.max(16,world.rows);i++){
  const hash=hash32(i+0x51ed270b);
  const x=hash%worldWidth,y=(hash>>>16)%worldHeight;
  rect(x,y,4,1,G.debris);
 }
 (district.map?.roads||[]).forEach(road=>{
  const x=road.x*T,y=road.y*T,w=road.w*T,h=road.h*T;
  rect(x,y,w,h,G.road);
  drawMaterialSurface(x,y,w,h,{
   material:road.material||'asphalt',
   seed:road.seed??materialSeed(road.x,road.y,road.w*31+road.h),
   wetness:road.wetness??0,opacity:road.textureOpacity??0.82
  });
  // Centre-line dashes run in the direction of travel, not across each lane.
  if(road.axis==='vertical'){
   const centerX=Math.floor(x+w/2);
   for(let offset=8;offset+8<h;offset+=24)rect(centerX,y+offset,1,8,G.roadMark);
  }else if(road.axis==='horizontal'){
   const centerY=Math.floor(y+h/2);
   for(let offset=8;offset+8<w;offset+=24)rect(x+offset,centerY,8,1,G.roadMark);
  }
 });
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

  // Short, broken cracks stay inside individual slabs and are stable per tile.
  for(let row=0;row<Math.ceil(sidewalk.h);row++){
   const hash=positionHash(sidewalk.x+tile,sidewalk.y+row,sidewalk.seed??0);
   if(hash%4!==0)continue;
   const crackX=tileX+2+(hash>>>4)%10;
   const crackY=y+row*T+3+(hash>>>12)%8;
   if(hash&1){
    rect(crackX,crackY,1,2,S.pavingJoint);
    rect(crackX+1,crackY+1,2,1,S.pavingJoint);
    rect(crackX+2,crackY+2,1,2,S.pavingJoint);
   }else{
    rect(crackX,crackY,3,1,S.pavingJoint);
    rect(crackX+2,crackY+1,1,1,S.pavingJoint);
    rect(crackX+1,crackY+2,2,1,S.pavingJoint);
   }
  }
 }
 const curbY=sidewalk.roadEdge==='south'?y+h-2:y;
 // The stepped pixel silhouette softens both ends without rounding the long edge.
 poly([
  [x+2,curbY],[x+w-2,curbY],[x+w-1,curbY+1],
  [x+w-2,curbY+2],[x+2,curbY+2],[x+1,curbY+1]
 ],S.curbShadow);
 rect(x+4,curbY,w-8,1,S.curb);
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

function drawStorefrontNeonSign(sign,px,py){
 const tone=paletteColor(sign.color,S.lampWarm),x=px+sign.x,y=py+sign.y;
 if(sign.orientation==='horizontal'){
  const width=sign.width||sign.letters.length*6+8,height=10;
  glowRect(x+1,y+1,width-2,height-2,tone,9,0.32);
  rect(x,y,width,height,B.facadeShadow);
  rect(x,y,width,1,tone);rect(x,y+height-1,width,1,tone);
  rect(x,y,1,height,tone);rect(x+width-1,y,1,height,tone);
  text(sign.letters,x+width/2,y+height-2,tone,6,'center');
  return;
 }
 const width=9,height=sign.letters.length*6+3;
 glowRect(x+1,y+1,width-2,height-2,tone,9,0.32);
 rect(x,y,width,height,B.facadeShadow);
 rect(x,y,width,1,tone);rect(x,y+height-1,width,1,tone);
 rect(x,y,1,height,tone);rect(x+width-1,y,1,height,tone);
 [...sign.letters].forEach((letter,index)=>text(letter,x+width/2,y+7+index*6,tone,6,'center'));
}

function drawStationPlatformCanopy(canopy,px,py,bw){
 const overhang=canopy.overhang??4,top=py+canopy.y,width=bw+overhang*2,height=canopy.height;
 const left=px-overhang;
 rect(left-1,top-1,width+2,height+2,A.shadow);
 rect(left,top,width,height,A.metal);
 rect(left+1,top+1,width-2,1,A.highlight);
 rect(left+1,top+height-2,width-2,1,A.awningStripe);
 for(let stripe=left+6;stripe<left+width-5;stripe+=14)rect(stripe,top+2,3,1,A.glassHighlight);
 const supportTop=top+height,supportBottom=py+canopy.supportBottom,supportHeight=supportBottom-supportTop;
 for(const x of [px+canopy.supportInset,px+bw-canopy.supportInset-3]){
  rect(x-1,supportTop-1,5,2,A.shadow);
  rect(x,supportTop,3,supportHeight,A.metal);
  rect(x+1,supportTop,1,supportHeight,A.highlight);
  rect(x-1,supportBottom,5,2,A.shadow);
 }
}

function drawStationClock(clock,px,py){
 const x=px+clock.x,y=py+clock.y,w=clock.width,h=clock.height;
 const cx=x+Math.floor(w/2),cy=y+Math.floor(h/2);
 rect(x-1,y-1,w+2,h+2,A.shadow);
 rect(x,y,w,h,A.metal);
 rect(x+1,y+1,w-2,h-2,A.glass);
 rect(cx,y+1,1,1,A.glassHighlight);
 rect(x+w-2,cy,1,1,A.glassHighlight);
 rect(cx,y+h-2,1,1,A.glassHighlight);
 rect(x+1,cy,1,1,A.glassHighlight);
 rect(cx,cy-2,1,3,A.lampGlow);
 rect(cx,cy,3,1,A.lampGlow);
}

function drawStationDepartureBoard(board,px,py){
 const x=px+board.x,y=py+board.y,w=board.width,h=board.height;
 rect(x-1,y-1,w+2,h+2,A.shadow);
 rect(x,y,w,h,A.metal);
 rect(x+1,y+1,w-2,h-2,A.glass);
 rect(x+2,y+3,w-4,1,A.glassHighlight);
 rect(x+2,y+5,w-4,1,A.lampGlow);
 rect(x+2,y+7,w-4,1,A.glassHighlight);
}

function drawStorefrontDetails(frontage,px,py,bw,buildingLit,style){
 if(frontage.platformCanopy)drawStationPlatformCanopy(frontage.platformCanopy,px,py,bw);
 if(frontage.stationClock)drawStationClock(frontage.stationClock,px,py);
 if(frontage.departureBoard)drawStationDepartureBoard(frontage.departureBoard,px,py);
 if(frontage.displayWindow){
  const {x,y,w,h}=frontage.displayWindow,fill=buildingLit?style.window:B.unlitWindow;
  rect(px+x-2,py+y-2,w+4,h+4,B.windowFrame);
  rect(px+x,py+y,w,h,fill);
  rect(px+x+Math.floor(w/2),py+y,1,h,B.windowMullion);
  rect(px+x,py+y+Math.floor(h/2),w,1,B.windowCrossbar);
  rect(px+x-2,py+y+h+1,w+4,2,B.windowSill);
 }
 if(frontage.acUnit){
  const unit=frontage.acUnit,x=px+unit.x,y=py+unit.y,w=unit.w||16,h=unit.h||10;
  rect(x-1,y-1,w+2,h+2,B.facadeShadow);
  rect(x,y,w,h,B.metal);
  rect(x+1,y+1,w-2,h-2,B.windowFrame);
  for(let vent=0;vent<4;vent++)rect(x+3+vent*3,y+2,1,h-4,B.metal);
  rect(x+2,y+h-2,w-4,1,B.windowSill);
  rect(x+w-4,y+h,2,4,B.metal);
 }
 (frontage.neonSigns||[]).forEach(sign=>drawStorefrontNeonSign(sign,px,py));
}

function drawLawn(lawn){
 const x=lawn.x*T,y=lawn.y*T,w=lawn.w*T,h=lawn.h*T;
 rect(x,y,w,h,S.lawn);
 for(let i=0;i<w*h/45;i++){
  const n=hash32(i);
  rect(x+n%(w-1),y+(n>>>16)%(h-1),1,1,S.lawnTuft);
 }
 // Timber fence behind the houses, short iron railings at the outer ends.
 for(let px=x;px<x+w;px+=5){rect(px,y-6,4,11,S.fence);rect(px,y-6,4,1,S.roofEdge)}
 for(const start of [x,x+w-15]){
  rect(start,y+h-9,15,1,S.metal);
  for(let px=start;px<start+15;px+=4)rect(px,y+h-12,1,11,S.metal);
 }
}

function drawStreetFacade(facade,district){
 // A twin reuses an authored house drawing, shifted sideways; it stays decorative.
 const source=facade.copyOf===undefined?null:district.buildings.find(b=>b.id===facade.copyOf);
 if(source){
  const shift=point=>({...point,x:point.x-source.x+facade.x}),door=source.door;
  drawBuilding({...source,x:facade.x,y:facade.y,door:{...door,threshold:shift(door.threshold),outsideSpawn:shift(door.outsideSpawn)}},{lit:false});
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

function drawStreetManhole(manhole){
 const x=manhole.x*T,y=manhole.y*T;
 rect(x+2,y+4,12,8,S.manhole.shadow);
 rect(x+3,y+4,10,7,S.manhole.rim);
 rect(x+4,y+5,8,5,S.manhole.face);
 rect(x+5,y+6,6,3,S.manhole.slot);
 rect(x+6,y+6,4,1,S.manhole.highlight);
 rect(x+6,y+8,4,1,S.manhole.highlight);
 rect(x+4,y+5,1,1,S.manhole.bolt);
 rect(x+11,y+5,1,1,S.manhole.bolt);
}

function drawStreetHydrant(hydrant){
 const x=hydrant.x*T,y=hydrant.y*T;
 rect(x+2,y+12,12,2,S.hydrant.shadow);
 rect(x+4,y+5,8,7,S.hydrant.shadow);
 rect(x+5,y+4,6,7,S.hydrant.body);
 rect(x+4,y+3,8,2,S.hydrant.highlight);
 rect(x+5,y+2,6,2,S.hydrant.body);
 rect(x+6,y+1,4,1,S.hydrant.cap);
 rect(x+6,y+2,4,1,S.hydrant.cap);
 rect(x+2,y+6,4,3,S.hydrant.shadow);
 rect(x+3,y+6,3,2,S.hydrant.body);
 rect(x+11,y+6,3,2,S.hydrant.body);
 rect(x+3,y+7,2,1,S.hydrant.metal);
 rect(x+11,y+7,2,1,S.hydrant.metal);
 rect(x+6,y+5,1,5,S.hydrant.highlight);
 rect(x+9,y+5,1,5,S.hydrant.shadow);
 rect(x+5,y+11,6,1,S.hydrant.metal);
}

function streetPoleAnchor(pole,slot){
 const x=pole.x*T+8;
 const baseY=pole.y*T+8;
 return {x:x+(slot===0?-6:6),y:baseY-(slot===0?70:57)};
}

function drawStreetUtilityWire(wire,poles){
 const from=poles.get(String(wire.from)),to=poles.get(String(wire.to));
 if(!from||!to)return;
 const start=streetPoleAnchor(from,wire.slot),end=streetPoleAnchor(to,wire.slot);
 const midX=(start.x+end.x)/2,midY=(start.y+end.y)/2;
 const drawStroke=(color,width)=>{
  ctx.beginPath();
  ctx.moveTo(start.x,start.y);
  ctx.quadraticCurveTo(midX,midY+wire.sag*2,end.x,end.y);
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke();
 };
 ctx.save();
 ctx.lineCap='round';
 ctx.lineJoin='round';
 drawStroke(S.utilityWireShadow,4);
 drawStroke(S.utilityWire,2);
 ctx.restore();
}

function drawStreetUtilityPole(pole){
 const x=pole.x*T+8,y=pole.y*T+8;
 rect(x-3,y-75,6,77,S.utilityPole.shadow);
 rect(x-1,y-74,3,75,S.utilityPole.body);
 rect(x-1,y-72,1,68,S.utilityPole.highlight);
 rect(x-11,y-71,22,3,S.utilityPole.crossarm);
 rect(x-9,y-74,3,4,S.utilityPole.insulator);
 rect(x+6,y-74,3,4,S.utilityPole.insulator);
 rect(x-9,y-59,18,2,S.utilityPole.crossarm);
 rect(x-7,y-62,3,4,S.utilityPole.insulator);
 rect(x+4,y-62,3,4,S.utilityPole.insulator);
 rect(x-5,y-8,10,3,S.utilityPole.shadow);
}

function drawStreetHazardStripes(feature){
 const x=feature.x*T,y=feature.y*T,w=feature.w*T;
 const plateY=y+1,plateHeight=14;
 rect(x+1,plateY,w-2,plateHeight,S.hazardStripe.shadow);
 rect(x+2,plateY+1,w-4,plateHeight-2,S.hazardStripe.yellow);
 for(let offset=5;offset+8<w-3;offset+=9){
  const stripeX=x+offset;
  poly([
   [stripeX,plateY+1],[stripeX+3,plateY+1],
   [stripeX+8,plateY+plateHeight-1],[stripeX+5,plateY+plateHeight-1]
  ],S.hazardStripe.dark);
 }
 rect(x+3,plateY+1,w-6,1,S.hazardStripe.highlight);
}

function drawStreetLamp(light){
 const x=light.x*T,y=light.y*T;
 const color=paletteColor(light.color,S.lampWarm);
 rect(x+5,y+9,6,3,S.lampHousing);
 rect(x+7,y-22,2,31,S.lampPole);
 rect(x+7,y-24,6,3,S.lampHousing);
 rect(x+9,y-21,5,2,color);
 glowRect(x+9,y-21,5,2,color,12,0.5);
}

export function drawStreetComposition(district=getCurrentDistrict()){
 const scene=district.streetScene;
 if(!scene)return {facades:0,sidewalks:0,paths:0,crossings:0,puddles:0,drains:0,manholes:0,hydrants:0,utilityPoles:0,utilityWires:0,hazardStripes:0,lights:0};
 (scene.sidewalks||[]).forEach(drawStreetSidewalk);
 (scene.lawns||[]).forEach(drawLawn);
 (scene.paths||[]).forEach(path=>{
  rect(path.x*T,path.y*T,path.w*T,path.h*T,S.pavement);
  rect(path.x*T+2,path.y*T,path.w*T-4,path.h*T,S.paving);
  rect(path.x*T+2,path.y*T+2,path.w*T-4,1,S.pavingHighlight);
 });
 (scene.facades||[]).forEach(facade=>drawStreetFacade(facade,district));
 (scene.signs||[]).forEach(drawNeonSign);
 const poles=new Map((scene.utilityPoles||[]).map(pole=>[String(pole.id),pole]));
 (scene.utilityWires||[]).forEach(wire=>drawStreetUtilityWire(wire,poles));
 (scene.crossings||[]).forEach(drawStreetCrossing);
 (scene.drains||[]).forEach(drawStreetDrain);
 (scene.manholes||[]).forEach(drawStreetManhole);
 (scene.hydrants||[]).forEach(drawStreetHydrant);
 (scene.hazardStripes||[]).forEach(drawStreetHazardStripes);
 (scene.lights||[]).forEach(drawStreetLamp);
 (scene.utilityPoles||[]).forEach(drawStreetUtilityPole);
 return {
  facades:(scene.facades||[]).length,sidewalks:(scene.sidewalks||[]).length,
  paths:(scene.paths||[]).length,crossings:(scene.crossings||[]).length,
  puddles:(scene.puddles||[]).length,drains:(scene.drains||[]).length,
  manholes:(scene.manholes||[]).length,hydrants:(scene.hydrants||[]).length,
  utilityPoles:(scene.utilityPoles||[]).length,utilityWires:(scene.utilityWires||[]).length,
  hazardStripes:(scene.hazardStripes||[]).length,lights:(scene.lights||[]).length
 };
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

export function drawBuilding(b,options={}){
 const {x,y,w,h}=b,px=x*T,py=y*T,bw=w*T,bh=h*T;
 const {archetype,windowLights}=createBuildingPresentation(b);
 const style=B.styles[archetype.style];
 if(!style)throw new RangeError('Unknown building palette style: '+String(archetype.style));
 validateBuildingArchitecture(b);
 if(archetype.form==='building-kit'){
  const recipe=BUILDING_RECIPES[archetype.kitRecipe];
  if(!recipe)throw new RangeError('Unknown building-kit recipe: '+String(archetype.kitRecipe));
  drawBuildingKit(px,py,b,recipe);
  return;
 }
 if(archetype.form==='street-house'){
  const doorColumn=b.door.threshold.x-b.x;
  drawTerraceHouse(px,py,options.lit??b.access!=='sealed',bw,bh,doorColumn,b.houseVariant);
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

 const windowY=archetype.frontage?.windowY!==undefined
  ?py+archetype.frontage.windowY
  :(northEntry?py+bh-15:py+15);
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

 if(b.showLabel!==false&&b.exteriorLabel&&archetype.sign){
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
 if(archetype.frontage)drawStorefrontDetails(archetype.frontage,px,py,bw,b.access!=='sealed',style);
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
  const hash=hash32(i+0x2c1b3c6d);
  const x=hash%Math.max(1,worldWidth-6);
  const y=(hash>>>16)%Math.max(1,worldHeight-1);
  // No street litter on top of lawns or the houses standing on them.
  if((district.streetScene?.lawns||[]).some(l=>x+7>l.x*T&&x<(l.x+l.w)*T&&y+2>l.y*T-16&&y<(l.y+l.h)*T))continue;
  rect(x,y,7,2,P.detail);rect(x+2,y-1,3,1,P.detailHighlight);
 }
}
