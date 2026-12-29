'use strict';

// Non-battle event screen rendering.
// Classic script: functions intentionally share the game's global scope.

function drawEvent(){rect(0,0,W,H,'#091720');const gateY=Math.floor(H*.28),floorY=Math.floor(H*.73);for(let i=0;i<20;i++){let x=i*17-10;poly([[x,floorY],[x+10,gateY-25+(i%3)*15],[x+22,floorY]],'#1b3039')}rect(0,floorY,W,H-floorY,'#132b31');rect(112,gateY-30,96,floorY-gateY+30,'#29545a');rect(124,gateY-20,72,floorY-gateY+20,'#a0d9c1');rect(132,gateY-14,56,floorY-gateY+14,'#0e292e');for(let i=0;i<8;i++)rect(118+i*12,gateY-36,2,10,'#e3c17a');text('THE WARDEN GATE',160,gateY-48,'#edd69d',9,'center');drawKira(90,Math.floor(H*.78),1,frame%2,2);drawRain()}
