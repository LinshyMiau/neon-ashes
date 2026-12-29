import {H,T,W,rows} from './config.js';
import {buildings} from './districts.js';
import {drawEnemy,drawKira} from './draw-actors.js';
import {rect,text} from './draw-primitives.js';
import {ENEMIES,facing,walkFrame} from './explore.js';
import {state} from './state.js';
import {PALETTE} from './render-theme.js';

const C=PALETTE.interiors;

function currentRoom(){
 const room=buildings.find(b=>b.id===state.room);
 return {room,data:room?.room||{}};
}

// Static room shell: floor, walls, panel seams and room title.
export function drawRoomEnvironment(){
 const {room}=currentRoom();
 if(!room)return;
 rect(0,0,W,H,C.background);rect(12,12,296,H-24,C.floor);rect(17,17,286,H-34,C.wall);
 for(let x=22;x<300;x+=20)rect(x,20,1,H-40,C.wallPanel);
 for(let y=24;y<H-20;y+=20)rect(20,y,280,1,C.floorLine);
 rect(20,20,280,16,C.header);text(room.roomName,160,31,C.title,9,'center');
}

// Furniture and room dressing sit on their own layer above the shell.
export function drawRoomProps(){
 const deskY=rows-13;
 for(let i=0;i<5;i++){let x=35+i*52;rect(x,53,22,18,C.windowFrame);rect(x+2,55,18,14,C.windowGlass);rect(x+10,55,1,14,C.windowDivider)}
 rect(48,deskY*T+5,55,24,C.desk);rect(51,deskY*T,49,6,C.deskTop);rect(200,deskY*T+22,66,26,C.bench);rect(205,deskY*T+17,56,6,C.benchTop);
}

// Loot and exits are interactable world objects, separate from furniture and actors.
export function drawRoomInteractables(){
 const {room,data}=currentRoom();
 if(!room)return;
 const loot=data.loot;
 if(loot&&!state.looted.includes(loot.id)){
  rect(loot.x*T,loot.y*T,15,12,C.lootCrate);rect(loot.x*T+2,loot.y*T-2,11,3,C.lootLid);rect(loot.x*T+7,loot.y*T,2,8,C.lootLatch);
 }
 const exit=room.door.insideExit;rect(exit.x*T-18,exit.y*T-8,36,12,C.exitFrame);rect(exit.x*T-7,exit.y*T-7,14,11,C.exitDoor);text('EXIT',exit.x*T,exit.y*T-11,C.exitLabel,6,'center');
}

// Characters are a distinct final world-actor layer.
export function drawRoomActors(){
 const {room,data}=currentRoom();
 if(!room)return;
 const encounter=data.encounter;
 if(encounter?.position&&!state.cleared.includes(room.id)){
  const enemy=ENEMIES[encounter.enemy];
  if(enemy)drawEnemy(encounter.position.x*T+8,encounter.position.y*T+8,enemy.kind);
 }
 drawKira(state.x*T+8,state.y*T+11,facing,walkFrame);
}

// Compatibility helper for callers that want the complete interior as one pass.
export function drawRoom(){
 drawRoomEnvironment();drawRoomProps();drawRoomInteractables();drawRoomActors();
}
