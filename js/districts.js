'use strict';

// Active content references are runtime views owned by the district registry.
let buildings=[],relaySpots=[],HOSTILES=[];

// Districts are content records. Add another record here to create another area;
// gameplay, saving, map markers and configured exits all consume this same shape.
const DEFAULT_DISTRICT_ID='floodline-09';
const DISTRICTS=[
 {
  id:'floodline-09',
  chapter:1,
  name:'Floodline Sector 09',
  header:'SECTOR 09 // THE FLOODLINE',
  entry:{x:10,y:7+MAP_OFFSET},
  map:{
   title:'FLOODLINE // DISTRICT MAP',
   roads:[
    {x:9,y:0,w:2,h:rows,axis:'vertical'},
    {x:7,y:5+MAP_OFFSET,w:6,h:4,axis:'horizontal'},
    {x:0,y:8+MAP_OFFSET,w:cols,h:1,axis:'none'}
   ]
  },
  props:[
   {x:8,y:3,t:0},{x:11,y:10,t:1},{x:12,y:5,t:2},
   {x:7,y:11,t:3},{x:8,y:7,t:4},{x:12,y:7,t:4}
  ],
  buildings:[
   {id:0,x:1,y:1+MAP_OFFSET,w:6,h:3,name:'Old Station Office',roomName:'STATION OFFICE',exteriorLabel:'STATION',mapLabel:'STATION',tone:0,door:{threshold:{x:4,y:4+MAP_OFFSET},outsideSpawn:{x:4,y:5+MAP_OFFSET},insideSpawn:{x:10,y:portraitLayout?rows-4:11},insideExit:{x:10,y:portraitLayout?rows-2:12}},room:{encounter:{enemy:'scout',reward:8,trigger:{x:8,y:Math.max(5,rows-11)},position:{x:13,y:rows-10}},loot:{id:'room0',x:10,y:Math.max(5,rows-7),credits:6,journal:'Recovered supplies from the station office.'}}},
   {id:1,x:13,y:1+MAP_OFFSET,w:6,h:3,name:'Shuttered Clinic',roomName:'CLINIC',exteriorLabel:'CLINIC',mapLabel:'CLINIC',tone:1,door:{threshold:{x:16,y:4+MAP_OFFSET},outsideSpawn:{x:16,y:5+MAP_OFFSET},insideSpawn:{x:10,y:portraitLayout?rows-4:11},insideExit:{x:10,y:portraitLayout?rows-2:12}},room:{encounter:{enemy:'husk',reward:10,trigger:{x:8,y:Math.max(5,rows-11)},position:{x:13,y:rows-10}},loot:{id:'room1',x:10,y:Math.max(5,rows-7),credits:6,journal:'Recovered supplies from the shuttered clinic.'}}},
   {id:2,x:1,y:9+MAP_OFFSET,w:5,h:4,name:'Floodline Flat',roomName:'FLOODLINE FLAT',exteriorLabel:'FLOODLINE',mapLabel:'FLAT',tone:2,door:{threshold:{x:3,y:8+MAP_OFFSET},outsideSpawn:{x:3,y:7+MAP_OFFSET},insideSpawn:{x:10,y:portraitLayout?rows-4:11},insideExit:{x:10,y:portraitLayout?rows-2:12}},room:{encounter:{enemy:'scout',reward:12,trigger:{x:8,y:Math.max(5,rows-11)},position:{x:13,y:rows-10}},loot:{id:'room2',x:10,y:Math.max(5,rows-7),credits:6,journal:'Recovered supplies from the Floodline flat.'}}},
   {id:3,x:14,y:9+MAP_OFFSET,w:5,h:4,name:'Records Annex',roomName:'RECORDS ANNEX',exteriorLabel:'ARCHIVE',mapLabel:'ARCHIVE',tone:3,door:{threshold:{x:16,y:8+MAP_OFFSET},outsideSpawn:{x:16,y:7+MAP_OFFSET},insideSpawn:{x:10,y:portraitLayout?rows-4:11},insideExit:{x:10,y:portraitLayout?rows-2:12}},room:{encounter:{enemy:'husk',reward:14,trigger:{x:8,y:Math.max(5,rows-11)},position:{x:13,y:rows-10}},loot:{id:'room3',x:10,y:Math.max(5,rows-7),credits:6,journal:'Recovered supplies from the Records Annex.'}}}
  ],
  relays:[
   {id:'civic',x:10,y:6+MAP_OFFSET,name:'Civic relay'},
   {id:'floodline',x:9,y:11+MAP_OFFSET,name:'Floodline relay'},
   {id:'archive',x:17,y:7+MAP_OFFSET,name:'Archive relay'}
  ],
  hostiles:[
   {id:'floodline-scout',enemy:'scout',x:8,y:6+MAP_OFFSET,reward:7},
   {id:'market-husk',enemy:'husk',x:12,y:10+MAP_OFFSET,reward:10}
  ],
  exits:[
   {
    id:'warden-gate',name:'Warden Gate',position:{x:10,y:1+MAP_OFFSET},
    trigger:{area:{x:9,y:1+MAP_OFFSET,w:3,h:1},interactRadius:1},visual:'gate',
    requires:{type:'allRelaysActive'},encounter:{enemy:'warden'},openedTitle:'WARDEN RESPONSE',
    completionMilestoneId:'sentinel-felled',destinationDistrictId:null,
    lockedMessage:'The Warden Gate is sealed. Synchronise every relay first.',
    openedMessage:'All relays are synchronised. The Warden Gate is open. Something is waiting beyond it.',
    afterMessage:'Chapter 1 complete. The route beyond Floodline is not part of this demo yet.'
   }
  ],
  milestones:[
   {
    id:'relays-restored',event:GAME_EVENTS.RELAY_ACTIVATED,
    requires:{type:'allRelaysActive'},chapter:2,
    journal:'All relays active. The Warden Gate has opened.'
   },
   {
    id:'sentinel-felled',event:GAME_EVENTS.ENEMY_DEFEATED,
    match:{districtExitId:'warden-gate'},chapter:3,completesDistrict:true,
    completion:{
     title:'CHAPTER COMPLETE',
     message:'The Warden signal falls silent. The Floodline route is secured. The next district can now be connected as data.',
     afterMessage:'Chapter 1 complete. The route beyond Floodline is not part of this demo yet.'
    }
   }
  ]
 }
];

function getDistrictById(id){return DISTRICTS.find(district=>district.id===id)||null}
function getCurrentDistrict(){return getDistrictById(state.activeDistrictId)||getDistrictById(DEFAULT_DISTRICT_ID)||DISTRICTS[0]}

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

function captureActiveDistrictProgress(){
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

function initializeDistrictState(saved=state){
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
 state.x=destination.entry?.x??10;
 state.y=destination.entry?.y??7+MAP_OFFSET;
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
function isDistrictExitUnlocked(exit){return isDistrictConditionMet(exit?.requires);}

function findDistrictExitAt(x=state.x,y=state.y,forMovement=false){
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

function activateDistrictExit(exit){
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

function presentPendingDistrictCompletion(){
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
function initializeDistrictEvents(){
 if(districtEventsInitialized)return false;
 districtEventsInitialized=true;
 // Register after progression so milestones observe updated local progress.
 Object.values(GAME_EVENTS).filter(eventName=>eventName!==GAME_EVENTS.DISTRICT_COMPLETED)
  .forEach(eventName=>onGameEvent(eventName,payload=>handleDistrictDomainEvent(eventName,payload)));
 return true;
}
