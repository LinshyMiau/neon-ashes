'use strict';

// Exterior atmosphere, ground, building façades and environmental props.
// Classic script: functions intentionally share the game's global scope.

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
