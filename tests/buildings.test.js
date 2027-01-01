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

test('building zones and slots fit every building sign and fitting',async()=>{
 const {context,page,errors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{getCurrentDistrict},{BUILDING_ARCHETYPES},{BUILDING_RECIPES,resolveBuildingKitFittings},{createTerraceHouseLayout}]=await Promise.all([
   import('/js/districts.js'),import('/js/environment-archetypes.js'),
   import('/js/building-kit.js'),import('/js/terrace-house-layout.js')
  ]);
  const district=getCurrentDistrict(),issues=[],actualFittings={};
  const overlaps=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
  const inspect=(label,widthTiles,depthTiles,column,variant,options,recipe={},building={})=>{
   const layout=createTerraceHouseLayout(widthTiles*16,depthTiles*16,column,variant,options);
   const roof=layout.parts.roof.geometry,wall=layout.parts.wall;
   const roofBottom=roof.bottom;
   const windows=layout.parts.windows.assemblies.map(window=>({
    left:window.left,right:window.left+window.width,
    top:layout.parts.windows.y-layout.parts.windows.topInset,
    bottom:layout.parts.windows.y+layout.parts.windows.bottomExtent
   }));
   const door=layout.parts.door;
   const doorBox={left:door.frame.start,right:door.frame.end,top:door.frameY,bottom:door.frameY+door.frameHeight};
   const check=(part,box)=>{
    if(box.top<roofBottom)issues.push({label,footprint:widthTiles+'x'+depthTiles,part,issue:'overlaps roof',top:box.top,roofBottom});
    if(box.bottom>layout.height)issues.push({label,footprint:widthTiles+'x'+depthTiles,part,issue:'extends below ground',bottom:box.bottom,ground:layout.height});
    if(box.left<0||box.right>layout.width)issues.push({label,footprint:widthTiles+'x'+depthTiles,part,issue:'extends beyond side walls',left:box.left,right:box.right,width:layout.width});
   };
   if(!layout.approvedFiveByFour&&wall.top!==roofBottom){
    issues.push({label,footprint:widthTiles+'x'+depthTiles,part:'wall',issue:'wall band does not start at roof bottom',top:wall.top,roofBottom});
   }
   if(!layout.approvedFiveByFour&&(wall.top+wall.height!==wall.brickTop||wall.brickTop+wall.brickHeight>wall.bottom)){
    issues.push({label,footprint:widthTiles+'x'+depthTiles,part:'wall',issue:'wall band exceeds ground or brick boundary'});
   }
   if(!layout.approvedFiveByFour&&windows.some(box=>overlaps(box,doorBox))){
    issues.push({label,footprint:widthTiles+'x'+depthTiles,part:'window/door',issue:'horizontal or vertical overlap'});
   }
   windows.forEach((box,index)=>check('window-'+index,box));
   check('door',doorBox);
   const fittings=resolveBuildingKitFittings(layout,recipe,building);
   fittings.issues.forEach(issue=>issues.push({label,footprint:widthTiles+'x'+depthTiles,...issue}));
   const named=[...windows.map((box,index)=>({name:'window-'+index,box})),{name:'door',box:doorBox}];
   for(const item of fittings.items){
    const {name,slot,bounds}=item;
    const isCanopy=name==='platformCanopy';
    if(bounds.top<roof.top||bounds.bottom>layout.height+22){
     issues.push({label,footprint:widthTiles+'x'+depthTiles,part:name,issue:'fitting leaves vertical structure/ground band',bounds});
    }
    if(!isCanopy&&(bounds.left<0||bounds.right>layout.width)){
     issues.push({label,footprint:widthTiles+'x'+depthTiles,part:name,issue:'fitting extends beyond side walls',bounds});
    }
    if(isCanopy&&(bounds.top<roof.top||bounds.bottom>layout.height)){
     issues.push({label,footprint:widthTiles+'x'+depthTiles,part:name,issue:'canopy outside its vertical structure band',bounds});
    }
    if(slot==='roofSign'&&(bounds.top<roof.top||bounds.bottom>roof.bottom)){
     issues.push({label,footprint:widthTiles+'x'+depthTiles,part:name,issue:'roof sign leaves roof slot',bounds,roof});
    }
    if(slot==='doorAwning'&&(bounds.top<wall.top||bounds.bottom>wall.brickTop)){
     issues.push({label,footprint:widthTiles+'x'+depthTiles,part:name,issue:'awning leaves door-awning slot',bounds,wall});
    }
    if(slot==='wallLow'&&(bounds.top<wall.top||bounds.bottom>wall.bottom)){
     issues.push({label,footprint:widthTiles+'x'+depthTiles,part:name,issue:'low fitting leaves wall zone',bounds,wall});
    }
    if((slot==='besideDoorLeft'||slot==='besideDoorRight')&&(bounds.top<wall.top||bounds.bottom>wall.brickTop)){
     issues.push({label,footprint:widthTiles+'x'+depthTiles,part:name,issue:'side fitting leaves upper wall band',bounds,wall});
    }
    for(const obstacle of named){
     if(overlaps(bounds,obstacle.box)&&!(item.layeredWith||[]).includes(obstacle.name)){
      issues.push({label,footprint:widthTiles+'x'+depthTiles,part:name,issue:'overlaps '+obstacle.name,bounds,obstacle:obstacle.box});
     }
    }
    for(const support of item.supports||[]){
     if(support.left<0||support.right>layout.width||support.top<0||support.bottom>layout.height){
      issues.push({label,footprint:widthTiles+'x'+depthTiles,part:name,issue:'canopy support leaves building bounds',support});
     }
    }
   }
   for(let i=0;i<fittings.items.length;i++){
    for(let j=i+1;j<fittings.items.length;j++){
     const a=fittings.items[i],b=fittings.items[j];
     if(overlaps(a.bounds,b.bounds)&&!(a.layeredWith||[]).includes(b.name)&&!(b.layeredWith||[]).includes(a.name)){
      issues.push({label,footprint:widthTiles+'x'+depthTiles,part:a.name,issue:'overlaps fitting '+b.name,first:a.bounds,second:b.bounds});
     }
    }
   }
   actualFittings[label]=fittings.items.map(({name,slot,bounds})=>({name,slot,bounds}));
  };
  const buildings=district.buildings;
  for(const building of buildings){
   const archetype=BUILDING_ARCHETYPES[building.archetype];
   const recipe=BUILDING_RECIPES[archetype.kitRecipe];
   const options=archetype.form==='street-house'?{}:{...(recipe.layout||{}),mode:'building-kit'};
   inspect('building:'+building.id,building.w,building.h,
    building.door.threshold.x-building.x,building.houseVariant||'standard',options,recipe,building);
  }
  const footprints=[...new Map(buildings.map(building=>[
   building.w+'x'+building.h,{w:building.w,h:building.h}
  ])).values()];
  for(const [recipeName,recipe] of Object.entries(BUILDING_RECIPES)){
   for(const footprint of footprints){
    const column=footprint.w===3?0:Math.floor(footprint.w/2);
    inspect('recipe:'+recipeName,footprint.w,footprint.h,column,'standard',
     {...(recipe.layout||{}),mode:'building-kit'},recipe,{exteriorLabel:recipeName.toUpperCase(),showLabel:true});
   }
  }
  const missingRequired=[];
  const twin=district.streetScene?.facades?.find(facade=>facade.id==='twin-house');
  if(twin){
   const source=buildings.find(building=>building.id===twin.copyOf);
   const archetype=BUILDING_ARCHETYPES[source.archetype],recipe=BUILDING_RECIPES[archetype.kitRecipe];
   inspect('facade:'+twin.id,source.w,source.h,
    source.door.threshold.x-source.x,source.houseVariant||'standard',{},recipe,source);
  }
  for(const building of buildings){
   const archetype=BUILDING_ARCHETYPES[building.archetype],recipe=BUILDING_RECIPES[archetype.kitRecipe];
   for(const [name,part] of Object.entries(recipe.frontage||{})){
    if(part.required===false||building.w*16<(part.requiredAtWidth??0))continue;
    if(!actualFittings['building:'+building.id].some(fitting=>fitting.name===name)){
     missingRequired.push({building:building.id,part:name});
    }
   }
  }
  return {buildingCount:buildings.length,recipeCount:Object.keys(BUILDING_RECIPES).length,
   footprintCount:footprints.length,issues,missingRequired,actualFittings};
 });
 assert.deepEqual(errors,[],'slot inspection should not raise browser errors');
 assert.deepEqual(result.missingRequired,[],'required fittings on actual buildings must be placed');
 assert.deepEqual(result.issues,[],'all district buildings, recipes and supported footprints must fit every sign and fitting: '+JSON.stringify(result.issues));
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
  assert.equal(item.windowWidth,item.size.startsWith('3x')?21:25,`${item.size} window width matches its footprint`);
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

