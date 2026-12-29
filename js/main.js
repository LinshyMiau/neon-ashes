'use strict';
function loop(){frame++;if(frame%5===0)render();updateBattleClock();requestAnimationFrame(loop)}
load();hpUI();setScreen('field');
if(!window.matchMedia('(display-mode:fullscreen)').matches&&!window.matchMedia('(display-mode:standalone)').matches&&!navigator.standalone){$('installHint').style.display='block';setTimeout(()=>$('installHint').style.display='none',8500)}
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
loop();
