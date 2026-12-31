// Shared, non-distorting Floodline terrace-house renderer.
// Fixed architectural details keep their pixel dimensions at every footprint.
import {glowRect,rect} from './draw-primitives.js';
import {PALETTE} from './render-theme.js';

const S=PALETTE.exterior.streetscape;
const H=S.houseDetails;

function drawWindow(x,y,lit,assemblyWidth=25){
 // Keep the window's height and stepped depth fixed; narrow only its width when needed.
 const glassWidth=assemblyWidth-8;
 const innerWidth=glassWidth-2;
 const centreX=x+Math.floor(glassWidth/2);
 rect(x-4,y-4,assemblyWidth,22,H.windowRecess);
 rect(x-2,y-2,assemblyWidth-4,18,S.trim);
 rect(x-1,y-1,assemblyWidth-6,16,S.frame);
 rect(x,y,glassWidth,13,S.glassDark);
 if(lit){
  rect(x+1,y+1,innerWidth,11,S.glassLit);
  glowRect(x+2,y+2,Math.max(1,glassWidth-4),9,S.glassLit,8,0.28);
  rect(x+2,y+2,4,1,H.windowGlint);
  rect(x+glassWidth-6,y+3,3,1,H.windowGlint);
  rect(x+1,y+6,innerWidth,1,S.frame);
  rect(centreX,y+1,1,11,S.frame);
  rect(x,y,3,13,S.curtainLit);
  rect(x+glassWidth-3,y,3,13,S.curtainLit);
 }else{
  rect(x,y,glassWidth,13,S.curtainDark);
  rect(x+3,y+2,1,9,H.curtainFold);
  rect(x+glassWidth-5,y+2,1,9,H.curtainFold);
  rect(centreX,y,1,13,H.windowRecess);
 }
 rect(centreX,y,1,13,S.frame);
 rect(x-3,y+14,assemblyWidth-2,2,H.windowSillShadow);
 rect(x-4,y+16,assemblyWidth,2,H.windowSill);
 rect(x-2,y+18,assemblyWidth-4,1,S.trim);
}

function drawRoof(px,py,layout){
 const {width,compact}=layout;
 const {geometry:roof,chimneyCenters,ventCenterX}=layout.parts.roof;
 const left=px-4,top=py+roof.top,roofWidth=width+8;
 if(!compact&&width===80){
  // Keep the existing 5-wide roof geometry unchanged.
  rect(left-2,top-2,92,45,H.roofShadow);
  rect(left,top,88,41,S.roof);
  for(let row=0;row<6;row++){
   const courseY=py-8+row*6,stagger=row%2?9:0;
   rect(left+1,courseY+5,86,1,H.roofSeam);
   for(let x=left+3+stagger;x<left+84;x+=20){
    rect(x,courseY+2,13,1,H.roofHighlight);
    rect(x+12,courseY+3,1,2,S.roofLine);
   }
  }
  rect(left,top,88,2,S.roofEdge);
  rect(left,top,2,41,S.roofEdge);
  rect(left+86,top,2,41,S.roofEdge);
  rect(left,py+30,88,2,S.trim);
  rect(px,py+32,80,3,S.roofLine);
 }else{
  rect(left-2,top-2,roofWidth+4,roof.height+4,H.roofShadow);
  rect(left,top,roofWidth,roof.height,S.roof);
  const rows=compact?4:6,courseHeight=compact?5:6;
  for(let row=0;row<rows;row++){
   const courseY=py+(compact?-6:-8)+row*courseHeight;
   const stagger=row%2?9:0;
   rect(left+1,courseY+courseHeight-1,roofWidth-2,1,H.roofSeam);
   for(let x=left+3+stagger;x+13<=left+roofWidth-2;x+=20){
    rect(x,courseY+2,13,1,H.roofHighlight);
    rect(x+12,courseY+3,1,2,S.roofLine);
   }
  }
  rect(left,top,roofWidth,2,S.roofEdge);
  rect(left,top,2,roof.height,S.roofEdge);
  rect(left+roofWidth-2,top,2,roof.height,S.roofEdge);
  rect(left,py+(compact?18:30),roofWidth,2,S.trim);
  rect(px,py+(compact?20:32),width,3,S.roofLine);
 }
 for(const center of chimneyCenters){
  const x=px+center;
  if(layout.approvedFiveByFour){
   rect(x-1,py-8,5,9,H.roofShadow);
   rect(x,py-7,3,7,S.metal);
  }else{
   const chimneyHeight=compact?7:9;
   rect(x-1,py-8,5,chimneyHeight,H.roofShadow);
   rect(x,py-7,3,Math.max(5,chimneyHeight-2),S.metal);
  }
  rect(x-1,py-8,5,1,H.metalHighlight);
  rect(x+1,py-5,1,4,S.unitDark);
 }
 const ventY=py+(compact?8:11);
 rect(px+ventCenterX-8,ventY,16,12,H.roofShadow);
 rect(px+ventCenterX-7,ventY+1,14,10,S.metal);
 rect(px+ventCenterX-6,ventY+2,12,2,H.metalHighlight);
 for(let y=ventY+4;y<ventY+10;y+=2)rect(px+ventCenterX-5,y,10,1,H.roofSeam);
}

