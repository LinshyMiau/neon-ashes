'use strict';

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

function initializeGame(){
 if(gameInitialized)return false;
 initializeGameSystems();
 load();
 initializeDialogUI();
 initializeInput();
 hpUI();
 setScreen('field');
 gameInitialized=true;
 return true;
}