test('approved 5×4 terrace house remains pixel-identical in lit and dark states',async()=>{
 const {context,page,errors}=await openGame();
 const hashes=await page.evaluate(async()=>{
  const [{drawBuilding},{getCurrentDistrict},{ctx,rows,T}]=await Promise.all([
   import('/js/draw-environment.js'),import('/js/districts.js'),import('/js/config.js')
  ]);
  // Keep this approved whole-canvas rendering snapshot independent of the live
  // viewport size; fullscreen fitting may change the backing height after startup.
  ctx.canvas.height=rows*T*2;
  ctx.setTransform(2,0,0,2,0,0);
  ctx.imageSmoothingEnabled=false;
  const source=getCurrentDistrict().buildings.find(building=>building.id===2);
  const house={...source,x:5,y:3,w:5,h:4,door:{...source.door,threshold:{x:7,y:7},outsideSpawn:{x:7,y:8}}};
  const output={};
  for(const lit of [true,false]){
   ctx.save();ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,ctx.canvas.width/2,ctx.canvas.height/2);
   drawBuilding({...house,access:lit?'open':'sealed'},{lit});
   const pixels=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data;
   const digest=await crypto.subtle.digest('SHA-256',pixels);
   output[lit?'lit':'dark']=Array.from(new Uint8Array(digest)).map(value=>value.toString(16).padStart(2,'0')).join('');
   ctx.restore();
  }
  return output;
 });
 assert.deepEqual(errors,[],'5×4 baseline render should not raise browser errors');
 assert.deepEqual(hashes,{
  lit:'f602c125babc10e4e20ec9fd6b5a6485ca98ba44f905e8aa86987aa2c9a10809',
  dark:'e91043a5739bcdcfeddfd29daff92ceb265f2952b23ec66315aa1b0942bbc61a'
 },'the original 5×4 lit and dark house pixels must remain unchanged');
 await context.close();
});


