const test=require('node:test');
const assert=require('node:assert/strict');

test('building archetypes are immutable and map to existing palette styles',async()=>{
 const [{BUILDING_ARCHETYPES,BUILDING_ARCHETYPE_IDS,resolveBuildingArchetype},{PALETTE}]=await Promise.all([
  import('../js/environment-archetypes.js'),
  import('../js/render-theme.js')
 ]);
 assert.deepEqual(BUILDING_ARCHETYPE_IDS,['civic-office','medical-clinic','residential-block','records-annex']);
 for(const [id,archetype] of Object.entries(BUILDING_ARCHETYPES)){
  assert.ok(Object.isFrozen(archetype));
  assert.ok(Object.isFrozen(archetype.roof));
  assert.ok(Object.isFrozen(archetype.facade));
  assert.ok(PALETTE.exterior.buildings.styles[archetype.style],id+' must resolve a facade palette style');
  assert.ok(Number.isInteger(archetype.windows.columns)&&archetype.windows.columns>=2);
  if(archetype.form==='building-kit'){
   if(id==='medical-clinic'||id==='records-annex')assert.equal(archetype.specialized,undefined,'generated clinic/archive lots remain in the random pool');
   else assert.equal(archetype.specialized,true,'named landmarks and closed-shell recipes stay out of the generic random pool');
   assert.equal(archetype.entranceSide,'south');
   assert.equal(archetype.sign,null,'closed kit houses do not use custom signs');
   assert.ok(archetype.kitRecipe);
   assert.deepEqual(archetype.roof,[]);
   assert.deepEqual(archetype.facade,[]);
  }else{
   assert.ok(archetype.roof.length>0);
   assert.ok(archetype.facade.length>0);
  }
  assert.equal(resolveBuildingArchetype({archetype:id,style:archetype.style}).id,id);
 }
});

test('records annex uses its lit building-kit recipe and remains available to generated lots',async()=>{
 const {BUILDING_ARCHETYPES,BUILDING_ARCHETYPE_IDS}=await import('../js/environment-archetypes.js');
 const archive=BUILDING_ARCHETYPES['records-annex'];
 assert.equal(archive.style,'archive');
 assert.equal(archive.form,'building-kit');
 assert.equal(archive.kitRecipe,'archive');
 assert.equal(archive.entranceSide,'south');
 assert.equal(archive.sign,null);
 assert.deepEqual(archive.roof,[]);
 assert.deepEqual(archive.facade,[]);
 assert.ok(BUILDING_ARCHETYPE_IDS.includes('records-annex'),
  'seeded district lots and the scene inspector can still select the Archive recipe');
});

test('medical clinic uses its lit building-kit recipe and remains available to generated lots',async()=>{
 const {BUILDING_ARCHETYPES,BUILDING_ARCHETYPE_IDS}=await import('../js/environment-archetypes.js');
 const clinic=BUILDING_ARCHETYPES['medical-clinic'];
 assert.equal(clinic.style,'clinic');
 assert.equal(clinic.form,'building-kit');
 assert.equal(clinic.kitRecipe,'clinic');
 assert.equal(clinic.entranceSide,'south');
 assert.equal(clinic.sign,null);
 assert.deepEqual(clinic.roof,[]);
 assert.deepEqual(clinic.facade,[]);
 assert.ok(BUILDING_ARCHETYPE_IDS.includes('medical-clinic'),
  'seeded district lots and the scene inspector can still select the Clinic recipe');
});

test('rail station is a dedicated, non-generative building-kit landmark',async()=>{
 const {BUILDING_ARCHETYPES,BUILDING_ARCHETYPE_IDS}=await import('../js/environment-archetypes.js');
 const station=BUILDING_ARCHETYPES['rail-station'];
 assert.equal(station.style,'station');
 assert.equal(station.specialized,true);
 assert.equal(station.form,'building-kit');
 assert.equal(station.kitRecipe,'station');
 assert.equal(station.entranceSide,'south');
 assert.equal(station.sign,null);
 assert.deepEqual(station.roof,[]);
 assert.deepEqual(station.facade,[]);
 assert.equal(BUILDING_ARCHETYPE_IDS.includes('rail-station'),false,
  'the named station must not be selected as a random generated shell');
});

test('legacy building styles resolve to compatible archetypes',async()=>{
 const {resolveBuildingArchetype}=await import('../js/environment-archetypes.js');
 assert.equal(resolveBuildingArchetype({style:'station'}).id,'civic-office');
 assert.equal(resolveBuildingArchetype({style:'clinic'}).id,'medical-clinic');
 assert.equal(resolveBuildingArchetype({style:'residential'}).id,'residential-block');
 assert.equal(resolveBuildingArchetype({style:'archive'}).id,'records-annex');
 assert.throws(()=>resolveBuildingArchetype({style:'unknown'}),/Unknown building archetype/);
 assert.throws(()=>resolveBuildingArchetype({archetype:'civic-office',style:'clinic'}),/does not match/);
});

test('building window lighting is stable for identical access and structure records',async()=>{
 const {createBuildingPresentation}=await import('../js/environment-archetypes.js');
 const building={id:'annex-east',x:14,y:9,w:5,h:4,archetype:'records-annex',style:'archive'};
 const first=createBuildingPresentation(building);
 const second=createBuildingPresentation({...building});
 assert.deepEqual(second.windowLights,first.windowLights);
 assert.equal(first.windowLights.length,4);
 assert.ok(first.windowLights.every(value=>typeof value==='boolean'));
});

