'use strict';
// Enemy definitions and roaming positions live here once. Progress is tracked by hostile ID.
const ENEMIES={
 scout:{name:'Warden Scout',kind:'scout',hp:23,attack:4},
 husk:{name:'Signal Husk',kind:'husk',hp:28,attack:5},
 warden:{name:'Warden Sentinel',kind:'husk',hp:48,attack:7,reward:35,boss:true}
};
const HOSTILES=[{id:'floodline-scout',enemy:'scout',x:8,y:6+MAP_OFFSET,reward:7},{id:'market-husk',enemy:'husk',x:12,y:10+MAP_OFFSET,reward:10}];
const fight=(type,extra={})=>startBattle({id:type,...ENEMIES[type],...extra});
function buildingById(id){return buildings.find(b=>b.id===id)}
function fightRoom(id){
 const building=buildingById(id),encounter=building?.room?.encounter;
 if(!encounter||!ENEMIES[encounter.enemy])return;
 fight(encounter.enemy,{id:'room'+building.id,room:building.id,reward:encounter.reward});
}
function doorForRoom(id){return buildingById(id)?.door||null}
function openRoom(id){
 const building=buildingById(id),door=building?.door;
 if(!building?.room||!door)return;
 state.room=id;state.x=door.insideSpawn.x;state.y=door.insideSpawn.y;save();setScreen('field');say('You entered '+building.roomName+'.');
 if(!state.cleared.includes(id))fightRoom(id);
}
function nearestDoor(){return buildings.find(b=>b.room&&Math.abs(b.door.threshold.x-state.x)+Math.abs(b.door.threshold.y-state.y)<=1)||null}
function nearInteriorExit(){const door=doorForRoom(state.room);return !!door&&Math.abs(door.insideExit.x-state.x)+Math.abs(door.insideExit.y-state.y)<=1}
function exitRoom(){
 const building=buildingById(state.room),door=building?.door;
 if(!building||!door)return;
 state.room=null;state.x=door.outsideSpawn.x;state.y=door.outsideSpawn.y;save();say('Back outside '+building.name+'.');render();
}
function solid(x,y){
 if(x<1||x>18||y<1||y>rows-2)return true;
 if(state.room!==null)return false;
 return buildings.some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
}
function nearRelay(){return relaySpots.find(r=>Math.abs(r.x-state.x)+Math.abs(r.y-state.y)<=1)||null}
function interact(){
 if(screen!=='field')return;
 if(state.room!==null){
  if(nearInteriorExit()){exitRoom();return}
  const building=buildingById(state.room),loot=building?.room?.loot;
  if(loot&&!state.looted.includes(loot.id)&&Math.abs(state.x-loot.x)<=2&&Math.abs(state.y-loot.y)<=1){
   state.looted.push(loot.id);state.credits+=loot.credits;state.journal.push(loot.journal||('Recovered supplies from '+building.roomName+'.'));save();
   say('Supply crate opened. +'+loot.credits+' credits.');return;
  }
  say('Nothing to interact with here.');return;
 }
 const relay=nearRelay();
 if(relay){
  if(isRelayActive(relay)){say(relay.name+' is already synchronised.');return}
  state.activeRelays.push(relay.id);state.journal.push(relay.name+' synchronised.');save();
  if(allRelaysActive()){
   state.chapter=2;state.journal.push('All relays active. The Warden Gate has opened.');save();setScreen('event');say('A deeper signal answers from the north.');$('dock').style.display='none';
   showDialog('WARDEN RESPONSE','All '+relaySpots.length+' relays are synchronised. The signal is no longer repeating — it is answering. A gate has opened to the north. Something is waiting beyond it.','CONTINUE',()=>{setScreen('field');$('dock').style.display='grid';say('The Warden Gate is open. Reach the northern gate.');});
  }else say(relay.name+' synchronised. '+relayCount()+'/'+relaySpots.length+' relays active.');
  return;
 }
 const building=nearestDoor();if(building){openRoom(building.id);return}
 if(allRelaysActive()&&state.y<=2+MAP_OFFSET&&Math.abs(state.x-10)<=1){fight('warden');return}
 say('Move next to a relay, door or gate and press INTERACT.');
}
function move(dx,dy){
 if(screen!=='field')return;
 let nx=state.x+dx,ny=state.y+dy;facing=dx<0?3:dx>0?1:dy<0?0:2;if(solid(nx,ny))return;
 state.x=nx;state.y=ny;walkFrame++;
 if(state.room===null){
  if(allRelaysActive()&&ny===1+MAP_OFFSET&&Math.abs(nx-10)<=1){fight('warden');return}
  checkHostiles();
 }else{
  const encounter=buildingById(state.room)?.room?.encounter,trigger=encounter?.trigger;
  if(nearInteriorExit())say('The exit is behind you. Press INTERACT.');
  else if(trigger&&!state.cleared.includes(state.room)&&state.x>=trigger.x&&state.y>=trigger.y)fightRoom(state.room);
 }
 save();render();
}
function checkHostiles(){
 const hostile=HOSTILES.find(h=>!state.defeatedHostiles.includes(h.id)&&Math.max(Math.abs(h.x-state.x),Math.abs(h.y-state.y))<=2);
 if(hostile)fight(hostile.enemy,{reward:hostile.reward,hostileId:hostile.id});
}
