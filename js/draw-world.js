import {H,T,W,ctx} from './config.js';
import {HOSTILES,buildings,relaySpots} from './districts.js';
import {drawEnemy,drawGate,drawKira,drawRelay} from './draw-actors.js';
import {drawBuilding,drawGround,drawProps,drawRain} from './draw-environment.js';
import {drawRoom} from './draw-interiors.js';
import {rect} from './draw-primitives.js';
import {ENEMIES,facing,walkFrame} from './explore.js';
import {isRelayActive,state} from './state.js';

// Top-level field-scene composition only; delegates detail to focused drawing modules.

export function drawWorld(){
 rect(0,0,W,H,'#0b1821');ctx.save();
 // Camera follows Kira while preserving the same world geometry used by the map.
 const cameraX=Math.round(W/2-(state.x*T+8)),cameraY=Math.round(H/2-(state.y*T+11));
 ctx.translate(cameraX,cameraY);
 if(state.room===null){
  drawGround();
  buildings.forEach(drawBuilding);
  drawProps();
  relaySpots.forEach(r=>{
   if(!isRelayActive(r))drawRelay(r);
   else{rect(r.x*T+6,r.y*T+6,4,4,'#39857c');rect(r.x*T+7,r.y*T+7,2,2,'#c7ffe6')}
  });
  drawGate();
  HOSTILES.forEach(hostile=>{
   if(!state.defeatedHostiles.includes(hostile.id))drawEnemy(hostile.x*T+8,hostile.y*T+9,ENEMIES[hostile.enemy].kind);
  });
  drawKira(state.x*T+8,state.y*T+11,facing,walkFrame);
 }else{
  drawRoom();
 }
 ctx.restore();drawRain();
}
