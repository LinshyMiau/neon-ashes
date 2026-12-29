import {itemCatalog} from './data.js';
import {getDistrictById} from './district-data.js';
import {GAME_EVENTS,emitGameEvent,onGameEvent} from './events.js';
import {save,state} from './state.js';

// Quests can be district-bound or world-spanning. Event payloads carry districtId;
// leaving districtId off a quest lets its objectives listen across the whole game.
const FLOODLINE_QUEST_DATA=getDistrictById('floodline-09');
const QUESTS = [
 {
  id:'relay-network',districtId:'floodline-09',
  title:'Restore the relay network',
  requires:[],
  objectives:[
   {
    id:'synchronise-relays',
    label:'Synchronise every relay',
    event:GAME_EVENTS.RELAY_ACTIVATED,
    target:FLOODLINE_QUEST_DATA.relays.length,
    uniqueBy:'relayId'
   }
  ],
  rewards:[
   {type:'credits',amount:10},
   {type:'item',itemId:'medkit',amount:1}
  ]
 },
 {
  id:'secure-floodline',districtId:'floodline-09',
  title:'Secure the Floodline',
  requires:['relay-network'],
  objectives:[
   {
    id:'defeat-patrols',
    label:'Defeat the roaming Warden patrols',
    event:GAME_EVENTS.ENEMY_DEFEATED,
    match:{hostileId:FLOODLINE_QUEST_DATA.hostiles.map(hostile=>hostile.id)},
    target:FLOODLINE_QUEST_DATA.hostiles.length,
    uniqueBy:'hostileId'
   },
   {
    id:'recover-caches',
    label:'Recover every building supply cache',
    event:GAME_EVENTS.ROOM_LOOT_COLLECTED,
    match:{lootId:FLOODLINE_QUEST_DATA.buildings.map(building=>building.room?.loot?.id).filter(Boolean)},
    target:FLOODLINE_QUEST_DATA.buildings.filter(building=>building.room?.loot).length,
    uniqueBy:'lootId'
   }
  ],
  rewards:[
   {type:'credits',amount:20},
   {type:'item',itemId:'ether',amount:1}
  ]
 },
 {
  id:'warden-sentinel',districtId:'floodline-09',
  title:'Silence the Warden Sentinel',
  requires:['secure-floodline'],
  objectives:[
   {
    id:'defeat-sentinel',
    label:'Defeat the Warden Sentinel',
    event:GAME_EVENTS.ENEMY_DEFEATED,
    match:{districtExitId:'warden-gate'},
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

function questObjectiveTarget(objective){
 const value=Number(objective.target);
 return Number.isFinite(value)?Math.max(1,Math.floor(value)):1;
}

export function normalizeQuestState(source=state){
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
   const target=questObjectiveTarget(objective);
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
  (!quest.districtId||quest.districtId===state.activeDistrictId)&&
  !state.completedQuests.includes(quest.id)&&
  quest.requires.every(id=>state.completedQuests.includes(id))
 )||null;
}

function getQuestObjectiveProgress(quest,objective){
 return state.questProgress?.[quest.id]?.[objective.id]||{count:0,seen:[]};
}

export function getActiveQuestSummary(){
 const quest=getActiveQuest();
 if(!quest)return null;
 return {
  quest,
  objectives:quest.objectives.map(objective=>({
   ...objective,
   target:questObjectiveTarget(objective),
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
   getQuestObjectiveProgress(quest,objective).count>=questObjectiveTarget(objective)
  );
}

function applyQuestRewards(quest){
 const labels=[];
 quest.rewards.forEach(reward=>{
  const rawAmount=Number(reward.amount);
  const amount=Number.isFinite(rawAmount)?Math.max(0,Math.floor(rawAmount)):0;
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

export function completeReadyQuests(eventDistrictId=state.activeDistrictId){
 let completedOne=true;
 while(completedOne){
  completedOne=false;
  const quest=QUESTS.find(item=>
   (!item.districtId||item.districtId===eventDistrictId)&&
   !state.completedQuests.includes(item.id)&&questIsReadyToComplete(item)
  );
  if(!quest)continue;
  const rewardLabels=applyQuestRewards(quest);
  state.completedQuests.push(quest.id);
  state.journal.push('Quest complete: '+quest.title+'.');
  if(rewardLabels.length)state.journal.push('Quest rewards: '+rewardLabels.join(', ')+'.');
  emitGameEvent(GAME_EVENTS.QUEST_COMPLETED,{
   districtId:quest.districtId||eventDistrictId,
   questId:quest.id,rewards:quest.rewards.map(reward=>({...reward}))
  });
  completedOne=true;
 }
}

function handleQuestDomainEvent(eventName,payload={}){
 let changed=false;
 QUESTS.forEach(quest=>{
  const eventDistrictId=payload?.districtId;
  if(!getDistrictById(eventDistrictId))return;
  if(quest.districtId&&quest.districtId!==eventDistrictId)return;
  if(state.completedQuests.includes(quest.id))return;
  quest.objectives.forEach(objective=>{
   if(objective.event!==eventName||!questObjectiveMatches(objective,payload))return;
   const progress=state.questProgress[quest.id][objective.id];
   const target=questObjectiveTarget(objective);
   if(progress.count>=target)return;
   if(objective.uniqueBy){
    const uniqueValue=payload?.[objective.uniqueBy];
    if(uniqueValue===undefined||uniqueValue===null)return;
    // World-spanning quests prefix IDs to avoid collisions between districts.
    const uniqueKey=quest.districtId?String(uniqueValue):String(eventDistrictId)+':'+String(uniqueValue);
    if(progress.seen.includes(uniqueKey))return;
    progress.seen.push(uniqueKey);
    progress.count=Math.min(target,progress.seen.length);
   }else{
    progress.count=Math.min(target,progress.count+1);
   }
   state.journal.push('Quest progress: '+quest.title+' // '+objective.label+' ('+progress.count+'/'+target+').');
   changed=true;
  });
 });
 if(changed){
  completeReadyQuests(payload?.districtId);
  save();
 }
}

// Quest subscriptions are installed after progression and district consumers.
let questEventsInitialized=false;
export function initializeQuestEvents(){
 if(questEventsInitialized)return false;
 questEventsInitialized=true;
 Object.values(GAME_EVENTS).forEach(eventName=>
  onGameEvent(eventName,payload=>handleQuestDomainEvent(eventName,payload))
 );
 return true;
}
