import {canvas,ctx,T} from './config.js';
import {drawBuilding,drawGround,drawProps} from './draw-environment.js';
import {PALETTE,rgba} from './render-theme.js';
import {createSeededRandom} from './district-generation.js';
import {createSceneInspectorLayout} from './scene-inspector-data.js';

const WORLD={width:32*T,height:48*T,cols:32,rows:48};
const $=id=>document.getElementById(id);
const controls={
 seed:$('seed'),buildingDensity:$('building-density'),propDensity:$('prop-density'),
 archetype:$('archetype'),grade:$('grade'),rain:$('rain'),fog:$('fog'),night:$('night'),
 markers:$('show-markers'),routes:$('show-routes'),grid:$('show-grid')
};
const gradeColors={
 cyan:PALETTE.neonCyan,
 magenta:PALETTE.neonMagenta,
 amber:PALETTE.amber,
 violet:PALETTE.neonViolet
};
let currentLayout=null;

canvas.width=WORLD.width*2;
canvas.height=WORLD.height*2;
ctx.setTransform(2,0,0,2,0,0);
ctx.imageSmoothingEnabled=false;

function updateLabels(){
 $('building-density-value').value=controls.buildingDensity.value+'%';
 $('prop-density-value').value=controls.propDensity.value+'%';
 $('rain-value').value=controls.rain.value+'%';
 $('fog-value').value=controls.fog.value+'%';
 $('night-value').value=controls.night.value+'%';
}

function drawRouteOverlay(district,routes){
 ctx.save();
 ctx.lineWidth=2;
 ctx.strokeStyle=PALETTE.neonCyan;
 ctx.globalAlpha=0.42;
 ctx.setLineDash([7,6]);
 routes.forEach(route=>{
  if(!route.points.length)return;
  ctx.beginPath();
  route.points.forEach((point,index)=>{
   const x=point.x*T+T/2,y=point.y*T+T/2;
   if(index===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  });
  ctx.stroke();
 });
 ctx.setLineDash([]);
 ctx.restore();
}

function marker(x,y,color,label){
 const px=x*T+T/2,py=y*T+T/2;
 ctx.save();
 ctx.fillStyle=color;
 ctx.shadowColor=color;
 ctx.shadowBlur=8;
 ctx.beginPath();ctx.arc(px,py,5,0,Math.PI*2);ctx.fill();
 ctx.shadowBlur=0;
 ctx.strokeStyle=PALETTE.void;ctx.lineWidth=1.5;ctx.stroke();
 ctx.font='bold 7px monospace';
 ctx.textAlign='left';
 ctx.fillStyle=PALETTE.text;
 ctx.fillText(label,px+8,py-5);
 ctx.restore();
}

function drawAnchorOverlay(district){
 marker(district.entry.x,district.entry.y,PALETTE.neonCyan,'ENTRY');
 district.relays.forEach((point,index)=>marker(point.x,point.y,PALETTE.amber,'RELAY '+(index+1)));
 district.hostiles.forEach((point,index)=>marker(point.x,point.y,PALETTE.danger,'HOSTILE '+(index+1)));
 district.exits.forEach(item=>marker(item.position.x,item.position.y,PALETTE.actors.gate.openFace,'EXIT'));
 district.buildings.forEach(building=>{
  marker(building.door.threshold.x,building.door.threshold.y,PALETTE.amber,'DOOR');
 });
}

function drawGrid(){
 ctx.save();
 ctx.strokeStyle=PALETTE.text;
 ctx.globalAlpha=0.13;
 ctx.lineWidth=0.5;
 for(let x=0;x<=WORLD.cols;x++){
  ctx.beginPath();ctx.moveTo(x*T,0);ctx.lineTo(x*T,WORLD.height);ctx.stroke();
 }
 for(let y=0;y<=WORLD.rows;y++){
  ctx.beginPath();ctx.moveTo(0,y*T);ctx.lineTo(WORLD.width,y*T);ctx.stroke();
 }
 ctx.restore();
}

function drawAtmosphere(seed){
 const rain=Number(controls.rain.value)/100;
 const fog=Number(controls.fog.value)/100;
 const night=Number(controls.night.value)/100;
 const random=createSeededRandom(String(seed)+'::atmosphere');
 const streaks=Math.round(320*rain);
 if(streaks){
  ctx.save();
  ctx.strokeStyle=PALETTE.exterior.rain;
  ctx.lineWidth=1.15;
  ctx.globalAlpha=0.32+rain*0.5;
  for(let index=0;index<streaks;index++){
   const x=random()*WORLD.width,y=random()*WORLD.height;
   const length=5+random()*8,slant=1+random()*2;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-slant,y+length);ctx.stroke();
  }
  ctx.restore();
 }
 if(fog){
  ctx.save();
  const veil=ctx.createLinearGradient(0,WORLD.height*0.42,0,WORLD.height);
  veil.addColorStop(0,rgba(PALETTE.glassReflection,0));
  veil.addColorStop(0.45,rgba(PALETTE.glassReflection,fog*0.12));
  veil.addColorStop(1,rgba(PALETTE.glassReflection,fog*0.48));
  ctx.fillStyle=veil;ctx.fillRect(0,0,WORLD.width,WORLD.height);ctx.restore();
 }
 if(night){
  ctx.save();ctx.globalCompositeOperation='multiply';ctx.globalAlpha=night*0.72;
  ctx.fillStyle=PALETTE.void;ctx.fillRect(0,0,WORLD.width,WORLD.height);ctx.restore();
 }
 const grade=controls.grade.value;
 if(grade!=='none'){
  ctx.save();ctx.globalCompositeOperation='color';ctx.globalAlpha=0.14;
  ctx.fillStyle=gradeColors[grade]||PALETTE.neonCyan;
  ctx.fillRect(0,0,WORLD.width,WORLD.height);ctx.restore();
 }
}

