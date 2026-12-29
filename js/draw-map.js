'use strict';

// District map screen.
// Classic script: functions intentionally share the game's global scope.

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
