import {H,T,W,rows} from './config.js';
import {buildings} from './districts.js';
import {drawEnemy,drawKira} from './draw-actors.js';
import {rect,text} from './draw-primitives.js';
import {ENEMIES,facing,walkFrame} from './explore.js';
import {state} from './state.js';
import {MATERIALS,PALETTE,paletteColor} from './render-theme.js';
import {drawMaterialSurface} from './draw-textures.js';

const C=PALETTE.interiors;

const FURNITURE_DRAWERS=Object.freeze({
 windowRow:(fixture,colors)=>{
  const count=Number(fixture.count??5),spacing=Number(fixture.spacing??3.25);
  if(!Number.isInteger(count)||count<1||count>10||!Number.isFinite(spacing)||spacing<=0)throw new RangeError('Invalid window-row configuration.');
  const {x,y}=fixturePosition(fixture);
  for(let i=0;i<count;i++){
   const wx=x+i*spacing*T;
   rect(wx-2,y-2,14,13,colors.windowFrame);
   rect(wx,y,10,8,colors.windowGlass);
   rect(wx+4,y,2,8,colors.windowDivider);
   rect(wx,y+4,10,1,colors.windowDivider);
   rect(wx-2,y+9,14,2,colors.windowFrame);
  }
 },
 desk:(fixture,colors)=>{
  const {x,y}=fixturePosition(fixture);
  rect(x,y+5,55,24,colors.desk);
  rect(x+3,y,49,6,colors.deskTop);
  rect(x+7,y+9,2,18,colors.deskShadow);
  rect(x+45,y+9,2,18,colors.deskShadow);
 },
 bench:(fixture,colors)=>{
  const {x,y}=fixturePosition(fixture);
  rect(x,y+22,66,26,colors.bench);
  rect(x+5,y+17,56,6,colors.benchTop);
  rect(x+6,y+29,3,15,colors.deskShadow);
  rect(x+57,y+29,3,15,colors.deskShadow);
 },
 medicalBed:(fixture,colors)=>{
  const {x,y}=fixturePosition(fixture),width=Number(fixture.width??46);
  if(!Number.isFinite(width)||width<28||width>90)throw new RangeError('Invalid medical-bed width.');
  rect(x+2,y+15,width,6,colors.furnitureShadow);
  rect(x,y+7,width,12,colors.bedFrame);
  rect(x+3,y+3,width-6,8,colors.bedSheet);
  rect(x+5,y+4,Math.min(12,width-10),5,colors.bedPillow);
  rect(x+4,y+19,3,8,colors.bedLeg);
  rect(x+width-7,y+19,3,8,colors.bedLeg);
 },
 medicalCabinet:(fixture,colors)=>{
  const {x,y}=fixturePosition(fixture);
  rect(x,y,25,38,colors.cabinetShadow);
  rect(x+2,y+2,21,34,colors.cabinet);
  rect(x+5,y+5,15,12,colors.cabinetHighlight);
  rect(x+5,y+20,15,12,colors.cabinetHighlight);
  rect(x+17,y+10,1,3,colors.cabinetHandle);
  rect(x+17,y+25,1,3,colors.cabinetHandle);
 },
 sofa:(fixture,colors)=>{
  const {x,y}=fixturePosition(fixture),width=Number(fixture.width??58);
  rect(x+2,y+19,width,5,colors.furnitureShadow);
  rect(x,y+7,width,17,colors.sofa);
  rect(x+3,y+3,width-6,9,colors.sofaBack);
  rect(x+4,y+12,Math.floor((width-10)/2),8,colors.sofaSeat);
  rect(x+width/2+1,y+12,Math.floor((width-10)/2),8,colors.sofaSeat);
  rect(x+2,y+18,4,8,colors.sofaLeg);
  rect(x+width-6,y+18,4,8,colors.sofaLeg);
 },
 coffeeTable:(fixture,colors)=>{
  const {x,y}=fixturePosition(fixture),width=Number(fixture.width??42);
  rect(x+3,y+12,width-6,3,colors.furnitureShadow);
  rect(x,y+5,width,6,colors.tableTop);
  rect(x+4,y+11,3,7,colors.tableLeg);
  rect(x+width-7,y+11,3,7,colors.tableLeg);
 },
 bookshelf:(fixture,colors)=>{
  const {x,y}=fixturePosition(fixture),height=Number(fixture.height??48);
  rect(x+2,y+3,30,height,colors.furnitureShadow);
  rect(x,y,30,height-3,colors.shelfBacking);
  for(let shelfY=8;shelfY<height-5;shelfY+=14){
   rect(x+1,y+shelfY,28,2,colors.shelf);
   rect(x+4,y+shelfY-7,4,7,colors.bookA);
   rect(x+10,y+shelfY-6,4,6,colors.bookB);
   rect(x+17,y+shelfY-8,5,8,colors.bookC);
   rect(x+24,y+shelfY-5,3,5,colors.bookA);
  }
 },
 sideboard:(fixture,colors)=>{
  const {x,y}=fixturePosition(fixture),width=Number(fixture.width??43);
  rect(x+2,y+19,width,4,colors.furnitureShadow);
  rect(x,y+5,width,16,colors.sideboard);
  rect(x+3,y+8,Math.floor(width/2)-4,10,colors.sideboardPanel);
  rect(x+Math.floor(width/2)+1,y+8,Math.floor(width/2)-4,10,colors.sideboardPanel);
  rect(x+Math.floor(width/2)-1,y+7,2,12,colors.sideboardTrim);
 },
 readingDesk:(fixture,colors)=>{
  const {x,y}=fixturePosition(fixture);
  rect(x,y+7,54,5,colors.deskTop);
  rect(x+3,y+12,48,15,colors.desk);
  rect(x+7,y+27,3,8,colors.deskShadow);
  rect(x+44,y+27,3,8,colors.deskShadow);
  rect(x+34,y+2,12,4,colors.paper);
  rect(x+19,y+3,10,3,colors.paperHighlight);
 }
});

