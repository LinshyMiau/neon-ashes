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

test('Step 3.2 houses keep their footprints and use sealed south-door house records',async()=>{
 const [{getDistrictById,DISTRICT_GENERATION_PLANS},{validateBuildingArchitecture,resolveBuildingArchetype},{validateDistrictLayout}]=await Promise.all([
  import('../js/district-data.js'),
  import('../js/environment-archetypes.js'),
  import('../js/district-generation.js')
 ]);
 const district=getDistrictById('floodline-09');
 assert.ok(district,'Floodline descriptor should exist');
 const plan=DISTRICT_GENERATION_PLANS['floodline-09'];
 const expected=[
  {id:'generated:floodline-09:lower-east-housing',x:18,y:37,w:5,h:4,variant:'vent-east'},
  {id:'generated:floodline-09:north-east-depot',x:28,y:2,w:3,h:4,variant:'vent-west'}
 ];
 for(const item of expected){
  const building=district.buildings.find(entry=>entry.id===item.id);
  assert.ok(building,item.id+' should be generated');
  assert.deepEqual([building.x,building.y,building.w,building.h],[item.x,item.y,item.w,item.h]);
  assert.equal(building.access,'sealed');
  assert.equal(building.archetype,'floodline-street-house');
  assert.equal(building.houseVariant,item.variant);
  assert.deepEqual(building.door.threshold,{x:item.x+Math.floor(item.w/2),y:item.y+item.h});
  assert.deepEqual(building.door.outsideSpawn,{x:item.x+Math.floor(item.w/2),y:item.y+item.h+1});
  assert.equal(validateBuildingArchitecture(building),true);
  assert.equal(resolveBuildingArchetype(building).sign,null,'ordinary closed houses must not draw a custom sign');
 }
 const validation=validateDistrictLayout(district,{protectedRoutes:plan.protectedRoutes});
 assert.equal(validation.valid,true,validation.issues.join('\n'));
});

test('Step 3.2 houses render opaque curtains and distinct small roof-vent offsets',async()=>{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(baseURL+'/',{waitUntil:'domcontentloaded'});
 await page.locator('#whereText').waitFor({state:'visible'});
 const result=await page.evaluate(async()=>{
  const [{getDistrictById},{drawBuilding},{ctx},{PALETTE}]=await Promise.all([
   import('/js/district-data.js'),import('/js/draw-environment.js'),
   import('/js/config.js'),import('/js/render-theme.js')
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
   const sx=house.w/5,sy=house.h/4,px=house.x*16,py=house.y*16;
   const doorX=px+(house.door.threshold.x-house.x+0.5)*16;
   const offset=house.houseVariant==='vent-east'?6:-6;
   return {
    size:house.w+'x'+house.h,
    curtain:sample(px+15*sx,py+45*sy),
    door:sample(doorX,py+45.5*sy),
    vent:sample(px+(40+offset)*sx,py+16*sy),
    oppositeVent:sample(px+(40-offset)*sx,py+16*sy)
   };
  });
  ctx.restore();
  return {measurements,curtain:rgb(PALETTE.exterior.streetscape.curtainDark),
   doorPanel:rgb(PALETTE.exterior.streetscape.doorPanel),vent:rgb(PALETTE.exterior.streetscape.metal)};
 });
 assert.deepEqual(errors,[],'page should not raise module/runtime errors');
 assert.deepEqual(result.measurements.map(item=>item.size),['5x4','3x4']);
 for(const item of result.measurements){
  assert.equal(item.curtain,result.curtain,item.size+' sealed house windows should be opaque and dark');
  assert.equal(item.door,result.doorPanel,item.size+' entrance should remain a closed south-facing house door');
  assert.equal(item.vent,result.vent,item.size+' roof vent should sit at its configured variant offset');
  assert.notEqual(item.oppositeVent,result.vent,item.size+' should not use the other house vent position');
 }
 await context.close();
});
