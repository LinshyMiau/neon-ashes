'use strict';

// Domain-event consumers own journal and persistent progression side effects.
// Exploration and battle report what happened; these handlers update the saved world state.

onGameEvent(GAME_EVENTS.RELAY_ACTIVATED,({relayId}={})=>{
 const relay=relaySpots.find(item=>item.id===relayId);
 if(!relay||isRelayActive(relay))return;

 state.activeRelays.push(relay.id);
 state.journal.push(relay.name+' synchronised.');

 if(allRelaysActive()&&state.chapter<2){
  state.chapter=2;
  state.journal.push('All relays active. The Warden Gate has opened.');
 }
 save();
});

onGameEvent(GAME_EVENTS.ROOM_LOOT_COLLECTED,({buildingId,lootId}={})=>{
 const building=buildings.find(item=>item.id===buildingId);
 const loot=building?.room?.loot;
 if(!building||state.room!==buildingId||!loot||loot.id!==lootId||state.looted.includes(lootId))return;

 state.looted.push(loot.id);
 state.credits+=loot.credits;
 state.journal.push(loot.journal||('Recovered supplies from '+building.roomName+'.'));
 save();
});

onGameEvent(GAME_EVENTS.ENEMY_DEFEATED,({enemyName,reward,roomId,hostileId,isBoss}={})=>{
 if(typeof enemyName!=='string'||!enemyName)return;
 const credits=reward||6;
 state.credits+=credits;
 if(roomId!==undefined&&!state.cleared.includes(roomId))state.cleared.push(roomId);
 if(hostileId&&!state.defeatedHostiles.includes(hostileId))state.defeatedHostiles.push(hostileId);
 state.journal.push(enemyName+' defeated. +'+credits+' credits.');
 if(isBoss){
  state.chapter=3;
  state.journal.push('The Warden Sentinel fell. The gate beyond the Floodline is open.');
 }
 save();
});
