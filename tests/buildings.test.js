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
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(baseURL+'/',{waitUntil:'domcontentloaded'});
 await page.locator('#whereText').waitFor({state:'visible'});
 return {context,page,errors};
}


test('building renderers never assign undefined canvas colours across districts, twin facade and test theme',async()=>{
 const {context,page,errors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{DISTRICTS},{drawBuilding,drawStreetComposition,resolveBuildingKitRecipe},
   {BUILDING_THEMES}]=await Promise.all([
   import('/js/district-data.js'),import('/js/draw-environment.js'),import('/js/building-kit.js')
  ]);
  const target=CanvasRenderingContext2D.prototype;
  let owner=target,descriptor;
  while(owner&&!descriptor){
   descriptor=Object.getOwnPropertyDescriptor(owner,'fillStyle');
   if(!descriptor)owner=Object.getPrototypeOf(owner);
  }
  if(!descriptor?.set)throw new Error('Canvas fillStyle setter could not be located');
  const undefinedAssignments=[];
  Object.defineProperty(target,'fillStyle',{
   configurable:true,enumerable:descriptor.enumerable,
   get(){return descriptor.get?.call(this);},
   set(value){
    if(value===undefined)undefinedAssignments.push(new Error().stack?.split('\n').slice(2,5));
    descriptor.set.call(this,value);
   }
  });
  let buildingDraws=0,themeDraws=0,twinDraws=0;
  try{
   for(const district of DISTRICTS){
    for(const building of district.buildings){
     drawBuilding(building,{district});
     buildingDraws++;
    }
    drawStreetComposition(district);
    twinDraws++;
    const house=district.buildings.find(building=>
     resolveBuildingKitRecipe(building).recipe.id==='terrace-house');
    if(house){
     const testTheme={...BUILDING_THEMES.terraceHouse,id:'fill-style-test',
      roofSurface:BUILDING_THEMES.closedWorkshop.roofSurface};
     const testDistrict={...district,rendering:{...district.rendering,
      buildingThemes:{'terrace-house':testTheme}}};
     drawBuilding(house,{district:testDistrict});
     themeDraws++;
     drawStreetComposition(testDistrict);
     twinDraws++;
    }
   }
  }finally{
   if(owner===target)Object.defineProperty(target,'fillStyle',descriptor);
   else delete target.fillStyle;
  }
  return {undefinedAssignments,buildingDraws,themeDraws,twinDraws};
 });
 assert.deepEqual(errors,[],'district buildings must draw without runtime errors');
 assert.ok(result.buildingDraws>0);
 assert.ok(result.themeDraws>0,'the alternate test theme must be rendered');
 assert.ok(result.twinDraws>0,'the authored twin facade must be rendered in both theme modes');
 assert.deepEqual(result.undefinedAssignments,[],'no renderer may assign undefined to CanvasRenderingContext2D.fillStyle');
 await context.close();
});

test('drawBuilding routes optional district recipe themes through both house renderers without changing defaults',async()=>{
 const {context,page,errors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{getCurrentDistrict},{drawBuilding,resolveBuildingKitRecipe},
   {BUILDING_ARCHETYPES},{ctx}]=await Promise.all([
   import('/js/districts.js'),import('/js/draw-environment.js'),
   import('/js/environment-archetypes.js'),import('/js/config.js')
  ]);
  const district=getCurrentDistrict();
  const samples=[
   district.buildings.find(building=>BUILDING_ARCHETYPES[building.archetype].form==='street-house'),
   district.buildings.find(building=>BUILDING_ARCHETYPES[building.archetype].form==='building-kit')
  ].filter(Boolean);
  function signature(building,activeDistrict){
   ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
   drawBuilding(building,{district:activeDistrict});
   const pixels=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data;
   let hash=2166136261;
   for(let index=0;index<pixels.length;index++)hash=Math.imul(hash^pixels[index],16777619);
   return hash>>>0;
  }
  return samples.map(building=>{
   const {recipe}=resolveBuildingKitRecipe(building);
   const noMap={...district,rendering:{...district.rendering}};
   const emptyMap={...district,rendering:{...district.rendering,buildingThemes:{}}};
   const themed={...district,rendering:{...district.rendering,buildingThemes:{[recipe.id]:'closedWorkshop'}}};
   const baseline=signature(building,noMap);
   return {recipe:recipe.id,defaultUnchanged:baseline===signature(building,emptyMap),
    overrideChangesPixels:baseline!==signature(building,themed)};
  });
 });
 assert.deepEqual(errors,[],'both renderers should accept district theme routing');
 assert.equal(result.length,2,'the test needs one street-house and one building-kit example');
 for(const sample of result){
  assert.equal(sample.defaultUnchanged,true,sample.recipe+' with no theme map must render as before');
  assert.equal(sample.overrideChangesPixels,true,sample.recipe+' should use its district recipe theme');
 }
 await context.close();
});

