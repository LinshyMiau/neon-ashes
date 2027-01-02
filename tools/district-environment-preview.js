import {hash2D} from '/js/render-math.js';

function drawZoneSurface(c,x,y,width,height,style){
 const env=style.palette.environment,zone=style.zone;
 c.fillStyle=env.ground;c.fillRect(x,y,width,height);
 const unit=zone.textureScale||18;
 for(let gy=y;gy<y+height;gy+=unit){
  for(let gx=x;gx<x+width;gx+=unit){
   const variant=hash2D(gx,gy,zone.id.length*17);
   c.fillStyle=variant>.66?env.groundAlt:env.ground;
   c.fillRect(gx,gy,Math.min(unit-1,x+width-gx),Math.min(unit-1,y+height-gy));
   if(zone.surface==='cobble'){
    c.fillStyle=env.groundMark;
    c.fillRect(gx+2,gy+2,Math.max(2,unit/2-3),1);
    c.fillRect(gx+unit/2,gy+Math.floor(unit/2),Math.max(2,unit/2-3),1);
   }else if(zone.surface==='yard-concrete'){
    c.strokeStyle=env.pavementLine;c.lineWidth=1;
    c.strokeRect(gx+.5,gy+.5,unit-1,unit-1);
    c.fillStyle=env.groundMark;c.fillRect(gx+3,gy+3,2,1);
   }else if(zone.surface==='platform-concrete'){
    c.fillStyle=env.groundMark;c.fillRect(gx,gy+unit-2,unit-3,1);
    c.fillStyle=env.pavement;c.fillRect(gx+2,gy+3,unit-6,1);
   }else{
    c.fillStyle=env.pavementLine;
    c.fillRect(gx,gy+unit-2,unit-1,1);
    if(zone.surface==='stone-slab')c.fillRect(gx+unit-2,gy,1,unit-1);
    else c.fillRect(gx+Math.floor(unit/2),gy+2,1,unit-4);
   }
  }
 }
}
function drawEnvironmentProp(c,x,y,kind,style){
 const e=style.palette.environment;
 if(kind==='planter'){
  c.fillStyle=e.planter;c.fillRect(x,y+8,38,10);
  c.fillStyle=e.soil;c.fillRect(x+3,y+7,32,3);
  c.fillStyle=e.green;c.fillRect(x+7,y,4,8);c.fillRect(x+15,y-3,5,11);c.fillRect(x+25,y+1,4,7);
  c.fillStyle=e.greenDark;c.fillRect(x+8,y+2,2,3);c.fillRect(x+18,y,2,4);
 }else if(kind==='bollard'){
  c.fillStyle=e.metal;c.fillRect(x+3,y,5,19);
  c.fillStyle=e.hazard;c.fillRect(x+3,y+4,5,2);
  c.fillStyle=e.roadEdge;c.fillRect(x+1,y+18,9,2);
 }else if(kind==='service'){
  c.fillStyle=e.metal;c.fillRect(x,y+3,24,17);
  c.fillStyle=e.roadEdge;c.fillRect(x+3,y+6,18,10);
  c.fillStyle=e.hazard;c.fillRect(x+4,y+7,16,2);
  c.fillStyle=e.groundMark;c.fillRect(x+6,y+12,3,2);c.fillRect(x+14,y+12,3,2);
 }else if(kind==='market'){
  c.fillStyle=e.planter;c.fillRect(x,y+9,36,9);
  c.fillStyle=e.light;c.fillRect(x+1,y+3,34,6);
  c.fillStyle=e.roadEdge;c.fillRect(x+1,y+8,34,2);
  c.fillStyle=e.hazard;c.fillRect(x+5,y+3,5,6);c.fillRect(x+17,y+3,5,6);c.fillRect(x+29,y+3,5,6);
 }else if(kind==='transit'){
  c.fillStyle=e.metal;c.fillRect(x+4,y,3,24);
  c.fillStyle=e.roadEdge;c.fillRect(x,y+3,16,8);
  c.fillStyle=e.light;c.fillRect(x+2,y+5,12,2);
 }
}
function drawEnvironmentLamp(c,x,groundY,style){
 const e=style.palette.environment;
 c.fillStyle=e.metal;c.fillRect(x,groundY-70,3,70);
 c.fillRect(x-5,groundY-70,14,3);
 c.fillStyle=e.light;c.fillRect(x+4,groundY-72,6,5);
 c.globalAlpha=.2;c.fillStyle=e.light;c.fillRect(x-13,groundY-66,32,22);c.globalAlpha=1;
}
export function drawDistrictEnvironmentPreview(canvas,style,entry){
 const c=canvas.getContext('2d'),e=style.palette.environment;
 const m=style.palette.material.streetscape;
 const width=canvas.width,height=canvas.height;
 c.clearRect(0,0,width,height);
 drawZoneSurface(c,0,0,width,height,style);

 // Four neighboring forms establish a varied block around the selected building.
 const neighbors=[
  {x:24,w:142,top:86,kind:0},{x:205,w:122,top:119,kind:1},
  {x:638,w:130,top:102,kind:2},{x:800,w:136,top:70,kind:3}
 ];
 for(const building of neighbors){
  const {x,w,top,kind}=building,bottom=278;
  c.fillStyle=m.siding;c.fillRect(x,top,w,bottom-top);
  c.fillStyle=m.sidingLine;c.fillRect(x,top,w,3);
  c.fillStyle=m.roof;c.fillRect(x-5,top-13,w+10,14);
  c.fillStyle=m.trim;c.fillRect(x-2,top-1,w+4,3);
  if(style.architectureId==='industrial'){
   for(let rib=x+6;rib<x+w-4;rib+=9){
    c.fillStyle=m.sidingLine;c.fillRect(rib,top+5,1,bottom-top-10);
    c.fillStyle=m.sidingHighlight;c.fillRect(rib+1,top+5,1,bottom-top-10);
   }
  }else if(style.architectureId==='civic'){
   for(const pier of [x+7,x+w-12]){
    c.fillStyle=m.trim;c.fillRect(pier,top+5,5,bottom-top-10);
    c.fillStyle=m.sidingHighlight;c.fillRect(pier+1,top+7,1,bottom-top-14);
   }
   c.fillStyle=m.sidingLine;c.fillRect(x+2,top+24,w-4,2);
   c.fillStyle=m.trim;c.fillRect(x+2,top+25,w-4,1);
  }else if(style.architectureId==='commercial'){
   c.fillStyle=m.trim;c.fillRect(x+7,top+13,w-14,6);
   c.fillStyle=m.brass||e.light;c.fillRect(x+10,top+15,w-20,2);
  }else if(style.architectureId==='transit'){
   for(let bay=x+7;bay<x+w-8;bay+=24){
    c.fillStyle=m.frame;c.fillRect(bay,top+22,17,42);
    c.fillStyle=m.glassLit||e.light;c.fillRect(bay+2,top+24,13,38);
   }
  }else{
   for(let course=top+10;course<bottom-55;course+=12){
    c.fillStyle=m.sidingLine;c.fillRect(x+4,course,w-8,1);
    if((course-top)%24===10)c.fillRect(x+17,course+1,1,5);
   }
  }

  const columns=Math.max(1,Math.floor((w-22)/28));
  for(let row=0;row<2;row++){
   for(let col=0;col<columns;col++){
    const wx=x+11+col*28,wy=top+34+row*58;
    c.fillStyle=m.frame;c.fillRect(wx,wy,17,34);
    c.fillStyle=m.glassDark;c.fillRect(wx+2,wy+2,13,30);
    c.fillStyle=m.glassLit||e.light;
    if(hash2D(kind,col+row*7,style.paletteId.length)>.27)c.fillRect(wx+3,wy+3,11,27);
    c.fillStyle=m.trim;c.fillRect(wx-1,wy+32,19,2);
   }
  }
  c.fillStyle=m.brick;c.fillRect(x, bottom-12, w, 12);
  c.fillStyle=m.brickLine;c.fillRect(x,bottom-8,w,1);
 }

 // The sample is the actual game-rendered recipe/footprint/door combination.
 if(entry?.image){
  const source=entry.image;
  const scale=Math.min(3.1,230/source.width,246/source.height);
  const drawWidth=source.width*scale,drawHeight=source.height*scale;
  c.fillStyle='#050b10';c.globalAlpha=.42;
  c.fillRect(480-drawWidth/2-8,278-drawHeight+4,drawWidth+16,drawHeight+9);
  c.globalAlpha=1;c.imageSmoothingEnabled=false;
  c.drawImage(source,480-drawWidth/2,278-drawHeight,drawWidth,drawHeight);
  c.fillStyle=e.curb;c.fillRect(480-drawWidth/2-6,278,drawWidth+12,4);
 }

 // The street furniture and ground grammar are zone-owned, not recipe-owned.
 c.fillStyle=e.pavement;c.fillRect(0,278,width,52);
 c.fillStyle=e.curb;c.fillRect(0,278,width,3);c.fillRect(0,327,width,3);
 const zone=style.zone,pitch=zone.textureScale||18;
 for(let x=0,row=0;x<width;x+=pitch,row++){
  c.fillStyle=e.pavementLine;
  if(zone.seamStyle==='long-bands')c.fillRect(x+2,283,1,41);
  else if(zone.seamStyle==='formal-grid')c.fillRect(x,281,1,45);
  else if(zone.seamStyle==='irregular-grid'){
   c.fillRect(x+(row%2?5:0),284,1,39);
   c.fillRect(x+3,300+(row%3)*3,Math.max(3,pitch-5),1);
  }else{
   c.fillRect(x+(row%2?Math.floor(pitch/2):0),284,1,39);
   c.fillRect(x+2,302,pitch-4,1);
  }
 }
 c.fillStyle=e.road;c.fillRect(0,333,width,72);
 c.fillStyle=e.roadEdge;c.fillRect(0,333,width,2);c.fillRect(0,403,width,2);
 if(zone.roadMarking==='hazard'){
  c.fillStyle=e.hazard;
  for(let x=12;x<width;x+=38){c.fillRect(x,341,19,3);c.fillRect(x,393,19,3);}
 }else if(zone.roadMarking==='platform'){
  c.fillStyle=e.roadMark;c.fillRect(0,344,width,2);c.fillRect(0,393,width,2);
 }else if(zone.roadMarking==='formal'){
  c.fillStyle=e.roadMark;c.fillRect(0,366,width,3);
  for(let x=30;x<width;x+=96)c.fillRect(x,356,26,3);
 }else if(zone.roadMarking==='crosswalk'){
  c.fillStyle=e.roadMark;
  for(let x=420;x<540;x+=14)c.fillRect(x,340,7,22);
  c.fillRect(0,390,width,2);
 }else{
  c.fillStyle=e.roadMark;
  for(let x=24;x<width;x+=72)c.fillRect(x,366,30,2);
 }

 drawEnvironmentLamp(c,110,278,style);drawEnvironmentLamp(c,850,278,style);
 const propKind=zone.propSet==='industrial'?'service':
  zone.propSet==='civic'?'bollard':
  zone.propSet==='market'?'market':
  zone.propSet==='transit'?'transit':'planter';
 for(let i=0;i<5;i++)drawEnvironmentProp(c,28+i*220,253,propKind,style);
 for(let i=0;i<3;i++)drawEnvironmentProp(c,90+i*360,350,propKind,style);

}
