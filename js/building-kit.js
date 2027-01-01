// Shared, non-distorting Floodline terrace-house renderer.
// Fixed architectural details keep their pixel dimensions at every footprint.
import {ctx,T} from './config.js';
import {glowRect,rect,text} from './draw-primitives.js';
import {PALETTE,paletteColor} from './render-theme.js';
import {createTerraceHouseLayout} from './terrace-house-layout.js';

const S=PALETTE.exterior.streetscape;
const H=S.houseDetails;
const DEFAULT_MATERIALS=Object.freeze({streetscape:S,houseDetails:H});

function materialsFor(recipe){
 const palette=recipe?.palette??{};
 return {
  streetscape:palette.streetscape===S?S:{...S,...palette.streetscape},
  houseDetails:palette.houseDetails===H?H:{...H,...palette.houseDetails}
 };
}

function seededVariant(building,recipe){
 const variants=recipe.variants??['standard'];
 let hash=2166136261;
 const source=String(building.id??building.name??(building.x+':'+building.y));
 for(let index=0;index<source.length;index++){
  hash^=source.charCodeAt(index);
  hash=Math.imul(hash,16777619);
 }
 return variants[(hash>>>0)%variants.length];
}

function drawWindow(x,y,lit,assemblyWidth=25,materials=DEFAULT_MATERIALS){
 const {streetscape:S,houseDetails:H}=materials;
 const glassWidth=assemblyWidth-8;
 const innerWidth=glassWidth-2;
 const curtainWidth=Math.min(3,Math.max(1,Math.floor((glassWidth-1)/3)));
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
  rect(x,y,curtainWidth,13,S.curtainLit);
  rect(x+glassWidth-curtainWidth,y,curtainWidth,13,S.curtainLit);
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

function drawRoof(px,py,layout,materials=DEFAULT_MATERIALS,hideVent=false){
 const {streetscape:S,houseDetails:H}=materials;
 const {width,compact}=layout;
 const {geometry:roof,chimneyCenters,ventCenterX}=layout.parts.roof;
 const left=px-4,top=py+roof.top,roofWidth=width+8;
 if(!layout.kitMode&&!compact&&width===80){
  // Keep the established 5-wide terrace-house roof geometry unchanged.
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
  rect(left,py+(compact?14:30),roofWidth,2,S.trim);
  rect(px,py+(compact?16:32),width,3,S.roofLine);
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
 if(hideVent)return;
 const ventY=py+(compact?8:11);
 rect(px+ventCenterX-8,ventY,16,12,H.roofShadow);
 rect(px+ventCenterX-7,ventY+1,14,10,S.metal);
 rect(px+ventCenterX-6,ventY+2,12,2,H.metalHighlight);
 for(let y=ventY+4;y<ventY+10;y+=2)rect(px+ventCenterX-5,y,10,1,H.roofSeam);
}

function drawDownpipe(x,py,height=38,materials=DEFAULT_MATERIALS){
 const {streetscape:S,houseDetails:H}=materials;
 rect(x-1,py+31,4,height,H.fittingShadow);
 rect(x,py+32,2,height-2,S.metal);
 rect(x+1,py+33,1,height-5,H.pipeHighlight);
 for(const y of [py+42,py+58])if(y<py+31+height-2)rect(x-1,y,4,1,S.unitDark);
 rect(x-1,py+31+height-2,4,2,S.metal);
}

function drawAirConditioner(px,py,materials=DEFAULT_MATERIALS){
 const {streetscape:S,houseDetails:H}=materials;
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

function drawMeterBox(px,py,materials=DEFAULT_MATERIALS){
 const {streetscape:S,houseDetails:H}=materials;
 const x=px+64,y=py+61;
 rect(x-1,y-1,12,9,H.fittingShadow);
 rect(x,y,10,7,S.unit);
 rect(x+1,y+1,5,4,H.meterFace);
 rect(x+2,y+2,3,2,S.unitDark);
 rect(x+3,y+3,1,1,H.meterNeedle);
 rect(x+7,y+2,2,1,S.unitDark);
 rect(x+1,y+6,8,1,H.fittingShadow);
}

function drawMailbox(px,py,materials=DEFAULT_MATERIALS){
 const {streetscape:S,houseDetails:H}=materials;
 const x=px+53,y=py+59;
 rect(x-1,y-1,11,8,H.fittingShadow);
 rect(x,y,9,6,H.mailbox);
 rect(x+1,y+1,7,2,H.mailboxHighlight);
 rect(x+2,y+4,5,1,H.mailboxSlot);
 rect(x+8,y+2,1,3,S.metal);
}

function drawBin(x,y,height,materials=DEFAULT_MATERIALS){
 const {streetscape:S,houseDetails:H}=materials;
 rect(x-1,y,9,3,H.binShadow);
 rect(x,y+2,7,height-2,H.bin);
 rect(x,y+2,7,2,H.binLid);
 rect(x+1,y+5,1,height-7,H.binHighlight);
 rect(x+1,y+height-1,2,2,H.binShadow);
 rect(x+4,y+height-1,2,2,H.binShadow);
}

function drawApprovedFiveByFourFittings(px,py,cx,materials=DEFAULT_MATERIALS){
 const {streetscape:S,houseDetails:H}=materials;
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
 for(const x of [px+3,px+75])drawDownpipe(x,py,38,materials);
 drawAirConditioner(px,py,materials);
 drawMailbox(px,py,materials);
 drawMeterBox(px,py,materials);
 drawBin(px+63,py+70,13,materials);
 drawBin(px+72,py+73,10,materials);
}

function drawAdaptiveFittings(px,py,layout,cx,materials=DEFAULT_MATERIALS){
 const {streetscape:S,houseDetails:H}=materials;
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
 for(const center of downpipes)drawDownpipe(px+center,py,compact?24:38,materials);
}

function drawWall(px,py,layout,materials=DEFAULT_MATERIALS){
 const {streetscape:S}=materials;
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

function drawDoor(px,py,layout,cx,materials=DEFAULT_MATERIALS,sealed=false){
 const {streetscape:S,houseDetails:H}=materials;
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
 if(sealed){
  rect(panelLeft,py+door.leafY+7,panelWidth,2,H.doorShadow);
  rect(panelLeft,py+door.leafY+16,panelWidth,2,H.doorShadow);
 }else{
  rect(px+cx+Math.max(2,door.leafWidth/2-3),py+door.leafY+door.leafHeight-11,2,2,S.brass);
 }
}

function drawSteps(px,py,layout,cx,materials=DEFAULT_MATERIALS){
 const {streetscape:S}=materials;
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

function recipeFeatureBounds(feature,bounds){
 return {
  x:bounds.x+Math.round(feature.x*bounds.w),
  y:bounds.y+Math.round(feature.y*bounds.h),
  w:Math.max(2,Math.round(feature.w*bounds.w)),
  h:Math.max(2,Math.round(feature.h*bounds.h))
 };
}

function drawRecipeRoofDetails(features,px,py,width,materials){
 const {streetscape:S}=materials;
 const bounds={x:px+4,y:py-8,w:width-8,h:7};
 for(const feature of features||[]){
  const {x,y,w,h}=recipeFeatureBounds(feature,bounds);
  switch(feature.kind){
   case 'vent':
    rect(x-1,y-1,w+2,h+2,S.roofDetailShadow);
    rect(x,y,w,h,S.roofDetailMetal);
    rect(x+1,y+1,Math.max(1,w-2),1,S.roofDetailHighlight);
    for(let sx=x+2;sx<x+w-1;sx+=3)rect(sx,y+2,1,Math.max(1,h-3),S.roofDetailShadow);
    break;
   case 'duct':
    rect(x,y,w,h,S.roofDetailMetal);
    rect(x,y,w,1,S.roofDetailHighlight);
    rect(x+w-2,y+1,2,Math.max(1,h-1),S.roofDetailShadow);
    break;
   case 'antenna':
    rect(x,y,w,h,S.roofDetailShadow);
    rect(x+Math.floor(w/2),y,Math.max(1,Math.floor(w/2)),h,S.roofDetailHighlight);
    rect(x-3,y+Math.max(1,Math.floor(h/3)),w+6,1,S.roofDetailMetal);
    break;
   case 'skylight':
    rect(x-1,y-1,w+2,h+2,S.skylightShadow);
    rect(x,y,w,h,S.skylightGlass);
    rect(x+1,y+1,Math.max(1,w-2),1,S.skylightHighlight);
    rect(x+1,y+Math.floor(h/2),Math.max(1,w-2),1,S.skylightMullion);
    rect(x+Math.floor(w/2),y+1,1,Math.max(1,h-2),S.skylightMullion);
    break;
   case 'solar':
    rect(x-1,y-1,w+2,h+2,S.solarPanelShadow);
    rect(x,y,w,h,S.solarPanel);
    rect(x+1,y+1,Math.max(1,w-2),1,S.solarPanelHighlight);
    for(let sx=x+4;sx<x+w-2;sx+=6)rect(sx,y+1,1,Math.max(1,h-2),S.solarPanelCell);
    rect(x+1,y+h-2,Math.max(1,w-2),1,S.solarPanelCell);
    break;
   default: throw new RangeError('Unknown building-kit roof detail: '+String(feature.kind));
  }
 }
}

function drawRecipeWallDetails(features,px,py,layout,materials){
 const {streetscape:S}=materials,wall=layout.parts.wall;
 const bounds={x:px+wall.x,y:py+wall.top,w:wall.width,h:wall.height};
 for(const feature of features||[]){
  const {x,y,w,h}=recipeFeatureBounds(feature,bounds);
  switch(feature.kind){
   case 'pilaster':
    rect(x-1,y,w+2,h,S.facadeDetailShadow);
    rect(x,y,w,h,S.pilaster);
    rect(x+1,y,Math.max(1,w-2),h,S.pilasterHighlight);
    break;
   case 'pipe':
    rect(x-1,y,w+2,h,S.facadeDetailShadow);
    rect(x,y,w,h,S.facadeDetailMetal);
    rect(x+Math.floor(w/2),y,1,h,S.facadeDetailHighlight);
    break;
   case 'lamp':
    rect(x,y,w,h,S.wallLampHousing);
    rect(x+1,y+1,Math.max(1,w-2),Math.max(1,h-2),S.wallLampGlow);
    glowRect(x+Math.floor(w/2),y+h,2,2,S.wallLampGlow,7,0.28);
    break;
   default: throw new RangeError('Unknown building-kit wall detail: '+String(feature.kind));
  }
 }
}

function drawRecipeStationCanopy(canopy,px,py,width,S){
 const overhang=canopy.overhang??4,top=py+canopy.y,canopyWidth=width+overhang*2,height=canopy.height;
 const left=px-overhang;
 rect(left-1,top-1,canopyWidth+2,height+2,S.canopyShadow);
 rect(left,top,canopyWidth,height,S.canopyMetal);
 rect(left+1,top+1,canopyWidth-2,1,S.canopyHighlight);
 rect(left+1,top+height-2,canopyWidth-2,1,S.canopyStripe);
 for(let stripe=left+6;stripe<left+canopyWidth-5;stripe+=14)rect(stripe,top+2,3,1,S.canopyGlassHighlight);
 const supportTop=top+height,supportBottom=py+canopy.supportBottom,supportHeight=supportBottom-supportTop;
 for(const x of [px+canopy.supportInset,px+width-canopy.supportInset-3]){
  rect(x-1,supportTop-1,5,2,S.canopyShadow);
  rect(x,supportTop,3,supportHeight,S.canopyMetal);
  rect(x+1,supportTop,1,supportHeight,S.canopyHighlight);
  rect(x-1,supportBottom,5,2,S.canopyShadow);
 }
}

function drawRecipeStationClock(clock,px,py,S){
 const x=px+clock.x,y=py+clock.y,w=clock.width,h=clock.height;
 const cx=x+Math.floor(w/2),cy=y+Math.floor(h/2);
 rect(x-1,y-1,w+2,h+2,S.clockShadow);
 rect(x,y,w,h,S.clockMetal);
 rect(x+1,y+1,w-2,h-2,S.clockGlass);
 rect(cx,y+1,1,1,S.clockGlassHighlight);
 rect(x+w-2,cy,1,1,S.clockGlassHighlight);
 rect(cx,y+h-2,1,1,S.clockGlassHighlight);
 rect(x+1,cy,1,1,S.clockGlassHighlight);
 rect(cx,cy-2,1,3,S.clockGlow);
 rect(cx,cy,3,1,S.clockGlow);
}

function drawRecipeDepartureBoard(board,px,py,S){
 const x=px+board.x,y=py+board.y,w=board.width,h=board.height;
 rect(x-1,y-1,w+2,h+2,S.boardShadow);
 rect(x,y,w,h,S.boardMetal);
 rect(x+1,y+1,w-2,h-2,S.boardGlass);
 const rows=h<=7?[2,4,6]:[3,5,7];
 rect(x+2,y+rows[0],w-4,1,S.boardGlassHighlight);
 rect(x+2,y+rows[1],w-4,1,S.boardGlow);
 rect(x+2,y+rows[2],w-4,1,S.boardGlassHighlight);
}

function drawRecipeWallLamp(lamp,px,py,S){
 const x=px+lamp.x,y=py+lamp.y,w=lamp.width,h=lamp.height;
 rect(x,y,w,h,S.wallLampHousing);
 rect(x+1,y+1,Math.max(1,w-2),Math.max(1,h-2),S.wallLampGlow);
 glowRect(x+Math.floor(w/2),y+h,2,2,S.wallLampGlow,7,0.28);
}

function drawRecipeLightbox(lightbox,px,py,width,building,S){
 if(!lightbox||building?.showLabel===false||!building?.exteriorLabel)return;
 const signWidth=lightbox.width,x=px+lightbox.x;
 const y=py+lightbox.y,height=lightbox.height;
 rect(x-1,y,signWidth+2,height+1,S.lightboxEdge);
 rect(x,y+1,signWidth,height-1,S.lightboxFill);
 rect(x+2,y,signWidth-4,1,S.lightboxGlow);
 glowRect(x+2,y,signWidth-4,1,S.lightboxGlow,5,0.22);
 // Small medical cross keeps the sign identifiable without a separate shell renderer.
 rect(x+3,y+3,5,1,S.medicalCross);
 rect(x+5,y+1,1,5,S.medicalCross);
 text(building.exteriorLabel,px+width/2+3,y+height-1,S.lightboxText,5,'center');
}

function drawRecipePlaque(plaque,px,py,width,building,S){
 if(!plaque||building.showLabel===false||!building.exteriorLabel)return;
 const plaqueWidth=plaque.width,x=px+plaque.x,y=py+plaque.y,height=plaque.height;
 rect(x-1,y,plaqueWidth+2,height+1,S.plaqueEdge);
 rect(x,y+1,plaqueWidth,height-1,S.plaqueFill);
 text(building.exteriorLabel,px+width/2,y+height-1,S.plaqueText,5,'center');
}

function drawRecipeDisplayWindow(display,px,py,S){
 const x=px+display.x,y=py+display.y,w=display.width,h=display.height;
 rect(x-2,y-2,w+4,h+4,S.displayFrame);
 rect(x,y,w,h,S.displayGlass);
 rect(x+Math.floor(w/2),y,1,h,S.displayMullion);
 rect(x,y+Math.floor(h/2),w,1,S.displayCrossbar);
 rect(x-2,y+h+1,w+4,2,S.displaySill);
}

function drawRecipeAwning(awning,px,py,S){
 const x=px+awning.x,y=py+awning.y,w=awning.width,h=awning.height;
 rect(x-1,y-1,w+2,h+2,S.awningShadow);
 rect(x,y,w,h,S.awning);
 for(let offset=0;offset<w;offset+=awning.stripeWidth*2){
  rect(x+offset,y,Math.min(awning.stripeWidth,w-offset),h,S.awningStripe);
 }
 rect(x,y+h-1,w,1,S.awningEdge);
}

function drawRecipeAirConditioner(unit,px,py,S){
 const x=px+unit.x,y=py+unit.y,w=unit.width,h=unit.height,bodyHeight=h-4;
 rect(x-1,y-1,w+2,h+1,S.acShadow);
 rect(x,y,w,bodyHeight,S.acFrame);
 rect(x+1,y+1,w-2,bodyHeight-2,S.acFace);
 for(let vent=0;vent<unit.vents;vent++){
  const ventX=x+3+vent*unit.ventSpacing;
  rect(ventX,y+2,1,bodyHeight-4,S.acVent);
 }
 rect(x+2,y+bodyHeight-2,w-4,1,S.acSill);
 rect(x+w-4,y+bodyHeight,2,4,S.metal);
}

function drawRecipeNeonSign(sign,px,py,S){
 const tone=paletteColor(sign.color,S.metal),x=px+sign.x,y=py+sign.y;
 if(sign.orientation==='horizontal'){
  const width=sign.width||sign.letters.length*6+8,height=sign.height||10;
  glowRect(x+1,y+1,width-2,height-2,tone,9,0.32);
  rect(x,y,width,height,S.neonSignFrame);
  rect(x,y,width,1,tone);rect(x,y+height-1,width,1,tone);
  rect(x,y,1,height,tone);rect(x+width-1,y,1,height,tone);
  text(sign.letters,x+width/2,y+height-2,tone,6,'center');
  return;
 }
 const width=sign.width||9,height=sign.letters.length*6+3;
 glowRect(x+1,y+1,width-2,height-2,tone,9,0.32);
 rect(x,y,width,height,S.neonSignFrame);
 rect(x,y,width,1,tone);rect(x,y+height-1,width,1,tone);
 rect(x,y,1,height,tone);rect(x+width-1,y,1,height,tone);
 [...sign.letters].forEach((letter,index)=>text(letter,x+width/2,y+7+index*6,tone,6,'center'));
}

function overlapsBox(a,b){
 return a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
}

function fittingInsets(name){
 switch(name){
  case 'stationClock':
  case 'departureBoard':
  case 'awning':return {left:1,top:1,right:1,bottom:1};
  case 'plaque':
  case 'lightbox':return {left:1,top:0,right:1,bottom:1};
  case 'wallLamp':return {left:0,top:0,right:0,bottom:2};
  case 'displayWindow':return {left:2,top:2,right:2,bottom:3};
  case 'airConditioner':return {left:1,top:1,right:1,bottom:0};
  case 'neonSign':return {left:0,top:0,right:0,bottom:0};
  default:return null;
 }
}

function recipeRoofObstacles(recipe,layout){
 const obstacles=[],featureBounds={x:4,y:-8,w:layout.width-8,h:7};
 for(const feature of recipe?.roofDetails||[]){
  const {x,y,w,h}=recipeFeatureBounds(feature,featureBounds);
  let box={left:x,top:y,right:x+w,bottom:y+h};
  if(['vent','skylight','solar'].includes(feature.kind)){
   box={left:x-1,top:y-1,right:x+w+1,bottom:y+h+1};
  }else if(feature.kind==='antenna'){
   box={left:x-3,top:y,right:x+w+3,bottom:y+h};
  }
  obstacles.push({name:'roof-'+feature.kind,box});
 }
 if(recipe?.hideVent!==true){
  const y=layout.compact?8:11,center=layout.parts.roof.ventCenterX;
  obstacles.push({name:'roof-vent',box:{left:center-8,top:y,right:center+8,bottom:y+12}});
 }
 const canopy=recipe?.frontage?.platformCanopy;
 if(canopy){
  const overhang=canopy.overhang??4,left=-overhang,top=layout.parts.roof.geometry.bottom-canopy.height-7;
  const canopyWidth=layout.width+overhang*2;
  obstacles.push({name:'platform-canopy',box:{
   left:left-1,top:top-1,right:left+canopyWidth+1,bottom:top+canopy.height+1
  }});
 }
 return obstacles;
}

function recipeWallObstacles(recipe,layout){
 const wall=layout.parts.wall,obstacles=[],bounds={x:wall.x,y:wall.top,w:wall.width,h:wall.height};
 for(const feature of recipe?.wallDetails||[]){
  const {x,y,w,h}=recipeFeatureBounds(feature,bounds);
  obstacles.push({name:'wall-'+feature.kind,box:{left:x-1,top:y,right:x+w+1,bottom:y+h}});
 }
 return obstacles;
}

/**
 * Resolve fittings from named geometry slots. Recipes describe the slot and
 * fitting size; placement is derived from roof, wall, door and window geometry.
 */
export function resolveBuildingKitFrontage(frontage,layout,recipe={}){
 const placements={},items=[],issues=[],omitted=[];
 if(!frontage)return {frontage:placements,items,issues,omitted,obstacles:[],fixedParts:[]};
 const roof=layout.parts.roof.geometry,wall=layout.parts.wall,door=layout.parts.door;
 const roofObstacles=recipeRoofObstacles(recipe,layout),wallObstacles=recipeWallObstacles(recipe,layout);
 const occupied=[];
 const windows=layout.parts.windows.assemblies.map(window=>({
  left:window.left,top:layout.parts.windows.y-layout.parts.windows.topInset,
  right:window.left+window.width,bottom:layout.parts.windows.y+layout.parts.windows.bottomExtent
 }));
 const doorBox={left:door.frame.start,top:door.frameY,right:door.frame.end,bottom:door.frameY+door.frameHeight};
 const leftWindows=windows.filter(box=>box.right<=doorBox.left);
 const rightWindows=windows.filter(box=>box.left>=doorBox.right);
 const sideSlots={
  besideDoorLeft:{left:leftWindows.length?Math.max(...leftWindows.map(box=>box.right)):wall.x,
   right:doorBox.left,top:wall.top,bottom:wall.brickTop},
  besideDoorRight:{left:doorBox.right,right:rightWindows.length?Math.min(...rightWindows.map(box=>box.left)):wall.x+wall.width,
   top:wall.top,bottom:wall.bottom}
 };
 const sideCursors={besideDoorLeft:wall.top,besideDoorRight:wall.top};
 const lowTop=Math.max(doorBox.bottom,...windows.map(box=>box.bottom),wall.top);
 const lowCursor=lowTop;
 for(const [name,part] of Object.entries(frontage).filter(([name])=>name!=='platformCanopy')){
  const slot=part.slot,insets=fittingInsets(name),height=part.height,required=part.required!==false&&layout.width>=(part.requiredAtWidth??0);
  let x=null,y=null,bounds=null,slotBox=null;
  if(!insets||!Number.isSafeInteger(part.width)||part.width<1||!Number.isSafeInteger(height)||height<1){
   issues.push({part:name,issue:'missing valid size or fitting bounds'});continue;
  }
  const lp=insets.left,rp=insets.right,tp=insets.top,bp=insets.bottom;
  let width=slot==='roofSign'?Math.min(part.width,layout.width-lp-rp):part.width;
  if(!Number.isSafeInteger(width)||width<1){
   issues.push({part:name,slot,issue:'no horizontal room for fitting',size:{width:part.width,height}});continue;
  }
  const outerWidth=width+lp+rp,outerHeight=height+tp+bp;
  if(slot==='roofSign'){
   slotBox={left:0,top:roof.top,right:layout.width,bottom:roof.bottom};
   const candidateX=Math.round((layout.width-width)/2);
   for(let candidateY=roof.bottom-height-bp-2;candidateY>=roof.top+tp;candidateY--){
    const box={left:candidateX-lp,top:candidateY-tp,right:candidateX+width+rp,bottom:candidateY+height+bp};
    if(box.left<0||box.right>layout.width||box.top<roof.top||box.bottom>roof.bottom)continue;
    if(roofObstacles.some(obstacle=>overlapsBox(box,obstacle.box))||occupied.some(other=>overlapsBox(box,other.bounds)))continue;
    x=candidateX;y=candidateY;bounds=box;break;
   }
  }else if(slot==='doorAwning'){
   const leftBoundary=leftWindows.length?Math.max(...leftWindows.map(box=>box.right)):wall.x;
   const rightBoundary=rightWindows.length?Math.min(...rightWindows.map(box=>box.left)):wall.x+wall.width;
   const symmetricClearance=Math.floor(2*Math.min(layout.doorCenterX-leftBoundary-lp, rightBoundary-layout.doorCenterX-rp));
   width=Math.min(width,symmetricClearance);
   slotBox={left:leftBoundary,top:wall.top,right:rightBoundary,bottom:wall.brickTop};
   x=Math.round(layout.doorCenterX-width/2);y=wall.top+tp;
   bounds={left:x-lp,top:y-tp,right:x+width+rp,bottom:y+height+bp};
   if(bounds.left<0||bounds.right>layout.width||bounds.top<wall.top||bounds.bottom>wall.brickTop)bounds=null;
  }else if(slot==='besideDoorLeft'||slot==='besideDoorRight'){
   slotBox=sideSlots[slot];
   x=slotBox.left+lp+Math.floor((slotBox.right-slotBox.left-outerWidth)/2);
   y=sideCursors[slot]+tp;
   bounds={left:x-lp,top:y-tp,right:x+width+rp,bottom:y+height+bp};
   if(outerWidth>slotBox.right-slotBox.left||bounds.bottom>slotBox.bottom||bounds.top<slotBox.top)bounds=null;
   else sideCursors[slot]=bounds.bottom;
  }else if(slot==='wallLow'){
   slotBox={left:wall.x,top:lowTop,right:wall.x+wall.width,bottom:wall.bottom};
   x=wall.x+Math.floor((wall.width-outerWidth)/2)+lp;y=lowCursor+tp;
   bounds={left:x-lp,top:y-tp,right:x+width+rp,bottom:y+height+bp};
   if(outerWidth>wall.width||bounds.bottom>wall.bottom)bounds=null;
  }else{
   issues.push({part:name,issue:'unknown fitting slot: '+String(slot)});continue;
  }
  if(bounds){
   const structural=slot==='doorAwning'?[]:[
    ...windows.map((box,index)=>({name:'window-'+index,box})),{name:'door',box:doorBox},...wallObstacles
   ];
   if(structural.some(obstacle=>overlapsBox(bounds,obstacle.box)))bounds=null;
  }
  if(!bounds){
   placements[name]=null;omitted.push(name);
   if(required)issues.push({part:name,slot,issue:'required fitting does not fit its slot',size:{width,height},slotBox});
   continue;
  }
  const resolved={...part,x,y,bounds,slot,layeredWith:slot==='doorAwning'?['door']:[]};
  placements[name]=resolved;items.push({name,...resolved});occupied.push(items[items.length-1]);
 }
 const fixedParts=[];
 const canopy=frontage.platformCanopy;
 if(canopy){
  const overhang=canopy.overhang??4,left=-overhang,top=layout.parts.roof.geometry.bottom-canopy.height-7,canopyWidth=layout.width+overhang*2;
  const resolvedCanopy={...canopy,slot:'platformCanopy',y:top,supportBottom:layout.height-4};
  fixedParts.push({name:'platformCanopy',...resolvedCanopy,
   bounds:{left:left-1,top:top-1,right:left+canopyWidth+1,bottom:top+canopy.height+1},
   supports:[
    {left:canopy.supportInset-1,top:top+canopy.height-1,right:canopy.supportInset+4,bottom:resolvedCanopy.supportBottom+2},
    {left:layout.width-canopy.supportInset-4,top:top+canopy.height-1,right:layout.width-canopy.supportInset+1,bottom:resolvedCanopy.supportBottom+2}
   ]});
 }
 return {frontage:placements,items,issues,omitted,obstacles:[...roofObstacles,...wallObstacles],fixedParts};
}

/**
 * Return every fitting's painted pixel bounds for layout validation. This
 * includes the long-standing terrace-house fittings that are not recipe
 * frontage components, so fit checks cover signs, lamps, pipes and units too.
 */
export function resolveBuildingKitFittings(layout,recipe={},building={}){
 const frontage=resolveBuildingKitFrontage(recipe.frontage,layout,recipe);
 const items=[...frontage.items.map(item=>({...item})),
  ...frontage.fixedParts.map(part=>({...part,slot:part.slot, bounds:part.bounds}))];
 const issues=[...frontage.issues],fittings=layout.parts.fittings;
 const add=(name,left,top,right,bottom,slot='utility',layeredWith=[])=>{
  const bounds={left,top,right,bottom};
  if(![left,top,right,bottom].every(Number.isFinite)||right<=left||bottom<=top){
   issues.push({part:name,issue:'invalid fitting bounds',bounds});return;
  }
  items.push({name,slot,bounds,layeredWith});
 };
 const downpipeHeight=layout.compact?24:38;
 const addDownpipes=()=>fittings.downpipes.forEach((center,index)=>
  add('downpipe-'+index,center-1,31,center+3,31+downpipeHeight));
 if(recipe.fittings==='frontage')return {items,issues,omitted:frontage.omitted};
 if(recipe.fittings==='utility-only'||recipe.fittings==='service-panel'){
  addDownpipes();
  if(recipe.fittings==='service-panel'){
   const panel=servicePanelGeometry(layout);
   add('service-panel',panel.x-1,panel.y,panel.x+11,panel.y+6,'wallLow');
  }
  return {items,issues,omitted:frontage.omitted};
 }
 if(layout.approvedFiveByFour){
  const center=layout.doorCenterX;
  add('house-sign',center-10,33,center+10,37,'wall-sign',['door','window-0','window-1']);
  add('porch-lamp',center-14,40,center-10,47,'utility',['door','window-0']);
  add('door-side-lamp',center+11,46,center+14,51,'utility',['window-1']);
  addDownpipes();
  add('air-conditioner',7,54,27,68,'utility',['window-0']);
  add('mailbox',52,58,63,66);
  add('meter-box',63,60,75,69,'utility',['downpipe-1']);
  add('bin-0',62,70,71,84);
  add('bin-1',71,73,80,85);
 }else{
  const {plaque,porchLampX}=fittings,center=layout.doorCenterX;
  if(plaque.width>0)add('house-plaque',center-plaque.width/2,plaque.y,
   center+plaque.width/2,plaque.y+4,'wall-sign',['door']);
  if(porchLampX!==null){
   const y=layout.compact?27:40;
   add('porch-lamp',porchLampX,y,porchLampX+3,y+6);
  }
  addDownpipes();
 }
 return {items,issues,omitted:frontage.omitted};
}

function drawRecipeFrontage(px,py,frontage,materials,layout,building,recipe){
 const {streetscape:S}=materials;
 const resolved=resolveBuildingKitFrontage(frontage,layout,recipe);
 if(resolved.issues.length)throw new RangeError('Building frontage does not fit: '+JSON.stringify(resolved.issues));
 const parts=resolved.frontage;
 const canopy=resolved.fixedParts.find(part=>part.name==='platformCanopy');
 if(canopy)drawRecipeStationCanopy(canopy,px,py,layout.width,S);
 if(parts.stationClock)drawRecipeStationClock(parts.stationClock,px,py,S);
 if(parts.departureBoard)drawRecipeDepartureBoard(parts.departureBoard,px,py,S);
 if(parts.plaque)drawRecipePlaque(parts.plaque,px,py,layout.width,building,S);
 if(parts.lightbox)drawRecipeLightbox(parts.lightbox,px,py,layout.width,building,S);
 if(parts.wallLamp)drawRecipeWallLamp(parts.wallLamp,px,py,S);
 if(parts.awning)drawRecipeAwning(parts.awning,px,py,S);
 if(parts.displayWindow)drawRecipeDisplayWindow(parts.displayWindow,px,py,S);
 if(parts.airConditioner)drawRecipeAirConditioner(parts.airConditioner,px,py,S);
 if(parts.neonSign)drawRecipeNeonSign(parts.neonSign,px,py,S);
}

function drawWindowsPart(px,py,lit,layout,recipe){
 const materials=materialsFor(recipe),{assemblies,y}=layout.parts.windows;
 for(const window of assemblies)drawWindow(px+window.originX,py+y,lit,window.width,materials);
}
function drawRoofPart(px,py,lit,layout,recipe){
 const materials=materialsFor(recipe);
 drawRoof(px,py,layout,materials,recipe?.hideVent===true);
 drawRecipeRoofDetails(recipe?.roofDetails,px,py,layout.width,materials);
}
function drawWallPart(px,py,lit,layout,recipe){
 const materials=materialsFor(recipe);
 drawWall(px,py,layout,materials);
 drawRecipeWallDetails(recipe?.wallDetails,px,py,layout,materials);
}
function drawDoorPart(px,py,lit,layout,recipe){
 drawDoor(px,py,layout,layout.doorCenterX,materialsFor(recipe),recipe?.sealed===true);
}
function servicePanelGeometry(layout){
 const wall=layout.parts.wall,door=layout.parts.door.frame,panelWidth=10;
 const preferred=door.end+2;
 const x=preferred+panelWidth<=layout.width-wall.x?preferred:door.start-panelWidth-2;
 return {x,y:wall.bottom-6,width:panelWidth,height:6};
}

function drawFittingsPart(px,py,lit,layout,recipe,building){
 const materials=materialsFor(recipe);
 if(recipe?.frontage)drawRecipeFrontage(px,py,recipe.frontage,materials,layout,building,recipe);
 if(recipe?.fittings==='frontage')return;
 if(recipe?.fittings==='utility-only'||recipe?.fittings==='service-panel'){
  const {downpipes,compact}=layout.parts.fittings;
  const {streetscape:S,houseDetails:H}=materials;
  for(const center of downpipes)drawDownpipe(px+center,py,compact?24:38,materials);
  if(recipe.fittings==='service-panel'){
   const panel=servicePanelGeometry(layout),boxX=px+panel.x,boxY=py+panel.y;
   rect(boxX-1,boxY,12,6,H.fittingShadow);
   rect(boxX,boxY+1,10,4,S.unit);
   rect(boxX+1,boxY+2,6,2,S.unitDark);
   rect(boxX+2,boxY+3,3,1,S.metal);
   rect(boxX+8,boxY+2,1,3,S.brass);
  }
  return;
 }
 if(layout.approvedFiveByFour)drawApprovedFiveByFourFittings(px,py,layout.doorCenterX,materials);
 else drawAdaptiveFittings(px,py,layout,layout.doorCenterX,materials);
}
function drawStepsPart(px,py,lit,layout,recipe){drawSteps(px,py,layout,layout.doorCenterX,materialsFor(recipe));}
// Independent pixel-space parts; recipes choose their order and palette.
export const BUILDING_KIT_PARTS=Object.freeze({
 roof:drawRoofPart,
 wall:drawWallPart,
 windows:drawWindowsPart,
 door:drawDoorPart,
 fittings:drawFittingsPart,
 steps:drawStepsPart
});
const STANDARD_PARTS=Object.freeze(['roof','wall','windows','door','fittings','steps']);
function closedRecipe(id,paletteKey){
 return Object.freeze({
  id,
  palette:Object.freeze({streetscape:PALETTE.exterior.buildingKits[paletteKey]}),
  parts:STANDARD_PARTS,
  fittings:'utility-only',
  sealed:true,
  variants:Object.freeze(['vent-east','vent-west'])
 });
}

export const BUILDING_RECIPES=Object.freeze({
 terraceHouse:Object.freeze({
  id:'terrace-house',
  palette:DEFAULT_MATERIALS,
  parts:STANDARD_PARTS
 }),
 civicOffice:Object.freeze({
  id:'civic-office',
  palette:Object.freeze({streetscape:PALETTE.exterior.buildingKits.station}),
  parts:STANDARD_PARTS,
  fittings:'utility-only',
  sealed:true,
  roofDetails:Object.freeze([
   Object.freeze({kind:'vent',x:0.12,y:0.08,w:0.2,h:0.78}),
   Object.freeze({kind:'duct',x:0.42,y:0.22,w:0.31,h:0.52}),
   Object.freeze({kind:'antenna',x:0.84,y:0.02,w:0.05,h:0.94})
  ]),
  wallDetails:Object.freeze([
   Object.freeze({kind:'pilaster',x:0.02,y:0.08,w:0.045,h:0.84}),
   Object.freeze({kind:'pipe',x:0.96,y:0.12,w:0.035,h:0.76})
  ])
 }),
 residentialBlock:Object.freeze({
  id:'residential-block',
  palette:Object.freeze({streetscape:PALETTE.exterior.buildingKits.residential}),
  parts:STANDARD_PARTS,
  fittings:'utility-only',
  sealed:true,
  variants:Object.freeze(['vent-east','vent-west'])
 }),
 closedResidential:closedRecipe('closed-residential','residential'),
 closedWorkshop:Object.freeze({...closedRecipe('closed-workshop','workshop'),fittings:'service-panel'}),
 closedSubstation:Object.freeze({...closedRecipe('closed-substation','substation'),fittings:'service-panel'}),
 closedMarket:closedRecipe('closed-market','market'),
 closedStorage:closedRecipe('closed-storage','storage'),
 shopfront:Object.freeze({
  id:'kiosk-shopfront',
  palette:Object.freeze({streetscape:PALETTE.exterior.buildingKits.shopfront}),
  parts:STANDARD_PARTS,
  fittings:'frontage',
  sealed:true,
  hideVent:true,
  variants:Object.freeze(['standard','vent-west']),
  frontage:Object.freeze({
   awning:Object.freeze({slot:'doorAwning',width:14,height:4,stripeWidth:4}),
   neonSign:Object.freeze({slot:'roofSign',orientation:'horizontal',width:36,height:10,letters:'POWER',color:'neonCyan'})
  })
 }),
 motel:Object.freeze({
  id:'market-hall-motel',
  palette:Object.freeze({streetscape:PALETTE.exterior.buildingKits.motel}),
  parts:STANDARD_PARTS,
  fittings:'frontage',
  sealed:true,
  hideVent:true,
  variants:Object.freeze(['standard','vent-east']),
  frontage:Object.freeze({
   neonSign:Object.freeze({slot:'roofSign',orientation:'horizontal',width:44,height:10,letters:'MOTEL',color:'neonMagenta'}),
   awning:Object.freeze({slot:'doorAwning',width:22,height:4,stripeWidth:4}),
   airConditioner:Object.freeze({slot:'wallLow',width:16,height:14,vents:4,ventSpacing:3,required:false})
  })
 }),
 clinic:Object.freeze({
  id:'medical-clinic',
  palette:Object.freeze({streetscape:PALETTE.exterior.buildingKits.clinic}),
  parts:STANDARD_PARTS,
  fittings:'frontage',
  hideVent:true,
  layout:Object.freeze({windowAssemblyWidth:13,windowGap:1,maxWindowsPerSegment:2}),
  roofDetails:Object.freeze([
   Object.freeze({kind:'skylight',x:0.13,y:0.12,w:0.28,h:0.72}),
   Object.freeze({kind:'vent',x:0.64,y:0.08,w:0.18,h:0.78})
  ]),
  wallDetails:Object.freeze([]),
  frontage:Object.freeze({
   lightbox:Object.freeze({slot:'roofSign',width:50,height:7}),
   awning:Object.freeze({slot:'doorAwning',width:20,height:3,stripeWidth:4}),
   wallLamp:Object.freeze({slot:'besideDoorLeft',width:6,height:6,requiredAtWidth:96})
  })
 }),
 archive:Object.freeze({
  id:'records-annex',
  palette:Object.freeze({streetscape:PALETTE.exterior.buildingKits.archive}),
  parts:STANDARD_PARTS,
  fittings:'frontage',
  layout:Object.freeze({windowAssemblyWidth:13,windowGap:1,maxWindowsPerSegment:1}),
  roofDetails:Object.freeze([
   Object.freeze({kind:'solar',x:0.12,y:0.1,w:0.43,h:0.8}),
   Object.freeze({kind:'duct',x:0.68,y:0.24,w:0.2,h:0.5})
  ]),
  wallDetails:Object.freeze([
   Object.freeze({kind:'pilaster',x:0.02,y:0.08,w:0.045,h:0.84}),
   Object.freeze({kind:'pilaster',x:0.955,y:0.08,w:0.04,h:0.84})
  ]),
  frontage:Object.freeze({
   plaque:Object.freeze({slot:'roofSign',width:54,height:7,requiredAtWidth:96}),
   wallLamp:Object.freeze({slot:'besideDoorLeft',width:6,height:6,requiredAtWidth:80})
  })
 }),
 station:Object.freeze({
  id:'rail-station',
  palette:Object.freeze({streetscape:PALETTE.exterior.buildingKits.station}),
  parts:STANDARD_PARTS,
  fittings:'frontage',
  hideVent:true,
  layout:Object.freeze({maxWindowsPerSegment:1}),
  roofDetails:Object.freeze([
   Object.freeze({kind:'vent',x:0.12,y:0.08,w:0.2,h:0.78}),
   Object.freeze({kind:'duct',x:0.42,y:0.22,w:0.31,h:0.52}),
   Object.freeze({kind:'antenna',x:0.84,y:0.02,w:0.05,h:0.94})
  ]),
  wallDetails:Object.freeze([]),
  frontage:Object.freeze({
   platformCanopy:Object.freeze({slot:'platformCanopy',overhang:4,height:4,supportInset:2}),
   stationClock:Object.freeze({slot:'besideDoorLeft',width:10,height:8,requiredAtWidth:96}),
   departureBoard:Object.freeze({slot:'besideDoorLeft',width:12,height:7,requiredAtWidth:96}),
   plaque:Object.freeze({slot:'roofSign',width:54,height:7})
  })
 })
});

export function drawBuildingKit(px,py,building,recipe){
 if(!Number.isFinite(px)||!Number.isFinite(py)){
  throw new RangeError('Building-kit position must use finite logical-pixel coordinates.');
 }
 if(!recipe||!Array.isArray(recipe.parts))throw new TypeError('Building-kit recipe must define ordered parts.');
 const doorColumn=building.door.threshold.x-building.x;
 const variant=seededVariant(building,recipe);
 const layout=createTerraceHouseLayout(building.w*T,building.h*T,doorColumn,variant,{...(recipe.layout||{}),mode:'building-kit'});
 const lit=building.access!=='sealed';
 ctx.save();
 try{
  for(const partName of recipe.parts){
   const drawPart=BUILDING_KIT_PARTS[partName];
   if(typeof drawPart!=='function')throw new Error('Unknown building-kit part: '+partName);
   drawPart(px,py,lit,layout,recipe,building);
  }
 }finally{
  ctx.restore();
 }
 return layout;
}
