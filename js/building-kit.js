// Shared, non-distorting Floodline terrace-house renderer.
// Fixed architectural details keep their pixel dimensions at every footprint.
import {ctx,T} from './config.js';
import {glowRect,rect,text} from './draw-primitives.js';
import {PALETTE,paletteColor} from './render-theme.js';
import {createTerraceHouseLayout} from './terrace-house-layout.js';

const S=PALETTE.exterior.streetscape;
const H=S.houseDetails;
const DEFAULT_MATERIALS=Object.freeze({streetscape:S,houseDetails:H});

function materialsFor(theme){
 const palette=theme?.palette??DEFAULT_MATERIALS;
 return {
  streetscape:palette.streetscape===S?S:{...S,...palette.streetscape},
  houseDetails:palette.houseDetails===H?H:{...H,...palette.houseDetails}
 };
}

// Legacy houseVariant data is retained on building records, but roof equipment
// selection now belongs exclusively to the recipe, never to a seeded variant.
function seededVariant(){
 return 'standard';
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

function drawRoof(px,py,layout,materials=DEFAULT_MATERIALS,surface={family:'shingle'}){
 const {streetscape:S,houseDetails:H}=materials;
 const {width,compact}=layout;
 const roof=layout.parts.roof.geometry;
 const left=px-4,top=py+roof.top,roofWidth=width+8,right=left+roofWidth-2;
 rect(left-2,top-2,roofWidth+4,roof.height+4,H.roofShadow);
 rect(left,top,roofWidth,roof.height,S.roof);

 // Surface appearance belongs to the selected building theme, not the recipe.
 // All courses, ribs and wear marks stay clipped to the measured roof rectangle.
 if(surface.family==='shingle'){
  const courseHeight=surface.courseHeight??6,tabPitch=surface.tabPitch??20;
  const tabWidth=surface.tabWidth??13;
  for(let row=0,y=top+2;y+courseHeight<top+roof.height;row++,y+=courseHeight){
   rect(left+2,y+courseHeight-1,roofWidth-4,1,H.roofSeam);
   const stagger=row%2?Math.floor(tabPitch/2):0;
   for(let x=left+2+stagger;x<right;x+=tabPitch){
    const visibleWidth=Math.min(tabWidth,right-x);
    if(visibleWidth>1){
     rect(x,y+1,visibleWidth-1,1,H.roofHighlight);
     rect(x+visibleWidth-1,y+2,1,Math.max(1,courseHeight-3),S.roofLine);
    }
   }
  }
 }else if(surface.family==='parapet'){
  rect(left+3,top+3,roofWidth-6,1,H.roofHighlight);
  rect(left+3,top+roof.height-4,roofWidth-6,1,H.roofSeam);
  const seamStep=surface.seamStep??11,panelPitch=surface.panelPitch??18;
  for(let row=0,y=top+seamStep;y<top+roof.height-4;row++,y+=seamStep){
   rect(left+2,y,roofWidth-4,1,H.roofSeam);
   const offset=row%2?Math.floor(panelPitch/2):0;
   for(let x=left+8+offset;x<right-4;x+=panelPitch){
    rect(x,y-3,1,4,S.roofDetailShadow);
   }
  }
 }else if(surface.family==='corrugated'){
  const ribPitch=surface.ribPitch??5;
  for(let x=left+3;x<right-1;x+=ribPitch){
   rect(x,top+3,1,Math.max(1,roof.height-7),H.roofSeam);
   rect(x+1,top+3,1,Math.max(1,roof.height-7),H.roofHighlight);
  }
  const seamY=top+Math.floor(roof.height/2);
  if(seamY<top+roof.height-3)rect(left+2,seamY,roofWidth-4,1,S.roofLine);
 }else{
  throw new Error('Unknown roof surface family: '+surface.family);
 }

 // Low-frequency, deterministic wear keeps large dark surfaces from reading
 // as a flat fill without introducing random or frame-dependent noise.
 const wearMarks=surface.wearMarks??4;
 const usableWidth=Math.max(1,roofWidth-10),usableHeight=Math.max(1,roof.height-10);
 for(let index=0;index<wearMarks;index++){
  const x=left+5+((index*17+layout.width*3)%usableWidth);
  const y=top+5+((index*7+layout.height*5)%usableHeight);
  rect(x,y,index%2?3:2,1,index%2?H.roofShadow:S.roofDetailHighlight);
 }

 rect(left,top,roofWidth,2,S.roofEdge);
 rect(left,top,2,roof.height,S.roofEdge);
 rect(left+roofWidth-2,top,2,roof.height,S.roofEdge);
 rect(left,py+(compact?16:26),roofWidth,2,S.trim);
 rect(px,py+(compact?18:28),width,3,S.roofLine);
}

function drawDownpipe(x,py,height=38,materials=DEFAULT_MATERIALS){
 const {streetscape:S,houseDetails:H}=materials;
 rect(x-1,py+31,4,height,H.fittingShadow);
 rect(x,py+32,2,height-2,S.metal);
 rect(x+1,py+33,1,height-5,H.pipeHighlight);
 for(const y of [py+42,py+58])if(y<py+31+height-2)rect(x-1,y,4,1,S.unitDark);
 rect(x-1,py+31+height-2,4,2,S.metal);
}

function porchStepObstacles(layout){
 const stair=layout.parts.steps,obstacles=[];
 const add=(name,left,top,right,bottom)=>obstacles.push({name,box:{left,top,right,bottom}});
 const right=stair.left+stair.width;
 add('porch-landing',stair.left,stair.landingY,right,stair.landingY+5);
 for(let index=0;index<stair.count;index++){
  const top=stair.stepY+index*stair.depth;
  add('porch-step-'+index,stair.left,top,right,top+stair.depth);
 }
 for(const rail of stair.rails){
  const width=rail.width??4,postWidth=Math.min(2,width);
  const postLeft=rail.x+Math.floor((width-postWidth)/2);
  add('porch-rail-'+rail.side,rail.x,stair.railY,rail.x+width,stair.railY+stair.railHeight+5);
  add('porch-rail-post-'+rail.side,postLeft,stair.railY-10,postLeft+postWidth,stair.railY+stair.railHeight);
 }
 return obstacles;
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
 const {streetscape:S}=materials,stair=layout.parts.steps;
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

const ROOF_EQUIPMENT_RENDERERS=Object.freeze({
 'masonry-chimney':(x,y,w,h,S,H)=>{
  const flueWidth=Math.max(3,Math.min(4,Math.floor(w/2)));
  const flueX=x+Math.floor((w-flueWidth)/2);
  rect(flueX-1,y+h-3,flueWidth+2,4,S.roofDetailShadow);
  rect(flueX,y+3,flueWidth,h-5,S.brick);
  rect(flueX+1,y+4,1,h-7,S.roofDetailHighlight);
  rect(flueX+flueWidth-1,y+4,1,h-7,S.roofDetailShadow);
  rect(flueX-1,y+1,flueWidth+2,2,S.roofDetailMetal);
  rect(flueX-2,y,flueWidth+4,2,S.roofDetailShadow);
  rect(flueX-1,y,flueWidth+2,1,S.roofDetailHighlight);
 },
 'vent-stack':(x,y,w,h,S,H)=>{
  rect(x-1,y+h-3,w+2,3,S.roofDetailShadow);
  rect(x+2,y+3,w-4,h-6,S.roofDetailMetal);
  rect(x+3,y+4,1,h-8,S.roofDetailHighlight);
  rect(x,y+1,w,3,S.roofDetailShadow);
  rect(x+1,y+1,w-2,1,S.roofDetailMetal);
  rect(x+2,y+2,w-4,1,S.roofDetailHighlight);
  for(let sx=x+3;sx<x+w-2;sx+=3)rect(sx,y+5,1,Math.max(1,h-9),S.roofDetailShadow);
 },
 'rooftop-exhaust':(x,y,w,h,S,H)=>{
  const bodyH=h-4;
  rect(x-1,y+h-3,w+2,4,S.roofDetailShadow);
  rect(x+1,y+3,w-2,bodyH-2,S.roofDetailMetal);
  rect(x+2,y+4,w-4,bodyH-4,S.roofDetailShadow);
  rect(x,y+1,w,3,S.roofDetailShadow);
  rect(x+1,y+2,w-2,1,S.roofDetailHighlight);
  for(let sx=x+3;sx<x+w-2;sx+=3)rect(sx,y+5,1,bodyH-5,S.roofDetailHighlight);
  rect(x+2,y+bodyH-1,w-4,1,S.roofDetailMetal);
 },
 'skylight':(x,y,w,h,S,H)=>{
  rect(x-1,y-1,w+2,h+2,S.skylightShadow);
  rect(x,y,w,h,S.skylightGlass);
  rect(x+1,y+1,w-2,1,S.skylightHighlight);
  rect(x+1,y+Math.floor(h/2),w-2,1,S.skylightMullion);
  rect(x+Math.floor(w/2),y+1,1,h-2,S.skylightMullion);
  rect(x+1,y+h-2,w-2,1,S.skylightShadow);
 },
 'solar-array':(x,y,w,h,S,H)=>{
  rect(x-2,y+h-2,w+4,4,S.roofDetailShadow);
  rect(x+3,y+h-4,2,3,S.roofDetailMetal);
  rect(x+w-5,y+h-4,2,3,S.roofDetailMetal);
  rect(x-1,y-1,w+2,h-3,S.roofDetailMetal);
  rect(x,y,w,h-4,S.solarPanelShadow);
  rect(x+1,y+1,w-2,h-6,S.solarPanel);
  const panelLeft=x+2,panelTop=y+2,panelWidth=w-4,panelHeight=h-8;
  rect(panelLeft,panelTop,panelWidth,1,S.solarPanelHighlight);
  rect(panelLeft,panelTop+panelHeight-1,panelWidth,1,S.solarPanelCell);
  for(let column=1;column<3;column++){
   const divider=panelLeft+Math.floor(panelWidth*column/3);
   rect(divider,panelTop,1,panelHeight,S.solarPanelCell);
  }
  rect(panelLeft,panelTop+Math.floor(panelHeight/2),panelWidth,1,S.solarPanelCell);
  rect(panelLeft+1,panelTop+1,4,1,S.solarPanelHighlight);
  rect(x+2,y+h-3,w-4,1,S.roofDetailShadow);
 },
 antenna:(x,y,w,h,S,H)=>{
  rect(x-1,y+h-3,w+2,3,S.roofDetailShadow);
  rect(x+Math.floor(w/2)-1,y+2,3,h-4,S.roofDetailMetal);
  rect(x+Math.floor(w/2),y+2,1,h-5,S.roofDetailHighlight);
  rect(x,y+Math.floor(h/3),w,1,S.roofDetailMetal);
  rect(x+1,y+Math.floor(h/3)-2,w-2,1,S.roofDetailMetal);
  rect(x+1,y+Math.floor(h*2/3),w-2,1,S.roofDetailMetal);
 },
 'service-duct':(x,y,w,h,S,H)=>{
  rect(x-1,y+2,w+2,h-1,S.roofDetailShadow);
  rect(x,y+1,w,h-2,S.roofDetailMetal);
  rect(x+1,y+2,w-2,1,S.roofDetailHighlight);
  rect(x+1,y+h-2,w-2,1,S.roofDetailShadow);
  rect(x+Math.floor(w/2)-1,y,2,h,S.roofDetailShadow);
  rect(x+Math.floor(w/2),y+1,1,h-2,S.roofDetailHighlight);
 },
 'access-hatch':(x,y,w,h,S,H)=>{
  rect(x-1,y-1,w+2,h+2,S.roofDetailShadow);
  rect(x,y,w,h,S.roofDetailMetal);
  rect(x+2,y+2,w-4,h-4,S.roofDetailShadow);
  rect(x+3,y+3,w-6,1,S.roofDetailHighlight);
  rect(x+Math.floor(w/2),y+2,1,h-4,S.roofDetailMetal);
  rect(x+w-4,y+Math.floor(h/2),2,1,S.roofDetailHighlight);
 },
 'electrical-service':(x,y,w,h,S,H)=>{
  rect(x-2,y+h-2,w+4,4,S.roofDetailShadow);
  rect(x,y+1,w,h-3,S.roofDetailMetal);
  rect(x+1,y+2,w-2,h-5,S.roofDetailShadow);
  rect(x+2,y+3,w-4,1,S.roofDetailHighlight);
  rect(x+2,y+5,w-4,1,S.roofDetailMetal);
  rect(x+3,y+6,Math.max(2,w-6),2,S.unitDark);
  rect(x+3,y+7,3,1,S.brass);
  rect(x+4,y+6,1,3,S.roofDetailHighlight);
  rect(x+w-4,y+5,1,h-8,S.roofDetailHighlight);
  rect(x+2,y+h-4,w-4,1,S.roofDetailShadow);
 },
 'hvac-condenser':(x,y,w,h,S,H)=>{
  rect(x-1,y+h-2,w+2,3,S.roofDetailShadow);
  rect(x+1,y+2,w-2,h-4,S.unit);
  rect(x+2,y+3,w-4,h-6,S.unitDark);
  rect(x,y,w,3,S.roofDetailMetal);
  rect(x+1,y+1,w-2,1,S.roofDetailHighlight);
  const cx=x+Math.floor(w/2),cy=y+Math.floor((h-3)/2);
  rect(cx-3,cy,6,1,H.acGrille);
  rect(cx,cy-3,1,6,H.acGrille);
  rect(cx-2,cy-2,1,1,H.acGrille);rect(cx+2,cy+2,1,1,H.acGrille);
  for(let sx=x+3;sx<x+w-2;sx+=4)rect(sx,y+h-5,1,2,H.acGrille);
 }
});

function recipePlatformCanopyBounds(recipe,layout){
 const canopy=recipe?.frontage?.platformCanopy;
 if(!canopy)return null;
 const overhang=canopy.overhang??4,left=-overhang;
 const top=layout.parts.roof.geometry.bottom-canopy.height-7;
 const width=layout.width+overhang*2;
 return {left:left-1,top:top-1,right:left+width+1,bottom:top+canopy.height+1};
}

function roofEquipmentZone(layout){
 const roof=layout.parts.roof.geometry;
 return {left:4,top:roof.top+2,right:layout.width-4,bottom:roof.bottom-2};
}

export function resolveBuildingKitRoofEquipment(recipe,layout){
 const zone=roofEquipmentZone(layout),items=[],issues=[],omitted=[];
 if(!Array.isArray(recipe?.roofEquipment)){
  return {zone,items,issues:[{issue:'recipe must explicitly declare roofEquipment (use [] for a bare roof)'}],omitted};
 }
 for(const [index,part] of recipe.roofEquipment.entries()){
  const renderer=ROOF_EQUIPMENT_RENDERERS[part.kind];
  const name=part.name||part.kind+'-'+index;
  if(!renderer||!Number.isSafeInteger(part.width)||!Number.isSafeInteger(part.height)||
     part.width<4||part.height<4||!Number.isFinite(part.x)||!Number.isFinite(part.y)||
     part.x<0||part.x>1||part.y<0||part.y>1){
   const reason='invalid or unregistered roof component declaration';
   if(part.required!==false)issues.push({part:name,issue:reason});
   else omitted.push({part:name,reason});
   continue;
  }
  const x=zone.left+Math.round(part.x*(zone.right-zone.left-part.width));
  const y=zone.top+Math.round(part.y*(zone.bottom-zone.top-part.height));
  const bounds={left:x,top:y,right:x+part.width,bottom:y+part.height};
  const canopyBounds=recipePlatformCanopyBounds(recipe,layout);
  if(canopyBounds&&overlapsBox(bounds,canopyBounds)){
   const reason='component overlaps platform canopy';
   if(part.required!==false)issues.push({part:name,issue:reason,bounds,canopyBounds});
   else omitted.push({part:name,reason,bounds,canopyBounds});
   continue;
  }
  if(bounds.left<zone.left||bounds.top<zone.top||bounds.right>zone.right||bounds.bottom>zone.bottom){
   const reason='component does not fit inside measured roof equipment zone';
   if(part.required!==false)issues.push({part:name,issue:reason,bounds,zone});
   else omitted.push({part:name,reason,bounds});
   continue;
  }
  const collision=items.find(item=>overlapsBox(bounds,item.bounds));
  if(collision){
   const reason='component overlaps '+collision.name;
   if(part.required!==false)issues.push({part:name,issue:reason,bounds,collision:collision.name});
   else omitted.push({part:name,reason,bounds});
   continue;
  }
  items.push({...part,name,bounds,x,y});
 }
 return {zone,items,issues,omitted};
}

function drawRecipeRoofEquipment(recipe,px,py,layout,materials){
 const resolved=resolveBuildingKitRoofEquipment(recipe,layout);
 if(resolved.issues.length)throw new RangeError('Building roof equipment does not fit: '+JSON.stringify(resolved.issues));
 const {streetscape:S,houseDetails:H}=materials;
 for(const part of resolved.items){
  ROOF_EQUIPMENT_RENDERERS[part.kind](px+part.x,py+part.y,part.width,part.height,S,H);
 }
}

function drawWallSconce(x,y,width,height,S){
 const shadow=S.facadeDetailShadow??S.unitDark??S.roofDetailShadow;
 const housing=S.wallLampHousing??S.facadeDetailMetal??S.metal;
 const lens=S.wallLampGlow??S.brass??S.roofDetailHighlight;
 const highlight=S.facadeDetailHighlight??S.roofDetailHighlight??S.metal;
 const lensWidth=Math.max(1,Math.min(2,width-2));
 const lensHeight=Math.max(1,Math.min(2,height-4));
 const lensX=x+Math.floor((width-lensWidth)/2);
 // Hard-edged pixels stay inside the measured fitting rectangle.
 rect(x,y,width,height,shadow);
 rect(x+1,y+1,width-2,height-2,housing);
 rect(lensX,y+2,lensWidth,lensHeight,lens);
 rect(lensX,y+2,lensWidth,1,highlight);
 glowRect(lensX,y+height-2,lensWidth,1,lens,3,0.08);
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
    drawWallSconce(x,y,w,h,S);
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
 drawWallSconce(px+lamp.x,py+lamp.y,lamp.width,lamp.height,S);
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
 const x=px+unit.x,y=py+unit.y,w=unit.width,h=unit.height,faceHeight=h-3;
 rect(x-2,y+2,w+4,h-1,S.acShadow);
 rect(x,y,w,faceHeight,S.acFrame);
 rect(x+1,y+1,w-2,faceHeight-2,S.acFace);
 const fanX=x+Math.floor(w/2),fanY=y+Math.floor(faceHeight/2);
 rect(fanX-3,fanY-3,7,7,S.acVent);
 rect(fanX-2,fanY-2,5,5,S.acFace);
 rect(fanX,fanY-3,1,7,S.acVent);
 rect(fanX-3,fanY,7,1,S.acVent);
 rect(fanX-2,fanY-2,1,1,S.acVent);
 rect(fanX+2,fanY+2,1,1,S.acVent);
 rect(x+2,y+faceHeight-2,w-4,1,S.acSill);
 rect(x+2,y+faceHeight,w-4,2,S.metal);
 rect(x+3,y+h-1,3,2,S.acShadow);
 rect(x+w-6,y+h-1,3,2,S.acShadow);
 rect(x+w-3,y+Math.floor(h/2),4,2,S.metal);
 rect(x+w,y+Math.floor(h/2)-1,1,5,S.acVent);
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
 const resolved=resolveBuildingKitRoofEquipment(recipe,layout);
 const obstacles=resolved.items.map(part=>({name:'roof-'+part.name,box:part.bounds}));
 const canopyBounds=recipePlatformCanopyBounds(recipe,layout);
 if(canopyBounds)obstacles.push({name:'platform-canopy',box:canopyBounds});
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
 const stepObstacles=porchStepObstacles(layout);
 const fixedFittings=[
  ...layout.parts.fittings.downpipes.map((center,index)=>({name:'downpipe-'+index,
   box:{left:center-1,top:31,right:center+3,bottom:layout.compact?55:69}})),
  ...(layout.parts.fittings.porchLampX===null?[]:[{name:'porch-lamp',
   box:{left:layout.parts.fittings.porchLampX,top:layout.compact?27:40,
    right:layout.parts.fittings.porchLampX+3,bottom:layout.compact?33:46}}]),
  ...stepObstacles
 ];
 if(!frontage)return {frontage:placements,items,issues,omitted,obstacles:fixedFittings,fixedParts:[]};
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
   slotBox={left:wall.x,top:wall.top,right:wall.x+wall.width,bottom:wall.bottom};
   const candidates=[];
   for(let candidateY=wall.bottom-outerHeight;candidateY>=wall.top;candidateY--){
    for(let candidateX=wall.x;candidateX+outerWidth<=wall.x+wall.width;candidateX++){
     const candidate={left:candidateX,top:candidateY,right:candidateX+outerWidth,bottom:candidateY+outerHeight};
     const structural=[...windows.map((box,index)=>({name:'window-'+index,box})),
      {name:'door',box:doorBox},...wallObstacles,...fixedFittings,
      ...occupied.map(item=>({name:item.name,box:item.bounds}))];
     if(structural.some(obstacle=>overlapsBox(candidate,obstacle.box)))continue;
     candidates.push(candidate);
    }
    if(candidates.length)break;
   }
   if(candidates.length){
    const chosen=candidates[Math.floor((candidates.length-1)/2)];
    x=chosen.left+lp;y=chosen.top+tp;
    bounds={left:x-lp,top:y-tp,right:x+width+rp,bottom:y+height+bp};
   }
  }else{
   issues.push({part:name,issue:'unknown fitting slot: '+String(slot)});continue;
  }
  if(bounds){
   const structural=slot==='doorAwning'?[]:[
    ...windows.map((box,index)=>({name:'window-'+index,box})),{name:'door',box:doorBox},
    ...wallObstacles,...fixedFittings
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
 return {frontage:placements,items,issues,omitted,obstacles:[...roofObstacles,...wallObstacles,...fixedFittings],fixedParts};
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
 if(recipe.fittings==='frontage'){addDownpipes();return {items,issues,omitted:frontage.omitted};}
 if(recipe.fittings==='utility-only'||recipe.fittings==='service-panel'){
  addDownpipes();
  if(recipe.fittings==='service-panel'){
   const panel=servicePanelGeometry(layout);
   add('service-panel',panel.x-1,panel.y,panel.x+11,panel.y+6,'wallLow');
  }
  return {items,issues,omitted:frontage.omitted};
 }
 const {plaque,porchLampX}=fittings,center=layout.doorCenterX;
 if(plaque.width>0)add('house-plaque',center-plaque.width/2,plaque.y,
  center+plaque.width/2,plaque.y+4,'wall-sign',['door']);
 if(porchLampX!==null){
  const y=layout.compact?27:40;
  add('porch-lamp',porchLampX,y,porchLampX+3,y+6);
 }
 addDownpipes();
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

function selectedTheme(recipe,theme){return theme??resolveBuildingKitTheme(recipe);}
function drawWindowsPart(px,py,lit,layout,recipe,building,theme){
 const materials=materialsFor(selectedTheme(recipe,theme)),{assemblies,y}=layout.parts.windows;
 for(const window of assemblies)drawWindow(px+window.originX,py+y,lit,window.width,materials);
}
function drawRoofPart(px,py,lit,layout,recipe,building,theme){
 const active=selectedTheme(recipe,theme),materials=materialsFor(active);
 drawRoof(px,py,layout,materials,active.roofSurface);
 drawRecipeRoofEquipment(recipe,px,py,layout,materials);
}
function drawWallPart(px,py,lit,layout,recipe,building,theme){
 const materials=materialsFor(selectedTheme(recipe,theme));
 drawWall(px,py,layout,materials);
 drawRecipeWallDetails(recipe?.wallDetails,px,py,layout,materials);
}
function drawDoorPart(px,py,lit,layout,recipe,building,theme){
 drawDoor(px,py,layout,layout.doorCenterX,materialsFor(selectedTheme(recipe,theme)),recipe?.sealed===true);
}
function servicePanelGeometry(layout){
 const wall=layout.parts.wall,door=layout.parts.door.frame,panelWidth=10;
 const preferred=door.end+2;
 const x=preferred+panelWidth<=layout.width-wall.x?preferred:door.start-panelWidth-2;
 return {x,y:wall.bottom-6,width:panelWidth,height:6};
}

function drawFittingsPart(px,py,lit,layout,recipe,building,theme){
 const materials=materialsFor(selectedTheme(recipe,theme));
 if(recipe?.frontage)drawRecipeFrontage(px,py,recipe.frontage,materials,layout,building,recipe);
 if(recipe?.fittings==='frontage'){
  const {downpipes,compact}=layout.parts.fittings;
  for(const center of downpipes)drawDownpipe(px+center,py,compact?24:38,materials);
  return;
 }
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
 drawAdaptiveFittings(px,py,layout,layout.doorCenterX,materials);
}
function drawStepsPart(px,py,lit,layout,recipe,building,theme){
 drawSteps(px,py,layout,layout.doorCenterX,materialsFor(selectedTheme(recipe,theme)));
}

function measuredBox(x,y,width,height){
 return {x,y,width,height};
}
function measureRoofPart(layout){
 const roof=layout.parts.roof.geometry;
 return [measuredBox(-4,roof.top,layout.width+8,roof.height)];
}
function measureWallPart(layout){
 const wall=layout.parts.wall;
 return [measuredBox(wall.x,wall.top,wall.width,wall.brickTop+wall.brickHeight-wall.top)];
}
function measureWindowsPart(layout){
 const windows=layout.parts.windows;
 return windows.assemblies.map(window=>measuredBox(window.originX-4,windows.y-4,window.width,22));
}
function measureDoorPart(layout){
 const door=layout.parts.door;
 return [measuredBox(door.frame.start,door.frameY,door.frameWidth,door.frameHeight)];
}
function measureFittingsPart(layout,recipe={},building={}){
 return resolveBuildingKitFittings(layout,recipe,building).items.map(item=>{
  const box=item.bounds;
  return measuredBox(box.left,box.top,box.right-box.left,box.bottom-box.top);
 });
}
function measureStepsPart(layout){
 const stair=layout.parts.steps;
 const bottom=Math.max(stair.landingY+5,stair.stepY+(stair.count-1)*stair.depth+stair.depth,
  stair.railY+stair.railHeight+5);
 return [measuredBox(stair.left,stair.landingY,stair.width,bottom-stair.landingY)];
}

// A registered part owns both its measurable footprint and its renderer.
// Geometry is supplied by the shared layout; theme data supplies appearance.
export const BUILDING_PART_REGISTRY=Object.freeze({
 roof:Object.freeze({id:'roof',measure:measureRoofPart,draw:drawRoofPart}),
 wall:Object.freeze({id:'wall',measure:measureWallPart,draw:drawWallPart}),
 windows:Object.freeze({id:'windows',measure:measureWindowsPart,draw:drawWindowsPart}),
 door:Object.freeze({id:'door',measure:measureDoorPart,draw:drawDoorPart}),
 fittings:Object.freeze({id:'fittings',measure:measureFittingsPart,draw:drawFittingsPart}),
 steps:Object.freeze({id:'steps',measure:measureStepsPart,draw:drawStepsPart})
});
export const BUILDING_KIT_PARTS=Object.freeze(Object.fromEntries(
 Object.entries(BUILDING_PART_REGISTRY).map(([name,part])=>[name,part.draw])
));
const STANDARD_PARTS=Object.freeze(Object.keys(BUILDING_PART_REGISTRY));

const ROOF_SURFACE_STYLES=Object.freeze({
 shingle:Object.freeze({family:'shingle',courseHeight:6,tabPitch:20,tabWidth:13,wearMarks:5}),
 parapet:Object.freeze({family:'parapet',seamStep:11,panelPitch:18,wearMarks:5}),
 corrugated:Object.freeze({family:'corrugated',ribPitch:5,wearMarks:4})
});
function createBuildingTheme(id,palette,surface){
 const selectedPalette=palette?.streetscape?palette:{streetscape:palette};
 return Object.freeze({
  id,parts:STANDARD_PARTS,palette:Object.freeze({...selectedPalette}),
  roofSurface:ROOF_SURFACE_STYLES[surface]
 });
}
const KIT_PALETTES=PALETTE.exterior.buildingKits;
export const BUILDING_THEMES=Object.freeze({
 terraceHouse:createBuildingTheme('terrace-house',DEFAULT_MATERIALS,'shingle'),
 civicOffice:createBuildingTheme('civic-office',{streetscape:KIT_PALETTES.station},'parapet'),
 residentialBlock:createBuildingTheme('residential-block',{streetscape:KIT_PALETTES.residential},'shingle'),
 closedResidential:createBuildingTheme('closed-residential',{streetscape:KIT_PALETTES.residential},'shingle'),
 closedWorkshop:createBuildingTheme('closed-workshop',{streetscape:KIT_PALETTES.workshop},'corrugated'),
 closedSubstation:createBuildingTheme('closed-substation',{streetscape:KIT_PALETTES.substation},'corrugated'),
 closedMarket:createBuildingTheme('closed-market',{streetscape:KIT_PALETTES.market},'parapet'),
 closedStorage:createBuildingTheme('closed-storage',{streetscape:KIT_PALETTES.storage},'corrugated'),
 shopfront:createBuildingTheme('shopfront',{streetscape:KIT_PALETTES.shopfront},'parapet'),
 motel:createBuildingTheme('motel',{streetscape:KIT_PALETTES.motel},'parapet'),
 clinic:createBuildingTheme('clinic',{streetscape:KIT_PALETTES.clinic},'parapet'),
 archive:createBuildingTheme('archive',{streetscape:KIT_PALETTES.archive},'parapet'),
 station:createBuildingTheme('station',{streetscape:KIT_PALETTES.station},'parapet')
});

export function resolveBuildingKitTheme(recipe,override=null){
 const requested=override??recipe?.theme??'terraceHouse';
 const theme=typeof requested==='string'?BUILDING_THEMES[requested]:requested;
 if(!theme||!Array.isArray(theme.parts)||!theme.palette?.streetscape||!theme.roofSurface){
  throw new TypeError('Building recipe must select a registered theme with parts, palette and roof surface.');
 }
 for(const partName of theme.parts){
  if(!BUILDING_PART_REGISTRY[partName])throw new Error('Unknown building theme part: '+partName);
 }
 return theme;
}
const roofEquipment=(...parts)=>Object.freeze(parts.map(part=>Object.freeze(part)));
function equipment(kind,width,height,x,y,name){
 return {kind,width,height,x,y,name,required:true};
}

const EMPTY_ROOF_EQUIPMENT=Object.freeze([]);

function closedRecipe(id,themeId,roofParts=EMPTY_ROOF_EQUIPMENT){
 return Object.freeze({
  id,theme:themeId,fittings:'utility-only',sealed:true,roofEquipment:roofParts
 });
}

export const BUILDING_RECIPES=Object.freeze({
 terraceHouse:Object.freeze({
  id:'terrace-house',theme:'terraceHouse',
  roofEquipment:roofEquipment(equipment('masonry-chimney',10,15,0.18,0.12,'single-masonry-flue')),
  frontage:Object.freeze({
   airConditioner:Object.freeze({slot:'wallLow',width:18,height:11,vents:4,ventSpacing:3,required:true,requiredAtWidth:80})
  })
 }),
 civicOffice:Object.freeze({
  id:'civic-office',theme:'civicOffice',
  fittings:'utility-only',sealed:true,
  roofEquipment:roofEquipment(
   equipment('rooftop-exhaust',16,12,0.1,0.16,'office-exhaust'),
   equipment('service-duct',18,7,0.48,1,'office-service-duct'),
   equipment('antenna',8,18,1,0,'office-antenna')
  ),
  wallDetails:Object.freeze([
   Object.freeze({kind:'pilaster',x:0.02,y:0.08,w:0.045,h:0.84}),
   Object.freeze({kind:'pipe',x:0.96,y:0.12,w:0.035,h:0.76})
  ])
 }),
 residentialBlock:Object.freeze({
  id:'residential-block',theme:'residentialBlock',
  fittings:'utility-only',sealed:true,
  roofEquipment:roofEquipment(equipment('vent-stack',8,12,0.72,0.22,'residential-vent-stack'))
 }),
 closedResidential:closedRecipe('closed-residential','closedResidential',
  roofEquipment(equipment('masonry-chimney',10,15,0.2,0.14,'residential-masonry-flue'))),
 closedWorkshop:Object.freeze({...closedRecipe('closed-workshop','closedWorkshop',
  roofEquipment(
   equipment('rooftop-exhaust',16,13,0.12,0.16,'workshop-extractor'),
   equipment('service-duct',18,7,0.58,1,'workshop-duct')
  )),fittings:'service-panel'}),
 closedSubstation:Object.freeze({...closedRecipe('closed-substation','closedSubstation',
  roofEquipment(
   equipment('electrical-service',14,12,0.14,0.18,'substation-service-cabinet'),
   equipment('access-hatch',10,8,0.72,0.72,'substation-access-hatch')
  )),fittings:'service-panel'}),
 closedMarket:closedRecipe('closed-market','closedMarket'),
 closedStorage:closedRecipe('closed-storage','closedStorage'),
 shopfront:Object.freeze({
  id:'kiosk-shopfront',theme:'shopfront',fittings:'frontage',sealed:true,
  roofEquipment:roofEquipment(),
  frontage:Object.freeze({
   awning:Object.freeze({slot:'doorAwning',width:14,height:4,stripeWidth:4}),
   neonSign:Object.freeze({slot:'roofSign',orientation:'horizontal',width:36,height:10,letters:'POWER',color:'neonCyan'})
  })
 }),
 motel:Object.freeze({
  id:'market-hall-motel',theme:'motel',fittings:'frontage',sealed:true,
  roofEquipment:roofEquipment(equipment('hvac-condenser',16,12,0.45,0,'motel-rooftop-hvac')),
  layout:Object.freeze({windowAssemblyWidth:11,windowGap:2,maxWindowsPerSegment:1}),
  frontage:Object.freeze({
   neonSign:Object.freeze({slot:'roofSign',orientation:'horizontal',width:44,height:10,letters:'MOTEL',color:'neonMagenta'}),
   awning:Object.freeze({slot:'doorAwning',width:22,height:4,stripeWidth:4}),
   airConditioner:Object.freeze({slot:'wallLow',width:12,height:10,vents:3,ventSpacing:2,required:true,requiredAtWidth:80})
  })
 }),
 clinic:Object.freeze({
  id:'medical-clinic',theme:'clinic',fittings:'frontage',
  roofEquipment:roofEquipment(
   equipment('skylight',18,13,0,0,'clinic-skylight'),
   equipment('rooftop-exhaust',14,12,1,0,'clinic-ventilation-unit')
  ),
  layout:Object.freeze({windowAssemblyWidth:13,windowGap:1,maxWindowsPerSegment:2}),
  wallDetails:Object.freeze([]),
  frontage:Object.freeze({
   lightbox:Object.freeze({slot:'roofSign',width:50,height:7}),
   awning:Object.freeze({slot:'doorAwning',width:20,height:3,stripeWidth:4}),
   wallLamp:Object.freeze({slot:'besideDoorLeft',width:6,height:6,requiredAtWidth:96})
  })
 }),
 archive:Object.freeze({
  id:'records-annex',theme:'archive',fittings:'frontage',
  roofEquipment:roofEquipment(
   equipment('solar-array',27,14,0,0,'archive-solar-array'),
   equipment('service-duct',16,7,1,1,'archive-service-duct')
  ),
  layout:Object.freeze({windowAssemblyWidth:13,windowGap:1,maxWindowsPerSegment:1}),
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
  id:'rail-station',theme:'station',fittings:'frontage',
  roofEquipment:roofEquipment(
   equipment('rooftop-exhaust',14,12,0,0,'station-ventilation-unit'),
   equipment('antenna',8,12,1,0,'station-antenna')
  ),
  layout:Object.freeze({maxWindowsPerSegment:1}),
  wallDetails:Object.freeze([]),
  frontage:Object.freeze({
   platformCanopy:Object.freeze({slot:'platformCanopy',overhang:4,height:4,supportInset:2}),
   stationClock:Object.freeze({slot:'besideDoorLeft',width:10,height:8,requiredAtWidth:96}),
   departureBoard:Object.freeze({slot:'besideDoorLeft',width:12,height:7,requiredAtWidth:96}),
   plaque:Object.freeze({slot:'roofSign',width:52,height:7})
  })
 })
});

export const ROOF_EQUIPMENT_MATRIX=Object.freeze(Object.fromEntries(
 Object.entries(BUILDING_RECIPES).map(([key,recipe])=>[key,Object.freeze({
  equipment:Object.freeze(recipe.roofEquipment.map(part=>part.kind))
 })])
));

export function drawBuildingKit(px,py,building,recipe,themeOverride=null){
 if(!Number.isFinite(px)||!Number.isFinite(py)){
  throw new RangeError('Building-kit position must use finite logical-pixel coordinates.');
 }
 if(!recipe||!Array.isArray(recipe.roofEquipment))throw new TypeError('Building-kit recipe must declare roofEquipment.');
 const theme=resolveBuildingKitTheme(recipe,themeOverride);
 const doorColumn=building.door.threshold.x-building.x;
 const variant=seededVariant(building,recipe);
 const layout=createTerraceHouseLayout(building.w*T,building.h*T,doorColumn,variant,{...(recipe.layout||{}),mode:'building-kit'});
 const lit=building.access!=='sealed';
 ctx.save();
 try{
  for(const partName of theme.parts){
   const part=BUILDING_PART_REGISTRY[partName];
   if(!part||typeof part.draw!=='function')throw new Error('Unknown building-kit part: '+partName);
   part.draw(px,py,lit,layout,recipe,building,theme);
  }
 }finally{
  ctx.restore();
 }
 return layout;
}
