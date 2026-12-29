import {WORLD_OFFSET_X,WORLD_OFFSET_Y,WORLD_SPACE_VERSION,rows} from './config.js';
import {applyRenderTheme} from './render-theme-dom.js';
import {initializeDialogUI} from './dialog.js';
import {getCurrentDistrict,initializeDistrictEvents} from './districts.js';
import {doorForRoom,solid} from './explore.js';
import {initializeInput} from './input.js';
import {initializeProgressionEvents} from './progression.js';
import {initializeQuestEvents} from './quests.js';
import {hpUI,load,save,setScreen,state} from './state.js';

// Explicit composition root for gameplay-system registration.
// Keep this order: progression writes local facts, districts apply milestones,
// then quests consume the same event and may react to questCompleted.
let gameSystemsInitialized=false,gameInitialized=false;

function initializeGameSystems(){
 if(gameSystemsInitialized)return false;
 initializeProgressionEvents();
 initializeDistrictEvents();
 initializeQuestEvents();
 gameSystemsInitialized=true;
 return true;
}

// Upgrade older viewport-relative saves once. New field positions remain in fixed
// world coordinates; only room interiors still need a viewport-height refresh.
function reconcileViewport(){
 if(state.worldSpaceVersion!==WORLD_SPACE_VERSION){
  if(state.room===null){
   const savedRows=Number.isFinite(state.rows)&&state.rows>=3?state.rows:null;
   const oldOffset=Number.isFinite(state.mapOffset)?state.mapOffset:(savedRows&&savedRows>14?Math.floor((savedRows-14)/2):0);
   state.x+=WORLD_OFFSET_X;
   state.y+=WORLD_OFFSET_Y-oldOffset;
  }
  state.worldSpaceVersion=WORLD_SPACE_VERSION;
 }
 if(state.room===null){
  if(solid(state.x,state.y))Object.assign(state,getCurrentDistrict().entry);
 }else if(state.rows!==rows){
  const spawn=doorForRoom(state.room).insideSpawn;state.x=spawn.x;state.y=spawn.y;
 }
 delete state.mapOffset;
 state.rows=rows;
 save();
}

export function initializeGame(){
 if(gameInitialized)return false;
 applyRenderTheme();
 initializeGameSystems();
 load();
 reconcileViewport();
 initializeDialogUI();
 initializeInput();
 hpUI();
 setScreen('field');
 gameInitialized=true;
 return true;
}
