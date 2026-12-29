'use strict';

// Room interiors and their data-defined encounter and loot tiles.
// Classic script: functions intentionally share the game's global scope.

function roomLootTile(){return buildings[state.room]?.room?.loot||null}

function drawRoom(){
 const room=buildings[state.room],data=room?.room||{},loot=data.loot,encounter=data.encounter;
 const enemyPosition=encounter?.position||{x:13,y:rows-10};
 const deskY=rows-13;
 rect(0,0,W,H,'#222b32');rect(12,12,296,H-24,'#3b4549');rect(17,17,286,H-34,'#4d5453');
 for(let x=22;x<300;x+=20)rect(x,20,1,H-40,'#606966');
 for(let y=24;y<H-20;y+=20)rect(20,y,280,1,'#626b67');
 rect(20,20,280,16,'#26333c');text(roomNames[state.room],160,31,'#e6d8b9',9,'center');
 for(let i=0;i<5;i++){let x=35+i*52;rect(x,53,22,18,'#243b49');rect(x+2,55,18,14,'#91a89d');rect(x+10,55,1,14,'#35474f')}
 rect(48,deskY*T+5,55,24,'#6d6053');rect(51,deskY*T,49,6,'#8e7f6a');rect(200,deskY*T+22,66,26,'#52616a');rect(205,deskY*T+17,56,6,'#8b9997');
 if(encounter&&!state.cleared.includes(state.room)){
  const enemy=ENEMIES[encounter.enemy];
  if(enemy)drawEnemy(enemyPosition.x*T+8,enemyPosition.y*T+8,enemy.kind);
 }
 if(loot&&!state.looted.includes(loot.id)){
  rect(loot.x*T,loot.y*T,15,12,'#946c42');rect(loot.x*T+2,loot.y*T-2,11,3,'#c09a60');rect(loot.x*T+7,loot.y*T,2,8,'#49382d');
 }
 const exit=room.door.insideExit;rect(exit.x*T-18,exit.y*T-8,36,12,'#26353e');rect(exit.x*T-7,exit.y*T-7,14,11,'#9c7951');text('EXIT',exit.x*T,exit.y*T-11,'#f2d59b',6,'center');drawKira(state.x*T+8,state.y*T+11,facing,walkFrame);
}