test('building window lighting follows access state instead of random facade variants',async()=>{
 const {createBuildingPresentation}=await import('../js/environment-archetypes.js');
 const sealed=createBuildingPresentation({
  id:'sealed-shell',x:8,y:2,w:5,h:4,archetype:'neon-motel',style:'clinic',access:'sealed'
 });
 const enterable=createBuildingPresentation({
  id:'enterable-room',x:1,y:18,w:6,h:3,archetype:'civic-office',style:'station',room:{}
 });
 assert.deepEqual(sealed.windowLights,[false,false]);
 assert.ok(enterable.windowLights.every(Boolean),'enterable buildings must have lit windows');
});

test('upper Kiosk and Market Hall archetypes resolve to dedicated sealed building-kit recipes',async()=>{
 const {BUILDING_ARCHETYPES,BUILDING_ARCHETYPE_IDS}=await import('../js/environment-archetypes.js');
 const shop=BUILDING_ARCHETYPES['neon-shopfront'];
 const motel=BUILDING_ARCHETYPES['neon-motel'];
 for(const [id,archetype,recipe] of [
  ['neon-shopfront',shop,'shopfront'],
  ['neon-motel',motel,'motel']
 ]){
  assert.equal(archetype.specialized,true);
  assert.equal(archetype.form,'building-kit');
  assert.equal(archetype.kitRecipe,recipe);
  assert.equal(archetype.entranceSide,'south');
  assert.equal(archetype.sign,null,'the kit recipe owns the only neon sign');
  assert.deepEqual(archetype.roof,[]);
  assert.deepEqual(archetype.facade,[]);
  assert.equal(Object.hasOwn(archetype,'frontage'),false,'frontage belongs to the shared kit recipe, not the legacy shell');
  assert.equal(BUILDING_ARCHETYPE_IDS.includes(id),false);
 }
});

test('environment prop recipes use valid palette paths and tile-local geometry',async()=>{
 const [{PROP_ARCHETYPES,PROP_KINDS},{paletteColor}]=await Promise.all([
  import('../js/environment-archetypes.js'),
  import('../js/render-theme.js')
 ]);
 assert.deepEqual(PROP_KINDS,['planter','container','vendingMachine','litSign','crate','relaySign']);
 for(const [kind,archetype] of Object.entries(PROP_ARCHETYPES)){
  assert.ok(Object.isFrozen(archetype));
  assert.ok(archetype.elements.length>0);
  for(const element of archetype.elements){
   assert.ok([element.x,element.y,element.w,element.h].every(Number.isFinite),kind+' geometry must be numeric');
   assert.ok(element.w>0&&element.h>0,kind+' rectangles must have positive size');
   assert.ok(paletteColor(element.color),kind+' colour path must resolve');
   assert.ok(element.x>=0&&element.y>=0&&element.x+element.w<=16&&element.y+element.h<=16);
  }
 }
});

test('specialised Floodline street house requires a south-facing ground-floor entrance',async()=>{
 const {BUILDING_ARCHETYPES,BUILDING_ARCHETYPE_IDS,validateBuildingArchitecture}=await import('../js/environment-archetypes.js');
 const house=BUILDING_ARCHETYPES['floodline-street-house'];
 assert.equal(house.form,'street-house');
 assert.equal(house.entranceSide,'south');
 assert.equal(house.specialized,true);
 assert.equal(BUILDING_ARCHETYPE_IDS.includes('floodline-street-house'),false,
  'the one-off hero blueprint must not be selected for random generated lots');

 const building={
  id:2,x:7,y:26,w:5,h:4,style:'residential',archetype:'floodline-street-house',
  door:{threshold:{x:9,y:30},outsideSpawn:{x:9,y:31}}
 };
 assert.equal(validateBuildingArchitecture(building),true);
 assert.throws(()=>validateBuildingArchitecture({
  ...building,door:{threshold:{x:9,y:25},outsideSpawn:{x:9,y:24}}
 }),/south-facing ground-level entrance/);
 assert.throws(()=>validateBuildingArchitecture({
  ...building,door:{threshold:{x:9,y:30},outsideSpawn:{x:9,y:32}}
 }),/one tile beyond its entrance/);
});



test('closed building archetypes select explicit dark palette-backed kit recipes',async()=>{
 const [{BUILDING_ARCHETYPES},{PALETTE}]=await Promise.all([
  import('../js/environment-archetypes.js'),
  import('../js/render-theme.js')
 ]);
 const expected={
  'closed-residential':['closedResidential','residential'],
  'closed-workshop':['closedWorkshop','workshop'],
  'closed-substation':['closedSubstation','substation'],
  'closed-market':['closedMarket','market'],
  'closed-storage':['closedStorage','storage']
 };
 for(const [id,[recipeId,paletteId]] of Object.entries(expected)){
  const archetype=BUILDING_ARCHETYPES[id];
  assert.equal(archetype.form,'building-kit');
  assert.equal(archetype.kitRecipe,recipeId);
  assert.equal(archetype.entranceSide,'south');
  assert.equal(archetype.sign,null);
  assert.deepEqual(archetype.roof,[]);
  assert.deepEqual(archetype.facade,[]);
  assert.ok(PALETTE.exterior.buildingKits[paletteId]);
  assert.ok(Object.isFrozen(PALETTE.exterior.buildingKits[paletteId]));
 }
});
