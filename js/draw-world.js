'use strict';

// Top-level field-scene composition only; delegates detail to focused drawing modules.
// Classic script: functions intentionally share the game's global scope.

function drawWorld(){
 rect(0,0,W,H,'#0b1821');ctx.save();
 // Camera follows Kira while preserving the same world geometry used by the map.
 const cameraX=Math.round(W/2-(state.x*T+8)),cameraY=Math.round(H/2-(state.y*T+11));
 ctx.translate(cameraX,cameraY);
 if(state.room===null){
  drawGround();
  buildings.forEach(drawBuilding);
  drawProps();
  relaySpots.forEach((r,i)=>{
   if(!state.relays[i])drawRelay(r,i);
   else{rect(r.x*T+6,r.y*T+6,4,4,'#39857c');rect(r.x*T+7,r.y*T+7,2,2,'#c7ffe6')}
  });
  drawGate();
  const host=[{x:8,y:6+MAP_OFFSET,alive:state.hostiles[0]},{x:12,y:10+MAP_OFFSET,alive:state.hostiles[1]}];
  host.forEach((e,i)=>{if(e.alive)drawEnemy(e.x*T+8,e.y*T+9,i?'husk':'scout')});
  drawKira(state.x*T+8,state.y*T+11,facing,walkFrame);
 }else{
  drawRoom();
 }
 ctx.restore();drawRain();
}
