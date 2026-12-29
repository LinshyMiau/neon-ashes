import {$,MAP_OFFSET,cols,rows} from './config.js';
import {getDistrictById} from './district-data.js';
import {buildings,captureActiveDistrictProgress,getCurrentDistrict,initializeDistrictState,relaySpots} from './districts.js';
import {render} from './draw-screens.js';
import {stopHold} from './input.js';
import {normalizeQuestState} from './quests.js';

const defaults=()=>({
 x:10,y:7+MAP_OFFSET,hp:24,maxHp:24,mp:8,maxMp:8,
 inventory:{medkit:2,ether:2,stim:1},credits:12,
 activeDistrictId:null,districtProgress:{},completedDistricts:[],completedMilestones:[],
 activeRelays:[],room:null,crew:['Vex','Morrow'],
 journal:['Kira reached the Floodline.','A Warden signal is repeating beneath the rain.'],
 looted:[],cleared:[],defeatedHostiles:[],completedQuests:[],questProgress:{},chapter:1,
 pendingDistrictCompletion:null,lastDistrictCompletion:null
});
export let state=defaults(),screen='field';
const SAVE_KEY='neon-ashes-save-v2';
function resetState(){
 state=defaults();
 initializeDistrictState(state);
 if(typeof normalizeQuestState==='function')normalizeQuestState(state);
}
export function load(){
 try{
  const raw=localStorage.getItem(SAVE_KEY);
  if(!raw){resetState();return}
  const saved=JSON.parse(raw);
  if(!saved||typeof saved!=='object'||Array.isArray(saved)){resetState();return}

  const base=defaults();
  state={...base,...saved};
  initializeDistrictState(saved);
  state.inventory={...base.inventory,...(saved.inventory&&typeof saved.inventory==='object'&&!Array.isArray(saved.inventory)?saved.inventory:{})};
  state.journal=Array.isArray(saved.journal)?saved.journal:base.journal;
  state.crew=Array.isArray(saved.crew)?saved.crew:base.crew;
  state.room=buildings.some(building=>building.id===saved.room)?saved.room:null;

  const maxHp=Number(saved.maxHp),maxMp=Number(saved.maxMp);
  const hp=Number(saved.hp),mp=Number(saved.mp);
  const x=Number(saved.x),y=Number(saved.y);
  const credits=Number(saved.credits),chapter=Number(saved.chapter);
  state.maxHp=Number.isFinite(maxHp)&&maxHp>0?maxHp:base.maxHp;
  state.maxMp=Number.isFinite(maxMp)&&maxMp>0?maxMp:base.maxMp;
  state.hp=Number.isFinite(hp)?Math.max(0,Math.min(state.maxHp,hp)):base.hp;
  state.mp=Number.isFinite(mp)?Math.max(0,Math.min(state.maxMp,mp)):base.mp;
  state.x=Number.isFinite(x)?Math.max(1,Math.min(cols-2,x)):getCurrentDistrict().entry.x;
  state.y=Number.isFinite(y)?Math.max(1,Math.min(rows-2,y)):getCurrentDistrict().entry.y;
  state.credits=Number.isFinite(credits)?Math.max(0,credits):base.credits;
  state.chapter=Number.isFinite(chapter)?Math.max(getCurrentDistrict().chapter||1,chapter):(getCurrentDistrict().chapter||base.chapter);
  if(typeof normalizeQuestState==='function')normalizeQuestState(saved);
 }catch(e){
  resetState();
 }
}
export function save(){
 try{
  captureActiveDistrictProgress();
  const snapshot={...state};
  // These arrays are runtime views of the active district. Persist only the keyed
  // districtProgress source of truth, not a second stale copy at the save root.
  ['activeRelays','defeatedHostiles','cleared','looted','completedMilestones',
   'pendingDistrictCompletion','lastDistrictCompletion'].forEach(key=>delete snapshot[key]);
  localStorage.setItem(SAVE_KEY,JSON.stringify(snapshot));
 }catch(e){}
}
export function isRelayActive(relay){return state.activeRelays.includes(relay.id)}
export function relayCount(){return relaySpots.filter(isRelayActive).length}
export function allRelaysActive(){return relaySpots.length>0&&relayCount()===relaySpots.length}
export function say(t){$('statusText').textContent=t}
export function hpUI(){
 $('hpPill').textContent='HP '+state.hp+'/'+state.maxHp;
 $('mpPill').textContent='MP '+state.mp+'/'+state.maxMp;
 $('relayPill').textContent=relaySpots.length?'RELAYS '+relayCount()+'/'+relaySpots.length:'CHAPTER '+state.chapter;
}
export function setScreen(s){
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
 $('districtLabel').textContent=getCurrentDistrict().header||getCurrentDistrict().name.toUpperCase();
 if(s==='field'){
  const room=buildings.find(b=>b.id===state.room);
  const district=getCurrentDistrict();
  const nextRelay=relaySpots.find(relay=>!isRelayActive(relay));
  const nextExit=(district.exits||[]).find(exit=>
   !state.completedDistricts.includes(district.id)||
   (exit.destinationDistrictId&&getDistrictById(exit.destinationDistrictId))
  );
  say(room?room.roomName+' // Search the room.':
   nextRelay?'Find the '+relaySpots.length+' relays. Follow the gold marker on your map.':
   nextExit?'Reach the '+nextExit.name+'.':
   'District secured. The signal has fallen silent.');
 }
 if(s==='map')say(getCurrentDistrict().name+' // district overview, buildings, relays and next objective.');
 if(s==='crew')say('Party dossiers // tap Kira, Vex or Morrow to inspect.');
 if(s==='journal')say('Mission log // Chapter '+state.chapter);
 hpUI();
 render();
}
