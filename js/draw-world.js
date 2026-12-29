'use strict';
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function line(x,y,w,h,c){rect(x,y,w,h,c)}
function text(t,x,y,c='#d8e8e8',size=7,align='left'){const readableSize=Math.max(7,size*1.25);ctx.fillStyle=c;ctx.font='bold '+readableSize+'px monospace';ctx.textAlign=align;ctx.fillText(t,x,y);ctx.textAlign='left'}
function poly(points,c){ctx.fillStyle=c;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fill()}
function noise(x,y){return ((x*17+y*31+x*y*7)%11)}
function drawRain(){for(let i=0;i<Math.max(30,Math.floor(W*H/2400));i++){let x=(i*47+frame*2)%W,y=(i*29+frame*3)%H;line(x,y,1,4,'#355366')}}
function drawGround(){rect(0,0,W,H,'#172a32');for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){let px=x*T,py=y*T;let v=noise(x,y);rect(px,py,16,16,v<3?'#1a3038':v<6?'#1d333b':'#20353c');if(v===1)rect(px+3,py+4,3,1,'#38515a');if(v===4)rect(px+11,py+11,2,1,'#40515a');if((x*3+y*5)%17===0)rect(px+6,py+7,4,1,'#30464e')}
 // A north-south service road connects the original cross street to the added blocks.
 for(let y=0;y<rows;y++){rect(9*T,y*T,2*T,16,'#263b42');if(y%2===0)rect(9*T+7,y*T+7,18,1,'#617078')}
 for(let y=5+MAP_OFFSET;y<9+MAP_OFFSET;y++){rect(7*T,y*T,6*T,16,'#263b42');if(y%2===0)rect(8*T,y*T+7,3,1,'#617078')}
 for(let x=0;x<cols;x++)rect(x*T,(8+MAP_OFFSET)*T,16,1,'#42545b');
 for(let i=0;i<Math.max(16,rows);i++){let x=(i*37+12)%W,y=(i*53+29)%H;rect(x,y,4,1,'#52636b');}
}
function drawBuilding(b){
 const {x,y,w,h,tone}=b,px=x*T,py=y*T,bw=w*T,bh=h*T;
 const walls=['#43545c','#46565b','#574f4b','#40525e'];
 const roofs=['#1d3039','#25343b','#342f31','#20313e'];
 const lit=['#a9c7b9','#c4c29a','#d2a47a','#a4c3c9'];
 const labels=['STATION','CLINIC','FLOODLINE','ARCHIVE'];
 const threshold=b.door.threshold;
 const doorX=threshold.x*T+T/2;
 const northEntry=threshold.y<b.y;

 // One foundation and one shadow keep every footprint grounded on the same plane.
 rect(px-3,py+7,bw+6,bh+5,'#08141b');
 rect(px-1,py+5,bw+2,bh-2,'#111f27');
 rect(px,py+9,bw,bh-11,walls[tone]);
 rect(px+3,py+12,bw-6,bh-16,'#526168');

 // Roof cornice: broad cap, narrow highlight and restrained drainage details.
 rect(px-2,py+5,bw+4,5,'#718087');
 rect(px+1,py+3,bw-2,3,roofs[tone]);
 rect(px+5,py+1,bw-10,3,'#849097');
 rect(px+8,py+7,bw-16,2,'#263943');
 rect(px+8,py+bh-5,bw-16,2,'#344953');

 // Three aligned windows share one frame and mullion design.
 const windowY=northEntry?py+bh-15:py+15;
 const windowXs=[px+8,px+bw/2-5,px+bw-18];
 windowXs.forEach((wx,i)=>{
  const doorWindowOverlap=Math.abs((wx+5)-doorX)<10;
  if(doorWindowOverlap)return;
  rect(wx-2,windowY-2,14,13,'#182a33');
  rect(wx,windowY,10,8,lit[tone]);
  rect(wx+4,windowY,2,8,'#344b54');
  rect(wx,windowY+4,10,1,'#314650');
  rect(wx-2,windowY+9,14,2,'#829196');
 });

 // A single recessed doorway is cut into the correct side of the building.
 // Top row buildings open south; bottom row buildings open north.
 const doorY=northEntry?py+10:py+bh-23;
 rect(doorX-8,doorY,16,24,'#172a34');
 rect(doorX-6,doorY+2,12,22,'#8b9a99');
 rect(doorX-4,doorY+3,8,19,'#293c46');
 rect(doorX+2,doorY+12,1,2,'#f2c978');
 rect(doorX-10,doorY+22,20,3,'#a6b4b2');
 const stepY=northEntry?py-2:py+bh-2;
 rect(doorX-10,stepY,20,4,'#b39162');
 rect(doorX-7,stepY+1,14,2,'#594c3e');

 // Plaque, roof equipment and corner lamps make the four buildings distinct but coherent.
 rect(px+bw/2-27,py-9,54,7,'#10212a');
 text(labels[tone],px+bw/2,py-3,'#d8e5dc',5,'center');
 rect(px+9,py+7,11,2,'#8d9a9a');
 rect(px+bw-20,py+7,11,2,'#8d9a9a');
 rect(px+4,py+bh-8,2,2,'#e4c27b');
 rect(px+bw-6,py+bh-8,2,2,'#e4c27b');
}
function drawProps(){const props=[{x:8,y:3,t:0},{x:11,y:10,t:1},{x:12,y:5,t:2},{x:7,y:11,t:3},{x:8,y:7,t:4},{x:12,y:7,t:4}];if(portraitLayout)props.push({x:4,y:rows-5-MAP_OFFSET,t:0},{x:16,y:rows-7-MAP_OFFSET,t:1},{x:6,y:rows-4-MAP_OFFSET,t:2},{x:14,y:rows-3-MAP_OFFSET,t:4},{x:3,y:5,t:3},{x:16,y:4,t:0});for(const p of props){let x=p.x*T,y=(p.y+MAP_OFFSET)*T;if(p.t===0){rect(x+4,y+8,8,7,'#334a4c');rect(x+5,y+5,6,4,'#4f6b61');rect(x+7,y+2,3,5,'#8ca88c')}if(p.t===1){rect(x+3,y+7,10,8,'#3a4850');rect(x+4,y+5,8,2,'#7a8583');rect(x+5,y+9,6,1,'#1a2830')}if(p.t===2){rect(x+7,y+3,2,10,'#46535a');rect(x+4,y+4,8,5,'#263b4b');rect(x+5,y+5,6,3,'#e6bd73')}if(p.t===3){rect(x+4,y+7,9,8,'#76594b');rect(x+5,y+5,7,3,'#9b7460');rect(x+5,y+10,7,1,'#493b38')}if(p.t===4){rect(x+7,y+3,2,10,'#49575d');rect(x+3,y+5,10,6,'#2c4855');rect(x+5,y+6,6,3,'#5a9e9c')}}
 // Puddles catch reflected window light.
 for(let i=0;i<Math.max(8,Math.floor(rows/2));i++){let x=(i*61+21)%300,y=(i*43+45)%H;rect(x,y,7,2,'#34515c');rect(x+2,y-1,3,1,'#65898a')}
}
function drawRelay(r,i){let px=r.x*T+8,py=r.y*T+8,active=state.relays[i];rect(px-5,py-5,10,10,active?'#3c887f':'#705d40');rect(px-3,py-3,6,6,active?'#9af1d0':'#f4c879');rect(px-1,py-1,2,2,'#f9ffff');if(!active){rect(px-1,py-9,2,3,'#f0c875');rect(px-8,py-1,3,2,'#f0c875');rect(px+5,py-1,3,2,'#f0c875')}}
function drawKira(x,y,dir=2,walk=0,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);const bob=walk%2?1:0;
 // Shadow, boots, coat, skin and dark hair are deliberately drawn as reusable pixel clusters.
 rect(-7,8,14,3,'#0a1319');rect(-5,5+bob,4,5,'#17242e');rect(1,5-bob,4,5,'#17242e');rect(-5,7+bob,4,2,'#52616a');rect(1,7-bob,4,2,'#52616a');
 rect(-6,-2,12,9,'#4e7d85');rect(-5,-1,10,7,'#6c9ca0');rect(-7,0,3,5,'#324c5b');rect(4,0,3,5,'#324c5b');rect(-2,1,4,4,'#b4b6a2');
 rect(-5,-9,10,8,'#c3a38c');rect(-6,-10,12,5,'#242c3b');rect(-6,-7,3,4,'#242c3b');rect(3,-7,3,4,'#242c3b');rect(-3,-6,1,1,'#27323a');rect(2,-6,1,1,'#27323a');
 if(dir===0){rect(-6,-10,12,5,'#172331');rect(-5,-4,10,2,'#bda38e')}if(dir===1){rect(3,-10,4,7,'#202a38');rect(3,-5,3,1,'#e6c4a4')}if(dir===3){rect(-7,-10,4,7,'#202a38')}
 rect(3,1,2,3,'#e8c87d');ctx.restore()}
