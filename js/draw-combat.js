import {battle} from './battle.js';
import {H,W,portraitLayout} from './config.js';
import {drawEnemy,drawKira} from './draw-actors.js';
import {drawRain} from './draw-environment.js';
import {frame,poly,rect,text} from './draw-primitives.js';
import {state} from './state.js';

// Battle screen rendering.

export function drawBattle(){let e=battle?.enemy||{name:'WARDEN SCOUT',kind:'scout'};rect(0,0,W,H,'#111f2b');if(!portraitLayout){for(let i=0;i<10;i++){let x=i*35-10;poly([[x,135],[x+17,90],[x+34,135]],'#1c333d');rect(x+8,118,3,34,'#29414a')}rect(0,150,320,74,'#1a2d34');for(let i=0;i<12;i++)rect(i*28,155+(i%3)*12,18,2,'#34515a');rect(10,10,120,58,'#0c1b25');rect(11,11,118,56,'#1b303b');text(e.name.toUpperCase(),18,24,'#ebdfc0',7);text('WARDEN HOSTILE',18,36,'#91abb4',6);rect(18,44,98,7,'#4c3035');rect(19,45,Math.max(0,96*(battle.enemyHp/battle.enemyMax)),5,'#d47978');text('HP '+battle.enemyHp+'/'+battle.enemyMax,18,62,'#cbdada',6);rect(187,158,123,55,'#0c1b25');rect(188,159,121,53,'#1b303b');text('KIRA',196,173,'#eddfbf',7);text('HP '+state.hp+'/'+state.maxHp,196,186,'#a5ded1',6);rect(196,192,102,7,'#4c3035');rect(197,193,Math.max(0,100*(state.hp/state.maxHp)),5,'#75c7b0');drawEnemy(249,96,e.kind||'scout',1.85);drawKira(76,158,0,frame%2,1.7);drawRain();return;}
 const floor=Math.floor(H*.72);for(let i=0;i<16;i++){let x=i*25-10;poly([[x,floor],[x+12,H*.34+(i%3)*15],[x+28,floor]],'#1c333d');rect(x+8,H*.48,3,floor-H*.48,'#29414a')}rect(0,floor,W,H-floor,'#1a2d34');for(let i=0;i<Math.max(12,Math.floor(W/12));i++)rect(i*28,floor+8+(i%3)*14,18,2,'#34515a');rect(10,12,150,58,'#0c1b25');rect(11,13,148,56,'#1b303b');text(e.name.toUpperCase(),18,27,'#ebdfc0',8);text('WARDEN HOSTILE',18,41,'#91abb4',6);rect(18,49,120,8,'#4c3035');rect(19,50,Math.max(0,118*(battle.enemyHp/battle.enemyMax)),6,'#d47978');text('HP '+battle.enemyHp+'/'+battle.enemyMax,18,67,'#cbdada',7);drawEnemy(248,Math.floor(H*.32),e.kind||'scout',2.35);
 const heroY=Math.floor(H*.79);drawKira(73,heroY,0,frame%2,2.25);rect(167,heroY-28,142,64,'#0c1b25');rect(168,heroY-27,140,62,'#1b303b');text('KIRA',178,heroY-9,'#eddfbf',9);text('HP '+state.hp+'/'+state.maxHp,178,heroY+7,'#a5ded1',7);rect(178,heroY+15,116,8,'#4c3035');rect(179,heroY+16,Math.max(0,114*(state.hp/state.maxHp)),6,'#75c7b0');text('OPERATIVE // SPEED '+(battle?.playerSpeed||8),178,heroY+31,'#9eb8c0',6);drawRain();
}
