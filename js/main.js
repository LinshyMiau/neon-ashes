import {updateBattleClock} from './battle.js';
import {$} from './config.js';
import {advanceFrame} from './draw-primitives.js';
import {render} from './draw-screens.js';
import {initializeGame} from './initialize.js';

const RENDER_INTERVAL=1/12;
let previousTimestamp=null;
let renderAccumulator=RENDER_INTERVAL;

function loop(timestamp=performance.now()){
 const delta=previousTimestamp===null?0:Math.max(0,(timestamp-previousTimestamp)/1000);
 previousTimestamp=timestamp;
 advanceFrame(delta);
 renderAccumulator+=delta;
 if(renderAccumulator>=RENDER_INTERVAL){
  render();
  renderAccumulator%=RENDER_INTERVAL;
 }
 updateBattleClock();
 requestAnimationFrame(loop);
}

function registerServiceWorker(){
 if('serviceWorker'in navigator){
  window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
 }
}

function showInstallHint(){
 if(!window.matchMedia('(display-mode:fullscreen)').matches&&
    !window.matchMedia('(display-mode:standalone)').matches&&!navigator.standalone){
  $('installHint').style.display='block';
  setTimeout(()=>$('installHint').style.display='none',8500);
 }
}

// The application starts only after all systems and browser modules are available.
initializeGame();
showInstallHint();
registerServiceWorker();
loop();
