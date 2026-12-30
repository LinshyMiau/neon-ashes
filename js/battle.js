import {$} from './config.js';
import {Effect,attackList,battleContext,itemCatalog,spellBook} from './data.js';
import {getCurrentDistrict,presentPendingDistrictCompletion} from './districts.js';
import {render} from './draw-screens.js';
import {GAME_EVENTS,emitGameEvent} from './events.js';
import {hpUI,save,say,screen,setScreen,state} from './state.js';

// The combat system owns its live battle and selected action category.
export let battle=null,battleCategory='attack';
export function setBattleCategory(category){battleCategory=category}
export function startBattle(e){if(screen==='battle')return;const playerSpeed=8;const enemySpeed=Number(e.speed)||(e.boss?7:(e.kind==='husk'?5:6));battle={enemy:e,enemyHp:e.hp,enemyMax:e.hp,guard:false,weaken:false,focusBonus:0,playerSpeed,enemySpeed,phase:'player',phaseStarted:Date.now(),phaseDuration:0};battleCategory='attack';setScreen('battle');beginPlayerTurn();renderBattleMenu();}
function finishBattle(win){
 const e=battle.enemy;
 if(win){
  const reward=Number.isFinite(Number(e.reward))?Math.max(0,Math.floor(Number(e.reward))):6;
  emitGameEvent(GAME_EVENTS.ENEMY_DEFEATED,{
   districtId:state.activeDistrictId,enemyName:e.name,reward,
   roomId:e.room,hostileId:e.hostileId,isBoss:!!e.boss,districtExitId:e.districtExitId
  });
  battle=null;
  if(presentPendingDistrictCompletion())return;
  setScreen('field');
  say(e.name+' defeated. +'+reward+' credits.');
 }else{
  battle=null;state.hp=Math.max(8,Math.floor(state.maxHp*.55));state.room=null;
  const entry=getCurrentDistrict().entry;
  state.x=entry.x;state.y=entry.y;save();setScreen('field');
  say('Kira was extracted to the district entry point. HP restored to 55%.');
 }
}
function setBattlePhase(phase,message,duration){if(!battle)return;battle.phase=phase;battle.phaseStarted=Date.now();battle.phaseDuration=duration||0;$('battleText').textContent=message;render();}
function beginPlayerTurn(){if(!battle)return;const windowMs=Math.max(9000,Math.min(15000,10500+(battle.playerSpeed-battle.enemySpeed)*850));setBattlePhase('player','Kira is ready. Choose an action.',windowMs);}
function beginEnemyTurn(timedOut=false){if(!battle)return;const windup=Math.max(850,Math.min(2200,2200-(battle.enemySpeed-4)*260));const msg=timedOut?'Kira hesitates — '+battle.enemy.name+' seizes the opening.':battle.enemy.name+' is preparing to strike...';setBattlePhase('enemyWindup',msg,windup);}
function resolveEnemyAttack(){if(!battle)return;if(battle.enemyHp<=0){finishBattle(true);return}let dmg=battle.enemy.attack||4;if(battle.weaken)dmg=Math.max(1,dmg-3);if(battle.guard)dmg=Math.max(1,Math.floor(dmg/2));battle.weaken=false;battle.guard=false;state.hp=Math.max(0,state.hp-dmg);hpUI();setBattlePhase('enemyResult',battle.enemy.name+' hits Kira for '+dmg+' damage!',1550);}
export function updateBattleClock(){if(!battle)return;const now=Date.now(),elapsed=Math.max(0,now-battle.phaseStarted),duration=battle.phaseDuration||1;let fill=1,label='';if(battle.phase==='player'){const remaining=Math.max(0,duration-elapsed);fill=remaining/duration;label='KIRA SPEED '+battle.playerSpeed+' // ACT IN '+(remaining/1000).toFixed(1)+'s';if(remaining<=0)beginEnemyTurn(true);}else if(battle.phase==='enemyWindup'){fill=Math.min(1,elapsed/duration);label=battle.enemy.name.toUpperCase()+' // SPEED '+battle.enemySpeed+' // WIND-UP';if(elapsed>=duration)resolveEnemyAttack();}else if(battle.phase==='playerResult'){fill=1;label='ACTION RESOLVED // ENEMY RESPONSE INCOMING';if(elapsed>=duration){if(battle.enemyHp<=0)finishBattle(true);else beginEnemyTurn(false);}}else if(battle.phase==='enemyResult'){fill=1;label='HOSTILE ACTION RESOLVED';if(elapsed>=duration){if(state.hp<=0)finishBattle(false);else beginPlayerTurn();}}else{label='BATTLE // SPEED '+battle.playerSpeed;}const bar=$('tempoFill');if(bar)bar.style.width=(Math.max(0,Math.min(1,fill))*100)+'%';const meta=$('tempoMeta');if(meta)meta.textContent=label;}
export function renderBattleMenu(){
 const cats=$('battleCategories'),opts=$('battleOptions');if(!cats||!opts)return;
 cats.querySelectorAll('[data-category]').forEach(b=>b.classList.toggle('active',b.dataset.category===battleCategory));
 const entries=battleCategory==='attack'?attackList:battleCategory==='spell'?spellBook:itemCatalog;
 opts.replaceChildren();
 entries.forEach(entry=>{
  const b=document.createElement('button');b.type='button';b.dataset.choice=entry.id;
  const label=document.createElement('span');label.textContent=entry.name;b.appendChild(label);
  const small=document.createElement('small');
  if(battleCategory==='spell')small.textContent=entry.cost+' MP · '+entry.description;
  else if(battleCategory==='item')small.textContent='×'+Number(state.inventory[entry.id]||0)+' · '+entry.description;
  else small.textContent=entry.description;
  b.appendChild(small);
  let disabled=!battle||battle.phase!=='player';
  if(battleCategory==='spell')disabled=disabled||!entry.canUse(battleContext());
  if(battleCategory==='item')disabled=disabled||!entry.canUse(battleContext());
  b.disabled=disabled;opts.appendChild(b);
 });
}
export function battleMove(category,id){
 if(!battle||battle.phase!=='player')return;
 const ctx=battleContext();let msg='';
 if(category==='attack'){
  const a=attackList.find(x=>x.id===id);if(!a)return;
  let dmg=a.min+Math.floor(Math.random()*(a.max-a.min+1));
  if(battle.focusBonus){dmg+=battle.focusBonus;battle.focusBonus=0}
  new Effect('damage',dmg).apply(ctx);
  if(a.weaken)new Effect('weaken').apply(ctx);
  msg='Kira uses '+a.name+' for '+dmg+' damage.'+(a.weaken?' The target is disrupted.':'');
 }else if(category==='spell'){
  const spell=spellBook.find(x=>x.id===id);if(!spell)return;
  if(!spell.canUse(ctx)){
   say(state.mp<spell.cost?'Not enough MP for '+spell.name+'.':spell.name+' would have no effect.');
   return;
  }
  msg=spell.name+': '+spell.use(ctx)+'.';
 }else if(category==='item'){
  const item=itemCatalog.find(x=>x.id===id);if(!item)return;
  if(!item.canUse(ctx)){say(item.name+' is unavailable.');return}
  msg=item.name+': '+item.use(ctx)+'.';
 }else return;
 save();hpUI();renderBattleMenu();setBattlePhase('playerResult',msg,1600);
}
