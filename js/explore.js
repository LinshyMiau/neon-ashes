import {startBattle} from './battle.js';
import {$,rows} from './config.js';
import {showDialog} from './dialog.js';
import {HOSTILES,activateDistrictExit,buildings,findDistrictExitAt,getCurrentDistrict,isDistrictExitUnlocked,relaySpots} from './districts.js';
import {render} from './draw-screens.js';
import {GAME_EVENTS,emitGameEvent} from './events.js';
import {isRelayActive,relayCount,save,say,screen,setScreen,state} from './state.js';

// Player movement animation state is owned by exploration.
export let walkFrame=0,facing=2;
// Enemy types describe reusable combatants. District placement lives in DISTRICTS.
export const ENEMIES={
 scout:{name:'Warden Scout',kind:'scout',hp:23,attack:4},
 husk:{name:'Signal Husk',kind:'husk',hp:28,attack:5},
 warden:{name:'Warden Sentinel',kind:'husk',hp:48,attack:7,reward:35,boss:true}
};
export const fight=(type,extra={})=>startBattle({id:type,...ENEMIES[type],...extra});
function buildingById(id){return buildings.find(b=>b.id===id)}
function fightRoom(id){
 const building=buildingById(id),encounter=building?.room?.encounter;
 if(!encounter||!ENEMIES[encounter.enemy])return;
 fight(encounter.enemy,{id:'room'+building.id,room:building.id,reward:encounter.reward});
}
export function doorForRoom(id){return buildingById(id)?.door||null}
function openRoom(id){
 const building=buildingById(id),door=building?.door;
 if(!building?.room||!door)return;
 state.room=id;state.x=door.insideSpawn.x;state.y=door.insideSpawn.y;save();setScreen('field');say('You entered '+building.roomName+'.');
 if(!state.cleared.includes(id))fightRoom(id);
}
function nearestBuilding(){return buildings.find(b=>b.door&&Math.abs(b.door.threshold.x-state.x)+Math.abs(b.door.threshold.y-state.y)<=1)||null}
function nearInteriorExit(){const door=doorForRoom(state.room);return !!door&&Math.abs(door.insideExit.x-state.x)+Math.abs(door.insideExit.y-state.y)<=1}
function exitRoom(){
 const building=buildingById(state.room),door=building?.door;
 if(!building||!door)return;
 state.room=null;state.x=door.outsideSpawn.x;state.y=door.outsideSpawn.y;save();say('Back outside '+building.name+'.');render();
}
export function solid(x,y){
 if(state.room!==null)return x<1||x>18||y<1||y>rows-2;
 const bounds=getCurrentDistrict().world?.movementBounds||{x:1,y:1,width:18,height:Math.max(1,rows-2)};
 if(x<bounds.x||x>=bounds.x+bounds.width||y<bounds.y||y>=bounds.y+bounds.height)return true;
 const inside=(r,px,py)=>px>=r.x&&px<r.x+r.w&&py>=r.y&&py<r.y+r.h;
 // A save made inside a decorative facade can still walk out of it.
 return buildings.some(b=>inside(b,x,y))||(getCurrentDistrict().streetScene?.facades||[]).some(f=>inside(f,x,y)&&!inside(f,state.x,state.y));
}
function nearRelay(){return relaySpots.find(r=>Math.abs(r.x-state.x)+Math.abs(r.y-state.y)<=1)||null}
export function interact(){
 if(screen!=='field')return;
 if(state.room!==null){
  if(nearInteriorExit()){exitRoom();return}
  const building=buildingById(state.room),loot=building?.room?.loot;
  if(loot&&!state.looted.includes(loot.id)&&Math.abs(state.x-loot.x)<=2&&Math.abs(state.y-loot.y)<=1){
   emitGameEvent(GAME_EVENTS.ROOM_LOOT_COLLECTED,{districtId:state.activeDistrictId,buildingId:building.id,lootId:loot.id});
   say('Supply crate opened. +'+loot.credits+' credits.');return;
  }
  say('Nothing to interact with here.');return;
 }
 const relay=nearRelay();
 if(relay){
  if(isRelayActive(relay)){say(relay.name+' is already synchronised.');return}
  const exits=getCurrentDistrict().exits||[];
  const previouslyUnlocked=new Set(exits.filter(isDistrictExitUnlocked).map(exit=>exit.id));
  emitGameEvent(GAME_EVENTS.RELAY_ACTIVATED,{districtId:state.activeDistrictId,relayId:relay.id});
  const newlyUnlocked=exits.find(exit=>
   !previouslyUnlocked.has(exit.id)&&isDistrictExitUnlocked(exit)&&exit.openedMessage
  );
  if(newlyUnlocked){
   setScreen('event');say('A new route is available.');$('dock').style.display='none';
   showDialog(newlyUnlocked.openedTitle||'ROUTE UNLOCKED',newlyUnlocked.openedMessage,'CONTINUE',()=>{
    setScreen('field');$('dock').style.display='grid';say(newlyUnlocked.name+' is now accessible.');
   });
  }else say(relay.name+' synchronised. '+relayCount()+'/'+relaySpots.length+' relays active.');
  return;
 }
 const building=nearestBuilding();
 if(building){
  if(building.room)openRoom(building.id);
  else say('The entrance to '+building.name+' is sealed.');
  return;
 }
 const exit=findDistrictExitAt();
 if(exit){activateDistrictExit(exit);return}
 say('Move beside an available objective, doorway or district exit and press INTERACT.');
}
export function move(dx,dy){
 if(screen!=='field')return;
 let nx=state.x+dx,ny=state.y+dy;facing=dx<0?3:dx>0?1:dy<0?0:2;if(solid(nx,ny))return;
 state.x=nx;state.y=ny;walkFrame++;
 if(state.room===null){
  const exit=findDistrictExitAt(nx,ny,true);
  if(exit){activateDistrictExit(exit);save();render();return}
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
