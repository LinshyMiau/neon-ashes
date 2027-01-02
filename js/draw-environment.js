import {H,T,W,WORLD_COLS,WORLD_ROWS,ctx} from './config.js';
import {getCurrentDistrict} from './districts.js';
import {animationTime,noise,poly,rect,text,glowRect} from './draw-primitives.js';
import {drawTerraceHouse} from './draw-house.js';
import {drawBuildingKit,BUILDING_RECIPES,resolveBuildingKitTheme} from './building-kit.js';
import {PALETTE,paletteColor} from './render-theme.js';
import {resolveBuildingPalette} from './district-styles.js';
import {drawMaterialSurface} from './draw-textures.js';
import {resolveBuildingArchetype,validateBuildingArchitecture,PROP_ARCHETYPES,PROP_KINDS} from './environment-archetypes.js';

const G = PALETTE.exterior.ground;
const P = PALETTE.exterior.props;
const S = PALETTE.exterior.streetscape;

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
 ctx.strokeStyle=options.color||PALETTE.exterior.rain;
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

function drawNeonSign({x,y,letters,color}){
 const tone=paletteColor(color,S.lampWarm),nx=x*T+3,nh=letters.length*6+3,ny=y*T-nh;
 glowRect(nx,ny,9,nh,tone,10,0.35);
 rect(nx,ny,9,nh,S.streetSignShadow);
 rect(nx,ny,1,nh,tone);rect(nx+8,ny,1,nh,tone);
 [...letters].forEach((letter,i)=>text(letter,nx+4.5,ny+7+i*6,tone,6,'center'));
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
 if(!Number.isSafeInteger(facade.copyOf)){
  throw new TypeError('Street-scene facades must reference an authored building with copyOf.');
 }
 const source=district.buildings.find(building=>building.id===facade.copyOf);
 if(!source)throw new RangeError('Street-scene facade "'+String(facade.id)+'" references missing building "'+facade.copyOf+'".');
 const shift=point=>({...point,x:point.x-source.x+facade.x}),door=source.door;
 drawBuilding({
  ...source,x:facade.x,y:facade.y,
  door:{...door,threshold:shift(door.threshold),outsideSpawn:shift(door.outsideSpawn)}
 },{lit:false,district});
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

export function resolveBuildingKitRecipe(building){
 const archetype=resolveBuildingArchetype(building);
 const recipe=BUILDING_RECIPES[archetype.kitRecipe];
 if(!recipe||!Array.isArray(recipe.roofEquipment)){
  throw new RangeError('Building archetype "'+archetype.id+'" references an unknown kit recipe "'+archetype.kitRecipe+'".');
 }
 try{resolveBuildingKitTheme(recipe);}
 catch(error){throw new RangeError('Building archetype "'+archetype.id+'" has an invalid theme: '+error.message);}
 return {archetype,recipe};
}

export function drawBuilding(building,options={}){
 const {archetype,recipe}=resolveBuildingKitRecipe(building);
 validateBuildingArchitecture(building);
 const district=options.district??getCurrentDistrict();
 const configuredThemeOverride=district?.rendering?.buildingThemes?.[recipe.id]??null;
 const paletteId=district?.rendering?.visualStyle?.paletteId;
 let themeOverride=configuredThemeOverride;
 if(themeOverride==null&&paletteId!=null){
  const selectedPalette=resolveBuildingPalette(paletteId);
  const baseTheme=resolveBuildingKitTheme(recipe);
  themeOverride={
   ...baseTheme,
   palette:{
    ...baseTheme.palette,
    streetscape:selectedPalette.material.streetscape,
    houseDetails:selectedPalette.material.houseDetails
   }
  };
 }
 const {x,y,w,h}=building,px=x*T,py=y*T;
 if(archetype.form==='street-house'){
  drawTerraceHouse(px,py,options.lit??building.access!=='sealed',w*T,h*T,
   building.door.threshold.x-building.x,building.houseVariant,themeOverride);
  return;
 }
 if(archetype.form!=='building-kit'){
  throw new RangeError('Unsupported building form "'+String(archetype.form)+'".');
 }
 drawBuildingKit(px,py,building,recipe,themeOverride);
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
