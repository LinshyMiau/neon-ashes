import {T,ctx} from '/js/config.js';
import {drawBuilding} from '/js/draw-environment.js';
import {BUILDING_RECIPES,BUILDING_THEMES,resolveBuildingKitRoofEquipment,resolveBuildingKitFittings,resolveBuildingKitFrontage} from '/js/building-kit.js';
import {BUILDING_ARCHETYPES} from '/js/environment-archetypes.js';
import {createTerraceHouseLayout} from '/js/terrace-house-layout.js';
import {DISTRICTS,DISTRICT_GENERATION_PLANS} from '/js/district-data.js';
import {PALETTE} from '/js/render-theme.js';
import {BUILDING_PALETTES,DISTRICT_STYLE_PRESETS,DISTRICT_ZONES,resolveDistrictStyle} from '/js/district-styles.js';
import {drawDistrictEnvironmentPreview} from '/tools/district-environment-preview.js';

const RECIPE_NAMES={
 terraceHouse:'Terraced house',civicOffice:'Civic office',residentialBlock:'Apartment block',
 closedResidential:'Sealed row house',closedWorkshop:'Workshop',closedSubstation:'Substation',
 closedMarket:'Sealed market',closedStorage:'Warehouse',shopfront:'Corner shop',motel:'Motel / market hall',
 clinic:'Medical clinic',archive:'Records annex',station:'Rail station'
};
const FORM_NAMES={
 'rail-station':'Rail station','kit-civic-office':'Civic office','medical-clinic':'Medical clinic',
 'kit-residential-block':'Apartment block','closed-residential':'Sealed row house',
 'closed-workshop':'Workshop','closed-substation':'Substation','closed-market':'Sealed market',
 'closed-storage':'Warehouse','neon-shopfront':'Corner shop','neon-motel':'Motel / market hall',
 'records-annex':'Records annex','floodline-street-house':'Terraced house'
};
const ARCHITECTURE_NAMES=Object.fromEntries(
 ['residential','civic','industrial','commercial','transit'].map(id=>[id,BUILDING_THEMES[id].label])
);
const PAD_X=9,PAD_TOP=14,PAD_BOTTOM=26,PNG_SCALE=8;
const gallery=document.getElementById('gallery-grid');
const stylePresetFilter=document.getElementById('style-preset');
const architectureFilter=document.getElementById('architecture-filter');
const paletteFilter=document.getElementById('palette-filter');
const zoneFilter=document.getElementById('zone-filter');
const formFilter=document.getElementById('form-filter');
const environmentCanvas=document.getElementById('environment-preview');
const summary=document.getElementById('gallery-summary');
const failureList=document.getElementById('failure-list');
const failureCount=document.getElementById('failure-count');
const zoomDialog=document.getElementById('zoom-dialog');
const zoomCanvas=document.getElementById('zoom-canvas');
const zoomPrevButton=document.getElementById('zoom-prev');
const zoomNextButton=document.getElementById('zoom-next');
const downloadButton=document.getElementById('download-png');
const environmentTitle=document.getElementById('environment-title');
const environmentDescription=document.getElementById('environment-description');
const environmentChip=document.getElementById('environment-chip');
const styleDescription=document.getElementById('style-description');
let selectedEntry=null;
const entries=[],failureRows=[];