test('required wall condensers fit clear of porch steps and upright rail posts',async()=>{
 const {context,page,errors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{DISTRICTS},{BUILDING_ARCHETYPES},{BUILDING_RECIPES,resolveBuildingKitFittings,
   resolveBuildingKitFrontage},{createTerraceHouseLayout}]=await Promise.all([
   import('/js/district-data.js'),import('/js/environment-archetypes.js'),
   import('/js/building-kit.js'),import('/js/terrace-house-layout.js')
  ]);
  const boxesOverlap=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
  const output=[];
  for(const district of DISTRICTS){
   for(const building of district.buildings){
    const archetype=BUILDING_ARCHETYPES[building.archetype];
    const recipe=BUILDING_RECIPES[archetype.kitRecipe],unit=recipe.frontage?.airConditioner;
    if(!unit)continue;
    const options={...(recipe.layout||{})};
    if(archetype.form!=='street-house')options.mode='building-kit';
    const layout=createTerraceHouseLayout(building.w*16,building.h*16,
     building.door.threshold.x-building.x,building.houseVariant||'standard',options);
    const fittings=resolveBuildingKitFittings(layout,recipe,building);
    const frontage=resolveBuildingKitFrontage(recipe.frontage,layout,recipe);
    const airConditioner=fittings.items.find(item=>item.name==='airConditioner');
    const porchObstacles=frontage.obstacles.filter(item=>item.name.startsWith('porch-'));
    const collisions=airConditioner?porchObstacles.filter(item=>boxesOverlap(airConditioner.bounds,item.box)).map(item=>item.name):[];
    output.push({id:building.id,required:unit.required!==false&&layout.width>=(unit.requiredAtWidth??0),
     hasAirConditioner:Boolean(airConditioner),collisions,issues:[...fittings.issues,...frontage.issues],
     obstacleNames:porchObstacles.map(item=>item.name)});
   }
  }
  const house=output.find(item=>item.id===2);
  return {output,house};
 });
 assert.deepEqual(errors,[],'fitting resolution should complete without runtime errors');
 assert.ok(result.output.length>0);
 for(const building of result.output){
  assert.deepEqual(building.collisions,[],building.id+' AC must clear every step and rail obstacle');
  assert.deepEqual(building.issues,[],building.id+' required fittings must remain placeable');
  if(building.required)assert.equal(building.hasAirConditioner,true,building.id+' must retain its required AC');
 }
 assert.ok(result.house.obstacleNames.includes('porch-landing'));
 assert.ok(result.house.obstacleNames.includes('porch-rail-post-left'));
 assert.ok(result.house.obstacleNames.includes('porch-rail-post-right'));
 await context.close();
});

