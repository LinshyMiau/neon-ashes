'use strict';
// Enemy stats and roaming spawns live here only.
const ENEMIES={
 scout:{name:'Warden Scout',kind:'scout',hp:23,attack:4},
 husk:{name:'Signal Husk',kind:'husk',hp:28,attack:5},
 warden:{name:'Warden Sentinel',kind:'husk',hp:48,attack:7,reward:35,boss:true}
};
const HOSTILES=[{id:'scout',x:8,y:6+MAP_OFFSET,reward:7},{id:'husk',x:12,y:10+MAP_OFFSET,reward:10}];
const fight=(type,extra={})=>startBattle({id:type,...ENEMIES[type],...extra});
function fightRoom(i){
 const encounter=buildings[i]?.room?.encounter;
 if(!encounter)return;
 fight(encounter.enemy,{id:'room'+i,room:i,reward:encounter.reward});
}
function doorForRoom(i){return doors.find(d=>d.room===i)}
function openRoom(i){const door=doorForRoom(i);if(!door)return;state.room=i;state.x=door.insideSpawn.x;state.y=door.insideSpawn.y;save();setScreen('field');say('You entered '+roomNames[i]+'.');if(!state.cleared.includes(i))fightRoom(i);}
function nearestDoor(){return doors.find(d=>Math.abs(d.x-state.x)+Math.abs(d.y-state.y)<=1)}
function nearInteriorExit(){if(state.room===null)return false;const door=doorForRoom(state.room);return !!door&&Math.abs(door.insideExit.x-state.x)+Math.abs(door.insideExit.y-state.y)<=1}
function exitRoom(){const door=doorForRoom(state.room);if(!door)return;state.room=null;state.x=door.outside.x;state.y=door.outside.y;save();say('Back outside '+buildings[door.room].name+'.');render();}
function solid(x,y){if(x<1||x>18||y<1||y>rows-2)return true;if(state.room!==null)return x<1||x>18||y<1||y>rows-2;for(const b of buildings){if(x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h){if(doors.some(d=>d.x===x&&d.y===y))return false;return true}}if(y===0)return true;return false}
function nearRelay(){return relaySpots.findIndex(r=>Math.abs(r.x-state.x)+Math.abs(r.y-state.y)<=1)}
function interact(){
 if(screen!=='field')return;
 if(state.room!==null){
  if(nearInteriorExit()){exitRoom();return}
  const room=buildings[state.room],loot=room?.room?.loot;
  if(loot&&!state.looted.includes(loot.id)&&Math.abs(state.x-loot.x)<=2&&Math.abs(state.y-loot.y)<=1){
   state.looted.push(loot.id);state.credits+=loot.credits;state.journal.push(loot.journal||('Recovered supplies from '+roomNames[state.room]+'.'));save();
   say('Supply crate opened. +'+loot.credits+' credits.');return;
  }
  say('Nothing to interact with here.');return;
 }
 const ri=nearRelay();
 if(ri>=0){
  const relay=relaySpots[ri];
  if(state.relays[ri]){say(relay.name+' is already synchronised.');return}
  state.relays[ri]=true;state.journal.push(relay.name+' synchronised.');save();
  if(relayCount()===relaySpots.length){
   state.gateOpen=true;state.chapter=2;state.journal.push('All relays active. The Warden Gate has opened.');save();setScreen('event');say('A deeper signal answers from the north.');$('dock').style.display='none';
   showDialog('WARDEN RESPONSE','All '+relaySpots.length+' relays are synchronised. The signal is no longer repeating — it is answering. A gate has opened to the north. Something is waiting beyond it.','CONTINUE',()=>{setScreen('field');$('dock').style.display='grid';say('The Warden Gate is open. Reach the northern gate.');});
  }else say(relay.name+' synchronised. '+relayCount()+'/'+relaySpots.length+' relays active.');
  return;
 }
 const d=nearestDoor();if(d){openRoom(d.room);return}
 if(state.gateOpen&&state.y<=2+MAP_OFFSET&&Math.abs(state.x-10)<=1){fight('warden');return}
 say('Move next to a relay, door or gate and press INTERACT.');
}
function move(dx,dy){
 if(screen!=='field')return;
 let nx=state.x+dx,ny=state.y+dy;facing=dx<0?3:dx>0?1:dy<0?0:2;if(solid(nx,ny))return;
 state.x=nx;state.y=ny;walkFrame++;
 if(state.room===null){if(state.gateOpen&&ny===1+MAP_OFFSET&&Math.abs(nx-10)<=1){fight('warden');return}checkHostiles();}
 else{
  const encounter=buildings[state.room]?.room?.encounter,trigger=encounter?.trigger;
  if(nearInteriorExit())say('The exit is behind you. Press INTERACT.');
  else if(trigger&&!state.cleared.includes(state.room)&&state.x>=trigger.x&&state.y>=trigger.y)fightRoom(state.room);
 }
 save();render();
}
function checkHostiles(){const i=HOSTILES.findIndex((h,i)=>state.hostiles[i]&&Math.max(Math.abs(h.x-state.x),Math.abs(h.y-state.y))<=2);if(i>=0){const h=HOSTILES[i];fight(h.id,{reward:h.reward})}}
