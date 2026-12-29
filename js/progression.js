'use strict';

// Event consumers own persistent gameplay side effects. Each event is scoped to the
// district where it happened, so switching areas cannot alter another area's progress.
function isCurrentDistrictEvent(payload){
 return !payload?.districtId||payload.districtId===state.activeDistrictId;
}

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
 state.credits+=loot.credits;
 state.journal.push(loot.journal||('Recovered supplies from '+building.roomName+'.'));
 save();
});

onGameEvent(GAME_EVENTS.ENEMY_DEFEATED,({enemyName,reward,roomId,hostileId,districtId}={})=>{
 if(!isCurrentDistrictEvent({districtId})||typeof enemyName!=='string'||!enemyName)return;
 const credits=reward||6;
 state.credits+=credits;
 if(roomId!==undefined&&!state.cleared.includes(roomId))state.cleared.push(roomId);
 if(hostileId&&!state.defeatedHostiles.includes(hostileId))state.defeatedHostiles.push(hostileId);
 state.journal.push(enemyName+' defeated. +'+credits+' credits.');
 save();
});
