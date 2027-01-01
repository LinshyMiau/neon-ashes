const test=require('node:test');
const assert=require('node:assert/strict');

test('every building archetype is kit-backed and legacy shell metadata is gone',async()=>{
 const {BUILDING_ARCHETYPES,BUILDING_ARCHETYPE_IDS,resolveBuildingArchetype}=await import('../js/environment-archetypes.js');
 assert.deepEqual(BUILDING_ARCHETYPE_IDS,[
  'kit-civic-office','medical-clinic','kit-residential-block','records-annex'
 ]);
 for(const [id,archetype] of Object.entries(BUILDING_ARCHETYPES)){
  assert.ok(Object.isFrozen(archetype),id+' must be immutable');
  assert.ok(['building-kit','street-house'].includes(archetype.form),id+' must use a kit form');
  assert.equal(typeof archetype.kitRecipe,'string',id+' must select a kit recipe');
  assert.equal(archetype.entranceSide,'south',id+' must face south');
  for(const obsolete of ['windows','sign','roof','facade']){
   assert.equal(Object.hasOwn(archetype,obsolete),false,id+' must not retain legacy '+obsolete+' metadata');
  }
  assert.equal(
   resolveBuildingArchetype({archetype:id,style:archetype.style}).id,
   id
  );
 }
 assert.throws(()=>resolveBuildingArchetype({style:'station'}),/Unknown or missing kit building archetype/,
  'style-only records must not fall back to legacy archetypes');
 assert.throws(()=>resolveBuildingArchetype({archetype:'kit-civic-office',style:'clinic'}),/does not match/);
});

test('remaining generic civic and residential lots are explicit kit archetypes',async()=>{
 const {BUILDING_ARCHETYPES}=await import('../js/environment-archetypes.js');
 assert.deepEqual(
  ['kit-civic-office','kit-residential-block'].map(id=>({
   form:BUILDING_ARCHETYPES[id].form,
   recipe:BUILDING_ARCHETYPES[id].kitRecipe,
   entrance:BUILDING_ARCHETYPES[id].entranceSide
  })),
  [
   {form:'building-kit',recipe:'civicOffice',entrance:'south'},
   {form:'building-kit',recipe:'residentialBlock',entrance:'south'}
  ]
 );
});

test('records annex uses its lit building-kit recipe and remains available to generated lots',async()=>{
 const {BUILDING_ARCHETYPES,BUILDING_ARCHETYPE_IDS}=await import('../js/environment-archetypes.js');
 const archive=BUILDING_ARCHETYPES['records-annex'];
 assert.equal(archive.style,'archive');
 assert.equal(archive.form,'building-kit');
 assert.equal(archive.kitRecipe,'archive');
 assert.equal(archive.entranceSide,'south');
 assert.ok(BUILDING_ARCHETYPE_IDS.includes('records-annex'));
});

test('medical clinic uses its lit building-kit recipe and remains available to generated lots',async()=>{
 const {BUILDING_ARCHETYPES,BUILDING_ARCHETYPE_IDS}=await import('../js/environment-archetypes.js');
 const clinic=BUILDING_ARCHETYPES['medical-clinic'];
 assert.equal(clinic.style,'clinic');
 assert.equal(clinic.form,'building-kit');
 assert.equal(clinic.kitRecipe,'clinic');
 assert.equal(clinic.entranceSide,'south');
 assert.ok(BUILDING_ARCHETYPE_IDS.includes('medical-clinic'));
});

test('rail station is a dedicated, non-generative building-kit landmark',async()=>{
 const {BUILDING_ARCHETYPES,BUILDING_ARCHETYPE_IDS}=await import('../js/environment-archetypes.js');
 const station=BUILDING_ARCHETYPES['rail-station'];
 assert.equal(station.style,'station');
 assert.equal(station.specialized,true);
 assert.equal(station.form,'building-kit');
 assert.equal(station.kitRecipe,'station');
 assert.equal(station.entranceSide,'south');
 assert.equal(BUILDING_ARCHETYPE_IDS.includes('rail-station'),false);
});

test('specialised Floodline street house resolves to the approved terrace-house kit recipe',async()=>{
 const {BUILDING_ARCHETYPES,BUILDING_ARCHETYPE_IDS,validateBuildingArchitecture}=await import('../js/environment-archetypes.js');
 const house=BUILDING_ARCHETYPES['floodline-street-house'];
 assert.equal(house.form,'street-house');
 assert.equal(house.kitRecipe,'terraceHouse');
 assert.equal(house.entranceSide,'south');
 assert.equal(house.specialized,true);
 assert.equal(BUILDING_ARCHETYPE_IDS.includes('floodline-street-house'),false);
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
  import('../js/environment-archetypes.js'),import('../js/render-theme.js')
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
  assert.equal(archetype.specialized,true);
  assert.ok(PALETTE.exterior.buildingKits[paletteId]);
  assert.ok(Object.isFrozen(PALETTE.exterior.buildingKits[paletteId]));
 }
});

test('upper Kiosk and Market Hall use recipe-owned shopfront details and stay out of the random pool',async()=>{
 const {BUILDING_ARCHETYPES,BUILDING_ARCHETYPE_IDS}=await import('../js/environment-archetypes.js');
 for(const [id,recipe] of [['neon-shopfront','shopfront'],['neon-motel','motel']]){
  const archetype=BUILDING_ARCHETYPES[id];
  assert.equal(archetype.specialized,true);
  assert.equal(archetype.form,'building-kit');
  assert.equal(archetype.kitRecipe,recipe);
  assert.equal(archetype.entranceSide,'south');
  assert.equal(BUILDING_ARCHETYPE_IDS.includes(id),false);
 }
});

test('environment prop recipes use valid palette paths and tile-local geometry',async()=>{
 const [{PROP_ARCHETYPES,PROP_KINDS},{paletteColor}]=await Promise.all([
  import('../js/environment-archetypes.js'),import('../js/render-theme.js')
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
