// Synchronous, in-memory domain events. Subscribers run in registration order.
// Keep this intentionally small: no queue, persistence, wildcard topics or async handlers.
// Payloads: relayActivated {districtId,relayId}; roomLootCollected {districtId,buildingId,lootId};
// enemyDefeated {districtId,enemyName,reward,roomId?,hostileId?,isBoss,districtExitId?};
// questCompleted {districtId,questId,rewards}; districtCompleted {districtId,chapter}.
export const GAME_EVENTS = Object.freeze({
 RELAY_ACTIVATED: 'relayActivated',
 ROOM_LOOT_COLLECTED: 'roomLootCollected',
 ENEMY_DEFEATED: 'enemyDefeated',
 QUEST_COMPLETED: 'questCompleted',
 DISTRICT_COMPLETED: 'districtCompleted'
});
const gameEventListeners = new Map();

export function onGameEvent(eventName, listener){
 if(!Object.values(GAME_EVENTS).includes(eventName))throw new Error('Unknown game event: '+eventName);
 if(typeof listener!=='function')throw new TypeError('Game event listener must be a function');
 let listeners=gameEventListeners.get(eventName);
 if(!listeners){listeners=new Set();gameEventListeners.set(eventName,listeners)}
 listeners.add(listener);
 let active=true;
 return ()=>{
  if(!active)return;
  active=false;
  listeners.delete(listener);
  if(listeners.size===0)gameEventListeners.delete(eventName);
 };
}

export function emitGameEvent(eventName,payload={}){
 if(!Object.values(GAME_EVENTS).includes(eventName))throw new Error('Unknown game event: '+eventName);
 const listeners=gameEventListeners.get(eventName);
 if(!listeners?.size)return 0;
 const snapshot=[...listeners];
 snapshot.forEach(listener=>listener(payload));
 return snapshot.length;
}