function drawPreview(){
 if(!currentLayout)return;
 const district=currentLayout.district;
 ctx.setTransform(2,0,0,2,0,0);
 ctx.clearRect(0,0,WORLD.width,WORLD.height);
 drawGround(district);
 currentLayout.buildings.forEach(drawBuilding);
 drawProps(district);
 if(controls.grid.checked)drawGrid();
 drawAtmosphere(currentLayout.seed);
 if(controls.routes.checked)drawRouteOverlay(district,currentLayout.protectedRoutes);
 if(controls.markers.checked)drawAnchorOverlay(district);
 $('seed-display').textContent=String(currentLayout.settings.seed).toUpperCase();
 $('seed-hash').textContent='SEED '+currentLayout.seedValue.toString(16).toUpperCase().padStart(8,'0');
}

function updateMetrics(layout){
 $('building-count').textContent=layout.generatedBuildings.length;
 $('prop-count').textContent=layout.generatedProps.length;
 $('walkable-count').textContent=layout.validation.reachableTileCount.toLocaleString('en-GB');
 $('skipped-count').textContent=layout.stats.skippedBuildingLots;
 $('validation-status').classList.toggle('invalid',!layout.validation.valid);
 $('validation-status').innerHTML=layout.validation.valid
  ?'<i></i> VALIDATED'
  :'<i></i> '+layout.validation.issues.length+' ISSUES';
 $('inspector-message').classList.toggle('error',!layout.validation.valid);
 $('inspector-message').textContent=layout.validation.valid
  ?'Layout safe · '+layout.generatedBuildings.length+' structures · '+layout.generatedProps.length+' props · seed '+layout.seedValue.toString(16).toUpperCase()
  :layout.validation.issues.join(' ');
}

function rebuild(){
 updateLabels();
 try{
  const seed=controls.seed.value.trim();
  const layout=createSceneInspectorLayout({
   seed,
   buildingDensity:Number(controls.buildingDensity.value),
   propDensity:Number(controls.propDensity.value),
   archetype:controls.archetype.value
  });
  if(!layout.validation.valid)throw new Error(layout.validation.issues.join(' '));
  currentLayout=layout;
  updateMetrics(layout);
  drawPreview();
  $('regenerate').disabled=false;
 }catch(error){
  $('validation-status').classList.add('invalid');
  $('validation-status').textContent='GENERATION ERROR';
  $('inspector-message').classList.add('error');
  $('inspector-message').textContent=error instanceof Error?error.message:String(error);
 }
}

function exportLayout(){
 if(!currentLayout)return;
 const payload={
  format:'neon-ashes-scene-layout',
  formatVersion:1,
  exportedAt:new Date().toISOString(),
  settings:currentLayout.settings,
  seedValue:currentLayout.seedValue,
  stats:currentLayout.stats,
  validation:currentLayout.validation,
  protectedRoutes:currentLayout.protectedRoutes,
  district:currentLayout.district
 };
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob);
 const link=document.createElement('a');
 link.href=url;
 link.download='neon-ashes-'+String(currentLayout.settings.seed).replace(/[^a-z0-9_-]/gi,'-').slice(0,40)+'.json';
 document.body.appendChild(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
 $('inspector-message').textContent='Exported '+payload.district.buildings.length+' buildings and '+payload.district.props.length+' props to JSON.';
}

function makeNewSeed(){
 const random=Math.floor(Math.random()*0xFFFFFFFF).toString(16).toUpperCase().padStart(8,'0');
 controls.seed.value='FLOODLINE-'+random;
 rebuild();
}

$('regenerate').addEventListener('click',rebuild);
$('random-seed').addEventListener('click',makeNewSeed);
$('export').addEventListener('click',exportLayout);
Object.values(controls).forEach(control=>{
 control.addEventListener('input',()=>{
  updateLabels();
  if(control===controls.rain||control===controls.fog||control===controls.night||
     control===controls.grade||control===controls.markers||control===controls.routes||control===controls.grid){
   drawPreview();
  }else rebuild();
 });
 control.addEventListener('change',()=>{
  if(control===controls.seed||control===controls.archetype||
     control===controls.buildingDensity||control===controls.propDensity)rebuild();
 });
});
controls.seed.addEventListener('keydown',event=>{if(event.key==='Enter')rebuild()});

rebuild();
