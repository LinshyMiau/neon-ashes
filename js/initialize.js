import {MAP_OFFSET,rows} from './config.js';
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

// Saved tile rows depend on screen height. Shift them to this screen, then rescue a blocked position.
function reconcileViewport(){
 if(state.room===null){
  if(Number.isFinite(state.mapOffset))state.y=Math.max(1,Math.min(rows-2,state.y+MAP_OFFSET-state.mapOffset));
  if(solid(state.x,state.y))Object.assign(state,getCurrentDistrict().entry);
 }else if(state.rows!==rows){
  const spawn=doorForRoom(state.room).insideSpawn;state.x=spawn.x;state.y=spawn.y;
 }
 state.mapOffset=MAP_OFFSET;state.rows=rows;save();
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
