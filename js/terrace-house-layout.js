const TILE=16;
const WINDOW_ASSEMBLY_WIDTH=25;
const WINDOW_GAP=6;

function integer(value){return Number.isSafeInteger(value);}
function overlaps(a,b){return a.start<b.end&&b.start<a.end;}

/**
 * Build a shared pixel layout for authored houses and generated shells.
 * Equipment is deliberately excluded: roof equipment is resolved by the
 * building recipe against the actual roof surface.
 */
export function createTerraceHouseLayout(width,height,doorColumn,houseVariant='standard',options={}){
 const kitMode=options.mode==='building-kit';
 const widthPx=Number(width),heightPx=Number(height);
 if(!integer(widthPx)||widthPx<48||widthPx%TILE!==0||
    !integer(heightPx)||heightPx<48||heightPx%TILE!==0){
  throw new RangeError('Terrace-house dimensions must be whole-tile sizes of at least 3 tiles.');
 }
 const columns=widthPx/TILE;
 const compact=heightPx===48;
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

 // The roofline is intentionally shallower than the legacy 5×4 lock. This
 // gives every residential footprint the same usable wall band below it.
 const roofTop=compact?-8:-10;
 const roofHeight=compact?25:35;
 const roofTrimTop=compact?16:26;
 const roofBottom=roofTrimTop+3;
 const roof={top:roofTop,height:roofHeight,bottom:roofBottom};
 if(Object.hasOwn(options,'windowY')){
  throw new RangeError('Window positions are derived from the roof zone; recipes cannot set windowY.');
 }

 const cornerDownpipes=!compact&&!kitMode;
 const windowAssemblyWidth=kitMode
  ?(Number.isSafeInteger(options.windowAssemblyWidth)?Math.max(9,options.windowAssemblyWidth):(columns===3?10:18))
  :(columns===3?21:(cornerDownpipes?20:WINDOW_ASSEMBLY_WIDTH));
 const windowGap=kitMode&&Number.isSafeInteger(options.windowGap)?Math.max(0,options.windowGap):WINDOW_GAP;
 const maxWindowsPerSegment=Number.isSafeInteger(options.maxWindowsPerSegment)
  ?Math.max(0,options.maxWindowsPerSegment):2;
 const windows=[];
 const windowHeight=22,windowTopInset=4,windowBottomExtent=18;
 const cornerClearance=cornerDownpipes?7:2;
 const segments=[
  {start:cornerClearance,end:Math.floor(frame.start-2)},
  {start:Math.ceil(frame.end+2),end:widthPx-cornerClearance}
 ];
 for(const segment of segments){
  const available=segment.end-segment.start;
  const count=Math.min(maxWindowsPerSegment,
   Math.floor((available+windowGap)/(windowAssemblyWidth+windowGap)));
  if(count<1)continue;
  const packedWidth=count*windowAssemblyWidth+(count-1)*windowGap;
  const first=Math.round(segment.start+(available-packedWidth)/2);
  for(let index=0;index<count;index++){
   const left=first+index*(windowAssemblyWidth+windowGap);
   windows.push({left,width:windowAssemblyWidth,originX:left+4});
  }
 }

 const baseDoorFrameY=kitMode?(compact?22:34):(compact?24:36);
 const doorFrameY=Math.max(baseDoorFrameY,roofBottom);
 const doorLeafY=doorFrameY+3;
 const frameHeight=kitMode?(compact?20:24):(compact?24:28);

 // Generated buildings: porch size follows building size, with a few styles.
 // [width, steps]. Authored houses keep their original porch.
 let porch=[columns===3?16:30,4];
 if(kitMode){
  const styles=columns===3?[[frameWidth+4,0],[frameWidth+6,1]]
   :columns<6?[[20,1],[24,2],[30,compact?2:3]]
   :[[30,3],[40,4]];
  const key=columns+heightPx/TILE+(options.windowAssemblyWidth||0)+(options.windowGap||0)+(houseVariant==='standard'?0:1);
  porch=styles[key%styles.length];
 }
 const stairWidth=Math.min(porch[0],sideClearance*2);
 const stairCount=porch[1];
 // Start the landing at the foot of the door so there is no gap.
 const landingY=kitMode?Math.min(heightPx-1,doorFrameY+frameHeight):heightPx-1;
 const stepY=landingY+(kitMode?5:6);
 const railHeight=kitMode?Math.max(0,stairCount*4-5):10;
 const stairLeft=doorCenterX-stairWidth/2;
 const rails=[];
 if(stairCount>=2){
  if(stairWidth<30){
   rails.push({x:stairLeft,width:2,side:'left'});
   rails.push({x:stairLeft+stairWidth-2,width:2,side:'right'});
  }else{
   for(const x of [stairLeft,stairLeft+stairWidth-4]){
    if(x>=0&&x+4<=widthPx)rails.push({x,width:4,side:x<doorCenterX?'left':'right'});
   }
  }
 }
 const stair={left:stairLeft,width:stairWidth,landingY,stepY,count:stairCount,depth:4,rails,railY:stepY,railHeight};

 const downpipes=[];
 if(cornerDownpipes){
  for(const center of [3,widthPx-5]){
   const pipe={start:center-1,end:center+3};
   if(pipe.start<0||pipe.end>widthPx)continue;
   if(overlaps(pipe,frame))continue;
   if(windows.some(window=>overlaps(pipe,{start:window.left,end:window.left+window.width})))continue;
   downpipes.push(center);
  }
 }

 let porchLampX=null;
 if(!kitMode){
  const candidates=column===0
   ?[doorCenterX+5,doorCenterX+2]
   :column===columns-1
    ?[doorCenterX-7,doorCenterX-4]
    :[doorCenterX-15,doorCenterX+12];
  porchLampX=candidates.find(x=>x>=0&&x+2<=widthPx&&
   !overlaps({start:x,end:x+2},frame)&&
   !windows.some(window=>overlaps({start:x,end:x+2},{start:window.left,end:window.left+window.width})))??null;
 }

 const nominalBrickTop=kitMode?(compact?38:52):(compact?44:60);
 const brickHeight=compact?7:9;
 const brickTop=Math.min(nominalBrickTop,heightPx-brickHeight-3);
 const wallTop=roofBottom;
 const wallHeight=Math.max(0,brickTop-wallTop);
 const windowY=roofBottom+windowTopInset;
 const door={frame,frameY:doorFrameY,frameWidth,frameHeight,
  outerWallReveal,trimWidth:Math.min(18,frameWidth-2),leafWidth,
  leaf:{start:doorCenterX-leafWidth/2,end:doorCenterX+leafWidth/2},panelInset:kitMode?2:(columns===3?2:4),
  leafY:doorLeafY,leafHeight:kitMode?(compact?17:20):(compact?20:24)};

 const layout={
  width:widthPx,height:heightPx,columns,doorColumn:column,doorCenterX,
  houseVariant,kitMode,compact,windows,
  wall:{x:2,width:widthPx-4,top:wallTop,height:wallHeight,bottom:heightPx,
   brickTop,brickHeight},
  door,
  plaque:{width:kitMode?0:Math.min(20,frameWidth-2),y:compact?19:33},
  windowY,
  stair,
  roof,
  parts:{
   roof:Object.freeze({geometry:roof}),
   wall:Object.freeze({x:2,width:widthPx-4,top:wallTop,height:wallHeight,bottom:heightPx,brickTop,brickHeight}),
   windows:Object.freeze({assemblies:windows,y:windowY,height:windowHeight,topInset:windowTopInset,bottomExtent:windowBottomExtent}),
   door:Object.freeze({...door}),
   steps:Object.freeze({...stair}),
   fittings:Object.freeze({plaque:layoutPlaque(widthPx,kitMode,frameWidth,compact),downpipes,porchLampX})
  }
 };
 return layout;
}

function layoutPlaque(widthPx,kitMode,frameWidth,compact){
 return {width:kitMode?0:Math.min(20,frameWidth-2),y:compact?19:33};
}
