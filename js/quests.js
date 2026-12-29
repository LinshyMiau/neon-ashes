'use strict';

// Quest content is configuration: objectives listen to domain events, match payload
// fields, and count unique IDs. Add quests here without changing exploration or combat.
const QUESTS = [
 {
  id:'relay-network',
  title:'Restore the relay network',
  requires:[],
  objectives:[
   {
    id:'synchronise-relays',
    label:'Synchronise every relay',
    event:GAME_EVENTS.RELAY_ACTIVATED,
    target:relaySpots.length,
    uniqueBy:'relayId'
   }
  ],
  rewards:[
   {type:'credits',amount:10},
   {type:'item',itemId:'medkit',amount:1}
  ]
 },
 {
  id:'secure-floodline',
  title:'Secure the Floodline',
  requires:['relay-network'],
  objectives:[
   {
    id:'defeat-patrols',
    label:'Defeat the roaming Warden patrols',
    event:GAME_EVENTS.ENEMY_DEFEATED,
    match:{hostileId:HOSTILES.map(hostile=>hostile.id)},
    target:HOSTILES.length,
    uniqueBy:'hostileId'
   },
   {
    id:'recover-caches',
    label:'Recover every building supply cache',
    event:GAME_EVENTS.ROOM_LOOT_COLLECTED,
    match:{lootId:buildings.map(building=>building.room?.loot?.id).filter(Boolean)},
    target:buildings.filter(building=>building.room?.loot).length,
    uniqueBy:'lootId'
   }
  ],
  rewards:[
   {type:'credits',amount:20},
   {type:'item',itemId:'ether',amount:1}
  ]
 },
 {
  id:'warden-sentinel',
  title:'Silence the Warden Sentinel',
  requires:['secure-floodline'],
  objectives:[
   {
    id:'defeat-sentinel',
    label:'Defeat the Warden Sentinel',
    event:GAME_EVENTS.ENEMY_DEFEATED,
    match:{isBoss:true},
    target:1,
    uniqueBy:'enemyName'
   }
  ],
  rewards:[
   {type:'credits',amount:35},
   {type:'item',itemId:'stim',amount:1}
  ]
 }
];

function normalizeQuestState(source=state){
 const saved=source&&typeof source==='object'?source:{};
 const validQuestIds=QUESTS.map(quest=>quest.id);
 state.completedQuests=Array.isArray(saved.completedQuests)
  ?[...new Set(saved.completedQuests.filter(id=>validQuestIds.includes(id)))]
  :[];

 const savedProgress=saved.questProgress&&typeof saved.questProgress==='object'&&!Array.isArray(saved.questProgress)
  ?saved.questProgress:{};
 state.questProgress={};
 QUESTS.forEach(quest=>{
  const savedQuest=savedProgress[quest.id]&&typeof savedProgress[quest.id]==='object'
   ?savedProgress[quest.id]:{};
  const objectiveProgress={};
  quest.objectives.forEach(objective=>{
   const raw=savedQuest[objective.id]&&typeof savedQuest[objective.id]==='object'
    ?savedQuest[objective.id]:{};
   const target=Math.max(1,Math.floor(objective.target));
   const seen=Array.isArray(raw.seen)
    ?[...new Set(raw.seen.filter(value=>typeof value==='string'&&value.length>0))].slice(0,target)
    :[];
   objectiveProgress[objective.id]={
    count:objective.uniqueBy?seen.length:Math.max(0,Math.min(target,Math.floor(Number(raw.count)||0))),
    seen
   };
  });
  state.questProgress[quest.id]=objectiveProgress;
 });
}

function getActiveQuest(){
 return QUESTS.find(quest=>
  !state.completedQuests.includes(quest.id)&&
  quest.requires.every(id=>state.completedQuests.includes(id))
 )||null;
}

function getQuestObjectiveProgress(quest,objective){
 return state.questProgress?.[quest.id]?.[objective.id]||{count:0,seen:[]};
}

