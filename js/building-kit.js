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

function drawWindow(x,y,lit,assemblyWidth=25,materials=DEFAULT_MATERIALS,windowHeight=22){
 const {streetscape:S,houseDetails:H}=materials;
 const glassWidth=assemblyWidth-8;
 const innerWidth=glassWidth-2;
 const curtainWidth=Math.min(3,Math.max(1,Math.floor((glassWidth-1)/3)));
 const centreX=x+Math.floor(glassWidth/2);
 if(windowHeight===18){
  // Compact buildings use a shorter, still pixel-aligned window assembly.
  rect(x-4,y-3,assemblyWidth,18,H.windowRecess);
  rect(x-2,y-2,assemblyWidth-4,14,S.trim);
  rect(x-1,y-1,assemblyWidth-6,12,S.frame);
  rect(x,y,glassWidth,10,S.glassDark);
  if(lit){
   rect(x+1,y+1,innerWidth,8,S.glassLit);
   glowRect(x+2,y+2,Math.max(1,glassWidth-4),6,S.glassLit,8,0.28);
   rect(x+2,y+2,4,1,H.windowGlint);
   rect(x+glassWidth-6,y+3,3,1,H.windowGlint);
   rect(x+1,y+5,innerWidth,1,S.frame);
   rect(centreX,y+1,1,8,S.frame);
   rect(x,y,curtainWidth,10,S.curtainLit);
   rect(x+glassWidth-curtainWidth,y,curtainWidth,10,S.curtainLit);
  }else{
   rect(x,y,glassWidth,10,S.curtainDark);
   rect(x+3,y+2,1,6,H.curtainFold);
   rect(x+glassWidth-5,y+2,1,6,H.curtainFold);
   rect(centreX,y,1,10,H.windowRecess);
  }
  rect(centreX,y,1,10,S.frame);
  rect(x-3,y+10,assemblyWidth-2,2,H.windowSillShadow);
  rect(x-4,y+12,assemblyWidth,2,H.windowSill);
  rect(x-2,y+14,assemblyWidth-4,1,S.trim);
  return;
 }
 // Full-height windows keep the established 5×4 artwork unchanged.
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
 rect(x+2,y+3,w-4,1,S.boardGlassHighlight);
 rect(x+2,y+5,w-4,1,S.boardGlow);
 rect(x+2,y+7,w-4,1,S.boardGlassHighlight);
}

function drawRecipeWallLamp(lamp,px,py,S){
 const x=px+lamp.x,y=py+lamp.y,w=lamp.width,h=lamp.height;
 rect(x,y,w,h,S.wallLampHousing);
 rect(x+1,y+1,Math.max(1,w-2),Math.max(1,h-2),S.wallLampGlow);
 glowRect(x+Math.floor(w/2),y+h,2,2,S.wallLampGlow,7,0.28);
}