test('theme-independent roof equipment and measured components fit every recipe and current building',async()=>{
 const {context,page,errors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{getCurrentDistrict},{BUILDING_ARCHETYPES},{BUILDING_RECIPES,BUILDING_PART_REGISTRY,
   BUILDING_THEMES,ROOF_EQUIPMENT_MATRIX,resolveBuildingKitTheme,
   resolveBuildingKitRoofEquipment,resolveBuildingKitFittings},{createTerraceHouseLayout}]=await Promise.all([
   import('/js/districts.js'),import('/js/environment-archetypes.js'),import('/js/building-kit.js'),
   import('/js/terrace-house-layout.js')
  ]);
  const {PALETTE}=await import('/js/render-theme.js');
  const equipmentPalette=['roofDetailShadow','roofDetailMetal','roofDetailHighlight']
   .every(token=>typeof PALETTE.exterior.streetscape[token]==='string');
  const district=getCurrentDistrict(),issues=[],footprints=[...new Map(district.buildings.map(building=>[
   building.w+'x'+building.h,{w:building.w,h:building.h}
  ])).values()];
  for(const [name,recipe] of Object.entries(BUILDING_RECIPES)){
   if(!Array.isArray(recipe.roofEquipment)||Object.hasOwn(recipe,'roofLanguage')){
    issues.push({recipe:name,issue:'recipe must declare equipment only; roof surface belongs to the theme'});
    continue;
   }
   for(const footprint of footprints){
    const column=footprint.w===3?1:Math.floor(footprint.w/2);
    const layout=createTerraceHouseLayout(footprint.w*16,footprint.h*16,column,'standard',
     {...(recipe.layout||{}),mode:'building-kit'});
    const resolved=resolveBuildingKitRoofEquipment(recipe,layout);
    for(const problem of resolved.issues)issues.push({recipe:name,footprint,problem});
    const overlaps=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
    for(let i=0;i<resolved.items.length;i++){
     const item=resolved.items[i],box=item.bounds;
     if(box.left<resolved.zone.left||box.top<resolved.zone.top||
        box.right>resolved.zone.right||box.bottom>resolved.zone.bottom){
      issues.push({recipe:name,footprint,part:item.name,issue:'outside measured zone'});
     }
     for(let j=i+1;j<resolved.items.length;j++){
      if(overlaps(box,resolved.items[j].bounds))issues.push({recipe:name,footprint,
       part:item.name,issue:'collides with '+resolved.items[j].name});
     }
    }
   }
  }
  const actual=[];
  for(const building of district.buildings){
   const archetype=BUILDING_ARCHETYPES[building.archetype],recipe=BUILDING_RECIPES[archetype.kitRecipe];
   const layout=createTerraceHouseLayout(building.w*16,building.h*16,
    building.door.threshold.x-building.x,building.houseVariant||'standard',
    {...(recipe.layout||{}),...(archetype.form==='street-house'?{}:{mode:'building-kit'})});
   const roof=resolveBuildingKitRoofEquipment(recipe,layout);
   const fittings=resolveBuildingKitFittings(layout,recipe,building);
   if(roof.issues.length)issues.push({building:building.id,roof:roof.issues});
   if(fittings.issues.length)issues.push({building:building.id,fittings:fittings.issues});
   actual.push({id:building.id,recipe:recipe.id,roofKinds:roof.items.map(item=>item.kind),
    fittings:fittings.items.map(item=>item.name),omitted:fittings.omitted});
  }
  return {
   recipeCount:Object.keys(BUILDING_RECIPES).length,
   matrixHasOnlyEquipment:Object.values(ROOF_EQUIPMENT_MATRIX).every(entry=>
    Array.isArray(entry.equipment)&&!Object.hasOwn(entry,'language')),
   equipmentPalette,
   emptyRoofs:Object.entries(BUILDING_RECIPES).filter(([,recipe])=>recipe.roofEquipment.length===0).map(([name])=>name),
   recipeMatrix:ROOF_EQUIPMENT_MATRIX,
   footprintCount:footprints.length,actual,issues
  };
 });
 assert.deepEqual(errors,[],'page should not raise module/runtime errors');
 assert.equal(result.recipeCount,13);
 assert.equal(result.matrixHasOnlyEquipment,true,'the recipe matrix must select attachments, never roof texture');
 assert.equal(result.equipmentPalette,true,'all shared equipment renderers need defined base metal/shadow/highlight colours');
 assert.ok(result.emptyRoofs.includes('shopfront'),'the kiosk roof remains deliberately bare');
 assert.ok(result.emptyRoofs.includes('closedStorage'),'the storage-shell roof remains deliberately bare');
 assert.ok(result.footprintCount>=2);
 assert.deepEqual(result.issues,[]);
 const house=result.actual.find(item=>item.recipe==='terrace-house');
 assert.ok(house?.fittings.includes('airConditioner'),'authored house recipe must resolve a wall condenser');
 await context.close();
});