function drawDownpipe(x,py,height=38){
 rect(x-1,py+31,4,height,H.fittingShadow);
 rect(x,py+32,2,height-2,S.metal);
 rect(x+1,py+33,1,height-5,H.pipeHighlight);
 for(const y of [py+42,py+58])if(y<py+31+height-2)rect(x-1,y,4,1,S.unitDark);
 rect(x-1,py+31+height-2,4,2,S.metal);
}

function drawAirConditioner(px,py){
 rect(px+7,py+55,18,13,H.fittingShadow);
 rect(px+8,py+56,16,11,S.unit);
 rect(px+9,py+57,14,9,S.unitDark);
 rect(px+10,py+58,12,1,H.acGrille);
 for(let x=px+11;x<px+21;x+=2)rect(x,py+59,1,5,H.acGrille);
 rect(px+10,py+65,12,1,S.unit);
 rect(px+24,py+54,3,12,H.fittingShadow);
 rect(px+25,py+55,1,10,S.metal);
 rect(px+22,py+56,4,2,S.metal);
 rect(px+25,py+56,1,1,H.pipeHighlight);
}

function drawMeterBox(px,py){
 const x=px+64,y=py+61;
 rect(x-1,y-1,12,9,H.fittingShadow);
 rect(x,y,10,7,S.unit);
 rect(x+1,y+1,5,4,H.meterFace);
 rect(x+2,y+2,3,2,S.unitDark);
 rect(x+3,y+3,1,1,H.meterNeedle);
 rect(x+7,y+2,2,1,S.unitDark);
 rect(x+1,y+6,8,1,H.fittingShadow);
}

function drawMailbox(px,py){
 const x=px+53,y=py+59;
 rect(x-1,y-1,11,8,H.fittingShadow);
 rect(x,y,9,6,H.mailbox);
 rect(x+1,y+1,7,2,H.mailboxHighlight);
 rect(x+2,y+4,5,1,H.mailboxSlot);
 rect(x+8,y+2,1,3,S.metal);
}

function drawBin(x,y,height){
 rect(x-1,y,9,3,H.binShadow);
 rect(x,y+2,7,height-2,H.bin);
 rect(x,y+2,7,2,H.binLid);
 rect(x+1,y+5,1,height-7,H.binHighlight);
 rect(x+1,y+height-1,2,2,H.binShadow);
 rect(x+4,y+height-1,2,2,H.binShadow);
}

