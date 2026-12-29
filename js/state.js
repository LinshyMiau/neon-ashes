'use strict';
function load(){
 try{const old=JSON.parse(localStorage.getItem('neon-ashes-save-v4')||'null');if(!old)return;
 const d=defaults();state={...d,...old};
 const raw=Array.isArray(old.relays)?old.relays:(Array.isArray(old.relayFlags)?old.relayFlags:null);
 let count=Number(old.relayCount??old.relay??0);if(!Number.isFinite(count))count=0;
 if(raw)state.relays=raw.map(Boolean).slice(0,relaySpots.length).concat(Array(Math.max(0,relaySpots.length-raw.length)).fill(false));
 const n=Math.max(count,state.relays.filter(Boolean).length);
 if(n>=relaySpots.length)state.relays=relaySpots.map(()=>true);else for(let i=0;i<n;i++)state.relays[i]=true;
 state.relays=state.relays.map(Boolean);
 state.mp=Math.max(0,Math.min(state.maxMp,Number(old.mp??d.mp)||0));
 state.inventory={...d.inventory,...(old.inventory||{})};
 state.hostiles=Array.isArray(old.hostiles)?old.hostiles:[true,true];
 state.cleared=Array.isArray(old.cleared)?old.cleared:[];
 state.looted=Array.isArray(old.looted)?old.looted:[];
 state.journal=Array.isArray(old.journal)?old.journal:d.journal;
 state.crew=Array.isArray(old.crew)?old.crew:d.crew;
 state.room=typeof old.room==='number'?old.room:(typeof old.interior==='number'?old.interior:null);
 if(state.room!==null&&(!Number.isInteger(state.room)||state.room<0||state.room>=buildings.length))state.room=null;
 if(old.worldLayout!==2){if(state.room===null)state.y+=MAP_OFFSET;state.worldLayout=2;}
 state.x=Math.max(1,Math.min(18,Number(state.x)||10));state.y=Math.max(1,Math.min(rows-2,Number(state.y)||defaults().y));
 if(state.relays.length>0&&state.relays.every(Boolean))state.gateOpen=true;
 }catch(e){state=defaults()}
}
function save(){try{localStorage.setItem('neon-ashes-save-v4',JSON.stringify({...state,relayCount:state.relays.filter(Boolean).length}));}catch(e){}}
function relayCount(){return state.relays.filter(Boolean).length}
function say(t){lastInfo=t;$('statusText').textContent=t}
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
 if(s==='field')say(state.room===null?'Find the '+relaySpots.length+' relays. Follow the gold marker on your map.':roomNames[state.room]+' // Search the room.');
 if(s==='map')say('District overview // your position, buildings, relay progress and next objective.');
 if(s==='crew')say('Party dossiers // tap Kira, Vex or Morrow to inspect.');
 if(s==='journal')say('Mission log // Chapter '+state.chapter);
 render();
}