test('registered building parts measure their footprints and theme swaps preserve layout and fit',async()=>{
 const {context,page,errors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{BUILDING_PART_REGISTRY,BUILDING_THEMES,BUILDING_RECIPES,resolveBuildingKitTheme,
   resolveBuildingKitRoofEquipment,resolveBuildingKitFittings,drawBuildingKit},
   {getCurrentDistrict},{ctx},{PALETTE}]=await Promise.all([
   import('/js/building-kit.js'),import('/js/districts.js'),import('/js/config.js'),import('/js/render-theme.js')
  ]);
  const building=getCurrentDistrict().buildings.find(item=>item.archetype==='floodline-street-house');
  const recipe=BUILDING_RECIPES.terraceHouse,theme=resolveBuildingKitTheme(recipe);
  const layoutOptions={...(recipe.layout||{}),mode:'building-kit'};
  const {createTerraceHouseLayout}=await import('/js/terrace-house-layout.js');
  const layout=createTerraceHouseLayout(building.w*16,building.h*16,
   building.door.threshold.x-building.x,'standard',layoutOptions);
  const measured=Object.entries(BUILDING_PART_REGISTRY).map(([name,part])=>{
   const boxes=part.measure(layout,recipe,building);
   return {name,boxes};
  });
  const alternate={
   ...theme,id:'step4-test-corrugated',
   palette:{...theme.palette,streetscape:{...PALETTE.exterior.buildingKits.workshop}},
   roofSurface:{family:'corrugated',ribPitch:3,wearMarks:8}
  };
  const roof=resolveBuildingKitRoofEquipment(recipe,layout);
  const fittings=resolveBuildingKitFittings(layout,recipe,building);
  const width=ctx.canvas.width,height=ctx.canvas.height;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,width,height);
  const firstLayout=drawBuildingKit(40,40,building,recipe,theme);
  const first=ctx.getImageData(20,20,140,120).data;
  ctx.clearRect(0,0,width,height);
  const secondLayout=drawBuildingKit(40,40,building,recipe,alternate);
  const second=ctx.getImageData(20,20,140,120).data;
  ctx.restore();
  let pixelDifferences=0;
  for(let i=0;i<first.length;i++)if(first[i]!==second[i])pixelDifferences++;
  return {
   themeCount:Object.keys(BUILDING_THEMES).length,
   themeFamilies:[...new Set(Object.values(BUILDING_THEMES).map(item=>item.roofSurface.family))].sort(),
   registry:Object.keys(BUILDING_PART_REGISTRY).sort(),
   measured,firstLayout,secondLayout,
   roofEquipment:roof.items.map(item=>item.kind),roofIssues:roof.issues,
   fittingItems:fittings.items.map(item=>({name:item.name,bounds:item.bounds})),
   fittingIssues:fittings.issues,pixelDifferences
  };
 });
 assert.deepEqual(errors,[],'theme rendering should not raise browser errors');
 assert.equal(result.themeCount,Object.keys(result.registry).length+12);
 assert.deepEqual(result.registry,['door','fittings','roof','steps','wall','windows']);
 assert.deepEqual(result.themeFamilies,['corrugated','parapet','shingle','slate','standing-seam']);
 assert.ok(result.measured.every(part=>Array.isArray(part.boxes)&&
  part.boxes.every(box=>[box.x,box.y,box.width,box.height].every(Number.isFinite)&&
   box.width>0&&box.height>0)), 'every registered part must expose positive measured pixel bounds');
 assert.deepEqual(result.roofIssues,[]);
 assert.deepEqual(result.fittingIssues,[]);
 assert.deepEqual(result.roofEquipment,['masonry-chimney']);
 assert.deepEqual(result.firstLayout,result.secondLayout,'theme changes must not change layout geometry');
 assert.ok(result.pixelDifferences>0,'alternate roof material and palette must visibly change rendered pixels');
 await context.close();
});

