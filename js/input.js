import {battle,battleCategory,battleMove,renderBattleMenu,setBattleCategory} from './battle.js';
import {$,H,W,canvas} from './config.js';
import {showDialog} from './dialog.js';
import {interact,move} from './explore.js';
import {openCharacterSheet,openFieldMenu} from './menus.js';
import {screen,setScreen} from './state.js';

let moveTimer=null,moveDir=null,movePointerId=null,moveRepeatTimer=null;
let joystick=null;
// The neutral zone is deliberately wide so a thumb can rest near centre and stop movement.
// The touch field covers the whole D-pad; the held direction is shown pressed.
const STICK_DEAD_ZONE=24,STICK_RADIUS=43,STICK_FIRST_STEP_MS=120,STICK_REPEAT_MS=235;
function clearStickMovement(){
 if(moveTimer){clearTimeout(moveTimer);clearInterval(moveTimer);moveTimer=null}
 if(moveRepeatTimer){clearInterval(moveRepeatTimer);moveRepeatTimer=null}
}
function queueStickMovement(){
 clearStickMovement();
 if(screen!=='field'||moveDir===null)return;
 // Keep a small first-step pause for touch corrections, without making the controls feel sluggish.
 moveTimer=setTimeout(()=>{
  moveTimer=null;
  if(screen!=='field'||moveDir===null)return;
  stepHeldDirection();
  moveRepeatTimer=setInterval(stepHeldDirection,STICK_REPEAT_MS);
 },STICK_FIRST_STEP_MS);
}
// Translate thumb offset into one cardinal direction. A small hysteresis margin prevents
// diagonal hand wobble from rapidly switching between horizontal and vertical movement.
function showPressed(){
 for(const key of joystick.querySelectorAll('[data-dir]'))key.classList.toggle('pressed',Number(key.dataset.dir)===moveDir);
}
function updateStick(e){
 const r=joystick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
 let dx=e.clientX-cx,dy=e.clientY-cy;
 const distance=Math.hypot(dx,dy),limit=Math.min(STICK_RADIUS,r.width*.34);
 if(distance>limit){dx=dx/distance*limit;dy=dy/distance*limit}
 const magnitude=Math.hypot(dx,dy);
 if(magnitude<STICK_DEAD_ZONE){
  if(moveDir!==null){moveDir=null;clearStickMovement();showPressed()}
  return;
 }
 let next;
 const ax=Math.abs(dx),ay=Math.abs(dy),margin=8;
 if(moveDir===1||moveDir===3){
  next=ax+margin>=ay?moveDir:(dy>0?2:0);
 }else if(moveDir===0||moveDir===2){
  next=ay+margin>=ax?moveDir:(dx>0?1:3);
 }else{
  next=ax>=ay?(dx>0?1:3):(dy>0?2:0);
 }
 if(next!==moveDir){moveDir=next;queueStickMovement();showPressed()}
}
function stepHeldDirection(){
 if(screen!=='field'||moveDir===null)return;
 const [dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][moveDir];
 move(dx,dy);
}
export function stopHold(){
 clearStickMovement();moveDir=null;movePointerId=null;
 if(joystick)showPressed();
}
let inputInitialized=false;
export function initializeInput(){
 if(inputInitialized)return false;
 joystick=$('joystick');
 joystick.addEventListener('pointerdown',e=>{
  if(screen!=='field'||movePointerId!==null)return;
  e.preventDefault();movePointerId=e.pointerId;
  try{joystick.setPointerCapture(e.pointerId)}catch(_){}
  updateStick(e);
 });
 joystick.addEventListener('pointermove',e=>{
  if(movePointerId!==e.pointerId||screen!=='field')return;
  e.preventDefault();updateStick(e);
 });
 joystick.addEventListener('pointerup',e=>{if(movePointerId===e.pointerId)stopHold()});
 joystick.addEventListener('pointercancel',e=>{if(movePointerId===e.pointerId)stopHold()});
 joystick.addEventListener('lostpointercapture',e=>{if(movePointerId===e.pointerId)stopHold()});
 $('interact').addEventListener('click',interact);$('menu').addEventListener('click',openFieldMenu);
 $('tabs').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>setScreen(b.dataset.screen)));
 canvas.addEventListener('pointerup',e=>{
  if(screen!=='crew'||$('overlay').classList.contains('show'))return;
  const r=canvas.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*W,py=(e.clientY-r.top)/r.height*H;
  if(px<10||px>W-10)return;
  const cardH=Math.max(68,Math.floor(H*.205));
  const cards=[{name:'Kira',y:Math.floor(H*.17)},{name:'Vex',y:Math.floor(H*.41)},{name:'Morrow',y:Math.floor(H*.65)}];
  const hit=cards.find(c=>py>=c.y&&py<=c.y+cardH);
  if(hit)openCharacterSheet(hit.name);
  });
 $('battleCategories').addEventListener('click',e=>{const b=e.target.closest('[data-category]');if(!b)return;setBattleCategory(b.dataset.category);renderBattleMenu()});$('battleOptions').addEventListener('click',e=>{const b=e.target.closest('[data-choice]');if(!b||b.disabled)return;battleMove(battleCategory,b.dataset.choice)});
 window.addEventListener('pointerup',e=>{if(movePointerId===e.pointerId)stopHold()});window.addEventListener('blur',stopHold);
 document.addEventListener('visibilitychange',()=>{if(!battle)return;if(document.hidden){battle.hiddenAt=Date.now()}else if(battle.hiddenAt){battle.phaseStarted+=Date.now()-battle.hiddenAt;battle.hiddenAt=0;}});
 window.addEventListener('keydown',e=>{let map={ArrowUp:0,w:0,ArrowRight:1,d:1,ArrowDown:2,s:2,ArrowLeft:3,a:3};let dir=map[e.key];if(dir!==undefined){e.preventDefault();const [dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][dir];move(dx,dy)}if(e.key===' '||e.key==='Enter'){if(screen==='field')interact()}});
 $('fullscreen').addEventListener('click',async()=>{try{if(!document.fullscreenElement&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else if(document.exitFullscreen)await document.exitFullscreen()}catch(e){showDialog('FULLSCREEN MODE','For the cleanest view, install Neon Ashes from Brave’s menu: ⋮ → Add to Home screen. Launch it from the new home-screen icon to hide the browser address bar and menus.','OK',()=>{})}});
 inputInitialized=true;
 return true;
}