export const ROOM_STYLE_IDS=Object.freeze(Object.keys(C.styles));
export const ROOM_FURNITURE_KINDS=Object.freeze(Object.keys(FURNITURE_DRAWERS));

function currentRoom(){
 const room=buildings.find(b=>b.id===state.room);
 const data=room?.room||{};
 const styleId=data.style||'stationOffice';
 const style=C.styles[styleId];
 if(room&&!style)throw new RangeError('Unknown interior palette style: '+String(styleId));
 return {room,data,colors:style?{...C,...style}:C};
}

function fixturePosition(fixture){
 const x=Number(fixture.x);
 const y=fixture.yFromBottom!==undefined
  ?rows-Number(fixture.yFromBottom)
  :Number(fixture.y);
 if(!Number.isFinite(x)||!Number.isFinite(y))throw new TypeError('Furniture fixtures require finite x and y/yFromBottom positions.');
 return {x:x*T,y:y*T};
}

function normalizeLayoutFeature(feature,label){
 const x=Number(feature.x);
 const y=feature.yFromBottom!==undefined?rows-Number(feature.yFromBottom):Number(feature.y);
 const width=Number(feature.width),height=Number(feature.height);
 const color=paletteColor(feature.color);
 if(![x,y,width,height].every(Number.isFinite)||width<=0||height<=0||!color){
  throw new TypeError('Invalid '+label+' room layout feature; use tile geometry and a valid palette colour path.');
 }
 let border=null;
 if(feature.borderColor){
  border=paletteColor(feature.borderColor);
  const size=Number(feature.borderSize??1);
  if(!border||!Number.isFinite(size)||size<=0)throw new TypeError('Invalid room layout feature border.');
  border={color:border,size};
 }
 return {x,y,width,height,color,border};
}

function drawLayoutFeatures(features,label){
 if(features===undefined)return;
 if(!Array.isArray(features))throw new TypeError(label+' must be an array.');
 for(const feature of features){
  const item=normalizeLayoutFeature(feature,label);
  rect(item.x*T,item.y*T,item.width*T,item.height*T,item.color);
  if(item.border){
   const {color,size}=item.border;
   rect(item.x*T,item.y*T,item.width*T,size,color);
   rect(item.x*T,(item.y+item.height)*T-size,item.width*T,size,color);
   rect(item.x*T,item.y*T,size,item.height*T,color);
   rect((item.x+item.width)*T-size,item.y*T,size,item.height*T,color);
  }
 }
}

