import {H,T,W,ctx} from './config.js';
import {getCurrentDistrict,HOSTILES,buildings,relaySpots} from './districts.js';
import {drawEnemy,drawGate,drawKira,drawRelay} from './draw-actors.js';
import {drawBuilding,drawGround,drawProps,drawRain} from './draw-environment.js';
import {drawRoomActors,drawRoomEnvironment,drawRoomInteractables,drawRoomProps} from './draw-interiors.js';
import {drawLightingPass} from './draw-lighting.js';
import {drawWetStreaks} from './draw-textures.js';
import {rect} from './draw-primitives.js';
import {ENEMIES,facing,walkFrame} from './explore.js';
import {isRelayActive,state} from './state.js';
import {PALETTE,paletteColor} from './render-theme.js';
import {renderSceneLayers} from './render-scene.js';

// Each named pass has its own canvas save/restore boundary. World-space passes
// share a camera offset; screen-space lighting and atmosphere never inherit it.
function drawLayerIsolated(layer,cameraX,cameraY){
 ctx.save();
 try{
  if(layer.space==='world')ctx.translate(cameraX,cameraY);
  layer.draw();
 }finally{
  ctx.restore();
 }
}

function sceneProfile(district,interiorRoom){
 if(!interiorRoom)return district.rendering||{};
 return interiorRoom.room?.rendering||{};
}

function drawReflections(profile,district,interior){
 const settings=profile.reflections;
 if(!settings||settings.enabled===false)return;
 const options={
  count:settings.count??12,
  opacity:settings.opacity??0.14,
  color:paletteColor(settings.color,PALETTE.glassReflection),
  seed:Number(settings.seed??0)
 };
 if(!interior){
  (district.map?.roads||[]).forEach((road,index)=>{
   drawWetStreaks(road.x*T,road.y*T,road.w*T,road.h*T,{...options,seed:options.seed+index});
  });
 }else{
  drawWetStreaks(20,40,W-40,H-60,options);
 }
}

function sceneLightingSurfaces(district,interiorRoom,cameraX,cameraY,interior){
 if(interior&&interiorRoom){
  const layout=interiorRoom.room?.layout||{};
  const inset=Number(layout.wallInset??17);
  return [{
   x:inset,y:inset,width:W-inset*2,height:H-inset*2,
   material:layout.floorMaterial||'polishedConcrete',
   wetness:layout.floorWetness??0.04,response:0.82
  }];
 }
 const surfaces=[];
 for(const road of district.map?.roads||[]){
  surfaces.push({
   x:road.x*T+cameraX,y:road.y*T+cameraY,width:road.w*T,height:road.h*T,
   material:road.material||'asphalt',wetness:road.wetness??0.18,response:road.response??1
  });
 }
 for(const building of district.buildings||[]){
  surfaces.push({
   x:building.x*T+3+cameraX,y:building.y*T+12+cameraY,
   width:building.w*T-6,height:building.h*T-16,
   material:'facade',wetness:0.025,response:0.72
  });
 }
 return surfaces;
}

function drawLighting(profile,cameraX,cameraY,surfaces){
 const settings=profile.lighting;
 if(!settings||settings.enabled===false)return;
 const lights=(Array.isArray(settings.lights)?settings.lights:[]).map(light=>({
  ...light,
  color:paletteColor(light.color,PALETTE.neonCyan),
  x:Number(light.x)+(light.space==='screen'?0:cameraX),
  y:Number(light.y)+(light.space==='screen'?0:cameraY)
 }));
 drawLightingPass({
  width:W,height:H,
  ambientColor:paletteColor(settings.ambientColor,PALETTE.void),
  ambientOpacity:settings.ambientOpacity??0,
  lights,
  surfaces,
  vignetteOpacity:settings.vignetteOpacity??0
 });
}

// Camera offset intentionally matches the legacy field framing. The shared
// camera model is ready for larger maps; today's world still fits one viewport.
export function drawWorld(){
 const district=getCurrentDistrict();
 const interiorRoom=state.room===null?null:buildings.find(building=>building.id===state.room);
 const interior=state.room!==null;
 const profile=sceneProfile(district,interiorRoom);
 const cameraX=Math.round(W/2-(state.x*T+8));
 const cameraY=Math.round(H/2-(state.y*T+11));
 const sceneSpace=interior?'screen':'world';
 const lightingSurfaces=sceneLightingSurfaces(district,interiorRoom,cameraX,cameraY,interior);

 const layers=[
  {id:'background',space:'screen',draw:()=>rect(0,0,W,H,PALETTE.exterior.background)},
  {id:'environment',space:sceneSpace,draw:interior?drawRoomEnvironment:drawGround},
  {id:'reflections',space:sceneSpace,draw:()=>drawReflections(profile,district,interior)},
  {id:'buildings',space:'world',draw:()=>{if(!interior)buildings.forEach(drawBuilding)}},
  {id:'props',space:sceneSpace,draw:interior?drawRoomProps:drawProps},
  {id:'interactables',space:sceneSpace,draw:()=>{
   if(interior)drawRoomInteractables();
   else{
    relaySpots.forEach(r=>{
     if(!isRelayActive(r))drawRelay(r);
     else{rect(r.x*T+6,r.y*T+6,4,4,PALETTE.exterior.relays.activeFill);rect(r.x*T+7,r.y*T+7,2,2,PALETTE.exterior.relays.activeCore)}
    });
    drawGate();
   }
  }},
  {id:'actors',space:sceneSpace,draw:()=>{
   if(interior)drawRoomActors();
   else{
    HOSTILES.forEach(hostile=>{
     if(!state.defeatedHostiles.includes(hostile.id))drawEnemy(hostile.x*T+8,hostile.y*T+9,ENEMIES[hostile.enemy].kind);
    });
    drawKira(state.x*T+8,state.y*T+11,facing,walkFrame);
   }
  }},
  {id:'lighting',space:'screen',draw:()=>drawLighting(profile,cameraX,cameraY,lightingSurfaces)},
  {id:'atmosphere',space:'screen',draw:()=>{
   if(!interior||profile.atmosphere?.enabled){
    const atmosphere=profile.atmosphere||{};
    drawRain({...atmosphere,color:paletteColor(atmosphere.color,PALETTE.exterior.rain)});
   }
  }}
 ];
 renderSceneLayers(layers,layer=>drawLayerIsolated(layer,cameraX,cameraY));
}
