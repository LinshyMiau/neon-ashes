const test=require('node:test');
const assert=require('node:assert/strict');
const {
 SCENE_INSPECTOR_TEMPLATE,SCENE_INSPECTOR_BUILDING_LOTS,SCENE_INSPECTOR_BUILDING_ARCHETYPES,SCENE_INSPECTOR_ROUTES,
 createSceneInspectorLayout
}=require('../js/scene-inspector-data.js');

test('inspector sandbox is a distinct, structurally complete district template',()=>{
 assert.equal(SCENE_INSPECTOR_TEMPLATE.id,'scene-inspector-sandbox');
 assert.equal(SCENE_INSPECTOR_TEMPLATE.world.cols,32);
 assert.equal(SCENE_INSPECTOR_TEMPLATE.world.rows,48);
 assert.ok(SCENE_INSPECTOR_BUILDING_LOTS.length>=12);
 assert.ok(SCENE_INSPECTOR_ROUTES.length>=3);
 assert.deepEqual(SCENE_INSPECTOR_TEMPLATE.buildings,[]);
 assert.deepEqual(SCENE_INSPECTOR_TEMPLATE.props,[]);
});

test('same inspector seed and settings create the same safe preview without mutating the template',()=>{
 const before=structuredClone(SCENE_INSPECTOR_TEMPLATE);
 const options={seed:'repeatable-inspector-seed',buildingDensity:82,propDensity:64};
 const first=createSceneInspectorLayout(options);
 const second=createSceneInspectorLayout(options);
 assert.deepEqual(first.generatedBuildings,second.generatedBuildings);
 assert.deepEqual(first.generatedProps,second.generatedProps);
 assert.deepEqual(first.validation,second.validation);
 assert.equal(first.validation.valid,true,first.validation.issues.join('\n'));
 assert.deepEqual(SCENE_INSPECTOR_TEMPLATE,before);
 assert.ok(first.generatedBuildings.length>0);
 assert.ok(first.generatedProps.length>0);
 assert.equal(first.district.buildings.length,first.generatedBuildings.length);
 assert.equal(first.district.props.length,first.generatedProps.length);
});

test('density controls can produce an empty layout and a full structure layout',()=>{
 const empty=createSceneInspectorLayout({seed:'density-range',buildingDensity:0,propDensity:0});
 assert.equal(empty.generatedBuildings.length,0);
 assert.equal(empty.generatedProps.length,0);
 assert.equal(empty.validation.valid,true,empty.validation.issues.join('\n'));

 const full=createSceneInspectorLayout({seed:'density-range',buildingDensity:100,propDensity:100});
 assert.equal(full.generatedBuildings.length,SCENE_INSPECTOR_BUILDING_LOTS.length);
 assert.ok(full.generatedProps.length>0);
 assert.equal(full.validation.valid,true,full.validation.issues.join('\n'));
});

test('archetype filter constrains generated structures and rejects unknown architecture',()=>{
 const result=createSceneInspectorLayout({
  seed:'clinic-only',buildingDensity:100,propDensity:0,archetype:'medical-clinic'
 });
 assert.ok(result.generatedBuildings.length>0);
 assert.ok(result.generatedBuildings.every(building=>
  building.archetype==='medical-clinic'&&building.style==='clinic'
 ));
 assert.throws(()=>createSceneInspectorLayout({seed:'invalid',archetype:'not-real'}),/Unknown inspector building archetype/);
});

test('invalid seeds and density values are rejected explicitly',()=>{
 assert.throws(()=>createSceneInspectorLayout({seed:''}),/Layout seed/);
 assert.throws(()=>createSceneInspectorLayout({seed:'valid',buildingDensity:Number.NaN}),/finite/);
 assert.throws(()=>createSceneInspectorLayout({seed:'valid',propDensity:-1}),/density/);
});


test('scene inspector exposes only kit-backed architecture options',async()=>{
 const {BUILDING_ARCHETYPES}=await import('../js/environment-archetypes.js');
 assert.ok(SCENE_INSPECTOR_BUILDING_ARCHETYPES.length>0);
 assert.deepEqual(
  SCENE_INSPECTOR_BUILDING_ARCHETYPES,
  SCENE_INSPECTOR_BUILDING_ARCHETYPES.filter(id=>
   BUILDING_ARCHETYPES[id].form==='building-kit'&&typeof BUILDING_ARCHETYPES[id].kitRecipe==='string'
  )
 );
 for(const archetype of SCENE_INSPECTOR_BUILDING_ARCHETYPES){
  const layout=createSceneInspectorLayout({seed:'kit-option-'+archetype,archetype,buildingDensity:100,propDensity:0});
  assert.equal(layout.validation.valid,true,layout.validation.issues.join('\n'));
  assert.ok(layout.generatedBuildings.length>0,archetype+' should produce buildings');
  assert.ok(layout.generatedBuildings.every(building=>building.archetype===archetype));
 }
 assert.throws(()=>createSceneInspectorLayout({archetype:'civic-office'}),/Unknown inspector building archetype/);
});