function getActiveQuestSummary(){
 const quest=getActiveQuest();
 if(!quest)return null;
 return {
  quest,
  objectives:quest.objectives.map(objective=>({
   ...objective,
   count:getQuestObjectiveProgress(quest,objective).count
  }))
 };
}

function questObjectiveMatches(objective,payload){
 return Object.entries(objective.match||{}).every(([key,expected])=>
  Array.isArray(expected)?expected.includes(payload?.[key]):payload?.[key]===expected
 );
}

function questIsReadyToComplete(quest){
 return quest.requires.every(id=>state.completedQuests.includes(id))&&
  quest.objectives.every(objective=>
   getQuestObjectiveProgress(quest,objective).count>=objective.target
  );
}

function applyQuestRewards(quest){
 const labels=[];
 quest.rewards.forEach(reward=>{
  const amount=Math.max(0,Math.floor(Number(reward.amount)||0));
  if(!amount)return;
  if(reward.type==='credits'){
   state.credits+=amount;
   labels.push(amount+' credits');
  }else if(reward.type==='item'&&itemCatalog.some(item=>item.id===reward.itemId)){
   state.inventory[reward.itemId]=(Number(state.inventory[reward.itemId])||0)+amount;
   const item=itemCatalog.find(entry=>entry.id===reward.itemId);
   labels.push(amount+' '+item.name+(amount===1?'':'s'));
  }
 });
 return labels;
}

// This also allows objectives to be completed before their prerequisite quest unlocks.
// Once prerequisites are met, already-satisfied quests complete in order without losing
// facts the player accomplished earlier in the district.
function completeReadyQuests(){
 let completedOne=true;
 while(completedOne){
  completedOne=false;
  const quest=QUESTS.find(item=>
   !state.completedQuests.includes(item.id)&&questIsReadyToComplete(item)
  );
  if(!quest)continue;
  const rewardLabels=applyQuestRewards(quest);
  state.completedQuests.push(quest.id);
  state.journal.push('Quest complete: '+quest.title+'.');
  if(rewardLabels.length)state.journal.push('Quest rewards: '+rewardLabels.join(', ')+'.');
  emitGameEvent(GAME_EVENTS.QUEST_COMPLETED,{
   questId:quest.id,
   rewards:quest.rewards.map(reward=>({...reward}))
  });
  completedOne=true;
 }
}

function handleQuestDomainEvent(eventName,payload={}){
 let changed=false;
 QUESTS.forEach(quest=>{
  if(state.completedQuests.includes(quest.id))return;
  quest.objectives.forEach(objective=>{
   if(objective.event!==eventName||!questObjectiveMatches(objective,payload))return;
   const progress=state.questProgress[quest.id][objective.id];
   if(progress.count>=objective.target)return;

   const uniqueValue=payload?.[objective.uniqueBy];
   if(uniqueValue===undefined||uniqueValue===null)return;
   const uniqueKey=String(uniqueValue);
   if(progress.seen.includes(uniqueKey))return;

   progress.seen.push(uniqueKey);
   progress.count=Math.min(objective.target,progress.seen.length);
   state.journal.push('Quest progress: '+quest.title+' // '+objective.label+' ('+progress.count+'/'+objective.target+').');
   changed=true;
  });
 });
 if(changed){
  completeReadyQuests();
  save();
 }
}

onGameEvent(GAME_EVENTS.RELAY_ACTIVATED,payload=>handleQuestDomainEvent(GAME_EVENTS.RELAY_ACTIVATED,payload));
onGameEvent(GAME_EVENTS.ROOM_LOOT_COLLECTED,payload=>handleQuestDomainEvent(GAME_EVENTS.ROOM_LOOT_COLLECTED,payload));
onGameEvent(GAME_EVENTS.ENEMY_DEFEATED,payload=>handleQuestDomainEvent(GAME_EVENTS.ENEMY_DEFEATED,payload));

// Populate empty/default saves before load() is first called from main.js.
normalizeQuestState(state);