test('modular terrace houses keep fixed windows, tile-aligned doors and contained steps',async()=>{
 const {context,page,errors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{drawBuilding},{getCurrentDistrict},{ctx},{PALETTE},{createTerraceHouseLayout}]=await Promise.all([
   import('/js/draw-environment.js'),import('/js/districts.js'),import('/js/config.js'),
   import('/js/render-theme.js'),import('/js/terrace-house-layout.js')
  ]);
  const template=getCurrentDistrict().buildings.find(building=>building.id===2);
  const specs=[
   {id:'test:house-3x3',x:1,y:3,w:3,h:3,column:0},
   {id:'test:house-3x4-left',x:6,y:3,w:3,h:4,column:0},
   {id:'test:house-3x4-right',x:10,y:3,w:3,h:4,column:2},
   {id:'test:house-offset-door',x:15,y:3,w:5,h:4,column:1}
  ];
  const houses=specs.map(item=>({...template,id:item.id,x:item.x,y:item.y,w:item.w,h:item.h,access:'sealed',door:{
   ...template.door,
   threshold:{x:item.x+item.column,y:item.y+item.h},
   outsideSpawn:{x:item.x+item.column,y:item.y+item.h+1}
  }}));
  const sample=(x,y)=>Array.from(ctx.getImageData(Math.round(x*2),Math.round(y*2),1,1).data.slice(0,3)).join(',');
  const rgb=color=>{
   const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
   c.fillStyle=color;c.fillRect(0,0,1,1);
   return Array.from(c.getImageData(0,0,1,1).data.slice(0,3)).join(',');
  };
  ctx.save();ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,ctx.canvas.width/2,ctx.canvas.height/2);
  const before=ctx.getTransform(),alphaBefore=ctx.globalAlpha,compositeBefore=ctx.globalCompositeOperation;
  houses.forEach(house=>drawBuilding(house,{lit:false}));
  const after=ctx.getTransform();
  const measurements=houses.map(house=>{
   const layout=createTerraceHouseLayout(house.w*16,house.h*16,house.door.threshold.x-house.x,house.houseVariant||'standard');
   const px=house.x*16,py=house.y*16;
   return {
    size:house.w+'x'+house.h,
    doorPanel:sample(px+layout.doorCenterX,py+layout.door.leafY+5),
    step:sample(px+layout.doorCenterX,py+layout.stair.stepY+1),
    darkWindow:sample(px+layout.windows[0].originX+4,py+layout.windowY+6),
    windowCount:layout.windows.length,
    windowWidth:layout.windows[0].width,
    doorColumn:layout.doorColumn,
    doorLeafWidth:layout.door.leafWidth,
    doorLeafBounds:[layout.door.leaf.start,layout.door.leaf.end],
    doorOuterWallReveal:layout.door.outerWallReveal,
    stairBounds:[layout.stair.left,layout.stair.left+layout.stair.width],
    railBounds:layout.stair.rails.map(rail=>[rail.x,rail.x+(rail.width??4)])
   };
  });
  ctx.restore();
  return {
   measurements,
   expected:{doorPanel:rgb(PALETTE.exterior.streetscape.doorPanel),step:rgb(PALETTE.exterior.streetscape.step),curtain:rgb(PALETTE.exterior.streetscape.curtainDark)},
   transformBefore:[before.a,before.b,before.c,before.d,before.e,before.f],
   transformAfter:[after.a,after.b,after.c,after.d,after.e,after.f],
   alphaBefore,alphaAfter:ctx.globalAlpha,compositeBefore,compositeAfter:ctx.globalCompositeOperation
  };
 });
 assert.deepEqual(errors,[],'page should not raise module/runtime errors');
 assert.deepEqual(result.measurements.map(item=>item.size),['3x3','3x4','3x4','5x4']);
 for(const item of result.measurements){
  assert.equal(item.doorPanel,result.expected.doorPanel,`${item.size} door remains centred on its configured entrance tile`);
  assert.equal(item.step,result.expected.step,`${item.size} steps align with the door`);
  assert.equal(item.windowWidth,item.size.startsWith('3x')?21:20,`${item.size} window width matches its footprint`);
  if(item.size.startsWith('3x')){
   assert.equal(item.doorLeafWidth,10,'3-wide door is visibly wider');
   const tileStart=item.doorColumn*16;
   assert.ok(item.doorLeafBounds[0]>=tileStart&&item.doorLeafBounds[1]<=tileStart+16,'wider door leaf stays within its entrance tile');
   assert.equal(item.doorOuterWallReveal,3,'3-wide frame leaves an outer wall/brick strip');
  }
  assert.equal(item.darkWindow,result.expected.curtain,`${item.size} sealed windows remain dark and opaque`);
  assert.ok(item.stairBounds[0]>=0&&item.stairBounds[1]<=item.size.split('x')[0]*16,`${item.size} steps stay inside the footprint`);
  assert.ok(item.railBounds.every(([left,right])=>left>=0&&right<=item.size.split('x')[0]*16),`${item.size} rails stay inside the footprint`);
 }
 assert.equal(result.measurements[0].windowCount,1);
 assert.equal(result.measurements[0].doorColumn,0);
 assert.equal(result.measurements[1].windowCount,1);
 assert.equal(result.measurements[1].doorColumn,0);
 assert.equal(result.measurements[2].windowCount,1);
 assert.equal(result.measurements[2].doorColumn,2);
 assert.equal(result.measurements[1].railBounds.length,2);
 assert.equal(result.measurements[2].railBounds.length,2);
 assert.deepEqual(result.transformAfter,result.transformBefore,'renderer restores the caller canvas transform');
 assert.equal(result.alphaAfter,result.alphaBefore,'renderer restores global alpha');
 assert.equal(result.compositeAfter,result.compositeBefore,'renderer restores compositing mode');
 await context.close();
});