function humanize(value){
 return String(value).replace(/([a-z0-9])([A-Z])/g,'$1 $2').split(/[-_ ]+/).filter(Boolean)
  .map(part=>part.charAt(0).toUpperCase()+part.slice(1)).join(' ');
}
function slug(value){return String(value).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
function footprintKey(w,h){return w+'x'+h;}
function currentStyleSelection(){
 return resolveDistrictStyle({
  presetId:stylePresetFilter.value||'old-quarter',
  architectureId:architectureFilter.value==='preset'?null:architectureFilter.value,
  paletteId:paletteFilter.value==='preset'?null:paletteFilter.value,
  zoneId:zoneFilter.value==='preset'?null:zoneFilter.value
 });
}
function getSupportedFootprints(){
 const dimensions=new Map();
 const add=(w,h,source)=>{
  if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<3||h<3)return;
  const key=footprintKey(w,h),current=dimensions.get(key);
  if(current)current.sources.add(source);
  else dimensions.set(key,{w,h,sources:new Set([source])});
 };
 for(const district of DISTRICTS){
  for(const building of district.buildings||[])add(building.w,building.h,'authored / compiled district');
  for(const facade of district.streetScene?.facades||[])add(facade.w,facade.h,'copy-only façade');
 }
 for(const plan of Object.values(DISTRICT_GENERATION_PLANS))
  for(const lot of plan.buildingLots||[])add(lot.w,lot.h,'procedural building lot');
 return [...dimensions.values()].sort((a,b)=>a.w-b.w||a.h-b.h);
}
function archetypeForRecipe(recipeKey){
 const found=Object.entries(BUILDING_ARCHETYPES).find(([,item])=>item.kitRecipe===recipeKey);
 if(!found)throw new Error('No building archetype maps to recipe "'+recipeKey+'".');
 return {id:found[0],...found[1]};
}
function createFixture(recipeKey,recipe,archetype,footprint,doorColumn){
 return {
  id:'gallery-'+recipeKey+'-'+footprintKey(footprint.w,footprint.h)+'-'+doorColumn,
  name:RECIPE_NAMES[recipeKey]||humanize(recipeKey),
  x:0,y:0,w:footprint.w,h:footprint.h,style:archetype.style,archetype:archetype.id,
  access:recipe.sealed?'sealed':'open',
  door:{threshold:{x:doorColumn,y:footprint.h},outsideSpawn:{x:doorColumn,y:footprint.h+1}}
 };
}
function layoutFor(recipe,archetype,building){
 const options={...(recipe.layout||{})};
 if(archetype.form!=='street-house')options.mode='building-kit';
 return createTerraceHouseLayout(building.w*T,building.h*T,
  building.door.threshold.x-building.x,building.houseVariant||'standard',options);
}
function formatIssues(issues){
 return issues.map(item=>(item.issue||'fit check failed')+(item.part?' · '+item.part:''));
}
function checkFit(recipe,archetype,building){
 const layout=layoutFor(recipe,archetype,building);
 const roof=resolveBuildingKitRoofEquipment(recipe,layout);
 const frontage=resolveBuildingKitFrontage(recipe.frontage,layout,recipe);
 const fittings=resolveBuildingKitFittings(layout,recipe,building);
 return {layout,issues:[...formatIssues(roof.issues),...formatIssues(frontage.issues),...formatIssues(fittings.issues)]};
}