function drawEnemy(x,y,kind='scout',scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);rect(-9,8,18,3,'#081118');if(kind==='husk'){rect(-7,-8,14,16,'#34444c');rect(-5,-12,10,7,'#5a6263');rect(-4,-5,8,7,'#778580');rect(-6,0,4,7,'#222f38');rect(2,0,4,7,'#222f38');rect(-3,-9,2,2,'#d77b70');rect(2,-9,2,2,'#d77b70');rect(-10,-2,3,6,'#7d625c');rect(7,-2,3,6,'#7d625c')}else{rect(-7,-7,14,12,'#3b6871');rect(-5,-12,10,7,'#293943');rect(-9,-4,18,4,'#608c91');rect(-3,-4,6,3,'#f0b96d');rect(-3,4,3,5,'#24333c');rect(2,4,3,5,'#24333c');rect(-2,-10,4,2,'#a5d1c5')}ctx.restore()}
function drawGate(){let open=state.gateOpen,gy=MAP_OFFSET*T;rect(9*T,gy,2*T,2,'#111d27');rect(9*T+2,gy+2,28,17,open?'#174b4a':'#273d49');rect(9*T+5,gy+3,22,14,open?'#5ac6b2':'#415762');rect(9*T+8,gy+5,16,12,open?'#b5e8cf':'#182b36');rect(9*T+10,gy+6,12,11,open?'#12363a':'#0b1720');for(let i=0;i<4;i++)rect(9*T+3+i*7,gy,2,3,'#76868b');text(open?'WARDEN GATE OPEN':'WARDEN GATE',160,gy+31,open?'#8cf0d2':'#b9c6c9',6,'center')}
function drawWorld(){
 rect(0,0,W,H,'#0b1821');ctx.save();
 // Camera follows Kira while preserving the same world geometry used by the map.
 const cameraX=Math.round(W/2-(state.x*T+8)),cameraY=Math.round(H/2-(state.y*T+11));
 ctx.translate(cameraX,cameraY);
 if(state.room===null){
  drawGround();
  buildings.forEach(drawBuilding);
  drawProps();
  relaySpots.forEach((r,i)=>{
   if(!state.relays[i])drawRelay(r,i);
   else{rect(r.x*T+6,r.y*T+6,4,4,'#39857c');rect(r.x*T+7,r.y*T+7,2,2,'#c7ffe6')}
  });
  drawGate();
  const host=[{x:8,y:6+MAP_OFFSET,alive:state.hostiles[0]},{x:12,y:10+MAP_OFFSET,alive:state.hostiles[1]}];
  host.forEach((e,i)=>{if(e.alive)drawEnemy(e.x*T+8,e.y*T+9,i?'husk':'scout')});
  drawKira(state.x*T+8,state.y*T+11,facing,walkFrame);
 }else{
  drawRoom();
 }
 ctx.restore();drawRain();
}
function roomLootTile(){return {x:10,y:Math.max(5,rows-7)}}
function drawRoom(){const loot=roomLootTile(),enemyY=rows-10,deskY=rows-13;rect(0,0,W,H,'#222b32');rect(12,12,296,H-24,'#3b4549');rect(17,17,286,H-34,'#4d5453');for(let x=22;x<300;x+=20)rect(x,20,1,H-40,'#606966');for(let y=24;y<H-20;y+=20)rect(20,y,280,1,'#626b67');rect(20,20,280,16,'#26333c');text(roomNames[state.room],160,31,'#e6d8b9',9,'center');
 for(let i=0;i<5;i++){let x=35+i*52;rect(x,53,22,18,'#243b49');rect(x+2,55,18,14,'#91a89d');rect(x+10,55,1,14,'#35474f')}
 rect(48,deskY*T+5,55,24,'#6d6053');rect(51,deskY*T,49,6,'#8e7f6a');rect(200,deskY*T+22,66,26,'#52616a');rect(205,deskY*T+17,56,6,'#8b9997');
 if(!state.cleared.includes(state.room))drawEnemy(210,enemyY*T+8,state.room%2?'husk':'scout');
 if(!state.looted.includes('room'+state.room)){rect(loot.x*T,loot.y*T,15,12,'#946c42');rect(loot.x*T+2,loot.y*T-2,11,3,'#c09a60');rect(loot.x*T+7,loot.y*T,2,8,'#49382d')}
 const exit=buildings[state.room].door.insideExit;rect(exit.x*T-18,exit.y*T-8,36,12,'#26353e');rect(exit.x*T-7,exit.y*T-7,14,11,'#9c7951');text('EXIT',exit.x*T,exit.y*T-11,'#f2d59b',6,'center');drawKira(state.x*T+8,state.y*T+11,facing,walkFrame);
}