test('the authored 5×4 house and its twin share the redesigned roof and wall condenser',async()=>{
 const {context,page,errors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{drawBuilding},{getCurrentDistrict},{ctx,rows,T},{BUILDING_RECIPES,resolveBuildingKitFittings,
   resolveBuildingKitRoofEquipment},{createTerraceHouseLayout}]=await Promise.all([
   import('/js/draw-environment.js'),import('/js/districts.js'),import('/js/config.js'),
   import('/js/building-kit.js'),import('/js/terrace-house-layout.js')
  ]);
  const source=getCurrentDistrict().buildings.find(building=>building.archetype==='floodline-street-house');
  const recipe=BUILDING_RECIPES.terraceHouse;
  const houses=[5,11].map(x=>({...source,x,y:4,w:5,h:4,access:'sealed',
   door:{...source.door,threshold:{x:x+2,y:8},outsideSpawn:{x:x+2,y:9}}}));
  ctx.canvas.height=rows*T*2;
  ctx.save();ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,ctx.canvas.width/2,ctx.canvas.height/2);
  const output=houses.map(house=>{
   const layout=createTerraceHouseLayout(80,64,2);
   const fittings=resolveBuildingKitFittings(layout,recipe,house);
   const roof=resolveBuildingKitRoofEquipment(recipe,layout);
   const ac=fittings.items.find(item=>item.name==='airConditioner');
   drawBuilding(house,{lit:false});
   const pixel=ac?Array.from(ctx.getImageData(Math.round((house.x*16+ac.bounds.left+9)*2),
    Math.round((house.y*16+ac.bounds.top+5)*2),1,1).data):null;
   return {ac:ac?.bounds??null,roofKinds:roof.items.map(item=>item.kind),pixel,
    layout:{doorColumn:layout.doorColumn,windowCount:layout.windows.length,wallTop:layout.wall.top}};
  });
  ctx.restore();
  return output;
 });
 assert.deepEqual(errors,[],'house and twin must render without browser errors');
 assert.equal(result.length,2);
 for(const house of result){
  assert.ok(house.ac,'the shared fit system must place the wall condenser on both houses');
  assert.deepEqual(house.roofKinds,['masonry-chimney']);
  assert.ok(house.pixel&&house.pixel[3]>0,'the condenser face must paint visible pixels');
  assert.equal(house.layout.doorColumn,2);
 }
 assert.deepEqual(result[0].ac,result[1].ac,'the twin uses the same measured component slot');
 await context.close();
});