function drawRecipeLightbox(lightbox,px,py,width,building,S){
 if(!lightbox||building?.showLabel===false||!building?.exteriorLabel)return;
 const signWidth=Math.min(lightbox.width,width-18),x=px+width/2-signWidth/2;
 const y=py+lightbox.offsetY,height=lightbox.height;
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
 const plaqueWidth=Math.min(plaque.width,width-18),x=px+width/2-plaqueWidth/2,y=py+plaque.offsetY,height=plaque.height;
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
 const x=px+unit.x,y=py+unit.y,w=unit.width,h=unit.height;
 rect(x-1,y-1,w+2,h+2,S.acShadow);
 rect(x,y,w,h,S.acFrame);
 rect(x+1,y+1,w-2,h-2,S.acFace);
 for(let vent=0;vent<unit.vents;vent++){
  const ventX=x+3+vent*unit.ventSpacing;
  rect(ventX,y+2,1,h-4,S.acVent);
 }
 rect(x+2,y+h-2,w-4,1,S.acSill);
 rect(x+w-4,y+h,2,4,S.metal);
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

function drawRecipeFrontage(px,py,frontage,materials,layout,building){
 const {streetscape:S}=materials;
 if(frontage.platformCanopy)drawRecipeStationCanopy(frontage.platformCanopy,px,py,layout.width,S);
 if(frontage.stationClock)drawRecipeStationClock(frontage.stationClock,px,py,S);
 if(frontage.departureBoard)drawRecipeDepartureBoard(frontage.departureBoard,px,py,S);
 if(frontage.plaque)drawRecipePlaque(frontage.plaque,px,py,layout.width,building,S);
 if(frontage.lightbox)drawRecipeLightbox(frontage.lightbox,px,py,layout.width,building,S);
 if(frontage.wallLamp)drawRecipeWallLamp(frontage.wallLamp,px,py,S);
 if(frontage.awning)drawRecipeAwning(frontage.awning,px,py,S);
 if(frontage.displayWindow)drawRecipeDisplayWindow(frontage.displayWindow,px,py,S);
 if(frontage.airConditioner)drawRecipeAirConditioner(frontage.airConditioner,px,py,S);
 if(frontage.neonSign)drawRecipeNeonSign(frontage.neonSign,px,py,S);
}

function drawWindowsPart(px,py,lit,layout,recipe){
 const materials=materialsFor(recipe),{assemblies,y,height}=layout.parts.windows;
 for(const window of assemblies)drawWindow(px+window.originX,py+y,lit,window.width,materials,height);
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
function drawFittingsPart(px,py,lit,layout,recipe,building){
 const materials=materialsFor(recipe);
 if(recipe?.frontage)drawRecipeFrontage(px,py,recipe.frontage,materials,layout,building);
 if(recipe?.fittings==='frontage')return;
 if(recipe?.fittings==='utility-only'||recipe?.fittings==='service-panel'){
  const {downpipes,compact}=layout.parts.fittings;
  const {streetscape:S,houseDetails:H}=materials;
  for(const center of downpipes)drawDownpipe(px+center,py,compact?24:38,materials);
  if(recipe.fittings==='service-panel'){
   const wall=layout.parts.wall;
   const boxX=layout.houseVariant==='vent-east'?px+wall.x+2:px+layout.width-wall.x-12;
   const boxY=py+wall.brickTop-7;
   rect(boxX-1,boxY-1,12,9,H.fittingShadow);
   rect(boxX,boxY,10,7,S.unit);
   rect(boxX+1,boxY+1,6,4,S.unitDark);
   rect(boxX+2,boxY+2,3,1,S.metal);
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
   awning:Object.freeze({x:17,y:29,width:14,height:4,stripeWidth:4}),
   neonSign:Object.freeze({orientation:'horizontal',x:6,y:12,width:36,height:10,letters:'POWER',color:'neonCyan'})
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
   neonSign:Object.freeze({orientation:'horizontal',x:18,y:12,width:44,height:10,letters:'MOTEL',color:'neonMagenta'}),
   awning:Object.freeze({x:29,y:29,width:22,height:4,stripeWidth:4}),
   airConditioner:Object.freeze({x:4,y:46,width:16,height:10,vents:4,ventSpacing:3})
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
   lightbox:Object.freeze({width:50,height:7,offsetY:-9}),
   awning:Object.freeze({x:46,y:18,width:20,height:3,stripeWidth:4}),
   wallLamp:Object.freeze({x:39,y:27,width:6,height:6})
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
   plaque:Object.freeze({width:54,height:7,offsetY:4}),
   wallLamp:Object.freeze({x:19,y:40,width:6,height:6})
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
   platformCanopy:Object.freeze({overhang:4,y:8,height:4,supportInset:2,supportBottom:44}),
   stationClock:Object.freeze({x:51,y:13,width:10,height:8}),
   departureBoard:Object.freeze({x:73,y:35,width:14,height:9}),
   plaque:Object.freeze({width:54,height:7,offsetY:-9})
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
