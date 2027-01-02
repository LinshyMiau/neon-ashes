import {H,T,W,ctx,WORLD_COLS,WORLD_ROWS} from './config.js';
import {getCurrentDistrict,HOSTILES,buildings,relaySpots} from './districts.js';
import {drawEnemy,drawGate,drawKira,drawRelay} from './draw-actors.js';
import {drawBuilding,drawGround,drawProps,drawRain,drawStreetComposition} from './draw-environment.js';
import {drawRoomActors,drawRoomEnvironment,drawRoomInteractables,drawRoomProps} from './draw-interiors.js';
import {drawAtmospherePass,drawLightingPass} from './draw-lighting.js';
import {drawWetLightReflection,drawWetStreaks} from './draw-textures.js';
import {rect} from './draw-primitives.js';
import {ENEMIES,facing,walkFrame} from './explore.js';
import {isRelayActive,state} from './state.js';
import {PALETTE,paletteColor} from './render-theme.js';
import {renderSceneLayers} from './render-scene.js';
import {createFollowCamera} from './render-camera.js';

// Each named pass has its own canvas save/restore boundary. Every world-space
// pass receives the same bounded camera transform; screen-space passes do not.
function drawLayerIsolated(layer,camera,zoom){
 ctx.save();
 try{
  if(layer.space==='world'||layer.id==='lighting')ctx.scale(zoom,zoom);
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
  const roads=district.map?.roads||[];
  roads.forEach((road,index)=>{
   drawWetStreaks(road.x*T,road.y*T,road.w*T,road.h*T,{...options,seed:options.seed+index});
  });

  // Project nearby world lights onto their closest road surface. Keeping this in
  // the world-space reflections pass makes the streaks move with the camera.
  (profile.lighting?.lights||[]).forEach((light,index)=>{
   if(light.space==='screen')return;
   const lightX=Number(light.x),lightY=Number(light.y),radius=Number(light.radius);
   if(![lightX,lightY,radius].every(Number.isFinite)||radius<=0)return;
   let nearest=null;
   roads.forEach(road=>{
    if(road.axis!=='horizontal'&&road.axis!=='vertical')return;
    const left=road.x*T,top=road.y*T,right=left+road.w*T,bottom=top+road.h*T;
    const x=Math.max(left+2,Math.min(right-2,lightX));
    const y=Math.max(top+2,Math.min(bottom-2,lightY));
    const distance=Math.hypot(lightX-x,lightY-y);
    if(distance<=radius*0.9&&(!nearest||distance<nearest.distance))nearest={x,y,distance,axis:road.axis};
   });
   if(!nearest)return;
   drawWetLightReflection(nearest.x,nearest.y,nearest.axis,paletteColor(light.color,PALETTE.glassReflection),{
    length:light.reflectionLength??28,
    count:light.reflectionCount??4,
    spread:light.reflectionSpread??7,
    opacity:light.reflectionOpacity??0.1,
    seed:options.seed+index*17
   });
  });
 }else{
  drawWetStreaks(20,40,W-40,H-60,options);
 }
}

export function sceneLightingSurfaces(district,interiorRoom,camera,interior){
 const surfaces=[];
 const viewportWidth=camera?.viewport?.width??W;
 const viewportHeight=camera?.viewport?.height??H;
 const add=(x,y,width,height,options={})=>{
  if(![x,y,width,height].every(Number.isFinite)||width<=0||height<=0)return;
  if(x+width<=0||y+height<=0||x>=viewportWidth||y>=viewportHeight)return;
  surfaces.push({
   x,y,width,height,material:options.material||'asphalt',
   wetness:options.wetness??0,response:options.response??1
  });
 };
 if(interior&&interiorRoom){
  const layout=interiorRoom.room?.layout||{};
  const inset=Number(layout.wallInset??17);
  add(inset,inset,W-inset*2,H-inset*2,{
   material:layout.floorMaterial||'interiorTile',wetness:layout.floorWetness??0,response:0.9
  });
  return surfaces;
 }
 for(const road of district.map?.roads||[]){
  add(road.x*T+camera.offsetX,road.y*T+camera.offsetY,road.w*T,road.h*T,{
   material:road.material||'asphalt',wetness:road.wetness??0,response:road.lightResponse??0.7
  });
 }
 for(const building of district.buildings||[]){
  const worldX=building.x*T,worldY=building.y*T;
  if(building.archetype==='floodline-street-house'){
   const wallTop=(building.y+building.h)*T-22;
   const wallBottom=(building.y+building.h)*T-4;
   add(worldX+8+camera.offsetX,wallTop+2+camera.offsetY,building.w*T-20,wallBottom-wallTop-3,{
    material:'facade',wetness:building.wetness??0,response:building.lightResponse??0.55
   });
  }else{
   add(worldX+3+camera.offsetX,worldY+12+camera.offsetY,building.w*T-6,building.h*T-16,{
    material:building.material||'facade',wetness:building.wetness??0,response:building.lightResponse??0.55
   });
  }
 }
 const scene=district.streetScene||{};
 // Streetlamp pools are clipped to authored grass and paving, not the asphalt.
 for(const lawn of scene.lawns||[]){
  add(lawn.x*T+camera.offsetX,lawn.y*T+camera.offsetY,lawn.w*T,lawn.h*T,{
   material:'concrete',wetness:0,response:lawn.lightResponse??0.8
  });
 }
 for(const path of scene.paths||[]){
  add(path.x*T+camera.offsetX,path.y*T+camera.offsetY,path.w*T,path.h*T,{
   material:path.material||'pavement',wetness:0,response:path.lightResponse??0.35
  });
 }
 for(const facade of scene.facades||[]){
  const x=facade.x*T+camera.offsetX,y=facade.y*T+camera.offsetY;
  const wallTop=y+facade.h*T-18,wallBottom=y+facade.h*T-4;
  add(x+7,wallTop,facade.w*T-14,wallBottom-wallTop,{
   material:facade.material||'facade',wetness:facade.wetness??0,response:facade.lightResponse??0.5
  });
 }
 for(const sidewalk of scene.sidewalks||[]){
  add(sidewalk.x*T+camera.offsetX+1,sidewalk.y*T+camera.offsetY+3,
   sidewalk.w*T-2,sidewalk.h*T-6,{
    material:sidewalk.material||'pavement',wetness:sidewalk.wetness??0,response:sidewalk.lightResponse??0.35
   });
 }
 return surfaces;
}

