import {battle,renderBattleMenu} from './battle.js';
import {$,H,W,ctx} from './config.js';
import {drawBattle} from './draw-combat.js';
import {drawCrew} from './draw-crew.js';
import {drawEvent} from './draw-event.js';
import {drawJournal} from './draw-journal.js';
import {drawMap} from './draw-map.js';
import {drawWorld} from './draw-world.js';
import {hpUI,screen} from './state.js';

// Top-level screen dispatcher; individual screens live in their own modules.

export function render(){ctx.clearRect(0,0,W,H);if(screen==='field')drawWorld();else if(screen==='map')drawMap();else if(screen==='crew')drawCrew();else if(screen==='journal')drawJournal();else if(screen==='battle')drawBattle();else if(screen==='event')drawEvent();hpUI();$('whereText').textContent=screen.toUpperCase();if(battle)renderBattleMenu();}
