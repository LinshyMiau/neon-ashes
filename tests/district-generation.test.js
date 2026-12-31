const test=require('node:test');
const assert=require('node:assert/strict');

function fixture(){
 return {
  id:'glass-harbor-generator',
  world:{cols:20,rows:16,movementBounds:{x:1,y:1,width:18,height:14}},
  entry:{x:2,y:2},
  map:{title:'GLASS HARBOR',roads:[{x:9,y:1,w:2,h:14,axis:'vertical'}]},
  buildings:[],
  props:[],
  relays:[{id:'harbor-relay',x:17,y:2,name:'Harbor relay'}],
  hostiles:[{id:'harbor-watch',enemy:'scout',x:17,y:12,reward:4}],
  exits:[{id:'harbor-gate',name:'Harbor gate',position:{x:17,y:14},trigger:{area:{x:16,y:14,w:3,h:1},interactRadius:1}}],
  milestones:[]
 };
}
function plan(){
 return {
  seed:'GLASS-HARBOR-09',
  protectedRoutes:[{id:'west-service-lane',points:[
   {x:2,y:2},{x:2,y:3},{x:2,y:4},{x:2,y:5},{x:2,y:6},{x:2,y:7},
   {x:2,y:8},{x:2,y:9},{x:2,y:10},{x:2,y:11},{x:2,y:12},{x:2,y:13}
  ]}],
  buildingLots:[
   {id:'north-west',x:4,y:3,w:4,h:3,archetypes:['kit-civic-office','medical-clinic'],doorSides:['north','south']},
   {id:'mid-west',x:4,y:8,w:4,h:3,archetypes:['kit-residential-block','records-annex'],doorSides:['north','south'],chance:0.85},
   {id:'south-west',x:4,y:12,w:4,h:2,archetypes:['kit-residential-block','records-annex'],doorSides:['north'],chance:0.6},
   {id:'north-east',x:12,y:3,w:4,h:3,archetypes:['medical-clinic','records-annex'],doorSides:['north','south']},
   {id:'mid-east',x:12,y:8,w:4,h:3,archetypes:['kit-civic-office','kit-residential-block'],doorSides:['north','south']}
  ],
  propZones:[
   {id:'west-yard',x:1,y:3,w:3,h:10,count:7,kinds:['planter','crate','litSign'],minSpacing:1},
   {id:'harbor-edge',x:17,y:4,w:3,h:7,count:5,kinds:['container','planter'],minSpacing:1}
  ]
 };
}

test('seeded random source is repeatable for integer and string seeds',async()=>{
 const {createSeededRandom}=await import('../js/district-generation.js');
 const first=createSeededRandom('same-seed'),second=createSeededRandom('same-seed');
 assert.deepEqual(Array.from({length:12},first),Array.from({length:12},second));
 assert.notDeepEqual(Array.from({length:8},createSeededRandom(13)),Array.from({length:8},createSeededRandom(14)));
 assert.throws(()=>createSeededRandom(''),/seed/);
 assert.throws(()=>createSeededRandom(Number.NaN),/seed/);
});

test('a valid district fixture passes semantic collision and reachability validation',async()=>{
 const {validateDistrictLayout}=await import('../js/district-generation.js');
 const report=validateDistrictLayout(fixture());
 assert.equal(report.valid,true,report.issues.join('\n'));
 assert.ok(report.reachableTileCount>0);
});

test('same seed produces identical buildings and props without mutating the source',async()=>{
 const {generateDistrictLayout}=await import('../js/district-generation.js');
 const district=fixture(),before=structuredClone(district),spec=plan();
 const first=generateDistrictLayout(district,spec);
 const second=generateDistrictLayout(district,spec);
 assert.deepEqual(first.generatedBuildings,second.generatedBuildings);
 assert.deepEqual(first.generatedProps,second.generatedProps);
 assert.equal(first.buildings.length,district.buildings.length+first.generatedBuildings.length);
 assert.deepEqual(district,before);
 assert.equal(first.validation.valid,true);
 assert.ok(first.generatedBuildings.length>=2);
 assert.ok(first.generatedProps.length>0);
});

test('different seeds change layout choices while retaining all protected gameplay points',async()=>{
 const {generateDistrictLayout}=await import('../js/district-generation.js');
 const district=fixture();
 const first=generateDistrictLayout(district,{...plan(),seed:'rain-1'});
 const second=generateDistrictLayout(district,{...plan(),seed:'rain-2'});
 assert.notDeepEqual(
  {buildings:first.generatedBuildings,props:first.generatedProps},
  {buildings:second.generatedBuildings,props:second.generatedProps}
 );
 for(const result of [first,second]){
  assert.equal(result.validation.valid,true,result.validation.issues.join('\n'));
  for(const point of [district.entry,...district.relays,...district.hostiles,...district.exits.map(item=>item.position)]){
   assert.ok(result.validation.valid,'all gameplay anchors must remain reachable');
   assert.ok(!result.buildings.some(building=>
    point.x>=building.x&&point.x<building.x+building.w&&point.y>=building.y&&point.y<building.y+building.h
   ));
  }
 }
});