function drawLighting(profile,camera,surfaces,zoom){
 const settings=profile.lighting;
 if(!settings||settings.enabled===false)return;
 const lights=(Array.isArray(settings.lights)?settings.lights:[]).map(light=>({
  ...light,
  color:paletteColor(light.color,PALETTE.neonCyan),
  x:Number(light.x)+(light.space==='screen'?0:camera.offsetX),
  y:Number(light.y)+(light.space==='screen'?0:camera.offsetY)
 }));
 drawLightingPass({
  width:W/zoom,height:H/zoom,ambientColor:paletteColor(settings.ambientColor,PALETTE.void),
  ambientOpacity:settings.ambientOpacity??0,lights,surfaces,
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
 const lookDirection={
  0:{x:0,y:-1}, // north
  1:{x:1,y:0},  // east
  2:{x:0,y:1},  // south
  3:{x:-1,y:0}  // west
 }[facing]||{x:0,y:0};
 const lookAhead=Math.max(10,Math.min(22,Math.round(Math.min(W,H)*0.06)));
 // Street view is magnified so houses and people read clearly on a phone.
 const zoom=interior?1:1.5;
 const actorX=state.x*T+8,actorY=state.y*T+11;
 const camera=interior
  ?{offsetX:0,offsetY:0}
  :createFollowCamera({
   viewportWidth:W/zoom,viewportHeight:H/zoom,
   worldWidth:dimensions.cols*T,worldHeight:dimensions.rows*T,
   actorX,actorY,
   lookAheadX:lookDirection.x*lookAhead,
   lookAheadY:lookDirection.y*lookAhead,
   anchorX:0.5,anchorY:0.55
  });
 const lightingSurfaces=sceneLightingSurfaces(district,interiorRoom,camera,interior);
 const sceneSpace=interior?'screen':'world';

 const layers=[
  {id:'background',space:'screen',draw:()=>rect(0,0,W,H,PALETTE.exterior.background)},
  {id:'environment',space:sceneSpace,draw:interior?drawRoomEnvironment:()=>{drawGround(district);drawStreetComposition(district)}},
  {id:'reflections',space:sceneSpace,draw:()=>drawReflections(profile,district,interior)},
  {id:'buildings',space:'world',draw:()=>{if(!interior)buildings.forEach(building=>drawBuilding(building,{player:{x:state.x,y:state.y},district}))}},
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
  {id:'lighting',space:'screen',draw:()=>drawLighting(profile,camera,lightingSurfaces,zoom)},
  {id:'atmosphere',space:'screen',draw:()=>{
   if(!interior||profile.atmosphere?.enabled){
    const atmosphere=profile.atmosphere||{};
    const haze=atmosphere.haze||{};
    if(haze.enabled!==false){
     drawAtmospherePass({
      width:W,height:H,
      hazeColor:paletteColor(haze.color,PALETTE.exterior.weather.haze),
      hazeOpacity:haze.opacity??0,
      horizon:haze.horizon??0.42
     });
    }
    const layers=Array.isArray(atmosphere.rainLayers)?atmosphere.rainLayers:null;
    if(layers?.length){
     layers.forEach(layer=>drawRain({
      ...layer,
      color:paletteColor(layer.color,PALETTE.exterior.rain)
     }));
    }else{
     drawRain({...atmosphere,color:paletteColor(atmosphere.color,PALETTE.exterior.rain)});
    }
   }
  }}
 ];
 renderSceneLayers(layers,layer=>drawLayerIsolated(layer,camera,zoom));
}