function paintPlaceholder(width,height,message){
 ctx.setTransform(1,0,0,1,0,0);
 ctx.fillStyle=PALETTE.exterior.background;ctx.fillRect(0,0,width,height);
 ctx.fillStyle='#d78d90';ctx.font='bold 9px monospace';ctx.textAlign='center';
 ctx.fillText('LAYOUT REJECTED',width/2,height/2-4);
 ctx.fillStyle='#9babb0';ctx.font='7px monospace';
 ctx.fillText(message.slice(0,28),width/2,height/2+9);ctx.textAlign='left';
}
function renderPreview(entry,visualStyle=currentStyleSelection()){
 const width=entry.building.w*T+PAD_X*2;
 const height=entry.building.h*T+PAD_TOP+PAD_BOTTOM;
 const surface=ctx.canvas;
 surface.width=width;surface.height=height;
 ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;
 ctx.fillStyle=PALETTE.exterior.background;ctx.fillRect(0,0,width,height);
 if(!entry.layout)paintPlaceholder(width,height,entry.issues[0]||'Unsupported layout');
 else{
  ctx.save();
  try{
   ctx.translate(PAD_X,PAD_TOP);
   drawBuilding(entry.building,{district:{rendering:{visualStyle}}});
  }catch(error){
   entry.renderError=error?.message||String(error);
   if(!entry.issues.length)entry.issues.push('Renderer rejected preview: '+entry.renderError);
  }finally{ctx.restore();}
 }
 const image=document.createElement('canvas');
 image.width=width;image.height=height;
 const imageContext=image.getContext('2d');
 imageContext.imageSmoothingEnabled=false;imageContext.drawImage(surface,0,0);
 return image;
}
function doorLabel(column,width){
 const side=column===0?'left':column===width-1?'right':
  column===Math.floor(width/2)?'centre':'interior';
 return 'Door '+(column+1)+'/'+width+' · '+side;
}
function makeCard(entry){
 const card=document.createElement('article');
 card.className='gallery-card'+(entry.issues.length?' fit-fail':'');
 card.dataset.recipe=entry.recipeKey;card.dataset.theme=entry.themeId;
 card.dataset.type=entry.archetypeId;card.dataset.form=entry.archetypeId;card.dataset.footprint=entry.building.w+'x'+entry.building.h;
 card.dataset.doorColumn=String(entry.doorColumn);card.dataset.fit=entry.issues.length?'fail':'ok';
 const head=document.createElement('div');head.className='card-head';
 const titleWrap=document.createElement('div');
 const title=document.createElement('h2');title.className='card-title';title.textContent=entry.recipeName;
 const theme=document.createElement('span');theme.className='card-theme';
 const activeStyle=currentStyleSelection();
 theme.textContent='ARCHITECTURE · '+(ARCHITECTURE_NAMES[activeStyle.architectureId]||activeStyle.architectureId);
 titleWrap.append(title,theme);
 const badge=document.createElement('span');badge.className='fit-badge';
 badge.textContent=entry.issues.length?'FIT FAIL':'FITS';head.append(titleWrap,badge);
 const trigger=document.createElement('button');trigger.type='button';trigger.className='preview-trigger';
 trigger.setAttribute('aria-label','Zoom '+entry.recipeName+', '+entry.building.w+'x'+entry.building.h+', '+doorLabel(entry.doorColumn,entry.building.w));
 trigger.append(entry.image);
 const meta=document.createElement('div');meta.className='card-meta';
 const footprint=document.createElement('span');footprint.innerHTML='<strong>'+entry.building.w+'×'+entry.building.h+'</strong> tiles';
 const door=document.createElement('span');door.textContent=doorLabel(entry.doorColumn,entry.building.w);
 meta.append(footprint,door);card.append(head,trigger,meta);
 if(entry.issues.length){
  const reason=document.createElement('p');reason.className='card-reason';
  reason.textContent=entry.issues[0]+(entry.issues.length>1?' (+'+(entry.issues.length-1)+' more)':'');
  card.append(reason);
 }
 trigger.addEventListener('click',()=>openZoom(entry));
 return card;
}
function makeFailureRow(entry){
 const item=document.createElement('li');item.className='failure-item';
 item.dataset.form=entry.archetypeId;
 const title=document.createElement('strong');
 title.textContent=entry.recipeName+' · '+entry.building.w+'x'+entry.building.h+' · '+doorLabel(entry.doorColumn,entry.building.w);
 const reasons=document.createElement('span');reasons.textContent=entry.issues.join(' / ');
 item.append(title,reasons);return item;
}