// Validate room appearance records independently of gameplay and drawing.
export function validateRoomVisuals(room){
 if(!room||typeof room!=='object')throw new TypeError('Room visual data must be an object.');
 if(!ROOM_STYLE_IDS.includes(room.style))throw new RangeError('Unknown interior palette style: '+String(room.style));
 const layout=room.layout||{};
 if(layout.floorMaterial!==undefined&&!MATERIALS[layout.floorMaterial]){
  throw new RangeError('Unknown room floor material: '+String(layout.floorMaterial));
 }
 for(const key of ['floorWetness','textureOpacity']){
  if(layout[key]!==undefined&&(!Number.isFinite(Number(layout[key]))||Number(layout[key])<0||Number(layout[key])>1)){
   throw new RangeError('Room '+key+' must be between 0 and 1.');
  }
 }
 for(const key of ['panelSpacingX','floorLineSpacingY']){
  if(layout[key]!==undefined&&(!Number.isFinite(Number(layout[key]))||Number(layout[key])<8||Number(layout[key])>80)){
   throw new RangeError('Invalid room layout '+key+'.');
  }
 }
 for(const key of ['floorFeatures','wallFeatures']){
  if(layout[key]!==undefined){
   if(!Array.isArray(layout[key]))throw new TypeError(key+' must be an array.');
   layout[key].forEach(feature=>normalizeLayoutFeature(feature,key));
  }
 }
 if(!Array.isArray(room.furniture))throw new TypeError('Room furniture must be an array.');
 for(const fixture of room.furniture){
  if(!fixture||!ROOM_FURNITURE_KINDS.includes(fixture.kind))throw new RangeError('Unknown room furniture kind: '+String(fixture?.kind));
  fixturePosition(fixture);
 }
 return true;
}

// Static room shell. Geometry is data-driven, including seam spacing and optional
// floor/wall accents; shell colours are selected by the room's named palette style.
export function drawRoomEnvironment(){
 const {room,data,colors}=currentRoom();
 if(!room)return;
 const layout=data.layout||{};
 const floorInset=Number(layout.floorInset??12),wallInset=Number(layout.wallInset??17);
 const panelSpacing=Number(layout.panelSpacingX??20),floorSpacing=Number(layout.floorLineSpacingY??20);
 if(![floorInset,wallInset,panelSpacing,floorSpacing].every(Number.isFinite)||
    floorInset<0||wallInset<floorInset||panelSpacing<8||floorSpacing<8){
  throw new RangeError('Invalid room shell geometry.');
 }
 rect(0,0,W,H,colors.background);
 rect(floorInset,floorInset,W-floorInset*2,H-floorInset*2,colors.floor);
 rect(wallInset,wallInset,W-wallInset*2,H-wallInset*2,colors.wall);
 drawMaterialSurface(wallInset,wallInset,W-wallInset*2,H-wallInset*2,{
  material:layout.floorMaterial||'interiorTile',
  seed:(Number.isSafeInteger(Number(room.id))?Number(room.id):401)+401,
  wetness:layout.floorWetness??0,opacity:layout.textureOpacity??0.62
 });
 for(let x=Number(layout.panelStartX??22);x<W-wallInset;x+=panelSpacing)rect(x,20,1,H-40,colors.wallPanel);
 for(let y=Number(layout.floorLineStartY??24);y<H-wallInset;y+=floorSpacing)rect(20,y,W-40,1,colors.floorLine);
 // Floor accents are layered after the shell so rugs remain visible inside the room.
 drawLayoutFeatures(layout.floorFeatures,'floorFeatures');
 drawLayoutFeatures(layout.wallFeatures,'wallFeatures');
 const header=layout.header||{x:20,y:20,width:280,height:16,titleY:31};
 rect(header.x,header.y,header.width,header.height,colors.header);
 text(room.roomName,header.x+header.width/2,header.titleY,colors.title,9,'center');
}

// Furniture and room dressing are interpreted from room.furniture records.
export function drawRoomProps(){
 const {room,data,colors}=currentRoom();
 if(!room)return;
 const furniture=data.furniture||[];
 if(!Array.isArray(furniture))throw new TypeError('Room furniture must be an array.');
 for(const fixture of furniture){
  const draw=FURNITURE_DRAWERS[fixture.kind];
  if(!draw)throw new RangeError('Unknown room furniture kind: '+String(fixture.kind));
  fixturePosition(fixture);
  draw(fixture,colors);
 }
}

// Loot and exits stay gameplay interactables, not furniture or static scenery.
export function drawRoomInteractables(){
 const {room,data,colors}=currentRoom();
 if(!room)return;
 const loot=data.loot;
 if(loot&&!state.looted.includes(loot.id)){
  rect(loot.x*T,loot.y*T,15,12,colors.lootCrate);rect(loot.x*T+2,loot.y*T-2,11,3,colors.lootLid);rect(loot.x*T+7,loot.y*T,2,8,colors.lootLatch);
 }
 const exit=room.door.insideExit;
 rect(exit.x*T-18,exit.y*T-8,36,12,colors.exitFrame);
 rect(exit.x*T-7,exit.y*T-7,14,11,colors.exitDoor);
 text('EXIT',exit.x*T,exit.y*T-11,colors.exitLabel,6,'center');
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
