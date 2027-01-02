const test=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createStaticServer}=require('./helpers/static-server');

let server,browser,baseURL;
test.before(async()=>{
 server=createStaticServer();
 await new Promise((resolve,reject)=>{
  server.once('error',reject);
  server.listen(0,'127.0.0.1',resolve);
 });
 baseURL='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true});
});
test.after(async()=>{
 if(browser)await browser.close();
 if(server)await new Promise(resolve=>server.close(resolve));
});
async function openGame(){
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await context.newPage(),errors=[],consoleErrors=[];
 page.on('pageerror',error=>errors.push(error.stack||error.message));
 page.on('console',message=>{
  if(message.type()==='error')consoleErrors.push(message.text());
 });
 await page.goto(baseURL+'/',{waitUntil:'domcontentloaded'});
 await page.locator('#whereText').waitFor({state:'visible'});
 return {context,page,errors,consoleErrors};
}

test('Step 3.2 houses keep their footprints and use sealed south-door house records',async()=>{
 const {context,page,errors,consoleErrors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{getDistrictById,DISTRICT_GENERATION_PLANS},{validateBuildingArchitecture,resolveBuildingArchetype},{validateDistrictLayout}]=await Promise.all([
   import('/js/district-data.js'),
   import('/js/environment-archetypes.js'),
   import('/js/district-generation.js')
  ]);
  const district=getDistrictById('floodline-09'),plan=DISTRICT_GENERATION_PLANS['floodline-09'];
  const expected=[
   {id:'generated:floodline-09:lower-east-housing',x:18,y:37,w:5,h:4,variant:'vent-east'},
   {id:'generated:floodline-09:north-east-depot',x:28,y:2,w:3,h:4,variant:'vent-west'}
  ];
  const targets=expected.map(item=>{
   const building=district.buildings.find(entry=>entry.id===item.id);
   if(!building)throw new Error(item.id+' should be generated');
   return {
    id:building.id,
    footprint:[building.x,building.y,building.w,building.h],
    access:building.access,
    archetype:building.archetype,
    variant:building.houseVariant,
    threshold:building.door.threshold,
    outsideSpawn:building.door.outsideSpawn,
    architectureValid:validateBuildingArchitecture(building),
    hasLegacySignField:Object.hasOwn(resolveBuildingArchetype(building),'sign')
   };
  });
  const validation=validateDistrictLayout(district,{protectedRoutes:plan.protectedRoutes});
  return {targets,layoutValid:validation.valid,issues:validation.issues};
 });
 assert.deepEqual(errors,[],'page should not raise module/runtime errors');
 assert.deepEqual(consoleErrors,[],'page should not log browser console errors');
 assert.deepEqual(result.targets.map(item=>item.footprint),[[18,37,5,4],[28,2,3,4]]);
 assert.deepEqual(result.targets.map(item=>item.access),['sealed','sealed']);
 assert.deepEqual(result.targets.map(item=>item.archetype),['floodline-street-house','floodline-street-house']);
 assert.deepEqual(result.targets.map(item=>item.variant),['vent-east','vent-west']);
 assert.deepEqual(result.targets.map(item=>item.threshold),[{x:20,y:41},{x:28,y:6}]);
 assert.deepEqual(result.targets.map(item=>item.outsideSpawn),[{x:20,y:42},{x:28,y:7}]);
 assert.deepEqual(result.targets.map(item=>item.architectureValid),[true,true]);
 assert.deepEqual(result.targets.map(item=>item.hasLegacySignField),[false,false],'kit archetypes must not retain legacy sign metadata');
 assert.equal(result.layoutValid,true,result.issues.join('\n'));
 await context.close();
});