test('roof component resolver reports empty, required, optional and colliding placements',async()=>{
 const {context,page,errors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{BUILDING_RECIPES,resolveBuildingKitRoofEquipment},{createTerraceHouseLayout}]=await Promise.all([
   import('/js/building-kit.js'),import('/js/terrace-house-layout.js')
  ]);
  const layout=createTerraceHouseLayout(80,64,2);
  const resolve=roofEquipment=>resolveBuildingKitRoofEquipment({...BUILDING_RECIPES.terraceHouse,
   roofEquipment},layout);
  const empty=resolve([]);
  const required=resolve([{kind:'skylight',width:200,height:20,x:0,y:0,name:'too-wide',required:true}]);
  const optional=resolve([{kind:'skylight',width:200,height:20,x:0,y:0,name:'optional-too-wide',required:false}]);
  const collision=resolve([
   {kind:'access-hatch',width:12,height:8,x:0.2,y:0.2,name:'first',required:true},
   {kind:'vent-stack',width:8,height:8,x:0.2,y:0.2,name:'second',required:true}
  ]);
  const canopyCollision=resolveBuildingKitRoofEquipment({
   roofEquipment:[{kind:'service-duct',width:18,height:7,x:0.2,y:1,name:'duct-under-canopy',required:true}],
   frontage:{platformCanopy:{height:4,overhang:4}}
  },layout);
  const missing=resolveBuildingKitRoofEquipment({},layout);
  return {empty,required,optional,collision,canopyCollision,missing};
 });
 assert.deepEqual(errors,[]);
 assert.deepEqual(result.empty.items,[]);
 assert.deepEqual(result.empty.issues,[]);
 assert.equal(result.required.issues.length,1);
 assert.equal(result.optional.issues.length,0);
 assert.equal(result.optional.omitted.length,1);
 assert.equal(result.collision.issues.length,1);
 assert.equal(result.canopyCollision.issues.length,1);
 assert.match(result.canopyCollision.issues[0].issue,/platform canopy/);
 assert.equal(result.missing.issues.length,1);
 assert.match(result.missing.issues[0].issue,/explicitly declare roofEquipment/);
 await context.close();
});

