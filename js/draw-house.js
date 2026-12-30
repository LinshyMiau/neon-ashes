// Shared 5×4 Floodline terrace-house renderer. The dark copyOf twin uses the
// same geometry; only its windows/curtains change. Keep the entrance on px + 40.
import {glowRect,rect} from './draw-primitives.js';
import {PALETTE} from './render-theme.js';

const S=PALETTE.exterior.streetscape;
const H=S.houseDetails;

function drawWindow(x,y,lit){
 // Recess, stepped frame and projecting sill give the window a little depth.
 rect(x-4,y-4,25,22,H.windowRecess);
 rect(x-2,y-2,21,18,S.trim);
 rect(x-1,y-1,19,16,S.frame);
 rect(x,y,17,13,S.glassDark);

 if(lit){
  rect(x+1,y+1,15,11,S.glassLit);
  glowRect(x+2,y+2,13,9,S.glassLit,8,0.28);
  rect(x+2,y+2,4,1,H.windowGlint);
  rect(x+11,y+3,3,1,H.windowGlint);
  rect(x+1,y+6,15,1,S.frame);
  rect(x+8,y+1,1,11,S.frame);
  // Curtains sit at the sides when the room is lit.
  rect(x,y,3,13,S.curtainLit);
  rect(x+14,y,3,13,S.curtainLit);
 }else{
  // Closed rooms have fully drawn curtains: no glass highlight or warm glow.
  rect(x,y,17,13,S.curtainDark);
  rect(x+3,y+2,1,9,H.curtainFold);
  rect(x+12,y+2,1,9,H.curtainFold);
  rect(x+8,y,1,13,H.windowRecess);
 }
 rect(x+8,y,1,13,S.frame);
 rect(x-3,y+14,23,2,H.windowSillShadow);
 rect(x-4,y+16,25,2,H.windowSill);
 rect(x-2,y+18,21,1,S.trim);
}

function drawRoof(px,py,cx){
 const left=px-4,top=py-10;
 rect(left-2,top-2,92,45,H.roofShadow);
 rect(left,top,88,41,S.roof);

 // Seven staggered shingle courses with short, irregular-looking seams.
 for(let row=0;row<7;row++){
  const courseY=py-7+row*5;
  const stagger=row%2?6:0;
  rect(left+1,courseY+4,86,1,H.roofSeam);
  for(let x=left+2+stagger;x<left+87;x+=14){
   rect(x,courseY+1,10,1,H.roofHighlight);
   rect(x,courseY+2,10,2,S.roof);
   rect(x+9,courseY+2,1,2,H.roofSeam);
   if((row+Math.floor((x-left)/14))%4===0){
    rect(x+3,courseY+3,4,1,S.roofWear);
   }
  }
 }
 rect(left,top,88,2,S.roofEdge);
 rect(left,top,2,41,S.roofEdge);
 rect(left+86,top,2,41,S.roofEdge);
 rect(left,py+30,88,2,S.trim);
 rect(px,py+32,80,3,S.roofLine);

 // Two capped roof pipes and a recessed, slatted roof vent.
 for(const x of [px+12,px+62]){
  rect(x-2,py-16,7,18,H.roofShadow);
  rect(x,py-15,4,16,S.metal);
  rect(x-1,py-15,6,2,H.metalHighlight);
  rect(x+1,py-12,1,11,S.unitDark);
 }
 rect(cx-8,py+11,16,12,H.roofShadow);
 rect(cx-7,py+12,14,10,S.metal);
 rect(cx-6,py+13,12,2,H.metalHighlight);
 for(let y=py+15;y<py+21;y+=2)rect(cx-5,y,10,1,H.roofSeam);
}

function drawDownpipe(x,py){
 rect(x-1,py+31,4,38,H.fittingShadow);
 rect(x,py+32,2,36,S.metal);
 rect(x+1,py+33,1,33,H.pipeHighlight);
 for(const y of [py+42,py+58])rect(x-1,y,4,1,S.unitDark);
 rect(x-1,py+67,4,2,S.metal);
}

