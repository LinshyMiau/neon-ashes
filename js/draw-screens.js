'use strict';

// Top-level screen dispatcher; individual screens live in their own modules.
// Classic script: functions intentionally share the game's global scope.

function render(){ctx.clearRect(0,0,W,H);if(screen==='field')drawWorld();else if(screen==='map')drawMap();else if(screen==='crew')drawCrew();else if(screen==='journal')drawJournal();else if(screen==='battle')drawBattle();else if(screen==='event')drawEvent();hpUI();$('whereText').textContent=screen.toUpperCase();if(battle)renderBattleMenu();}