test('generated houses keep opaque curtains and use one shared recipe-declared flue',async()=>{
 const {context,page,errors,consoleErrors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{getDistrictById},{drawBuilding},{ctx},{PALETTE},{BUILDING_RECIPES,resolveBuildingKitRoofEquipment},
   {createTerraceHouseLayout}]=await Promise.all([
   import('/js/district-data.js'),import('/js/draw-environment.js'),
   import('/js/config.js'),import('/js/render-theme.js'),import('/js/building-kit.js'),
   import('/js/terrace-house-layout.js')
  ]);
  const district=getDistrictById('floodline-09');
  const sources=[
   district.buildings.find(item=>item.id==='generated:floodline-09:lower-east-housing'),
   district.buildings.find(item=>item.id==='generated:floodline-09:north-east-depot')
  ];
  const positions=[{x:1,y:3},{x:9,y:3}];
  const houses=sources.map((source,index)=>{
   const dx=positions[index].x-source.x,dy=positions[index].y-source.y;
   return {...source,x:positions[index].x,y:positions[index].y,door:{
    ...source.door,
    threshold:{x:source.door.threshold.x+dx,y:source.door.threshold.y+dy},
    outsideSpawn:{x:source.door.outsideSpawn.x+dx,y:source.door.outsideSpawn.y+dy}
   }};
  });
  const rgb=color=>{
   const canvas=document.createElement('canvas'),sampleContext=canvas.getContext('2d');
   sampleContext.fillStyle=color;sampleContext.fillRect(0,0,1,1);
   return Array.from(sampleContext.getImageData(0,0,1,1).data.slice(0,3)).join(',');
  };
  const sample=(x,y)=>Array.from(ctx.getImageData(Math.round(x*2),Math.round(y*2),1,1).data.slice(0,3)).join(',');
  ctx.save();ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,320,224);
  houses.forEach(house=>drawBuilding(house,{lit:false}));
  const measurements=houses.map(house=>{
   const px=house.x*16,py=house.y*16;
   const layout=createTerraceHouseLayout(house.w*16,house.h*16,house.door.threshold.x-house.x,house.houseVariant);
   return {
    size:house.w+'x'+house.h,
    curtain:sample(px+layout.windows[0].originX+4,py+layout.windowY+6),
    door:sample(px+layout.doorCenterX,py+layout.door.leafY+5),
    roofEquipment:resolveBuildingKitRoofEquipment(BUILDING_RECIPES.terraceHouse,layout).items.map(item=>item.kind)
   };
  });
  ctx.restore();
  return {measurements,curtain:rgb(PALETTE.exterior.streetscape.curtainDark),
   doorPanel:rgb(PALETTE.exterior.streetscape.doorPanel)};
 });
 assert.deepEqual(errors,[],'page should not raise module/runtime errors');
 assert.deepEqual(consoleErrors,[],'page should not log browser console errors');
 assert.deepEqual(result.measurements.map(item=>item.size),['5x4','3x4']);
 for(const item of result.measurements){
  assert.equal(item.curtain,result.curtain,item.size+' sealed house windows should be opaque and dark');
  assert.equal(item.door,result.doorPanel,item.size+' entrance should remain a closed south-facing house door');
  assert.deepEqual(item.roofEquipment,['masonry-chimney'],
   item.size+' authored house uses one recipe-declared masonry flue, not width-driven vents');
 }
 await context.close();
});

test('the game field canvas paints in a real Chromium browser',async()=>{
 const {context,page,errors,consoleErrors}=await openGame();
 await page.waitForFunction(()=>{
  const canvas=document.getElementById('screen');
  const context=canvas?.getContext('2d');
  if(!context||!canvas.width||!canvas.height)return false;
  const {data}=context.getImageData(0,0,canvas.width,canvas.height);
  let paintedPixels=0;
  const colors=new Set();
  for(let i=0;i<data.length;i+=16){
   if(data[i+3]===0)continue;
   paintedPixels++;
   colors.add(data[i]+','+data[i+1]+','+data[i+2]);
  }
  return paintedPixels>500&&colors.size>16;
 },null,{timeout:10000});
 const metrics=await page.evaluate(()=>{
  const canvas=document.getElementById('screen');
  const context=canvas.getContext('2d');
  const {data}=context.getImageData(0,0,canvas.width,canvas.height);
  let paintedPixels=0;
  const colors=new Set();
  for(let i=0;i<data.length;i+=16){
   if(data[i+3]===0)continue;
   paintedPixels++;
   colors.add(data[i]+','+data[i+1]+','+data[i+2]);
  }
  return {width:canvas.width,height:canvas.height,paintedPixels,sampledColors:colors.size};
 });
 assert.deepEqual(errors,[],'game startup should not raise JavaScript exceptions');
 assert.deepEqual(consoleErrors,[],'game startup should not log browser console errors');
 assert.ok(metrics.paintedPixels>500,'game canvas should contain rendered pixels');
 assert.ok(metrics.sampledColors>16,'game canvas should contain varied rendered colours');
 await context.close();
});


