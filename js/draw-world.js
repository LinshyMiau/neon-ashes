import {H,T,W,ctx,WORLD_COLS,WORLD_ROWS} from './config.js';
import {getCurrentDistrict,HOSTILES,buildings,relaySpots} from './districts.js';
import {drawEnemy,drawGate,drawKira,drawRelay} from './draw-actors.js';
import {drawBuilding,drawGround,drawProps,drawRain,drawStreetComposition} from './draw-environment.js';
import {drawRoomActors,drawRoomEnvironment,drawRoomInteractables,drawRoomProps} from './draw-interiors.js';
import {drawLightingPass} from './draw-lighting.js';
import {drawWetStreaks} from './draw-textures.js';
import {rect} from './draw-primitives.js';
import {ENEMIES,facing,walkFrame} from './explore.js';
import {isRelayActive,state} from './state.js';
import {PALETTE,paletteColor} from './render-theme.js';
import {renderSceneLayers} from './render-scene.js';
import {createCamera} from './render-camera.js';

// Each named pass has its own canvas save/restore boundary. Every world-space
// pass receives the same bounded camera transform; screen-space passes do not.
function drawLayerIsolated(layer,camera){
 ctx.save();
 try{
  if(layer.space==='world')ctx.translate(camera.offsetX,camera.offsetY);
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

function drawLighting(profile,camera){
 const settings=profile.lighting;
 if(!settings||settings.enabled===false)return;
 const lights=(Array.isArray(settings.lights)?settings.lights:[]).map(light=>({
  ...light,
  color:paletteColor(light.color,PALETTE.neonCyan),
  x:Number(light.x)+(light.space==='screen'?0:camera.offsetX),
  y:Number(light.y)+(light.space==='screen'?0:camera.offsetY)
 }));
 drawLightingPass({
  width:W,height:H,
  ambientColor:paletteColor(settings.ambientColor,PALETTE.void),
  ambientOpacity:settings.ambientOpacity??0,
  lights,
  vignetteOpacity:settings.vignetteOpacity??0
 });
}

// Field positions are stable world coordinates. Viewport size only affects the
// camera window; the underlying district and player tile never move on rotation.
export function drawWorld(){
 const district=getCurrentDistrict();
 const interiorRoom=state.room===null?null:buildings.find(building=>building.id===state.room);
 const interior=state.room!==null;
 const profile=sceneProfile(district,interiorRoom);
 const dimensions=district.world||{cols:WORLD_COLS,rows:WORLD_ROWS};
 const camera=interior
  ?{offsetX:0,offsetY:0}
  :createCamera({
   viewportWidth:W,viewportHeight:H,
   worldWidth:dimensions.cols*T,worldHeight:dimensions.rows*T,
   targetX:state.x*T+8,targetY:state.y*T+11
  });
 const sceneSpace=interior?'screen':'world';

 const layers=[
  {id:'background',space:'screen',draw:()=>rect(0,0,W,H,PALETTE.exterior.background)},
  {id:'environment',space:sceneSpace,draw:interior?drawRoomEnvironment:()=>{drawGround(district);drawStreetComposition(district)}},
  {id:'reflections',space:sceneSpace,draw:()=>drawReflections(profile,district,interior)},
  {id:'buildings',space:'world',draw:()=>{if(!interior)buildings.forEach(building=>drawBuilding(building,{player:{x:state.x,y:state.y}}))}},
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
  {id:'lighting',space:'screen',draw:()=>drawLighting(profile,camera)},
  {id:'atmosphere',space:'screen',draw:()=>{
   if(!interior||profile.atmosphere?.enabled){
    const atmosphere=profile.atmosphere||{};
    drawRain({...atmosphere,color:paletteColor(atmosphere.color,PALETTE.exterior.rain)});
   }
  }}
 ];
 renderSceneLayers(layers,layer=>drawLayerIsolated(layer,camera));
}
