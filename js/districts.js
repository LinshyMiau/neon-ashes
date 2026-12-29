import {$} from './config.js';
import {showDialog} from './dialog.js';
import {DEFAULT_DISTRICT_ID,DISTRICTS,getDistrictById} from './district-data.js';
import {GAME_EVENTS,emitGameEvent,onGameEvent} from './events.js';
import {fight} from './explore.js';
import {completeReadyQuests} from './quests.js';
import {allRelaysActive,hpUI,save,say,setScreen,state} from './state.js';

// Active content references are runtime views owned by the district registry.
export let buildings=[],relaySpots=[],HOSTILES=[];

export function getCurrentDistrict(){return getDistrictById(state.activeDistrictId)||getDistrictById(DEFAULT_DISTRICT_ID)||DISTRICTS[0]}

function applyDistrictContent(id){
 const district=getDistrictById(id);
 if(!district)return false;
 buildings=district.buildings||[];
 relaySpots=district.relays||[];
 HOSTILES=district.hostiles||[];
 return true;
}

function normalizeDistrictProgress(district,raw={}){
 const source=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
 const unique=(values,valid)=>Array.isArray(values)?[...new Set(values.filter(value=>valid(value)))]:[];
 const relayIds=new Set((district.relays||[]).map(item=>item.id));
 const hostileIds=new Set((district.hostiles||[]).map(item=>item.id));
 const buildingIds=new Set((district.buildings||[]).map(item=>item.id));
 const lootIds=new Set((district.buildings||[]).map(item=>item.room?.loot?.id).filter(Boolean));
 const milestoneIds=new Set((district.milestones||[]).map(item=>item.id));
 return {
  activeRelays:unique(source.activeRelays,id=>relayIds.has(id)),
  defeatedHostiles:unique(source.defeatedHostiles,id=>hostileIds.has(id)),
  cleared:unique(source.cleared,id=>buildingIds.has(id)),
  looted:unique(source.looted,id=>lootIds.has(id)),
  completedMilestones:unique(source.completedMilestones,id=>milestoneIds.has(id))
 };
}

export function captureActiveDistrictProgress(){
 if(!state||!getDistrictById(state.activeDistrictId))return;
 if(!state.districtProgress||typeof state.districtProgress!=='object')state.districtProgress={};
 state.districtProgress[state.activeDistrictId]=normalizeDistrictProgress(getCurrentDistrict(),{
  activeRelays:state.activeRelays,defeatedHostiles:state.defeatedHostiles,
  cleared:state.cleared,looted:state.looted,completedMilestones:state.completedMilestones
 });
}

function restoreActiveDistrictProgress(){
 const district=getCurrentDistrict();
 const progress=normalizeDistrictProgress(district,state.districtProgress?.[district.id]);
 state.activeRelays=progress.activeRelays;
 state.defeatedHostiles=progress.defeatedHostiles;
 state.cleared=progress.cleared;
 state.looted=progress.looted;
 state.completedMilestones=progress.completedMilestones;
}

export function initializeDistrictState(saved=state){
 const source=saved&&typeof saved==='object'?saved:{};
 const requestedId=getDistrictById(source.activeDistrictId)?source.activeDistrictId:DEFAULT_DISTRICT_ID;
 state.activeDistrictId=requestedId;
 applyDistrictContent(requestedId);
 const savedMap=source.districtProgress&&typeof source.districtProgress==='object'&&!Array.isArray(source.districtProgress)
  ?source.districtProgress:{};
 state.districtProgress={};
 DISTRICTS.forEach(district=>{
  if(savedMap[district.id])state.districtProgress[district.id]=normalizeDistrictProgress(district,savedMap[district.id]);
 });
 // Only the current district-keyed save format is accepted; legacy root arrays are ignored.
 const activeSource=savedMap[requestedId]||{};
 state.districtProgress[requestedId]=normalizeDistrictProgress(getCurrentDistrict(),activeSource);
 restoreActiveDistrictProgress();
 state.chapter=Math.max(Number(state.chapter)||1,Number(getCurrentDistrict().chapter)||1);
 state.completedDistricts=Array.isArray(source.completedDistricts)
  ?[...new Set(source.completedDistricts.filter(id=>!!getDistrictById(id)))]
  :[];
 state.pendingDistrictCompletion=null;
 state.lastDistrictCompletion=null;
}

function transitionToDistrict(id){
 const destination=getDistrictById(id);
 if(!destination||id===state.activeDistrictId)return false;
 captureActiveDistrictProgress();
 state.activeDistrictId=destination.id;
 applyDistrictContent(destination.id);
 restoreActiveDistrictProgress();
 state.room=null;
 const movement=destination.world?.movementBounds;
 state.x=destination.entry?.x??(movement?Math.floor(movement.x+(movement.width-1)/2):10);
 state.y=destination.entry?.y??(movement?Math.floor(movement.y+(movement.height-1)/2):7);
 state.chapter=Math.max(Number(state.chapter)||1,Number(destination.chapter)||1);
 state.journal.push('Entered '+destination.name+'.');
 if(typeof completeReadyQuests==='function')completeReadyQuests(destination.id);
 save();
 setScreen('field');
 hpUI();
 say('Entering '+destination.name+'.');
 return true;
}