test('terrace-house recipe composes pixel-sized kit parts for every configured footprint',async()=>{
 const {context,page,errors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{BUILDING_KIT_PARTS,BUILDING_RECIPES},{createTerraceHouseLayout},{getCurrentDistrict},{PALETTE}]=await Promise.all([
   import('/js/building-kit.js'),import('/js/terrace-house-layout.js'),
   import('/js/districts.js'),import('/js/render-theme.js')
  ]);
  const recipe=BUILDING_RECIPES.terraceHouse;
  const district=getCurrentDistrict();
  const sizes=[...new Set(district.buildings.map(building=>building.w+'x'+building.h))];
  const footprints=sizes.map(size=>{
   const [width,depth]=size.split('x').map(Number);
   const column=width===3?0:Math.floor(width/2);
   const layout=createTerraceHouseLayout(width*16,depth*16,column);
   return {
    width,depth,
    partKeys:Object.keys(layout.parts).sort(),
    roofHeight:layout.parts.roof.geometry.height,
    wallWidth:layout.parts.wall.width,
    windowY:layout.parts.windows.y,
    doorFrameWidth:layout.parts.door.frameWidth,
    stepDepth:layout.parts.steps.depth
   };
  });
  return {
   recipeParts:recipe.parts,
   rendererNames:Object.keys(BUILDING_KIT_PARTS).sort(),
   paletteMatches:recipe.palette.streetscape===PALETTE.exterior.streetscape&&
    recipe.palette.houseDetails===PALETTE.exterior.streetscape.houseDetails,
   footprints
  };
 });
 assert.deepEqual(errors,[],'kit composition should not raise browser errors');
 assert.deepEqual(result.recipeParts,['roof','wall','windows','door','fittings','steps']);
 assert.deepEqual(result.rendererNames,['door','fittings','roof','steps','wall','windows']);
 assert.equal(result.paletteMatches,true,'the recipe must select the shared streetscape palette');
 assert.ok(result.footprints.every(item=>item.partKeys.join(',')==='door,fittings,roof,steps,wall,windows'));
 assert.ok(result.footprints.every(item=>item.roofHeight>0&&item.wallWidth>0&&item.doorFrameWidth>0&&item.stepDepth>0));
 assert.ok(result.footprints.some(item=>item.depth===3),'the kit must support 3-tile-deep buildings');
 await context.close();
});