test('closed shells use only their recipe-declared roof equipment',async()=>{
 const {context,page,errors,consoleErrors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{getDistrictById,DISTRICT_GENERATION_PLANS},
   {resolveBuildingArchetype},
   {BUILDING_PART_REGISTRY,BUILDING_RECIPES,drawBuildingKit,resolveBuildingKitRoofEquipment,resolveBuildingKitTheme},
   {createTerraceHouseLayout},
   {drawBuilding},
   {ctx},
   {PALETTE}]=await Promise.all([
    import('/js/district-data.js'),
    import('/js/environment-archetypes.js'),
    import('/js/building-kit.js'),
    import('/js/terrace-house-layout.js'),
    import('/js/draw-environment.js'),
    import('/js/config.js'),
    import('/js/render-theme.js')
   ]);
  const district=getDistrictById('floodline-09');
  const plan=DISTRICT_GENERATION_PLANS['floodline-09'];
  const targets=[
   {lot:'mid-west-housing',recipe:'closedResidential',x:1,y:11,w:3,h:4,palette:'residential',equipment:['masonry-chimney']},
   {lot:'lower-west-housing',recipe:'closedResidential',x:8,y:37,w:5,h:4,palette:'residential',equipment:['masonry-chimney']},
   {lot:'mid-west-workshop',recipe:'closedWorkshop',x:8,y:11,w:5,h:4,palette:'workshop',equipment:['rooftop-exhaust','service-duct']},
   {lot:'lower-west-substation',recipe:'closedSubstation',x:1,y:37,w:3,h:4,palette:'substation',equipment:['electrical-service','access-hatch']},
   {lot:'lower-east-market',recipe:'closedMarket',x:28,y:37,w:3,h:4,palette:'market',equipment:[]},
   {lot:'south-east-storage',recipe:'closedStorage',x:28,y:30,w:3,h:3,palette:'storage',equipment:[]}
  ];
  const recipeById=Object.fromEntries(Object.entries(BUILDING_RECIPES).map(([key,value])=>[value.id,key]));
  const output=[];
  for(const target of targets){
   const building=district.buildings.find(item=>item.id==='generated:floodline-09:'+target.lot);
   if(!building)throw new Error('Missing generated shell '+target.lot);
   const archetype=resolveBuildingArchetype(building);
   const recipe=BUILDING_RECIPES[archetype.kitRecipe];
   if(!recipe)throw new Error('Missing recipe '+archetype.kitRecipe);
   const expectedPalette=PALETTE.exterior.buildingKits[target.palette];
   const geometry=createTerraceHouseLayout(building.w*16,building.h*16,
    building.door.threshold.x-building.x,'standard',{mode:'building-kit'});
   const rendered=[];
   for(let attempt=0;attempt<2;attempt++){
    ctx.save();
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
    ctx.setTransform(2,0,0,2,0,0);
    const layout=drawBuildingKit(16,16,building,recipe);
    const roof=resolveBuildingKitRoofEquipment(recipe,layout);
    const sample=(x,y)=>Array.from(ctx.getImageData(Math.round(x*2),Math.round(y*2),1,1).data.slice(0,3)).join(',');
    const rgb=color=>{
     const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
     c.fillStyle=color;c.fillRect(0,0,1,1);
     return Array.from(c.getImageData(0,0,1,1).data.slice(0,3)).join(',');
    };
    rendered.push({
     variant:layout.houseVariant,
     roofEquipment:roof.items.map(item=>item.kind),
     roofIssues:roof.issues,
     wall:(()=>{
      const leftWindows=layout.parts.windows.assemblies.filter(window=>window.left+window.width<=layout.parts.door.frame.start);
      const rightEdge=leftWindows.length?Math.max(...leftWindows.map(window=>window.left+window.width)):layout.parts.wall.x;
      const x=Math.round((rightEdge+layout.parts.door.frame.start)/2);
      return sample(16+x,16+layout.parts.wall.top+1);
     })(),
     darkWindow:sample(16+layout.parts.windows.assemblies.at(-1).originX,
      16+layout.parts.windows.y+6),
     expectedWall:rgb(expectedPalette.siding),
     expectedCurtain:rgb(expectedPalette.curtainDark),
     doorColumn:layout.doorColumn,
     doorCenterX:layout.doorCenterX,
     windowCount:layout.parts.windows.assemblies.length,
     windowWidths:layout.parts.windows.assemblies.map(item=>item.width)
    });
    ctx.restore();
   }
   // Exercise the same drawBuilding dispatch used by the live world renderer.
   ctx.save();
   ctx.setTransform(1,0,0,1,0,0);
   ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
   ctx.setTransform(2,0,0,2,32-building.x*32,24-building.y*32);
   drawBuilding(building,{lit:true});
   ctx.restore();
   output.push({
    ...target,
    building:{id:building.id,x:building.x,y:building.y,w:building.w,h:building.h,
     access:building.access,threshold:building.door.threshold,outsideSpawn:building.door.outsideSpawn,
     showLabel:building.showLabel,hasExteriorLabel:Object.hasOwn(building,'exteriorLabel'),
     hasMapLabel:Object.hasOwn(building,'mapLabel')},
    archetype:{id:archetype.id,form:archetype.form,entranceSide:archetype.entranceSide,hasLegacySignField:Object.hasOwn(archetype,'sign'),kitRecipe:archetype.kitRecipe},
    recipe:{parts:resolveBuildingKitTheme(recipe).parts,sealed:recipe.sealed,
     hasRoofLanguage:Object.hasOwn(recipe,'roofLanguage'),
     hasDistinctPalette:resolveBuildingKitTheme(recipe).palette.streetscape!==PALETTE.exterior.streetscape},
    expectedParts:Object.keys(BUILDING_PART_REGISTRY).sort(),
    layoutDoor:geometry.doorColumn,
    rendered
   });
  }
  return {output,plannedIds:plan.buildingLots.filter(lot=>targets.some(target=>target.lot===lot.id)).map(lot=>lot.id)};
 });
 assert.deepEqual(errors,[],'closed building render should not raise page errors');
 assert.deepEqual(consoleErrors,[],'closed building render should not log console errors');
 assert.deepEqual(result.plannedIds,['mid-west-housing','mid-west-workshop','south-east-storage','lower-west-substation','lower-west-housing','lower-east-market']);
 assert.ok(result.output.every(item=>item.rendered[0].variant==='standard'),
  'roof equipment must come from recipe data, not random width-based variants');
 assert.deepEqual(result.output.map(item=>[item.building.x,item.building.y,item.building.w,item.building.h]),
  [[1,11,3,4],[8,37,5,4],[8,11,5,4],[1,37,3,4],[28,37,3,4],[28,30,3,3]]);
 for(const item of result.output){
  assert.equal(item.building.access,'sealed',item.lot+' remains sealed');
  assert.equal(item.building.showLabel,false,item.lot+' remains unlabelled');
  assert.equal(item.building.hasExteriorLabel,false,item.lot+' has no exterior label');
  assert.equal(item.building.hasMapLabel,false,item.lot+' has no map label');
  assert.equal(item.building.threshold.y,item.building.y+item.building.h,item.lot+' entrance remains south');
  assert.equal(item.building.outsideSpawn.y,item.building.y+item.building.h+1,item.lot+' approach remains south');
  assert.equal(item.archetype.form,'building-kit');
  assert.equal(item.archetype.entranceSide,'south');
  assert.equal(item.archetype.hasLegacySignField,false);
  assert.deepEqual(item.recipe.parts,['roof','wall','windows','door','fittings','steps']);
  assert.equal(item.recipe.sealed,true);
  assert.equal(item.recipe.hasDistinctPalette,true);
  assert.deepEqual(item.expectedParts,['door','fittings','roof','steps','wall','windows']);
  assert.equal(item.rendered.length,2);
  assert.equal(item.rendered[0].variant,item.rendered[1].variant,'roof variation is deterministic per stable building ID');
  assert.deepEqual(item.rendered[0].roofEquipment,item.equipment,item.lot+' uses only its declared equipment');
  assert.deepEqual(item.rendered[0].roofIssues,[]);
  assert.equal(item.recipe.hasRoofLanguage,false,
   item.lot+' leaves roof surface treatment to the Step 4 theme');
  assert.equal(item.rendered[0].wall,item.rendered[0].expectedWall,item.lot+' uses its recipe wall palette');
  assert.equal(item.rendered[0].darkWindow,item.rendered[0].expectedCurtain,item.lot+' curtains stay opaque and dark');
  assert.equal(item.rendered[0].doorColumn,item.building.threshold.x-item.building.x);
  assert.ok(item.rendered[0].windowCount>0);
 }
 await context.close();
});
