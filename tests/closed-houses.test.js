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
    sign:resolveBuildingArchetype(building).sign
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
 assert.deepEqual(result.targets.map(item=>item.sign),[null,null],'ordinary closed houses must not draw custom signs');
 assert.equal(result.layoutValid,true,result.issues.join('\n'));
 await context.close();
});

test('Step 3.2 houses render opaque curtains and distinct small roof-vent offsets',async()=>{
 const {context,page,errors,consoleErrors}=await openGame();
 const result=await page.evaluate(async()=>{
  const [{getDistrictById},{drawBuilding},{ctx},{PALETTE},{createTerraceHouseLayout}]=await Promise.all([
   import('/js/district-data.js'),import('/js/draw-environment.js'),
   import('/js/config.js'),import('/js/render-theme.js'),import('/js/terrace-house-layout.js')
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
    vent:sample(px+layout.ventCenterX,py+16),
    ventCenterX:layout.ventCenterX
   };
  });
  ctx.restore();
  return {measurements,curtain:rgb(PALETTE.exterior.streetscape.curtainDark),
   doorPanel:rgb(PALETTE.exterior.streetscape.doorPanel),vent:rgb(PALETTE.exterior.streetscape.metal)};
 });
 assert.deepEqual(errors,[],'page should not raise module/runtime errors');
 assert.deepEqual(consoleErrors,[],'page should not log browser console errors');
 assert.deepEqual(result.measurements.map(item=>item.size),['5x4','3x4']);
 for(const item of result.measurements){
  assert.equal(item.curtain,result.curtain,item.size+' sealed house windows should be opaque and dark');
  assert.equal(item.door,result.doorPanel,item.size+' entrance should remain a closed south-facing house door');
  assert.equal(item.vent,result.vent,item.size+' roof vent should use the configured metal colour');
  assert.ok(item.ventCenterX>0&&item.ventCenterX<Number(item.size.split('x')[0])*16,
   item.size+' roof vent should remain inside the footprint');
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