test('Archive, Clinic and Station use measured roof systems without changing room entrances',async()=>{
 const {context,page,errors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{drawBuilding},{getCurrentDistrict},{BUILDING_RECIPES,resolveBuildingKitRoofEquipment,
   resolveBuildingKitFittings},{createTerraceHouseLayout}]=await Promise.all([
   import('/js/draw-environment.js'),import('/js/districts.js'),import('/js/building-kit.js'),
   import('/js/terrace-house-layout.js')
  ]);
  const district=getCurrentDistrict(),targets=[
   {id:3,key:'archive',expected:['solar-array','service-duct'],fittings:['plaque']},
   {id:1,key:'clinic',expected:['skylight','rooftop-exhaust'],fittings:['lightbox','awning']},
   {id:0,key:'station',expected:['rooftop-exhaust','antenna'],
    fittings:['platformCanopy','stationClock','departureBoard','plaque']}
  ];
  const output=[];
  for(const target of targets){
   const source=district.buildings.find(building=>building.id===target.id);
   const building={...source,access:'open'};
   const recipe=BUILDING_RECIPES[target.key];
   const layout=createTerraceHouseLayout(building.w*16,building.h*16,
    building.door.threshold.x-building.x,'standard',{...(recipe.layout||{}),mode:'building-kit'});
   const roof=resolveBuildingKitRoofEquipment(recipe,layout);
   const fittings=resolveBuildingKitFittings(layout,recipe,building);
   drawBuilding(building,{lit:true});
   output.push({key:target.key,expected:target.expected,kinds:roof.items.map(item=>item.kind),
    equipment:roof.items.map(item=>({name:item.name,bounds:item.bounds})),
    frontage:fittings.items.map(item=>({name:item.name,slot:item.slot,bounds:item.bounds})),doorFrame:layout.parts.door.frame,roofIssues:roof.issues,fittingIssues:fittings.issues,
    footprint:{x:building.x,y:building.y,w:building.w,h:building.h},
    door:building.door,room:building.room});
  }
  return output;
 });
 assert.deepEqual(errors,[],'all three buildings should draw without runtime errors');
 assert.equal(result.length,3);
 for(const building of result){
  assert.deepEqual(building.kinds,building.expected,building.key+' roof equipment');
  assert.deepEqual(building.roofIssues,[]);
  assert.deepEqual(building.fittingIssues,[]);
  assert.equal(building.door.threshold.y,building.footprint.y+building.footprint.h,building.key+' entrance stays south-facing');
  assert.equal(building.door.outsideSpawn.y,building.footprint.y+building.footprint.h+1,building.key+' outside spawn stays south of the building');
  assert.ok(building.room,'existing room data remains present');
 }
 assert.ok(result.find(item=>item.key==='archive').frontage.some(item=>item.name==='plaque'));
 const archiveLamp=result.find(item=>item.key==='archive').frontage.find(item=>item.name==='wallLamp');
 assert.ok(archiveLamp,'archive frontage retains its wall lamp');
 assert.equal(archiveLamp.slot,'besideDoorLeft');
 assert.ok(archiveLamp.bounds.right<=result.find(item=>item.key==='archive').doorFrame.start,'archive lamp stays left of the entrance');
 assert.equal(archiveLamp.bounds.right-archiveLamp.bounds.left,6);
 assert.equal(archiveLamp.bounds.bottom-archiveLamp.bounds.top,8);
 assert.ok(result.find(item=>item.key==='clinic').frontage.some(item=>item.name==='lightbox'));
 const clinicLamp=result.find(item=>item.key==='clinic').frontage.find(item=>item.name==='wallLamp');
 assert.ok(clinicLamp,'clinic frontage retains its wall lamp');
 assert.equal(clinicLamp.slot,'besideDoorLeft');
 assert.ok(clinicLamp.bounds.right<=result.find(item=>item.key==='clinic').doorFrame.start,'clinic lamp stays left of the entrance');
 assert.equal(clinicLamp.bounds.right-clinicLamp.bounds.left,6);
 assert.equal(clinicLamp.bounds.bottom-clinicLamp.bounds.top,8);
 assert.ok(result.find(item=>item.key==='station').frontage.some(item=>item.name==='departureBoard'));
 await context.close();
});

test('all generated Floodline buildings have south doors and the six closed shells have no labels',async()=>{
 const {context,page,errors}=await openGame();
 const result=await page.evaluate(async()=>{
  const {getCurrentDistrict}=await import('/js/districts.js');
  return getCurrentDistrict().buildings.filter(building=>String(building.id).startsWith('generated:')).map(building=>({
   id:building.id,x:building.x,y:building.y,w:building.w,h:building.h,
   threshold:building.door.threshold,outsideSpawn:building.door.outsideSpawn,
   showLabel:building.showLabel,hasExteriorLabel:Object.hasOwn(building,'exteriorLabel'),
   hasMapLabel:Object.hasOwn(building,'mapLabel')
  }));
 });
 assert.deepEqual(errors,[]);
 assert.ok(result.length>0);
 for(const building of result){
  assert.equal(building.threshold.y,building.y+building.h,building.id+' threshold must be south');
  assert.equal(building.outsideSpawn.y,building.y+building.h+1,building.id+' approach must be south');
 }
 const closed=['mid-west-workshop','lower-west-housing','mid-west-housing','lower-west-substation','lower-east-market','south-east-storage'];
 for(const id of closed){
  const building=result.find(item=>item.id.endsWith(':'+id));
  assert.ok(building,'missing '+id);
  assert.equal(building.showLabel,false);
  assert.equal(building.hasExteriorLabel,false);
  assert.equal(building.hasMapLabel,false);
 }
 await context.close();
});
