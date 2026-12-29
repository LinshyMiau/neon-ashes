'use strict';
const SAVE_KEY='neon-ashes-save';
function load(){
 try{
  const raw=localStorage.getItem(SAVE_KEY);
  if(!raw){if(typeof normalizeQuestState==='function')normalizeQuestState(state);return;}
  const saved=JSON.parse(raw);
  if(!saved||typeof saved!=='object'||Array.isArray(saved)){if(typeof normalizeQuestState==='function')normalizeQuestState(state);return;}
  const base=defaults();
  state={...base,...saved};

  const relayIds=relaySpots.map(r=>r.id);
  const hostileIds=HOSTILES.map(h=>h.id);
  const lootIds=buildings.map(b=>b.room?.loot?.id).filter(Boolean);
  state.activeRelays=Array.isArray(saved.activeRelays)?[...new Set(saved.activeRelays.filter(id=>relayIds.includes(id)))]:[];
  state.defeatedHostiles=Array.isArray(saved.defeatedHostiles)?[...new Set(saved.defeatedHostiles.filter(id=>hostileIds.includes(id)))]:[];
  state.cleared=Array.isArray(saved.cleared)?[...new Set(saved.cleared.filter(id=>buildings.some(b=>b.id===id)))]:[];
  state.looted=Array.isArray(saved.looted)?[...new Set(saved.looted.filter(id=>lootIds.includes(id)))]:[];
  state.inventory={...base.inventory,...(saved.inventory&&typeof saved.inventory==='object'&&!Array.isArray(saved.inventory)?saved.inventory:{})};
  state.journal=Array.isArray(saved.journal)?saved.journal:base.journal;
  state.crew=Array.isArray(saved.crew)?saved.crew:base.crew;
  state.room=buildings.some(b=>b.id===saved.room)?saved.room:null;

  const maxHp=Number(saved.maxHp),maxMp=Number(saved.maxMp),hp=Number(saved.hp),mp=Number(saved.mp);
  const x=Number(saved.x),y=Number(saved.y),credits=Number(saved.credits),chapter=Number(saved.chapter);
  state.maxHp=Number.isFinite(maxHp)&&maxHp>0?maxHp:base.maxHp;
  state.maxMp=Number.isFinite(maxMp)&&maxMp>0?maxMp:base.maxMp;
  state.hp=Number.isFinite(hp)?Math.max(0,Math.min(state.maxHp,hp)):base.hp;
  state.mp=Number.isFinite(mp)?Math.max(0,Math.min(state.maxMp,mp)):base.mp;
  state.x=Number.isFinite(x)?Math.max(1,Math.min(cols-2,x)):base.x;
  state.y=Number.isFinite(y)?Math.max(1,Math.min(rows-2,y)):base.y;
  state.credits=Number.isFinite(credits)?Math.max(0,credits):base.credits;
  state.chapter=Number.isFinite(chapter)?Math.max(1,chapter):base.chapter;
  if(typeof normalizeQuestState==='function')normalizeQuestState(saved);
 }catch(e){state=defaults();if(typeof normalizeQuestState==='function')normalizeQuestState(state)}
}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(state))}catch(e){}}
function isRelayActive(relay){return state.activeRelays.includes(relay.id)}
function relayCount(){return relaySpots.filter(isRelayActive).length}
function allRelaysActive(){return relaySpots.length>0&&relayCount()===relaySpots.length}
function say(t){$('statusText').textContent=t}
function hpUI(){$('hpPill').textContent='HP '+state.hp+'/'+state.maxHp;$('mpPill').textContent='MP '+state.mp+'/'+state.maxMp;$('relayPill').textContent='RELAYS '+relayCount()+'/'+relaySpots.length}
function setScreen(s){
 if(s!=='field')stopHold();
 screen=s;
 $('joystick').style.display=s==='field'?'block':'none';
 $('leftControls').style.display=s==='field'?'grid':'none';
 const battleMode=s==='battle';
 $('dock').style.display=battleMode?'none':'grid';
 $('battleDock').style.display=battleMode?'grid':'none';
 $('tabs').querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.screen===s));
 $('whereText').textContent=s.toUpperCase();
 $('controls').style.visibility=['field','map'].includes(s)?'visible':'hidden';
 if(s==='field'){
  const room=buildings.find(b=>b.id===state.room);
  say(room?room.roomName+' // Search the room.':'Find the '+relaySpots.length+' relays. Follow the gold marker on your map.');
 }
 if(s==='map')say('District overview // your position, buildings, relay progress and next objective.');
 if(s==='crew')say('Party dossiers // tap Kira, Vex or Morrow to inspect.');
 if(s==='journal')say('Mission log // Chapter '+state.chapter);
 render();
}
