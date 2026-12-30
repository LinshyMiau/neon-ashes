import {PALETTE} from './render-theme.js';
import {H,W,WORLD_COLS,WORLD_ROWS} from './config.js';
import {getDistrictById} from './district-data.js';
import {HOSTILES,buildings,getCurrentDistrict,isDistrictExitUnlocked,relaySpots} from './districts.js';
import {poly,rect,text} from './draw-primitives.js';
import {getActiveQuestSummary} from './quests.js';
import {isRelayActive,relayCount,state} from './state.js';

// District map screen; all location markers and map geometry come from the active record.
export function drawMap(){
 rect(0,0,W,H,PALETTE.screens.map.background);
 const district=getCurrentDistrict();
 const next=relaySpots.find(r=>!isRelayActive(r));
 const questSummary=getActiveQuestSummary();
 const focus=questSummary?.objectives.find(objective=>objective.count<objective.target);
 const districtComplete=state.completedDistricts.includes(district.id);
 const exit=(district.exits||[]).find(item=>
  !districtComplete||(item.destinationDistrictId&&getDistrictById(item.destinationDistrictId))
 );
 text(district.map?.title||district.name.toUpperCase(),12,16,PALETTE.screens.map.title,8);
 const objective=focus?'QUEST  '+focus.count+'/'+focus.target+'  '+focus.label.toUpperCase():
  questSummary?'QUEST  '+questSummary.quest.title.toUpperCase():
  next?'NEXT  '+next.name.toUpperCase():
  exit?'OBJECTIVE  REACH '+exit.name.toUpperCase():'OBJECTIVE  DISTRICT SECURED';
 text(objective.slice(0,38),12,31,PALETTE.screens.map.objective,6);

 const world=district.world||{cols:WORLD_COLS,rows:WORLD_ROWS};
 const sx=250/world.cols,availableHeight=Math.max(60,H-112);
 const sy=Math.min(9.5,availableHeight/world.rows);
 const mapHeight=world.rows*sy,mapX=(W-world.cols*sx)/2;
 const mapY=43+Math.max(0,(availableHeight-mapHeight)/2);
 const mx=x=>mapX+x*sx,my=y=>mapY+y*sy;
 rect(mapX-7,mapY-5,world.cols*sx+14,mapHeight+10,PALETTE.screens.map.frameOuter);
 rect(mapX-5,mapY-3,world.cols*sx+10,mapHeight+6,PALETTE.screens.map.frameInner);
 (district.map?.roads||[]).forEach(road=>{
  rect(mx(road.x)-4,my(road.y)-3,road.w*sx+8,road.h*sy+6,PALETTE.screens.map.road);
 });
 // Keep the overview faithful to the street: lawns cover the old side road here too.
 (district.streetScene?.lawns||[]).forEach(lawn=>{
  rect(mx(lawn.x),my(lawn.y),lawn.w*sx,lawn.h*sy,PALETTE.exterior.streetscape.lawn);
 });
 for(let x=0;x<=world.cols;x+=2)rect(mx(x),mapY,1,mapHeight,PALETTE.screens.map.grid);
 for(let y=0;y<=world.rows;y+=2)rect(mapX,my(y),world.cols*sx,1,PALETTE.screens.map.grid);
 buildings.forEach(b=>{
  const x=mx(b.x),y=my(b.y),w=b.w*sx,h=b.h*sy;
  const style=PALETTE.screens.map.buildingStyles[b.style];
  if(!style)throw new RangeError('Unknown map building style: '+String(b.style));
  rect(x+2,y+3,w,h,PALETTE.screens.map.buildingShadow);rect(x,y,w,h,style.fill);rect(x+2,y+2,w-4,h-4,PALETTE.screens.map.buildingInner);rect(x+3,y+3,w-6,2,style.edge);rect(x+5,y+7,w-10,h-14,PALETTE.screens.map.buildingHighlight);
  const d=b.door.threshold,dx=mx(d.x)+sx/2,doorY=d.y<b.y?y+1:y+h-5;
  rect(dx-3,doorY,6,6,PALETTE.screens.map.door);rect(dx-2,doorY+1,4,4,PALETTE.screens.map.doorLight);
  if(b.showLabel!==false&&b.mapLabel){
   rect(x+w/2-6,y+h/2-2,12,4,PALETTE.screens.map.buildingLabelPlate);
   text(b.mapLabel,x+w/2,y+h/2+2,PALETTE.screens.map.buildingLabel,5,'center');
  }
 });
 relaySpots.forEach(r=>{
  const x=mx(r.x)+sx/2,y=my(r.y)+sy/2,active=isRelayActive(r),c=active?PALETTE.screens.map.relayActive:PALETTE.screens.map.relayInactive;
  poly([[x,y-5],[x+5,y],[x,y+5],[x-5,y]],c);rect(x-1,y-1,2,2,PALETTE.screens.map.markerCenter);
  if(next?.id===r.id){rect(x-7,y-8,14,1,PALETTE.screens.map.objectiveMarker);rect(x-7,y+7,14,1,PALETTE.screens.map.objectiveMarker)}
 });
 HOSTILES.forEach(hostile=>{if(!state.defeatedHostiles.includes(hostile.id))rect(mx(hostile.x)+sx/2-2,my(hostile.y)+sy/2-2,4,4,PALETTE.screens.map.hostile)});
 const currentBuilding=buildings.find(b=>b.id===state.room);
 const player=state.room===null?{x:state.x,y:state.y}:{x:currentBuilding.x+currentBuilding.w/2,y:currentBuilding.y+currentBuilding.h/2};
 const kx=mx(player.x)+sx/2,ky=my(player.y)+sy/2;
 rect(kx-5,ky-5,10,10,PALETTE.screens.map.player);rect(kx-2,ky-2,4,4,PALETTE.screens.map.playerHighlight);text('K',kx,ky+2,PALETTE.screens.map.playerLabel,4,'center');
 (district.exits||[]).forEach(item=>{
  const pos=item.position,gx=mx(pos.x)+sx/2,gy=my(pos.y+1)+sy/2;
  const open=isDistrictExitUnlocked(item)||state.completedDistricts.includes(district.id);
  rect(gx-6,gy-5,12,10,PALETTE.screens.map.exitFrame);rect(gx-4,gy-4,8,8,open?PALETTE.screens.map.exitOpen:PALETTE.screens.map.exitClosed);rect(gx-2,gy-2,4,4,PALETTE.screens.map.exitInner);
  text('E',gx,gy+2,PALETTE.screens.map.exitLabel,4,'center');
 });
 const routeTarget=next||exit?.position;
 if(routeTarget){
  let x=player.x,y=player.y;
  for(let n=0;n<9;n++){x+=Math.sign(routeTarget.x-x);y+=Math.sign(routeTarget.y-y);if(x===routeTarget.x&&y===routeTarget.y)break;rect(mx(x)+sx/2-1,my(y)+sy/2-1,2,2,PALETTE.screens.map.route)}
 }
 const ly=H-42;
 rect(10,ly-8,W-20,34,PALETTE.screens.map.footer);
 rect(18,ly,6,6,PALETTE.screens.map.player);text('YOU',28,ly+6,PALETTE.screens.map.legendText,5);
 if(relaySpots.length){
  poly([[91,ly-1],[96,ly+4],[91,ly+9],[86,ly+4]],PALETTE.screens.map.relayInactive);text('RELAY',100,ly+6,PALETTE.screens.map.legendText,5);
  rect(160,ly,6,6,PALETTE.screens.map.relayActive);text('SYNCED',170,ly+6,PALETTE.screens.map.legendText,5);
 }else{
  rect(91,ly,6,6,PALETTE.screens.map.relayInactive);text('EXIT',101,ly+6,PALETTE.screens.map.legendText,5);
 }
 rect(244,ly,6,6,PALETTE.screens.map.hostile);text('HOSTILE',254,ly+6,PALETTE.screens.map.legendText,5);
 text(relaySpots.length?'RELAYS  '+relayCount()+'/'+relaySpots.length:'EXITS  '+(district.exits||[]).length,12,H-7,PALETTE.screens.map.sectionText,6);
}