function addOptions(select,records){
 for(const record of records){
  const option=document.createElement('option');
  option.value=record.id;option.textContent=record.label;
  select.append(option);
 }
}
function populateFilters(){
 addOptions(stylePresetFilter,Object.values(DISTRICT_STYLE_PRESETS));
 addOptions(architectureFilter,Object.entries(ARCHITECTURE_NAMES).map(([id,label])=>({id,label})));
 addOptions(paletteFilter,Object.values(BUILDING_PALETTES).map(item=>({id:item.id,label:item.label})));
 addOptions(zoneFilter,Object.values(DISTRICT_ZONES));
 const forms=[...new Set(Object.keys(BUILDING_RECIPES).map(key=>archetypeForRecipe(key).id))]
  .map(id=>({id,label:FORM_NAMES[id]||humanize(id)}));
 addOptions(formFilter,forms);
 stylePresetFilter.value='old-quarter';
 architectureFilter.value='preset';paletteFilter.value='preset';zoneFilter.value='preset';
}
function drawEnvironmentPreview(entry){
 const style=currentStyleSelection();
 drawDistrictEnvironmentPreview(environmentCanvas,style,entry);
 environmentTitle.textContent=style.label;
 environmentDescription.textContent=style.description;
 environmentChip.textContent=style.architectureId.toUpperCase()+' / '+style.paletteId.toUpperCase()+' / '+style.zoneId.toUpperCase();
}
function visibleEntries(){
 const activeForm=formFilter.value;
 return entries.filter(entry=>activeForm==='all'||entry.archetypeId===activeForm);
}
function applyFilters(){
 const activeForm=formFilter.value;
 let visible=0,visibleFailures=0;
 for(const card of gallery.children){
  const show=activeForm==='all'||card.dataset.form===activeForm;
  card.hidden=!show;if(show)visible++;
 }
 for(const item of failureList.querySelectorAll('.failure-item')){
  const show=activeForm==='all'||item.dataset.form===activeForm;
  item.hidden=!show;if(show)visibleFailures++;
 }
 failureCount.textContent=String(visibleFailures);
 summary.textContent=visible+' / '+entries.length+' configurations shown · '+visibleFailures+' visible fit failures';
 styleDescription.textContent=currentStyleSelection().description;
 drawEnvironmentPreview(visibleEntries()[0]||entries[0]);
}
function refreshVisuals(){
 const style=currentStyleSelection();
 for(const entry of entries){
  entry.image=renderPreview(entry,style);
  const trigger=entry.card?.querySelector('.preview-trigger');
  if(trigger)trigger.replaceChildren(entry.image);
  const label=entry.card?.querySelector('.card-theme');
  if(label)label.textContent='ARCHITECTURE · '+(ARCHITECTURE_NAMES[style.architectureId]||style.architectureId);
 }
 styleDescription.textContent=style.description;
 drawEnvironmentPreview(visibleEntries()[0]||entries[0]);
 if(selectedEntry&&zoomDialog.open)renderZoomEntry(selectedEntry);
}
function resetStyleOverrides(){
 architectureFilter.value='preset';paletteFilter.value='preset';zoneFilter.value='preset';
 refreshVisuals();
}
function resizeZoomCanvas(){
 if(!selectedEntry||!zoomDialog.open)return;
 const width=selectedEntry.image.width,height=selectedEntry.image.height;
 const frameWidth=zoomCanvas.parentElement.clientWidth;
 const maxWidth=Math.max(1,Math.min(860,frameWidth-36));
 const maxHeight=Math.max(1,Math.min(window.innerHeight*.58,window.innerHeight-160));
 const scale=Math.min(5,maxWidth/width,maxHeight/height);
 zoomCanvas.style.width=(width*scale)+'px';
 zoomCanvas.style.height='auto';
}
function renderZoomEntry(entry){
 selectedEntry=entry;
 zoomCanvas.width=entry.image.width;zoomCanvas.height=entry.image.height;
 const zoomContext=zoomCanvas.getContext('2d');
 zoomContext.imageSmoothingEnabled=false;
 zoomContext.clearRect(0,0,zoomCanvas.width,zoomCanvas.height);
 zoomContext.drawImage(entry.image,0,0);
 const visible=visibleEntries(),index=visible.indexOf(entry);
 zoomDialog.dataset.entryKey=entry.recipeKey+':'+footprintKey(entry.building.w,entry.building.h)+':'+entry.doorColumn;
 zoomPrevButton.disabled=visible.length<2;zoomNextButton.disabled=visible.length<2;
 document.getElementById('zoom-title').textContent=entry.recipeName;
 const visualStyle=currentStyleSelection();
 document.getElementById('zoom-meta').textContent=
  entry.building.w+'×'+entry.building.h+' tiles · '+doorLabel(entry.doorColumn,entry.building.w)+
  ' · '+(ARCHITECTURE_NAMES[visualStyle.architectureId]||visualStyle.architectureId)+
  ' · '+BUILDING_PALETTES[visualStyle.paletteId].label+
  ' · '+DISTRICT_ZONES[visualStyle.zoneId].label;
 const fitStatus=entry.issues.length?'FIT FAIL · '+entry.issues.join(' / '):
  'FIT CHECK PASSED · Native pixel preview';
 document.getElementById('zoom-status').textContent=fitStatus+
  (visible.length>1?' · '+(index+1)+'/'+visible.length+' · Tap either edge to browse':'');
 downloadButton.disabled=false;resizeZoomCanvas();
}
function navigateZoom(direction){
 const visible=visibleEntries(),index=visible.indexOf(selectedEntry);
 if(index<0||visible.length<2)return;
 renderZoomEntry(visible[(index+direction+visible.length)%visible.length]);
}
function openZoom(entry){
 if(!zoomDialog.open)zoomDialog.showModal();
 renderZoomEntry(entry);
}
function downloadSelectedPng(){
 if(!selectedEntry)return;
 const source=selectedEntry.image,output=document.createElement('canvas');
 output.width=source.width*PNG_SCALE;output.height=source.height*PNG_SCALE;
 const outputContext=output.getContext('2d');
 outputContext.imageSmoothingEnabled=false;outputContext.clearRect(0,0,output.width,output.height);
 outputContext.drawImage(source,0,0,output.width,output.height);
 output.toBlob(blob=>{
  if(!blob)return;
  const url=URL.createObjectURL(blob),anchor=document.createElement('a');
  anchor.href=url;
  anchor.download=slug(selectedEntry.recipeName)+'-'+selectedEntry.building.w+'x'+
   selectedEntry.building.h+'-door-'+(selectedEntry.doorColumn+1)+'-8x.png';
  document.body.append(anchor);anchor.click();anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
 },'image/png');
}