function drawApprovedFiveByFourFittings(px,py,cx){
 const center=px+cx;
 rect(center-10,py+33,20,4,H.signEdge);
 rect(center-9,py+34,18,2,H.signFace);
 rect(center-5,py+34,2,1,S.brass);
 rect(center+3,py+34,2,1,S.brass);
 rect(center-14,py+40,4,7,S.metal);
 rect(center-13,py+42,2,3,S.brass);
 glowRect(center-13,py+42,2,3,S.brass,9,0.45);
 rect(center+11,py+46,3,5,S.metal);
 rect(center+12,py+47,1,2,S.brass);
 for(const x of [px+3,px+75])drawDownpipe(x,py);
 drawAirConditioner(px,py);
 drawMailbox(px,py);
 drawMeterBox(px,py);
 drawBin(px+63,py+70,13);
 drawBin(px+72,py+73,10);
}

function drawAdaptiveFittings(px,py,layout,cx){
 const {plaque,porchLampX,downpipes,compact}=layout.parts.fittings;
 const plateLeft=cx-plaque.width/2;
 rect(px+plateLeft,py+plaque.y,plaque.width,4,H.signEdge);
 rect(px+plateLeft+1,py+plaque.y+1,plaque.width-2,2,H.signFace);
 if(plaque.width>=14){
  rect(px+plateLeft+3,py+plaque.y+1,2,1,S.brass);
  rect(px+plateLeft+plaque.width-5,py+plaque.y+1,2,1,S.brass);
 }
 if(porchLampX!==null){
  const y=py+(compact?27:40);
  rect(px+porchLampX,y,3,6,S.metal);
  rect(px+porchLampX+1,y+2,1,3,S.brass);
  glowRect(px+porchLampX+1,y+2,1,3,S.brass,7,0.36);
 }
 for(const center of downpipes)drawDownpipe(px+center,py,compact?24:38);
}

function drawWall(px,py,layout){
 const {width,compact}=layout;
 const wall=layout.parts.wall;
 rect(px+wall.x,py+wall.top,wall.width,wall.height,S.siding);
 const lineStep=compact?4:4;
 for(let y=py+wall.top+5;y<py+wall.brickTop;y+=lineStep){
  rect(px+2,y,wall.width,1,S.sidingLine);
  if((y-py)%8===3)rect(px+3,y+1,Math.max(0,wall.width-2),1,S.sidingHighlight);
 }
 rect(px+2,py+wall.brickTop,wall.width,wall.brickHeight,S.brick);
 const rows=compact?2:3;
 for(let row=0;row<rows;row++){
  rect(px+2,py+wall.brickTop+2+row*3,wall.width,1,S.brickLine);
  for(let x=px+5+row%2*3;x<px+width-4;x+=7)rect(x,py+wall.brickTop+row*3,1,2,S.brickLine);
 }
}

function drawDoor(px,py,layout,cx){
 if(layout.approvedFiveByFour){
  rect(px+cx-11,py+36,22,28,H.doorShadow);
  rect(px+cx-9,py+37,18,26,S.trim);
  rect(px+cx-7,py+39,14,24,S.door);
  rect(px+cx-5,py+42,10,7,H.doorShadow);
  rect(px+cx-4,py+43,8,5,S.doorPanel);
  rect(px+cx-5,py+52,10,8,H.doorShadow);
  rect(px+cx-4,py+53,8,6,S.doorPanel);
  rect(px+cx-4,py+42,1,7,H.doorHighlight);
  rect(px+cx-4,py+52,1,8,H.doorHighlight);
  rect(px+cx+3,py+50,2,2,S.brass);
  return;
 }
 const door=layout.parts.door,frameLeft=px+door.frame.start;
 rect(frameLeft,py+door.frameY,door.frameWidth,door.frameHeight,H.doorShadow);
 rect(px+cx-door.trimWidth/2,py+door.frameY+1,door.trimWidth,door.frameHeight-2,S.trim);
 const leafLeft=px+cx-door.leafWidth/2;
 rect(leafLeft,py+door.leafY,door.leafWidth,door.leafHeight,S.door);
 const panelWidth=Math.max(6,door.leafWidth-door.panelInset),panelLeft=px+cx-panelWidth/2;
 rect(panelLeft-1,py+door.leafY+3,panelWidth+2,6,H.doorShadow);
 rect(panelLeft,py+door.leafY+4,panelWidth,4,S.doorPanel);
 rect(panelLeft-1,py+door.leafY+12,panelWidth+2,door.leafHeight-14,H.doorShadow);
 rect(panelLeft,py+door.leafY+13,panelWidth,door.leafHeight-16,S.doorPanel);
 rect(panelLeft,py+door.leafY+3,1,6,H.doorHighlight);
 rect(panelLeft,py+door.leafY+12,1,door.leafHeight-14,H.doorHighlight);
 rect(px+cx+Math.max(2,door.leafWidth/2-3),py+door.leafY+door.leafHeight-11,2,2,S.brass);
}

