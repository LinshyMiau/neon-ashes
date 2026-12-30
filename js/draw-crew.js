import {PALETTE} from './render-theme.js';
import {H,W} from './config.js';
import {characterSheets} from './data.js';
import {drawEnemy,drawKira} from './draw-actors.js';
import {animationTime,rect,text} from './draw-primitives.js';
import {state} from './state.js';

// Party roster screen.

export function drawCrew(){
 rect(0,0,W,H,PALETTE.screens.crew.background);
 text('PARTY // OPERATIVE DOSSIERS',14,22,PALETTE.text,9);
 const people=[
  {key:'Kira',kind:'kira',y:Math.floor(H*.17)},
  {key:'Vex',kind:'scout',y:Math.floor(H*.41)},
  {key:'Morrow',kind:'husk',y:Math.floor(H*.65)}
 ];
 const cardH=Math.max(68,Math.floor(H*.205));
 people.forEach(p=>{
  const c=characterSheets[p.key],y=p.y;
  rect(11,y+3,W-22,cardH,PALETTE.screens.crew.cardShadow);
  rect(12,y,W-24,cardH,PALETTE.screens.crew.cardBorder);
  rect(16,y+4,W-32,cardH-8,PALETTE.screens.crew.cardBody);
  rect(18,y+6,W-36,cardH-12,PALETTE.screens.crew.cardInner);
  if(p.kind==='kira')drawKira(43,y+Math.floor(cardH*.52),2,Math.floor(animationTime*12)%2,1.45);
  else drawEnemy(43,y+Math.floor(cardH*.52),p.kind,1.05);

  text(c.name.toUpperCase()+'  //  '+c.className.toUpperCase(),72,y+18,PALETTE.screens.crew.name,7);
  text(c.role.toUpperCase(),72,y+32,PALETTE.screens.crew.role,6);
  text('LV '+c.level+'   SPD '+c.speed+'   POW '+c.power+'   DEF '+c.defence,72,y+46,PALETTE.screens.crew.stats,5.5);

  const hp=p.key==='Kira'?state.hp:c.hp,maxHp=p.key==='Kira'?state.maxHp:c.hp;
  const mp=p.key==='Kira'?state.mp:c.mp,maxMp=p.key==='Kira'?state.maxMp:c.mp;
  const barX=72,barW=W-100;
  rect(barX,y+cardH-23,barW,4,PALETTE.screens.healthTrack);
  rect(barX,y+cardH-23,Math.max(1,barW*hp/maxHp),4,PALETTE.screens.healthFill);
  text('HP '+hp+'/'+maxHp+'   MP '+mp+'/'+maxMp,barX,y+cardH-9,PALETTE.screens.crew.hpText,5.5);
 });
 text('TAP A DOSSIER TO VIEW EQUIPMENT AND ABILITIES',14,Math.floor(H*.92),PALETTE.screens.crew.footnote,5.5);
}