function buildGallery(){
 populateFilters();
 const footprints=getSupportedFootprints();
 const fragment=document.createDocumentFragment();
 for(const [recipeKey,recipe] of Object.entries(BUILDING_RECIPES)){
  const archetype=archetypeForRecipe(recipeKey);
  for(const footprint of footprints){
   for(let doorColumn=0;doorColumn<footprint.w;doorColumn++){
    const building=createFixture(recipeKey,recipe,archetype,footprint,doorColumn);
    const entry={
     recipeKey,recipeName:RECIPE_NAMES[recipeKey]||humanize(recipeKey),
     themeId:recipe.theme,archetypeId:archetype.id,building,doorColumn,
     issues:[],layout:null,image:null
    };
    try{
     const checked=checkFit(recipe,archetype,building);
     entry.layout=checked.layout;entry.issues=checked.issues;
    }catch(error){
     entry.issues.push('Layout rejected: '+(error?.message||String(error)));
    }
    entry.image=renderPreview(entry);
    const card=makeCard(entry);entry.card=card;
    entries.push(entry);fragment.append(card);
    if(entry.issues.length)failureRows.push(makeFailureRow(entry));
   }
  }
 }
 gallery.append(fragment);
 failureCount.textContent=String(failureRows.length);
 if(failureRows.length)failureList.append(...failureRows);
 else{
  const empty=document.createElement('li');empty.className='failure-empty';
  empty.textContent='All recipe, footprint and door combinations fit.';failureList.append(empty);
 }
 applyFilters();
}
document.getElementById('zoom-close').addEventListener('click',()=>zoomDialog.close());
zoomDialog.addEventListener('click',event=>{if(event.target===zoomDialog)zoomDialog.close();});
zoomPrevButton.addEventListener('click',()=>navigateZoom(-1));
zoomNextButton.addEventListener('click',()=>navigateZoom(1));
zoomDialog.addEventListener('keydown',event=>{
 if(event.key==='ArrowLeft'){event.preventDefault();navigateZoom(-1);}
 if(event.key==='ArrowRight'){event.preventDefault();navigateZoom(1);}
});
zoomDialog.addEventListener('close',()=>{selectedEntry=null;zoomDialog.dataset.entryKey='';});
window.addEventListener('resize',resizeZoomCanvas);
stylePresetFilter.addEventListener('change',resetStyleOverrides);
architectureFilter.addEventListener('change',refreshVisuals);
paletteFilter.addEventListener('change',refreshVisuals);
zoneFilter.addEventListener('change',refreshVisuals);
formFilter.addEventListener('change',applyFilters);
downloadButton.addEventListener('click',downloadSelectedPng);
try{buildGallery();}
catch(error){
 console.error('Building gallery failed:',error);
 summary.textContent='Gallery failed to load: '+(error?.message||String(error));
 summary.classList.add('error');
}