test('Records Annex uses a lit archive building-kit recipe and keeps its south-facing room door',async()=>{
 const {context,page,errors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{drawBuilding},{getCurrentDistrict},{ctx},{PALETTE},{BUILDING_RECIPES,resolveBuildingKitFittings},{createTerraceHouseLayout}]=await Promise.all([
   import('/js/draw-environment.js'),import('/js/districts.js'),
   import('/js/config.js'),import('/js/render-theme.js'),
   import('/js/building-kit.js'),import('/js/terrace-house-layout.js')
  ]);
  const source=getCurrentDistrict().buildings.find(building=>building.id===3);
  const archive={...source,access:'open'};
  const recipe=BUILDING_RECIPES.archive,palette=PALETTE.exterior.buildingKits.archive;
  const layout=createTerraceHouseLayout(archive.w*16,archive.h*16,
   archive.door.threshold.x-archive.x,'standard',{...recipe.layout,mode:'building-kit'});
  const fittings=resolveBuildingKitFittings(layout,recipe,archive);
  const plaque=fittings.items.find(item=>item.name==='plaque');
  const sample=(x,y)=>Array.from(ctx.getImageData(Math.round(x*2),Math.round(y*2),1,1).data.slice(0,3)).join(',');
  const rgb=color=>{
   const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
   c.fillStyle=color;c.fillRect(0,0,1,1);
   return Array.from(c.getImageData(0,0,1,1).data.slice(0,3)).join(',');
  };
  const px=archive.x*16,py=archive.y*16;
  ctx.save();ctx.setTransform(2,0,0,2,0,0);
  ctx.clearRect(0,0,ctx.canvas.width/2,ctx.canvas.height/2);
  ctx.translate(-px+80,-py+80);
  drawBuilding(archive,{lit:true});
  const firstWindow=layout.parts.windows.assemblies[0];
  const result={
   footprint:{x:archive.x,y:archive.y,w:archive.w,h:archive.h},
   label:archive.exteriorLabel,mapLabel:archive.mapLabel,access:archive.access,
   door:archive.door,
   room:{style:archive.room.style,loot:archive.room.loot,encounter:archive.room.encounter,
    furniture:archive.room.furniture.map(item=>item.kind)},
   recipe:{id:recipe.id,parts:recipe.parts,layout:recipe.layout,
    roofDetails:recipe.roofDetails.map(feature=>feature.kind),
    wallDetails:recipe.wallDetails.map(feature=>feature.kind),frontage:Object.keys(recipe.frontage).sort()},
   layout:{doorColumn:layout.doorColumn,doorCenterX:layout.doorCenterX,
    windowCount:layout.parts.windows.assemblies.length,windowY:layout.parts.windows.y,
    windowWidths:layout.parts.windows.assemblies.map(window=>window.width)},
   pixels:{
    plaque:sample(80+plaque.bounds.left+2,80+plaque.bounds.top+2),
    lampArea:Array.from({length:10},(_,row)=>Array.from({length:12},(_,column)=>sample(80+17+column,80+38+row))).flat(),
    ductArea:Array.from({length:8},(_,row)=>Array.from({length:20},(_,column)=>sample(80+50+column,80-8+row))).flat(),
    pilasterArea:Array.from({length:30},(_,row)=>Array.from({length:9},(_,column)=>sample(80+4+column,80+24+row))).flat(),
    window:sample(80+firstWindow.originX+3,80+layout.parts.windows.y+4),
    doorArea:Array.from({length:26},(_,row)=>Array.from({length:18},(_,column)=>sample(80+layout.doorCenterX-9+column,80+22+row))).flat()
   },
   expected:{
    plaque:rgb(palette.plaqueFill),lamp:rgb(palette.wallLampGlow),
    solar:rgb(palette.solarPanel),duct:rgb(palette.roofDetailHighlight),
    pilaster:rgb(palette.pilasterHighlight),window:rgb(palette.glassLit),door:rgb(palette.doorPanel)
   }
  };
  const image=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data;
  const solarRgb=palette.solarPanel.slice(1).match(/.{2}/g).map(value=>parseInt(value,16));
  let solarCount=0;
  for(let index=0;index<image.length;index+=4){
   if(image[index]===solarRgb[0]&&image[index+1]===solarRgb[1]&&image[index+2]===solarRgb[2])solarCount++;
  }
  result.solarCount=solarCount;
  ctx.restore();return result;
 });
 assert.deepEqual(errors,[],'archive kit rendering should not raise browser errors');
 assert.equal(result.pixels.plaque,result.expected.plaque,'ARCHIVE should use the archive plaque material');
 assert.ok(result.pixels.lampArea.includes(result.expected.lamp),'the archive wall lamp should glow');
 assert.ok(result.solarCount>0,'the roof should contain recipe solar panels; count='+result.solarCount);
 assert.ok(result.pixels.ductArea.includes(result.expected.duct),'the roof should retain its duct detail');
 assert.ok(result.pixels.pilasterArea.includes(result.expected.pilaster),'the facade should retain archive pilasters');
 assert.ok(result.pixels.doorArea.includes(result.expected.door),'the kit door should use the archive palette');
 const windowRgb=result.pixels.window.split(',').map(Number),expectedWindow=result.expected.window.split(',').map(Number);
 assert.ok(windowRgb.every((channel,index)=>Math.abs(channel-expectedWindow[index])<=1),'the archive windows should be illuminated');
 assert.deepEqual(result.footprint,{x:result.footprint.x,y:result.footprint.y,w:5,h:4});
 assert.equal(result.label,'ARCHIVE');
 assert.equal(result.mapLabel,'ARCHIVE');
 assert.equal(result.access,'open');
 assert.equal(result.door.threshold.x-result.footprint.x,2);
 assert.equal(result.door.threshold.y,result.footprint.y+result.footprint.h);
 assert.equal(result.door.outsideSpawn.y,result.door.threshold.y+1);
 assert.deepEqual(result.recipe.parts,['roof','wall','windows','door','fittings','steps']);
 assert.deepEqual(result.recipe.roofDetails,['solar','duct']);
 assert.deepEqual(result.recipe.wallDetails,['pilaster','pilaster']);
 assert.deepEqual(result.recipe.frontage,['plaque','wallLamp']);
 assert.deepEqual(result.layout,{doorColumn:2,doorCenterX:40,windowCount:2,windowY:39,windowWidths:[13,13]});
 assert.equal(result.room.style,'recordsArchive');
 assert.equal(result.room.loot.id,'room3');
 assert.equal(result.room.encounter.enemy,'husk');
 assert.ok(result.room.furniture.includes('bookshelf'));
 await context.close();
});

