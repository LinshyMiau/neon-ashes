'use strict';
function drawMap(){
 rect(0,0,W,H,'#0b1821');
 const next=relaySpots.find((r,i)=>!state.relays[i]);
 text('FLOODLINE // DISTRICT MAP',12,16,'#d3e7e5',8);
 const objective=state.gateOpen?'OBJECTIVE  REACH THE WARDEN GATE':next?'NEXT  '+next.name.toUpperCase():'OBJECTIVE  ALL RELAYS SYNCHRONISED';
 text(objective.slice(0,38),12,31,'#e8c98a',6);

 // A deliberately simplified cartographic view: no character-scale props or camera offset.
 const sx=12.5,sy=9.5,mapX=35,mapY=47;
 const mx=x=>mapX+x*sx,my=y=>mapY+y*sy;
 rect(mapX-7,mapY-5,cols*sx+14,rows*sy+10,'#142832');
 rect(mapX-5,mapY-3,cols*sx+10,rows*sy+6,'#192f39');

 // Streets form a clear cross through the four blocks.
 rect(mx(9),mapY-3,sx*2,rows*sy+6,'#293e46');
 rect(mapX-5,my(8+MAP_OFFSET),cols*sx+10,sy*1.2,'#293e46');
 for(let y=0;y<rows;y+=2)rect(mx(9.9),my(y)+sy*.4,4,2,'#64747a');

 // Low-contrast district grid helps estimate relative position without looking like a tile puzzle.
 for(let x=0;x<=cols;x+=2)rect(mx(x),mapY,1,rows*sy,'#263c45');
 for(let y=0;y<=rows;y+=2)rect(mapX,my(y),cols*sx,1,'#263c45');

 const fill=['#465b63','#495b60','#5a504b','#425964'];
 const edge=['#819397','#8f9b96','#9b8975','#7e969d'];
 const labels=['STATION','CLINIC','FLAT','ARCHIVE'];
 buildings.forEach((b,i)=>{
  const x=mx(b.x),y=my(b.y),w=b.w*sx,h=b.h*sy;
  rect(x+2,y+3,w,h,'#07141c');
  rect(x,y,w,h,fill[i]);
  rect(x+2,y+2,w-4,h-4,'#334951');
  rect(x+3,y+3,w-6,2,edge[i]);
  rect(x+5,y+7,w-10,h-14,'#52646a');
  // Door symbol is derived from the same threshold tile used by INTERACT.
  const d=b.door.threshold,dx=mx(d.x)+sx/2,dy=my(d.y)+sy/2;
  const doorY=d.y<b.y?y+1:y+h-5;
  rect(dx-3,doorY,6,6,'#172a33');
  rect(dx-2,doorY+1,4,4,'#d3b078');
  text(labels[i],x+w/2,y+h/2+2,'#f0e6c9',5,'center');
 });

 // Relays use one unmistakable symbol with colour and shape indicating their state.
 relaySpots.forEach((r,i)=>{
  const x=mx(r.x)+sx/2,y=my(r.y)+sy/2,active=state.relays[i];
  const c=active?'#62c6a4':'#e2b66d';
  poly([[x,y-5],[x+5,y],[x,y+5],[x-5,y]],c);
  rect(x-1,y-1,2,2,'#f6fff1');
  if(i===relayCount()&&!active){
   rect(x-7,y-8,14,1,'#fff0af');rect(x-7,y+7,14,1,'#fff0af');
  }
 });

 // Hostile markers are distinct from objectives but less prominent than the player.
 if(state.hostiles[0])rect(mx(8)+sx/2-2,my(6+MAP_OFFSET)+sy/2-2,4,4,'#c57975');
 if(state.hostiles[1])rect(mx(12)+sx/2-2,my(10+MAP_OFFSET)+sy/2-2,4,4,'#c57975');

 // If Kira is inside a building, place her marker inside that building on the overview.
 const player=state.room===null?{x:state.x,y:state.y}:{
  x:buildings[state.room].x+buildings[state.room].w/2,
  y:buildings[state.room].y+buildings[state.room].h/2
 };
 const kx=mx(player.x)+sx/2,ky=my(player.y)+sy/2;
 rect(kx-5,ky-5,10,10,'#55ded2');rect(kx-2,ky-2,4,4,'#f2fffc');
 text('K',kx,ky+2,'#10242a',4,'center');

 // Gate marker points north, at the actual world gate location.
 const gx=mx(10)+sx/2,gy=my(2+MAP_OFFSET)+sy/2;
 rect(gx-6,gy-5,12,10,'#1c3e43');
 rect(gx-4,gy-4,8,8,state.gateOpen?'#6ed4bd':'#8a9d9a');
 rect(gx-2,gy-2,4,4,'#152a31');
 text('N',gx,gy-9,'#a9c7c6',5,'center');

 // Small dotted guide from Kira to the next relay keeps the overview actionable.
 if(next&&!state.gateOpen){
  let x=player.x,y=player.y;
  for(let n=0;n<9;n++){
   x+=Math.sign(next.x-x);y+=Math.sign(next.y-y);
   if(x===next.x&&y===next.y)break;
   rect(mx(x)+sx/2-1,my(y)+sy/2-1,2,2,'#f0d18b');
  }
 }

 // Legend and progress are fixed at the bottom, not hidden in the scenery.
 const ly=H-42;
 rect(10,ly-8,W-20,34,'#132833');
 rect(18,ly,6,6,'#55ded2');text('YOU',28,ly+6,'#cfe0df',5);
 poly([[91,ly-1],[96,ly+4],[91,ly+9],[86,ly+4]],'#e2b66d');text('RELAY',100,ly+6,'#cfe0df',5);
 rect(160,ly,6,6,'#62c6a4');text('SYNCED',170,ly+6,'#cfe0df',5);
 rect(244,ly,6,6,'#c57975');text('HOSTILE',254,ly+6,'#cfe0df',5);
 text('RELAYS  '+relayCount()+'/3',12,H-7,'#83d4c5',6);
}
function drawCrew(){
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
function wrapJournalLine(value,maxWidth,fontSize){
 ctx.save();ctx.font='bold '+fontSize+'px monospace';
 const words=String(value).split(/\s+/),lines=[];let line='';
 for(const word of words){
  const test=line?line+' '+word:word;
  if(line&&ctx.measureText(test).width>maxWidth){lines.push(line);line=word}
  else line=test;
 }
 if(line)lines.push(line);
 ctx.restore();return lines;
}
function drawJournal(){
 rect(0,0,W,H,'#10212b');
 text('MISSION LOG',14,22,'#d9e9e9',9);
 rect(10,30,300,H-42,'#1a303b');
 text('CHAPTER '+state.chapter+' // THE FLOODLINE',18,46,'#e4c98f',7);

 const next=relaySpots.find((r,i)=>!state.relays[i]);
 const objective=state.chapter>=3?'The signal beyond the gate is waiting.':
  state.gateOpen?'Reach the Warden Gate to the north.':
  next?'Locate and synchronise '+next.name+'.':'Synchronise all three relays.';
 rect(18,58,284,Math.floor(H*.17),'#203945');
 text('ACTIVE OBJECTIVE',27,76,'#e4c98f',7);
 const objectiveLines=wrapJournalLine(objective,260,8);
 objectiveLines.slice(0,2).forEach((line,i)=>text(line,27,96+i*15,'#d3e0df',6));
 text('RELAYS  '+relayCount()+'/3',27,126,'#83d4c5',7);

 const footer=Math.floor(H*.92);
 const start=Math.floor(H*.29),lineHeight=14;
 text('RECENT EVENTS',18,start,'#e4c98f',7);
 let y=start+18;
 const entries=state.journal.slice(-12);
 entries.forEach(entry=>{
  if(y>=footer-12)return;
  const lines=wrapJournalLine(entry,265,8);
  rect(19,y-6,3,3,'#79c8c0');
  lines.slice(0,2).forEach((line,i)=>{
   if(y+i*lineHeight<footer-8)text(line,27,y+i*lineHeight,'#cad9da',6);
  });
  y+=Math.max(1,Math.min(2,lines.length))*lineHeight+3;
 });
 rect(18,footer,284,19,'#203945');
 text('FIELD LOG // FLOODLINE SECTOR 09',27,footer+13,'#9fc6c7',6);
}
function drawBattle(){let e=battle?.enemy||{name:'WARDEN SCOUT',kind:'scout'};rect(0,0,W,H,'#111f2b');if(!portraitLayout){for(let i=0;i<10;i++){let x=i*35-10;poly([[x,135],[x+17,90],[x+34,135]],'#1c333d');rect(x+8,118,3,34,'#29414a')}rect(0,150,320,74,'#1a2d34');for(let i=0;i<12;i++)rect(i*28,155+(i%3)*12,18,2,'#34515a');rect(10,10,120,58,'#0c1b25');rect(11,11,118,56,'#1b303b');text(e.name.toUpperCase(),18,24,'#ebdfc0',7);text('WARDEN HOSTILE',18,36,'#91abb4',6);rect(18,44,98,7,'#4c3035');rect(19,45,Math.max(0,96*(battle.enemyHp/battle.enemyMax)),5,'#d47978');text('HP '+battle.enemyHp+'/'+battle.enemyMax,18,62,'#cbdada',6);rect(187,158,123,55,'#0c1b25');rect(188,159,121,53,'#1b303b');text('KIRA',196,173,'#eddfbf',7);text('HP '+state.hp+'/'+state.maxHp,196,186,'#a5ded1',6);rect(196,192,102,7,'#4c3035');rect(197,193,Math.max(0,100*(state.hp/state.maxHp)),5,'#75c7b0');drawEnemy(249,96,e.kind||'scout',1.85);drawKira(76,158,0,frame%2,1.7);drawRain();return;}
 const floor=Math.floor(H*.72);for(let i=0;i<16;i++){let x=i*25-10;poly([[x,floor],[x+12,H*.34+(i%3)*15],[x+28,floor]],'#1c333d');rect(x+8,H*.48,3,floor-H*.48,'#29414a')}rect(0,floor,W,H-floor,'#1a2d34');for(let i=0;i<Math.max(12,Math.floor(W/12));i++)rect(i*28,floor+8+(i%3)*14,18,2,'#34515a');rect(10,12,150,58,'#0c1b25');rect(11,13,148,56,'#1b303b');text(e.name.toUpperCase(),18,27,'#ebdfc0',8);text('WARDEN HOSTILE',18,41,'#91abb4',6);rect(18,49,120,8,'#4c3035');rect(19,50,Math.max(0,118*(battle.enemyHp/battle.enemyMax)),6,'#d47978');text('HP '+battle.enemyHp+'/'+battle.enemyMax,18,67,'#cbdada',7);drawEnemy(248,Math.floor(H*.32),e.kind||'scout',2.35);
 const heroY=Math.floor(H*.79);drawKira(73,heroY,0,frame%2,2.25);rect(167,heroY-28,142,64,'#0c1b25');rect(168,heroY-27,140,62,'#1b303b');text('KIRA',178,heroY-9,'#eddfbf',9);text('HP '+state.hp+'/'+state.maxHp,178,heroY+7,'#a5ded1',7);rect(178,heroY+15,116,8,'#4c3035');rect(179,heroY+16,Math.max(0,114*(state.hp/state.maxHp)),6,'#75c7b0');text('OPERATIVE // SPEED '+(battle?.playerSpeed||8),178,heroY+31,'#9eb8c0',6);drawRain();
}
function drawEvent(){rect(0,0,W,H,'#091720');const gateY=Math.floor(H*.28),floorY=Math.floor(H*.73);for(let i=0;i<20;i++){let x=i*17-10;poly([[x,floorY],[x+10,gateY-25+(i%3)*15],[x+22,floorY]],'#1b3039')}rect(0,floorY,W,H-floorY,'#132b31');rect(112,gateY-30,96,floorY-gateY+30,'#29545a');rect(124,gateY-20,72,floorY-gateY+20,'#a0d9c1');rect(132,gateY-14,56,floorY-gateY+14,'#0e292e');for(let i=0;i<8;i++)rect(118+i*12,gateY-36,2,10,'#e3c17a');text('THE WARDEN GATE',160,gateY-48,'#edd69d',9,'center');drawKira(90,Math.floor(H*.78),1,frame%2,2);drawRain()}
function render(){ctx.clearRect(0,0,W,H);if(screen==='field')drawWorld();else if(screen==='map')drawMap();else if(screen==='crew')drawCrew();else if(screen==='journal')drawJournal();else if(screen==='battle')drawBattle();else if(screen==='event')drawEvent();hpUI();$('whereText').textContent=screen.toUpperCase();if(battle)renderBattleMenu();}