test('generator avoids roads, protected routes, protected POIs and overlapping footprints',async()=>{
 const {generateDistrictLayout}=await import('../js/district-generation.js');
 const district=fixture(),spec=plan();
 const result=generateDistrictLayout(district,spec);
 for(const building of result.generatedBuildings){
  for(const road of district.map.roads){
   const overlap=building.x<road.x+road.w&&building.x+building.w>road.x&&building.y<road.y+road.h&&building.y+building.h>road.y;
   assert.equal(overlap,false,'generated building must not occupy a road');
  }
  for(const route of spec.protectedRoutes)for(const point of route.points){
   const inside=point.x>=building.x&&point.x<building.x+building.w&&point.y>=building.y&&point.y<building.y+building.h;
   assert.equal(inside,false,'generated building must preserve protected route '+route.id);
  }
 }
 for(let i=0;i<result.buildings.length;i++)for(let j=i+1;j<result.buildings.length;j++){
  const a=result.buildings[i],b=result.buildings[j];
  const overlap=a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  assert.equal(overlap,false,'building footprints must not overlap');
 }
 for(const prop of result.generatedProps){
  assert.ok(prop.x>=0&&prop.y>=0&&prop.x<district.world.cols&&prop.y<district.world.rows);
  assert.ok(!district.map.roads.some(road=>prop.x>=road.x&&prop.x<road.x+road.w&&prop.y>=road.y&&prop.y<road.y+road.h));
  assert.equal(result.buildings.some(building=>
   prop.y===building.y-1&&prop.x>=building.x&&prop.x<building.x+building.w
  ),false,'generated props must not cover building signage');
 }
});

test('semantic validator rejects overlapping buildings and disconnected objectives',async()=>{
 const {validateDistrictLayout}=await import('../js/district-generation.js');
 const district=fixture();
 district.buildings=[
  {id:'wall',x:1,y:7,w:18,h:1,door:{threshold:{x:2,y:6},outsideSpawn:{x:2,y:5}}}
 ];
 const report=validateDistrictLayout(district);
 assert.equal(report.valid,false);
 assert.ok(report.issues.some(issue=>issue.includes('not reachable from district.entry')));
 district.buildings.push({id:'overlap',x:2,y:7,w:2,h:1,door:{threshold:{x:2,y:6},outsideSpawn:{x:2,y:5}}});
 const overlapping=validateDistrictLayout(district);
 assert.ok(overlapping.issues.some(issue=>issue.includes('overlaps')));
});

test('invalid generation instructions fail loudly rather than create unsafe content',async()=>{
 const {generateDistrictLayout}=await import('../js/district-generation.js');
 const district=fixture();
 assert.throws(()=>generateDistrictLayout(district,{seed:1,buildingLots:[{id:'bad',x:3,y:3,w:3,h:3,archetypes:['not-a-building'] }]}),/unknown archetype/);
 assert.throws(()=>generateDistrictLayout(district,{seed:1,propZones:[{id:'bad',x:0,y:0,w:3,h:3,count:1,kinds:['not-a-prop']}]}),/unknown prop kind/);
 assert.throws(()=>generateDistrictLayout(district,{seed:1,buildingLots:[{x:3,y:3,w:3,h:3}]}),/stable string ID/);
});


test('every generated building has a south-facing entrance when its lot plan requires south',async()=>{
 const {generateDistrictLayout}=await import('../js/district-generation.js');
 const district=fixture(),spec=plan();
 spec.buildingLots=spec.buildingLots.map(lot=>({...lot,doorSides:['south']}));
 const result=generateDistrictLayout(district,spec);
 assert.ok(result.generatedBuildings.length>0);
 for(const building of result.generatedBuildings){
  assert.equal(building.door.threshold.y,building.y+building.h,building.id+' threshold must be on south edge');
  assert.equal(building.door.outsideSpawn.y,building.y+building.h+1,building.id+' approach must be south of threshold');
  assert.equal(building.door.outsideSpawn.x,building.door.threshold.x);
 }
});


test('a south-facing entrance may use a protected street tile as its outside approach',async()=>{
 const {generateDistrictLayout}=await import('../js/district-generation.js');
 const district=fixture();
 const spec={
  seed:'SOUTH-APPROACH-01',
  protectedRoutes:[{id:'frontage-walkway',points:[{x:6,y:12}]}],
  buildingLots:[{
   id:'south-frontage',x:4,y:8,w:4,h:3,
   archetypes:['kit-civic-office'],doorSides:['south']
  }],
  propZones:[]
 };
 const result=generateDistrictLayout(district,spec);
 assert.equal(result.generatedBuildings.length,1);
 const building=result.generatedBuildings[0];
 assert.deepEqual(building.door.threshold,{x:6,y:11});
 assert.deepEqual(building.door.outsideSpawn,{x:6,y:12});
 assert.equal(result.validation.valid,true,result.validation.issues.join('\\n'));
});
