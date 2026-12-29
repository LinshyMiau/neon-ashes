'use strict';

// District map screen.
// Classic script: functions intentionally share the game's global scope.

function drawMap(){
 rect(0,0,W,H,'#0b1821');
 const next=relaySpots.find(r=>!isRelayActive(r));
 const questSummary=getActiveQuestSummary();
 const focus=questSummary?.objectives.find(objective=>objective.count<objective.target);
 text('FLOODLINE // DISTRICT MAP',12,16,'#d3e7e5',8);
 const objective=focus?'QUEST  '+focus.count+'/'+focus.target+'  '+focus.label.toUpperCase():questSummary?'QUEST  '+questSummary.quest.title.toUpperCase():allRelaysActive()?'OBJECTIVE  REACH THE WARDEN GATE':next?'NEXT  '+next.name.toUpperCase():'OBJECTIVE  ALL RELAYS SYNCHRONISED';
 text(objective.slice(0,38),12,31,'#e8c98a',6);

 const sx=12.5,sy=9.5,mapX=35,mapY=47;
 const mx=x=>mapX+x*sx,my=y=>mapY+y*sy;
 rect(mapX-7,mapY-5,cols*sx+14,rows*sy+10,'#142832');
 rect(mapX-5,mapY-3,cols*sx+10,rows*sy+6,'#192f39');
 rect(mx(9),mapY-3,sx*2,rows*sy+6,'#293e46');
 rect(mapX-5,my(8+MAP_OFFSET),cols*sx+10,sy*1.2,'#293e46');
 for(let y=0;y<rows;y+=2)rect(mx(9.9),my(y)+sy*.4,4,2,'#64747a');
 for(let x=0;x<=cols;x+=2)rect(mx(x),mapY,1,rows*sy,'#263c45');
 for(let y=0;y<=rows;y+=2)rect(mapX,my(y),cols*sx,1,'#263c45');
 const fill=['#465b63','#495b60','#5a504b','#425964'];
 const edge=['#819397','#8f9b96','#9b8975','#7e969d'];
 buildings.forEach(b=>{
  const x=mx(b.x),y=my(b.y),w=b.w*sx,h=b.h*sy;
  rect(x+2,y+3,w,h,'#07141c');rect(x,y,w,h,fill[b.tone%fill.length]);rect(x+2,y+2,w-4,h-4,'#334951');rect(x+3,y+3,w-6,2,edge[b.tone%edge.length]);rect(x+5,y+7,w-10,h-14,'#52646a');
  const d=b.door.threshold,dx=mx(d.x)+sx/2,dy=my(d.y)+sy/2,doorY=d.y<b.y?y+1:y+h-5;
  rect(dx-3,doorY,6,6,'#172a33');rect(dx-2,doorY+1,4,4,'#d3b078');text(b.mapLabel,x+w/2,y+h/2+2,'#f0e6c9',5,'center');
 });
 relaySpots.forEach(r=>{
  const x=mx(r.x)+sx/2,y=my(r.y)+sy/2,active=isRelayActive(r),c=active?'#62c6a4':'#e2b66d';
  poly([[x,y-5],[x+5,y],[x,y+5],[x-5,y]],c);rect(x-1,y-1,2,2,'#f6fff1');
  if(next?.id===r.id){rect(x-7,y-8,14,1,'#fff0af');rect(x-7,y+7,14,1,'#fff0af')}
 });
 HOSTILES.forEach(hostile=>{if(!state.defeatedHostiles.includes(hostile.id))rect(mx(hostile.x)+sx/2-2,my(hostile.y)+sy/2-2,4,4,'#c57975')});
 const currentBuilding=buildings.find(b=>b.id===state.room);
 const player=state.room===null?{x:state.x,y:state.y}:{x:currentBuilding.x+currentBuilding.w/2,y:currentBuilding.y+currentBuilding.h/2};
 const kx=mx(player.x)+sx/2,ky=my(player.y)+sy/2;
 rect(kx-5,ky-5,10,10,'#55ded2');rect(kx-2,ky-2,4,4,'#f2fffc');text('K',kx,ky+2,'#10242a',4,'center');
 const gx=mx(10)+sx/2,gy=my(2+MAP_OFFSET)+sy/2;
 rect(gx-6,gy-5,12,10,'#1c3e43');rect(gx-4,gy-4,8,8,allRelaysActive()?'#6ed4bd':'#8a9d9a');rect(gx-2,gy-2,4,4,'#152a31');text('N',gx,gy-9,'#a9c7c6',5,'center');
 if(next&&!allRelaysActive()){
  let x=player.x,y=player.y;
  for(let n=0;n<9;n++){x+=Math.sign(next.x-x);y+=Math.sign(next.y-y);if(x===next.x&&y===next.y)break;rect(mx(x)+sx/2-1,my(y)+sy/2-1,2,2,'#f0d18b')}
 }
 const ly=H-42;
 rect(10,ly-8,W-20,34,'#132833');
 rect(18,ly,6,6,'#55ded2');text('YOU',28,ly+6,'#cfe0df',5);
 poly([[91,ly-1],[96,ly+4],[91,ly+9],[86,ly+4]],'#e2b66d');text('RELAY',100,ly+6,'#cfe0df',5);
 rect(160,ly,6,6,'#62c6a4');text('SYNCED',170,ly+6,'#cfe0df',5);
 rect(244,ly,6,6,'#c57975');text('HOSTILE',254,ly+6,'#cfe0df',5);
 text('RELAYS  '+relayCount()+'/'+relaySpots.length,12,H-7,'#83d4c5',6);
}