test('Shuttered Clinic uses a lit medical building-kit recipe and keeps its room entrance and loot',async()=>{
 const {context,page,errors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{drawBuilding},{getCurrentDistrict},{ctx},{PALETTE},{BUILDING_RECIPES,resolveBuildingKitFittings},{createTerraceHouseLayout}]=await Promise.all([
   import('/js/draw-environment.js'),import('/js/districts.js'),
   import('/js/config.js'),import('/js/render-theme.js'),
   import('/js/building-kit.js'),import('/js/terrace-house-layout.js')
  ]);
  const source=getCurrentDistrict().buildings.find(building=>building.id===1);
  const clinic={...source,access:'open'};
  const recipe=BUILDING_RECIPES.clinic,palette=PALETTE.exterior.buildingKits.clinic;
  const layout=createTerraceHouseLayout(clinic.w*16,clinic.h*16,
   clinic.door.threshold.x-clinic.x,'standard',{...recipe.layout,mode:'building-kit'});
  const fittings=resolveBuildingKitFittings(layout,recipe,clinic);
  const awning=fittings.items.find(item=>item.name==='awning');
  const lightbox=fittings.items.find(item=>item.name==='lightbox');
  const sample=(x,y)=>Array.from(ctx.getImageData(Math.round(x*2),Math.round(y*2),1,1).data.slice(0,3)).join(',');
  const rgb=color=>{
   const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
   c.fillStyle=color;c.fillRect(0,0,1,1);
   return Array.from(c.getImageData(0,0,1,1).data.slice(0,3)).join(',');
  };
  const px=clinic.x*16,py=clinic.y*16;
  ctx.save();ctx.setTransform(2,0,0,2,0,0);
  ctx.clearRect(0,0,ctx.canvas.width/2,ctx.canvas.height/2);
  ctx.translate(-px+80,-py+80);
  drawBuilding(clinic,{lit:true});
  const firstWindow=layout.parts.windows.assemblies[0];
  const result={
   footprint:{x:clinic.x,y:clinic.y,w:clinic.w,h:clinic.h},
   label:clinic.exteriorLabel,mapLabel:clinic.mapLabel,access:clinic.access,
   door:clinic.door,
   room:{style:clinic.room.style,loot:clinic.room.loot,encounter:clinic.room.encounter},
   recipe:{id:recipe.id,parts:recipe.parts,layout:recipe.layout,
    roofDetails:recipe.roofDetails.map(feature=>feature.kind),
    wallDetails:recipe.wallDetails.map(feature=>feature.kind),frontage:Object.keys(recipe.frontage).sort()},
   layout:{doorColumn:layout.doorColumn,doorCenterX:layout.doorCenterX,
    windowCount:layout.parts.windows.assemblies.length,windowY:layout.parts.windows.y,
    windowWidths:layout.parts.windows.assemblies.map(window=>window.width)},
   pixels:{
    skylight:sample(80+17,80-6),
    ventArea:Array.from({length:7},(_,row)=>Array.from({length:20},(_,column)=>sample(80+58+column,80-8+row))).flat(),
    awning:sample(80+awning.x+1,80+awning.y+1),
    wallLampArea:Array.from({length:6},(_,row)=>Array.from({length:6},(_,column)=>sample(80+39+column,80+19+row))).flat(),
    lightbox:sample(80+lightbox.x+3,80+lightbox.y),
    window:sample(80+firstWindow.originX+1,80+layout.parts.windows.y+4),
    doorArea:Array.from({length:26},(_,row)=>Array.from({length:18},(_,column)=>sample(80+layout.doorCenterX-9+column,80+22+row))).flat()
   },
   expected:{
    skylight:rgb(palette.skylightHighlight),vent:rgb(palette.roofDetailMetal),
    awning:rgb(palette.awningStripe),wallLamp:rgb(palette.wallLampGlow),
    lightbox:rgb(palette.lightboxGlow),window:rgb(palette.glassLit),door:rgb(palette.doorPanel)
   }
  };
  ctx.restore();return result;
 });
 assert.deepEqual(errors,[],'clinic kit rendering should not raise browser errors');
 for(const key of ['skylight','awning']){
  assert.equal(result.pixels[key],result.expected[key],'clinic '+key+' should render with its recipe palette material');
 }
 const lightboxRgb=result.pixels.lightbox.split(',').map(Number),expectedLightbox=result.expected.lightbox.split(',').map(Number);
 assert.ok(lightboxRgb.every((channel,index)=>Math.abs(channel-expectedLightbox[index])<=1),'the clinic lightbox should glow with its recipe colour');
 assert.ok(result.pixels.ventArea.includes(result.expected.vent),'the roof vent should use the recipe metal colour');
 assert.ok(result.pixels.wallLampArea.includes(result.expected.wallLamp),'the clinic wall lamp should use its recipe glow colour');
 assert.ok(result.pixels.doorArea.includes(result.expected.door),'the kit door should render with the clinic door-panel colour');
 const windowRgb=result.pixels.window.split(',').map(Number),expectedWindow=result.expected.window.split(',').map(Number);
 assert.ok(windowRgb.every((channel,index)=>Math.abs(channel-expectedWindow[index])<=1),
  'the clinic windows should be illuminated: '+JSON.stringify({windowRgb,expectedWindow}));
 assert.deepEqual(result.footprint,{x:19,y:18,w:6,h:3});
 assert.equal(result.label,'CLINIC');
 assert.equal(result.mapLabel,'CLINIC');
 assert.equal(result.access,'open');
 assert.equal(result.door.threshold.y,result.door.outsideSpawn.y-1);
 assert.equal(result.door.threshold.x-result.footprint.x,3);
 assert.equal(result.room.style,'clinicWard');
 assert.equal(result.room.loot.id,'room1');
 assert.equal(result.room.encounter.enemy,'husk');
 assert.equal(result.recipe.id,'medical-clinic');
 assert.deepEqual(result.recipe.parts,['roof','wall','windows','door','fittings','steps']);
 assert.deepEqual(result.recipe.roofDetails,['skylight','vent']);
 assert.deepEqual(result.recipe.wallDetails,[]);
 assert.deepEqual(result.recipe.frontage,['awning','lightbox','wallLamp']);
 assert.deepEqual(result.layout,{doorColumn:3,doorCenterX:56,windowCount:4,windowY:23,windowWidths:[13,13,13,13]});
 await context.close();
});