function districtPayloadMatches(match,payload){
 return Object.entries(match||{}).every(([key,expected])=>
  Array.isArray(expected)?expected.includes(payload?.[key]):payload?.[key]===expected
 );
}

function isDistrictConditionMet(condition){
 if(!condition)return true;
 if(condition.type==='all'||condition.type==='any'){
  const conditions=condition.conditions;
  if(!Array.isArray(conditions)||!conditions.length)return false;
  return condition.type==='all'?conditions.every(isDistrictConditionMet):conditions.some(isDistrictConditionMet);
 }
 if(condition.type==='allRelaysActive')return allRelaysActive();
 if(condition.type==='districtComplete')return state.completedDistricts.includes(state.activeDistrictId);
 if(condition.type==='milestoneComplete')return state.completedMilestones.includes(condition.id);
 if(condition.type==='questComplete')return state.completedQuests.includes(condition.id);
 if(condition.type==='allHostilesDefeated')return HOSTILES.every(hostile=>state.defeatedHostiles.includes(hostile.id));
 if(condition.type==='allRoomsCleared')return buildings.filter(building=>building.room?.encounter).every(building=>state.cleared.includes(building.id));
 return false;
}
export function isDistrictExitUnlocked(exit){return isDistrictConditionMet(exit?.requires);}

export function findDistrictExitAt(x=state.x,y=state.y,forMovement=false){
 const exits=getCurrentDistrict()?.exits||[];
 return exits.find(exit=>{
  const trigger=exit.trigger||{};
  const area=trigger.area||{
   x:(trigger.x??exit.position.x)-(Number(trigger.radius)||0),
   y:trigger.y??exit.position.y,
   w:(Number(trigger.radius)||0)*2+1,
   h:1
  };
  const radius=forMovement?0:Math.max(0,Number(trigger.interactRadius??1));
  return x>=area.x-radius&&x<area.x+area.w+radius&&
   y>=area.y-radius&&y<area.y+area.h+radius;
 })||null;
}

export function activateDistrictExit(exit){
 if(!exit)return false;
 if(!isDistrictExitUnlocked(exit)){say(exit.lockedMessage||'This route is still sealed.');return true}
 if(state.completedDistricts.includes(state.activeDistrictId)){
  if(exit.destinationDistrictId&&transitionToDistrict(exit.destinationDistrictId))return true;
  say(exit.afterMessage||'This district is complete. No further route is available yet.');
  return true;
 }
 if(exit.encounter?.enemy){
  fight(exit.encounter.enemy,{districtExitId:exit.id});
  return true;
 }
 if(exit.destinationDistrictId&&transitionToDistrict(exit.destinationDistrictId))return true;
 say(exit.afterMessage||'The route is not available yet.');
 return true;
}

function handleDistrictDomainEvent(eventName,payload={}){
 const district=getCurrentDistrict();
 if(!district||payload?.districtId!==district.id)return;
 (district.milestones||[]).forEach(milestone=>{
  if(milestone.event!==eventName||state.completedMilestones.includes(milestone.id))return;
  if(!districtPayloadMatches(milestone.match,payload))return;
  if(!isDistrictConditionMet(milestone.requires))return;
  state.completedMilestones.push(milestone.id);
  if(Number.isFinite(milestone.chapter))state.chapter=Math.max(Number(state.chapter)||1,milestone.chapter);
  if(milestone.journal)state.journal.push(milestone.journal);
  if(milestone.completesDistrict){
   if(!state.completedDistricts.includes(district.id))state.completedDistricts.push(district.id);
   const exit=(district.exits||[]).find(item=>item.completionMilestoneId===milestone.id);
   state.pendingDistrictCompletion={
    districtId:district.id,title:milestone.completion?.title||'DISTRICT COMPLETE',
    message:milestone.completion?.message||district.name+' is complete.',
    afterMessage:milestone.completion?.afterMessage||'District complete.',
    destinationDistrictId:exit?.destinationDistrictId||milestone.completion?.destinationDistrictId||null
   };
   emitGameEvent(GAME_EVENTS.DISTRICT_COMPLETED,{districtId:district.id,chapter:state.chapter});
  }
  save();
 });
}

export function presentPendingDistrictCompletion(){
 const completion=state.pendingDistrictCompletion;
 if(!completion)return false;
 state.pendingDistrictCompletion=null;
 state.lastDistrictCompletion=completion;
 save();
 setScreen('event');
 $('dock').style.display='none';
 showDialog(completion.title,completion.message,'CONTINUE',()=>{
  if(completion.destinationDistrictId&&transitionToDistrict(completion.destinationDistrictId))return;
  setScreen('field');
  $('dock').style.display='grid';
  say(completion.afterMessage);
 });
 return true;
}

let districtEventsInitialized=false;
export function initializeDistrictEvents(){
 if(districtEventsInitialized)return false;
 districtEventsInitialized=true;
 // Register after progression so milestones observe updated local progress.
 Object.values(GAME_EVENTS).filter(eventName=>eventName!==GAME_EVENTS.DISTRICT_COMPLETED)
  .forEach(eventName=>onGameEvent(eventName,payload=>handleDistrictDomainEvent(eventName,payload)));
 return true;
}