function drawAirConditioner(px,py){
 rect(px+7,py+55,18,13,H.fittingShadow);
 rect(px+8,py+56,16,11,S.unit);
 rect(px+9,py+57,14,9,S.unitDark);
 rect(px+10,py+58,12,1,H.acGrille);
 for(let x=px+11;x<px+21;x+=2)rect(x,py+59,1,5,H.acGrille);
 rect(px+10,py+65,12,1,S.unit);
 // Exposed insulated pipe and a short elbow below the left window.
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

function drawHouseFittings(px,py,cx){
 // A small, centred address plate above the door.
 rect(cx-10,py+33,20,4,H.signEdge);
 rect(cx-9,py+34,18,2,H.signFace);
 rect(cx-5,py+34,2,1,S.brass);
 rect(cx+3,py+34,2,1,S.brass);

 // Porch lantern and intercom remain on opposite sides of the entrance.
 rect(cx-14,py+40,4,7,S.metal);
 rect(cx-13,py+42,2,3,S.brass);
 glowRect(cx-13,py+42,2,3,S.brass,9,0.45);
 rect(cx+11,py+46,3,5,S.metal);
 rect(cx+12,py+47,1,2,S.brass);

 for(const x of [px+3,px+75])drawDownpipe(x,py);
 drawAirConditioner(px,py);
 drawMailbox(px,py);
 drawMeterBox(px,py);

 // Two compact wheelie bins sit beside the house, clear of the centred path.
 drawBin(px+63,py+70,13);
 drawBin(px+72,py+73,10);
}

export function drawTerraceHouse(px,py,lit){
 const cx=px+40;
 drawRoof(px,py,cx);

 // Walls, horizontal siding and the brick foundation.
 rect(px+2,py+30,76,30,S.siding);
 for(let y=py+35;y<py+60;y+=4){
  rect(px+2,y,76,1,S.sidingLine);
  if((y-py)%8===3)rect(px+3,y+1,74,1,S.sidingHighlight);
 }
 rect(px+2,py+60,76,9,S.brick);
 for(let row=0;row<3;row++){
  rect(px+2,py+62+row*3,76,1,S.brickLine);
  for(let x=px+5+row%2*3;x<px+76;x+=7)rect(x,py+60+row*3,1,2,S.brickLine);
 }

 drawWindow(px+10,py+40,lit);
 drawWindow(px+53,py+40,lit);

 // Recessed six-panel door; the address plate and every stair share its centre.
 rect(cx-11,py+36,22,28,H.doorShadow);
 rect(cx-9,py+37,18,26,S.trim);
 rect(cx-7,py+39,14,24,S.door);
 rect(cx-5,py+42,10,7,H.doorShadow);
 rect(cx-4,py+43,8,5,S.doorPanel);
 rect(cx-5,py+52,10,8,H.doorShadow);
 rect(cx-4,py+53,8,6,S.doorPanel);
 rect(cx-4,py+42,1,7,H.doorHighlight);
 rect(cx-4,py+52,1,8,H.doorHighlight);
 rect(cx+3,py+50,2,2,S.brass);

 drawHouseFittings(px,py,cx);

 // Landing, mat, four steps and balanced hand rails.
 rect(cx-15,py+63,30,6,S.step);
 rect(cx-6,py+63,12,3,S.doorMat);
 for(let i=0;i<4;i++){
  const y=py+69+i*4;
  rect(cx-11,y,22,4,S.step);
  rect(cx-11,y+3,22,1,S.stepEdge);
 }
 for(const x of [cx-15,cx+11]){
  rect(x,py+69,4,10,S.step);
  rect(x,py+79,4,6,S.brick);
  rect(x+1,py+59,2,20,S.metal);
 }
}
