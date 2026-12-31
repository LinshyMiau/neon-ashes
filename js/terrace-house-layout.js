const TILE=16;
const WINDOW_ASSEMBLY_WIDTH=25;
const WINDOW_GAP=6;

function integer(value){return Number.isSafeInteger(value);}
function overlaps(a,b){return a.start<b.end&&b.start<a.end;}

/**
 * Build a pure pixel layout for a terrace house.
 * Windows, doors and fittings retain their authored pixel dimensions; only
 * continuous materials such as siding, brickwork and roof courses span width.
 */
export function createTerraceHouseLayout(width,height,doorColumn,houseVariant='standard',options={}){
 const kitMode=options.mode==='building-kit';
 const widthPx=Number(width),heightPx=Number(height);
 if(!integer(widthPx)||widthPx<48||widthPx%TILE!==0||
    !integer(heightPx)||heightPx<48||heightPx%TILE!==0){
  throw new RangeError('Terrace-house dimensions must be whole-tile sizes of at least 3 tiles.');
 }
 const columns=widthPx/TILE;
 const column=doorColumn===undefined?Math.floor(columns/2):Number(doorColumn);
 if(!integer(column)||column<0||column>=columns){
  throw new RangeError('Terrace-house door column must be a zero-based column inside its width.');
 }
 if(columns===3&&column===1&&!kitMode){
  throw new RangeError('A 3-wide terrace house needs its door on an outer tile.');
 }
 if(!['standard','vent-east','vent-west'].includes(houseVariant)){
  throw new RangeError('Terrace-house variant must be standard, vent-east or vent-west.');
 }

 const doorInset=!kitMode&&columns===3?3:0;
 const doorCenterX=column*TILE+TILE/2+(column===0?doorInset:column===columns-1?-doorInset:0);
 const sideClearance=Math.min(doorCenterX,widthPx-doorCenterX);
 const frameWidth=kitMode?(columns===3?10:Math.min(18,sideClearance*2)):(columns===3?12:Math.min(22,sideClearance*2));
 const leafWidth=kitMode?Math.min(12,frameWidth-2):(columns===3?10:Math.min(14,frameWidth-4));
 const frame={start:doorCenterX-frameWidth/2,end:doorCenterX+frameWidth/2};
 const outerWallReveal=column===0?frame.start-2:column===columns-1?widthPx-2-frame.end:0;
 const approvedFiveByFour=!kitMode&&widthPx===80&&heightPx===64&&column===2;
 const windowAssemblyWidth=kitMode?(Number.isSafeInteger(options.windowAssemblyWidth)?Math.max(9,options.windowAssemblyWidth):(columns===3?14:18)):(columns===3?21:WINDOW_ASSEMBLY_WIDTH);
 const windowGap=kitMode&&Number.isSafeInteger(options.windowGap)?Math.max(0,options.windowGap):WINDOW_GAP;
 const windows=[];

 if(approvedFiveByFour){
  // Preserve the approved 5×4 façade exactly, including its slight overlap
  // with the door surround.
  windows.push({left:6,width:WINDOW_ASSEMBLY_WIDTH,originX:10});
  windows.push({left:49,width:WINDOW_ASSEMBLY_WIDTH,originX:53});
 }else if(kitMode){
  // Closed-building kit layouts allow a centred 3-wide entrance and keep
  // two narrow window assemblies on either side of its pixel-sized frame.
  const segments=[
   {start:2,end:Math.floor(frame.start-2)},
   {start:Math.ceil(frame.end+2),end:widthPx-2}
  ];
  for(const segment of segments){
   const available=segment.end-segment.start;
   const maxPerSegment=Number.isSafeInteger(options.maxWindowsPerSegment)?Math.max(1,options.maxWindowsPerSegment):2;
   const count=Math.min(maxPerSegment,Math.floor((available+windowGap)/(windowAssemblyWidth+windowGap)));
   if(count<1)continue;
   const packedWidth=count*windowAssemblyWidth+(count-1)*windowGap;
   const first=Math.round(segment.start+(available-packedWidth)/2);
   for(let index=0;index<count;index++){
    const left=first+index*(windowAssemblyWidth+windowGap);
    windows.push({left,width:windowAssemblyWidth,originX:left+4});
   }
  }
 }else if(columns===3){
  // One normal window occupies the open side opposite the outer-tile door.
  const freeStart=column===0?TILE:0;
  const freeEnd=column===0?widthPx:widthPx-TILE;
  const left=Math.floor(freeStart+(freeEnd-freeStart-windowAssemblyWidth)/2);
  windows.push({left,width:windowAssemblyWidth,originX:left+4});
 }else{
  const segments=[
   {start:2,end:Math.floor(frame.start-2)},
   {start:Math.ceil(frame.end+2),end:widthPx-2}
  ];
  for(const segment of segments){
   const available=segment.end-segment.start;
   const count=Math.min(2,Math.floor((available+WINDOW_GAP)/(WINDOW_ASSEMBLY_WIDTH+WINDOW_GAP)));
   if(count<1)continue;
   const packedWidth=count*WINDOW_ASSEMBLY_WIDTH+(count-1)*WINDOW_GAP;
   const first=Math.round(segment.start+(available-packedWidth)/2);
   for(let index=0;index<count;index++){
    const left=first+index*(WINDOW_ASSEMBLY_WIDTH+WINDOW_GAP);
    windows.push({left,width:WINDOW_ASSEMBLY_WIDTH,originX:left+4});
   }
  }
 }

 const compact=heightPx===48;
 const stairWidth=kitMode?Math.min(22,sideClearance*2):(columns===3?16:Math.min(30,sideClearance*2));
 const stairLeft=doorCenterX-stairWidth/2;
 const rails=[];
 if(stairWidth<30){
  const railWidth=2;
  rails.push({x:stairLeft,width:railWidth,side:'left'});
  rails.push({x:stairLeft+stairWidth-railWidth,width:railWidth,side:'right'});
 }else{
  for(const x of [doorCenterX-15,doorCenterX+11]){
   if(x>=0&&x+4<=widthPx)rails.push({x,width:4,side:x<doorCenterX?'left':'right'});
  }
 }

 const ventOffset=houseVariant==='vent-east'?6:houseVariant==='vent-west'?-6:0;
 const ventCenterX=Math.max(8,Math.min(widthPx-8,widthPx/2+ventOffset));
 const chimneyCenters=columns===3
  ?[Math.round(widthPx*(ventOffset<0?0.8:0.2))]
  :widthPx===80?[12,62]:[Math.round(widthPx*0.15),Math.round(widthPx*0.775)];

 const downpipes=[];
 if(approvedFiveByFour){
  downpipes.push(3,widthPx-5);
 }else if(!compact){
  for(const center of [3,widthPx-5]){
   const pipe={start:center-1,end:center+3};
   if(pipe.start<0||pipe.end>widthPx)continue;
   if(overlaps(pipe,frame))continue;
   if(windows.some(window=>overlaps(pipe,{start:window.left,end:window.left+window.width})))continue;
   downpipes.push(center);
  }
 }

 let porchLampX=null;
 if(!approvedFiveByFour&&!kitMode){
  const candidates=column===0
   ?[doorCenterX+5,doorCenterX+2]
   :column===columns-1
    ?[doorCenterX-7,doorCenterX-4]
    :[doorCenterX-15,doorCenterX+12];
  porchLampX=candidates.find(x=>x>=0&&x+2<=widthPx&&
   !overlaps({start:x,end:x+2},frame)&&
   !windows.some(window=>overlaps({start:x,end:x+2},{start:window.left,end:window.left+window.width})))??null;
 }

 const layout={
  width:widthPx,height:heightPx,columns,doorColumn:column,doorCenterX,houseVariant,kitMode,
  compact,approvedFiveByFour,kitMode,windows,
  wall:{x:2,width:widthPx-4,top:kitMode?(compact?18:24):(compact?22:30),height:kitMode?(compact?20:28):(compact?22:30),
   brickTop:kitMode?(compact?38:52):(compact?44:60),brickHeight:compact?7:9},
  door:{frame,frameY:kitMode?(compact?22:34):(compact?24:36),frameWidth,frameHeight:kitMode?(compact?20:24):(compact?24:28),
   outerWallReveal,trimWidth:Math.min(18,frameWidth-2),leafWidth,
   leaf:{start:doorCenterX-leafWidth/2,end:doorCenterX+leafWidth/2},panelInset:kitMode?2:(columns===3?2:4),
   leafY:kitMode?(compact?25:37):(compact?27:39),leafHeight:kitMode?(compact?17:20):(compact?20:24)},
  plaque:{width:kitMode?0:Math.min(20,frameWidth-2),y:compact?19:33},
  windowY:kitMode?(Number.isSafeInteger(options.windowY)?options.windowY:(compact?11:25)):(compact?26:40),
  stair:{left:stairLeft,width:stairWidth,landingY:kitMode?(compact?42:58):(compact?48:63),
   stepY:kitMode?(compact?47:63):(compact?54:69),count:kitMode?(compact?2:3):(compact?3:4),depth:kitMode?3:(compact?3:4),
   rails,railY:kitMode?(compact?47:63):(compact?54:69),railHeight:compact?8:10},
  chimneyCenters,ventCenterX,downpipes,porchLampX,
  roof:{top:compact?-8:-10,height:compact?29:41}
 };
 // Independent pixel geometry for the six reusable building-kit parts.
 // Top-level aliases remain for existing layout inspection and regression tests.
 layout.parts=Object.freeze({
  roof:Object.freeze({geometry:layout.roof,chimneyCenters:layout.chimneyCenters,ventCenterX:layout.ventCenterX}),
  wall:layout.wall,
  windows:Object.freeze({assemblies:layout.windows,y:layout.windowY}),
  door:layout.door,
  steps:layout.stair,
  fittings:Object.freeze({plaque:layout.plaque,downpipes:layout.downpipes,porchLampX:layout.porchLampX,approvedFiveByFour})
 });
 return layout;
}
