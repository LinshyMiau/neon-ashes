'use strict';
let frame=0;

function loop(){
 frame++;
 if(frame%5===0)render();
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
