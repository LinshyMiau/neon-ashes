// The two-storey-free terrace house from docs/reference.png: lit windows mean enterable,
// drawn curtains mean closed. Everything is centred on px+40 so door, steps and path align.
import {glowRect,rect} from './draw-primitives.js';
import {PALETTE} from './render-theme.js';

const S=PALETTE.exterior.streetscape;

function drawWindow(x,y,lit){
 rect(x-2,y-2,21,18,S.trim);
 rect(x,y,17,13,lit?S.glassLit:S.glassDark);
 if(lit)glowRect(x+1,y+1,15,11,S.glassLit,8,0.3);
 const cloth=lit?S.curtainLit:S.curtainDark,width=lit?3:7;
 rect(x,y,width,13,cloth);rect(x+17-width,y,width,13,cloth);
 rect(x+8,y,1,13,S.frame);rect(x,y+6,17,1,S.frame);
 rect(x-3,y+15,23,2,S.sidingLine);
}

export function drawTerraceHouse(px,py,lit){
 const cx=px+40;
 // Walls, siding boards and brick foundation.
 rect(px+2,py+30,76,30,S.siding);
 for(let y=py+35;y<py+60;y+=4)rect(px+2,y,76,1,S.sidingLine);
 rect(px+2,py+60,76,9,S.brick);
 for(let row=0;row<3;row++){
  rect(px+2,py+62+row*3,76,1,S.brickLine);
  for(let x=px+5+row%2*3;x<px+76;x+=7)rect(x,py+60+row*3,1,2,S.brickLine);
 }
 // Broad shingled roof, chimney pipes, vent and eave trim.
 for(const x of [px+12,px+62]){rect(x,py-15,4,8,S.metal);rect(x-1,py-15,6,2,S.trim)}
 rect(px-4,py-10,88,41,S.roof);
 for(let row=0;row<8;row++){
  const y=py-6+row*5;
  rect(px-4,y,88,1,S.roofLine);
  for(let x=px+row%2*5;x<px+82;x+=11)rect(x,y-3,1,3,S.roofLine);
 }
 rect(px-4,py-10,88,2,S.roofEdge);rect(px-4,py-10,2,41,S.roofEdge);rect(px+82,py-10,2,41,S.roofEdge);
 rect(px-4,py+30,88,2,S.trim);rect(px,py+32,80,3,S.roofLine);
 rect(cx-7,py+12,14,10,S.metal);
 for(let y=py+14;y<py+21;y+=2)rect(cx-5,y,10,1,S.roofLine);

 drawWindow(px+10,py+40,lit);drawWindow(px+53,py+40,lit);
 // Door sits wholly below the eave.
 rect(cx-9,py+37,18,26,S.trim);rect(cx-7,py+39,14,24,S.door);
 rect(cx-5,py+42,10,8,S.doorPanel);rect(cx-5,py+52,10,8,S.doorPanel);
 rect(cx+3,py+50,2,2,S.brass);
 // Porch lantern, intercom, downpipes, AC unit and basement vent.
 rect(cx-13,py+40,3,6,S.metal);rect(cx-12,py+42,1,3,S.brass);glowRect(cx-12,py+42,1,3,S.brass,9,0.45);
 rect(cx+11,py+47,3,5,S.metal);
 for(const x of [px+3,px+75]){rect(x,py+32,2,37,S.metal);rect(x,py+68,4,2,S.metal)}
 rect(px+8,py+56,15,11,S.unit);rect(px+10,py+58,7,7,S.unitDark);rect(px+13,py+61,1,1,S.unit);
 rect(px+19,py+59,3,1,S.unitDark);rect(px+19,py+62,3,1,S.unitDark);
 rect(px+58,py+63,11,4,S.unitDark);
 // Landing, mat, four steps with brick cheeks and hand rails.
 rect(cx-15,py+63,30,6,S.step);rect(cx-6,py+63,12,3,S.doorMat);
 for(let i=0;i<4;i++){const y=py+69+i*4;rect(cx-11,y,22,4,S.step);rect(cx-11,y+3,22,1,S.stepEdge)}
 for(const x of [cx-15,cx+11]){
  rect(x,py+69,4,10,S.step);rect(x,py+79,4,6,S.brick);
  rect(x+1,py+59,2,20,S.metal);
 }
}
