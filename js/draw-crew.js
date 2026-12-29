import {H,W} from './config.js';
import {characterSheets} from './data.js';
import {drawEnemy,drawKira} from './draw-actors.js';
import {frame,rect,text} from './draw-primitives.js';
import {state} from './state.js';

// Party roster screen.

export function drawCrew(){
 rect(0,0,W,H,'#10212b');
 text('PARTY // OPERATIVE DOSSIERS',14,22,'#d8e8e8',9);
 const people=[
  {key:'Kira',kind:'kira',y:Math.floor(H*.17)},
  {key:'Vex',kind:'scout',y:Math.floor(H*.41)},
  {key:'Morrow',kind:'husk',y:Math.floor(H*.65)}
 ];
 const cardH=Math.max(68,Math.floor(H*.205));
 people.forEach(p=>{
  const c=characterSheets[p.key],y=p.y;
  rect(11,y+3,W-22,cardH,'#0a1821');
  rect(12,y,W-24,cardH,'#29434e');
  rect(16,y+4,W-32,cardH-8,'#182e39');
  rect(18,y+6,W-36,cardH-12,'#1b3540');
  if(p.kind==='kira')drawKira(43,y+Math.floor(cardH*.52),2,frame%2,1.45);
  else drawEnemy(43,y+Math.floor(cardH*.52),p.kind,1.05);

  text(c.name.toUpperCase()+'  //  '+c.className.toUpperCase(),72,y+18,'#f3d49b',7);
  text(c.role.toUpperCase(),72,y+32,'#a7bdc2',6);
  text('LV '+c.level+'   SPD '+c.speed+'   POW '+c.power+'   DEF '+c.defence,72,y+46,'#c8d7d8',5.5);

  const hp=p.key==='Kira'?state.hp:c.hp,maxHp=p.key==='Kira'?state.maxHp:c.hp;
  const mp=p.key==='Kira'?state.mp:c.mp,maxMp=p.key==='Kira'?state.maxMp:c.mp;
  const barX=72,barW=W-100;
  rect(barX,y+cardH-23,barW,4,'#4c3035');
  rect(barX,y+cardH-23,Math.max(1,barW*hp/maxHp),4,'#75c7b0');
  text('HP '+hp+'/'+maxHp+'   MP '+mp+'/'+maxMp,barX,y+cardH-9,'#83d9cb',5.5);
 });
 text('TAP A DOSSIER TO VIEW EQUIPMENT AND ABILITIES',14,Math.floor(H*.92),'#9fc7c9',5.5);
}
