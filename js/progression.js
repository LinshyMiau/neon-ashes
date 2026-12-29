import {HOSTILES,buildings,getCurrentDistrict,relaySpots} from './districts.js';
import {GAME_EVENTS,onGameEvent} from './events.js';
import {isRelayActive,save,state} from './state.js';

// Event consumers own persistent local progression. Every gameplay event carries the
// district where it happened so an event can never mutate the currently selected area by accident.
function isCurrentDistrictEvent(payload){
 return payload?.districtId===state.activeDistrictId;
}

function enemyDefeatAlreadyApplied({roomId,hostileId,districtExitId}){
 if(hostileId&&state.defeatedHostiles.includes(hostileId))return true;
 if(roomId!==undefined&&state.cleared.includes(roomId))return true;
 if(districtExitId){
  const exit=getCurrentDistrict().exits?.find(item=>item.id===districtExitId);
  if(exit?.completionMilestoneId&&state.completedMilestones.includes(exit.completionMilestoneId))return true;
 }
 return false;
}

let progressionEventsInitialized=false;
export function initializeProgressionEvents(){
 if(progressionEventsInitialized)return false;
 progressionEventsInitialized=true;
onGameEvent(GAME_EVENTS.RELAY_ACTIVATED,({relayId,districtId}={})=>{
 if(!isCurrentDistrictEvent({districtId}))return;
 const relay=relaySpots.find(item=>item.id===relayId);
 if(!relay||isRelayActive(relay))return;
 state.activeRelays.push(relay.id);
 state.journal.push(relay.name+' synchronised.');
 save();
});

onGameEvent(GAME_EVENTS.ROOM_LOOT_COLLECTED,({buildingId,lootId,districtId}={})=>{
 if(!isCurrentDistrictEvent({districtId}))return;
 const building=buildings.find(item=>item.id===buildingId);
 const loot=building?.room?.loot;
 if(!building||state.room!==buildingId||!loot||loot.id!==lootId||state.looted.includes(lootId))return;
 state.looted.push(loot.id);
 state.credits+=Math.max(0,Number(loot.credits)||0);
 state.journal.push(loot.journal||('Recovered supplies from '+building.roomName+'.'));
 save();
});

onGameEvent(GAME_EVENTS.ENEMY_DEFEATED,({enemyName,reward,roomId,hostileId,districtExitId,districtId}={})=>{
 if(!isCurrentDistrictEvent({districtId})||typeof enemyName!=='string'||!enemyName)return;
 if(hostileId&&!HOSTILES.some(item=>item.id===hostileId))return;
 if(roomId!==undefined&&!buildings.some(item=>item.id===roomId))return;
 if(districtExitId&&!getCurrentDistrict().exits?.some(item=>item.id===districtExitId))return;
 if(enemyDefeatAlreadyApplied({roomId,hostileId,districtExitId}))return;

 const credits=Number.isFinite(Number(reward))?Math.max(0,Math.floor(Number(reward))):6;
 state.credits+=credits;
 if(roomId!==undefined&&!state.cleared.includes(roomId))state.cleared.push(roomId);
 if(hostileId&&!state.defeatedHostiles.includes(hostileId))state.defeatedHostiles.push(hostileId);
 state.journal.push(enemyName+' defeated. +'+credits+' credits.');
 save();
});

 return true;
}