function drawSteps(px,py,layout,cx){
 if(layout.approvedFiveByFour){
  rect(px+cx-15,py+63,30,6,S.step);
  rect(px+cx-6,py+63,12,3,S.doorMat);
  for(let i=0;i<4;i++){
   const y=py+69+i*4;
   rect(px+cx-11,y,22,4,S.step);
   rect(px+cx-11,y+3,22,1,S.stepEdge);
  }
  for(const x of [cx-15,cx+11]){
   rect(px+x,py+69,4,10,S.step);
   rect(px+x,py+79,4,6,S.brick);
   rect(px+x+1,py+59,2,20,S.metal);
  }
  return;
 }
 const stair=layout.parts.steps;
 rect(px+stair.left,py+stair.landingY,stair.width,5,S.step);
 const matWidth=Math.min(12,stair.width-4);
 rect(px+cx-matWidth/2,py+stair.landingY,matWidth,3,S.doorMat);
 for(let i=0;i<stair.count;i++){
  const y=py+stair.stepY+i*stair.depth;
  rect(px+stair.left,y,stair.width,stair.depth,S.step);
  rect(px+stair.left,y+stair.depth-1,stair.width,1,S.stepEdge);
 }
 for(const rail of stair.rails){
  const x=px+rail.x,width=rail.width??4;
  rect(x,py+stair.railY,width,stair.railHeight,S.step);
  rect(x,py+stair.railY+stair.railHeight,width,5,S.brick);
  const postWidth=Math.min(2,width);
  rect(x+Math.floor((width-postWidth)/2),py+stair.railY-10,postWidth,stair.railHeight+10,S.metal);
 }
}

function drawWindowsPart(px,py,lit,layout){
 const {assemblies,y}=layout.parts.windows;
 for(const window of assemblies)drawWindow(px+window.originX,py+y,lit,window.width);
}
function drawRoofPart(px,py,lit,layout){drawRoof(px,py,layout);}
function drawWallPart(px,py,lit,layout){drawWall(px,py,layout);}
function drawDoorPart(px,py,lit,layout){drawDoor(px,py,layout,layout.doorCenterX);}
function drawFittingsPart(px,py,lit,layout){
 if(layout.approvedFiveByFour)drawApprovedFiveByFourFittings(px,py,layout.doorCenterX);
 else drawAdaptiveFittings(px,py,layout,layout.doorCenterX);
}
function drawStepsPart(px,py,lit,layout){drawSteps(px,py,layout,layout.doorCenterX);}

// Independent pixel-space parts; recipes choose their order and palette.
export const BUILDING_KIT_PARTS=Object.freeze({
 roof:drawRoofPart,
 wall:drawWallPart,
 windows:drawWindowsPart,
 door:drawDoorPart,
 fittings:drawFittingsPart,
 steps:drawStepsPart
});
export const BUILDING_RECIPES=Object.freeze({
 terraceHouse:Object.freeze({
  id:'terrace-house',
  palette:Object.freeze({streetscape:S,houseDetails:H}),
  parts:Object.freeze(['roof','wall','windows','door','fittings','steps'])
 })
});