test('rail station is rebuilt on the kit and keeps its canopy, clock, board, plaque and room entrance',async()=>{
 const {context,page,errors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{drawBuilding},{getCurrentDistrict},{ctx},{PALETTE},{BUILDING_RECIPES,resolveBuildingKitFittings},{createTerraceHouseLayout}]=await Promise.all([
   import('/js/draw-environment.js'),import('/js/districts.js'),
   import('/js/config.js'),import('/js/render-theme.js'),
   import('/js/building-kit.js'),import('/js/terrace-house-layout.js')
  ]);
  const source=getCurrentDistrict().buildings.find(building=>building.id===0);
  const station={...source,access:'open'};
  const recipe=BUILDING_RECIPES.station;
  const palette=PALETTE.exterior.buildingKits.station;
  const layout=createTerraceHouseLayout(station.w*16,station.h*16,
   station.door.threshold.x-station.x,'standard',{...recipe.layout,mode:'building-kit'});
  const fittings=resolveBuildingKitFittings(layout,recipe,station);
  const clock=fittings.items.find(item=>item.name==='stationClock');
  const timetable=fittings.items.find(item=>item.name==='departureBoard');
  const plaque=fittings.items.find(item=>item.name==='plaque');
  const sample=(x,y)=>Array.from(ctx.getImageData(Math.round(x*2),Math.round(y*2),1,1).data.slice(0,3)).join(',');
  const rgb=color=>{
   const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
   c.fillStyle=color;c.fillRect(0,0,1,1);
   return Array.from(c.getImageData(0,0,1,1).data.slice(0,3)).join(',');
  };
  const px=station.x*16,py=station.y*16;
  ctx.save();ctx.setTransform(2,0,0,2,0,0);
  ctx.clearRect(0,0,ctx.canvas.width/2,ctx.canvas.height/2);
  drawBuilding(station,{lit:true});
  const output={
   canopy:sample(px+50,py+8),
   support:sample(px+3,py+20),
   supportFoot:sample(px+3,py+43),
   clock:sample(px+clock.x+5,py+clock.y+4),
   timetable:sample(px+timetable.x+3,py+timetable.y+1),
   doorPanel:sample(px+56,py+30),
   window:sample(px+layout.parts.windows.assemblies[0].originX+4,py+layout.parts.windows.y+4),
   plaque:sample(px+plaque.x+2,py+plaque.y+1),
   label:station.exteriorLabel,
   mapLabel:station.mapLabel,
   access:station.access,
   building:{x:station.x,y:station.y,w:station.w,h:station.h},
   door:station.door,
   room:station.room,
   recipe:{id:recipe.id,parts:recipe.parts,frontage:recipe.frontage},
   layout:{doorColumn:layout.doorColumn,doorCenterX:layout.doorCenterX,
    windowCount:layout.parts.windows.assemblies.length,windowY:layout.parts.windows.y,
    windowWidths:layout.parts.windows.assemblies.map(window=>window.width)},
   expected:{
    canopy:rgb(palette.canopyMetal),support:rgb(palette.canopyHighlight),supportFoot:rgb(palette.canopyHighlight),
    clock:rgb(palette.clockGlow),timetable:rgb(palette.boardGlass),doorPanel:rgb(palette.doorPanel),
    window:rgb(palette.glassLit),plaque:rgb(palette.plaqueFill)
   }
  };
  ctx.restore();
  return output;
 });
 assert.deepEqual(errors,[],'station kit rendering should not raise browser errors');
 for(const key of ['canopy','support','supportFoot','clock','timetable','doorPanel','plaque']){
  assert.equal(result[key],result.expected[key],'station '+key+' should render with its recipe palette material');
 }
 const actualWindow=result.window.split(',').map(Number);
 const expectedWindow=result.expected.window.split(',').map(Number);
 assert.ok(actualWindow.every((channel,index)=>Math.abs(channel-expectedWindow[index])<=1),
  'the station window should be lit with its recipe glass colour');
 assert.equal(result.label,'STATION');
 assert.equal(result.mapLabel,'STATION');
 assert.equal(result.access,'open');
 assert.equal(result.door.threshold.y,result.door.outsideSpawn.y-1);
 assert.equal(result.door.threshold.x-result.building.x,3);
 assert.equal(result.room.style,'stationOffice');
 assert.equal(result.room.loot.id,'room0');
 assert.deepEqual(result.building,{x:7,y:18,w:6,h:3});
 assert.equal(result.recipe.id,'rail-station');
 assert.deepEqual(result.recipe.parts,['roof','wall','windows','door','fittings','steps']);
 assert.deepEqual(Object.keys(result.recipe.frontage).sort(),['departureBoard','plaque','platformCanopy','stationClock']);
 assert.deepEqual(result.layout,{doorColumn:3,doorCenterX:56,windowCount:2,windowY:23,windowWidths:[18,18]});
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
