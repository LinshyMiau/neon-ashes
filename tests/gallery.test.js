'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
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

async function openGallery(){
 const context=await browser.newContext({viewport:{width:412,height:892},deviceScaleFactor:2,isMobile:true,hasTouch:true,acceptDownloads:true});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(baseURL+'/tools/gallery.html',{waitUntil:'networkidle'});
 await page.locator('.gallery-card').first().waitFor({state:'visible',timeout:30000});
 return {context,page,errors};
}

test('gallery covers all recipes and exposes coherent district style dimensions',async()=>{
 const {context,page,errors}=await openGallery();
 const matrix=await page.evaluate(async()=>{
  const [{BUILDING_RECIPES,BUILDING_STRUCTURE_PROFILES},{DISTRICTS,DISTRICT_GENERATION_PLANS},{BUILDING_PALETTES,DISTRICT_STYLE_PRESETS,DISTRICT_ZONES}]=await Promise.all([
   import('/js/building-kit.js'),import('/js/district-data.js'),import('/js/district-styles.js')
  ]);
  const footprints=new Map();
  const add=(w,h)=>{if(Number.isSafeInteger(w)&&Number.isSafeInteger(h)&&w>=3&&h>=3)footprints.set(w+'x'+h,{w,h})};
  for(const district of DISTRICTS){
   for(const building of district.buildings||[])add(building.w,building.h);
   for(const facade of district.streetScene?.facades||[])add(facade.w,facade.h);
  }
  for(const plan of Object.values(DISTRICT_GENERATION_PLANS))
   for(const lot of plan.buildingLots||[])add(lot.w,lot.h);
  const recipeCount=Object.keys(BUILDING_RECIPES).length;
  const expected=recipeCount*[...footprints.values()].reduce((sum,item)=>sum+item.w,0);
  const cards=[...document.querySelectorAll('.gallery-card')];
  return {
   recipeCount,footprints:[...footprints.keys()],expected,actual:cards.length,
   recipes:[...new Set(cards.map(card=>card.dataset.recipe))],
   presets:Object.keys(DISTRICT_STYLE_PRESETS).length,
   architectures:document.querySelectorAll('#architecture-filter option').length-1,
   palettes:Object.keys(BUILDING_PALETTES).length,
   zones:Object.keys(DISTRICT_ZONES).length,
   forms:document.querySelectorAll('#form-filter option').length-1,
   structuresValid:Object.values(BUILDING_RECIPES).every(recipe=>Boolean(BUILDING_STRUCTURE_PROFILES[recipe.structure])),
   failures:document.querySelectorAll('.failure-item').length,
   fitBadges:cards.filter(card=>card.dataset.fit==='fail').length
  };
 });
 assert.deepEqual(errors,[],'gallery page should not raise browser errors');
 assert.equal(matrix.actual,matrix.expected,'each recipe must be shown for every footprint and door column');
 assert.equal(matrix.recipes.length,matrix.recipeCount);
 assert.ok(matrix.presets>=5&&matrix.architectures>=5&&matrix.palettes>=5&&matrix.zones>=5&&matrix.forms>0);
 assert.equal(matrix.structuresValid,true,'every building recipe must resolve to a reusable architectural structure profile');
 assert.equal(matrix.failures,matrix.fitBadges,'every rejected combination must be listed with a reason');
 const missingReason=await page.locator('.gallery-card[data-fit="fail"]:not(:has(.card-reason))').count();
 assert.equal(missingReason,0,'each rejected combination must show its fitting reason');
 assert.ok(await page.locator('.failure-item span').evaluateAll(items=>items.every(item=>item.textContent.trim().length>0)));
 const env=await page.locator('#environment-preview').evaluate(canvas=>({
  width:canvas.width,height:canvas.height,
  nonEmpty:canvas.getContext('2d').getImageData(10,10,20,20).data.some(value=>value!==0)
 }));
 assert.equal(env.width,960);assert.equal(env.height,420);assert.ok(env.nonEmpty,'the environment test block should draw');
 await page.screenshot({path:'/tmp/neon-ashes-style-workbench.jpg',type:'jpeg',quality:45,scale:'css'});
 await context.close();
});

test('style presets and independent overrides redraw building and environment previews',async()=>{
 const {context,page,errors}=await openGallery();
 const firstCard=page.locator('.gallery-card').first();
 const original=await firstCard.locator('canvas').evaluate(canvas=>({
  width:canvas.width,height:canvas.height,
  sample:Array.from(canvas.getContext('2d').getImageData(10,10,1,1).data)
 }));
 const originalEnvironment=await page.locator('#environment-preview').evaluate(canvas=>{
  const data=canvas.getContext('2d').getImageData(100,100,1,1).data;
  return Array.from(data);
 });
 await page.locator('#style-preset').selectOption('industrial-basin');
 assert.match(await page.locator('#environment-title').textContent(),/Industrial Basin/);
 const industrial=await firstCard.locator('canvas').evaluate(canvas=>{
  const data=canvas.getContext('2d').getImageData(10,10,1,1).data;
  return Array.from(data);
 });
 const industrialEnvironment=await page.locator('#environment-preview').evaluate(canvas=>
  Array.from(canvas.getContext('2d').getImageData(100,100,1,1).data));
 assert.notDeepEqual(industrial,original.sample,'district preset must recolour the building preview');
 assert.notDeepEqual(industrialEnvironment,originalEnvironment,'district preset must change environment materials');

 await page.locator('#palette-filter').selectOption('plum-neon');
 assert.match(await page.locator('#environment-chip').textContent(),/PLUM-NEON/);
 const paletteEnvironment=await page.locator('#environment-preview').evaluate(canvas=>
  Array.from(canvas.getContext('2d').getImageData(100,100,1,1).data));
 assert.notDeepEqual(paletteEnvironment,industrialEnvironment,'palette override is independent of the selected zone');

 const beforeZone=await page.locator('#environment-preview').evaluate(canvas=>
  Array.from(canvas.getContext('2d').getImageData(24,286,140,38).data));
 await page.locator('#zone-filter').selectOption('old-quarter');
 assert.match(await page.locator('#environment-chip').textContent(),/OLD-QUARTER/);
 const afterZone=await page.locator('#environment-preview').evaluate(canvas=>
  Array.from(canvas.getContext('2d').getImageData(24,286,140,38).data));
 assert.notDeepEqual(afterZone,beforeZone,'the same environment surface area must change when its zone changes');

 const beforeArchitecture=await firstCard.locator('canvas').evaluate(canvas=>{
  const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
  let hash=0;for(let i=0;i<data.length;i+=17)hash=(hash*33+data[i])>>>0;return hash;
 });
 await page.locator('#architecture-filter').selectOption('transit');
 assert.match(await page.locator('#environment-chip').textContent(),/TRANSIT/);
 assert.equal(await page.locator('#palette-filter').inputValue(),'plum-neon','architecture override must not reset palette');
 assert.equal(await page.locator('#zone-filter').inputValue(),'old-quarter','architecture override must not reset zone');
 const afterArchitecture=await firstCard.locator('canvas').evaluate(canvas=>{
  const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
  let hash=0;for(let i=0;i<data.length;i+=17)hash=(hash*33+data[i])>>>0;return hash;
 });
 assert.notEqual(afterArchitecture,beforeArchitecture,'architecture override must change structure independently');

 await page.locator('#form-filter').selectOption({index:1});
 const byForm=await page.locator('.gallery-card:not([hidden])').count();
 assert.ok(byForm>0&&byForm<await page.locator('.gallery-card').count(),'building-form filter narrows the matrix');
 await page.locator('#form-filter').selectOption('all');

 const card=page.locator('.gallery-card').first();
 const dimensions=await card.locator('canvas').evaluate(canvas=>({width:canvas.width,height:canvas.height}));
 await card.locator('.preview-trigger').click();
 assert.equal(await page.locator('#zoom-dialog').evaluate(dialog=>dialog.open),true);
 const aspect=await page.locator('#zoom-canvas').evaluate(canvas=>{
  const rect=canvas.getBoundingClientRect();
  return {source:canvas.width/canvas.height,display:rect.width/rect.height};
 });
 assert.ok(Math.abs(aspect.source-aspect.display)<0.01,'zoom preserves building proportions');
 const firstKey=await page.locator('#zoom-dialog').getAttribute('data-entry-key');
 await page.locator('#zoom-next').tap();
 const nextKey=await page.locator('#zoom-dialog').getAttribute('data-entry-key');
 assert.notEqual(nextKey,firstKey,'right-side tap advances to the next image');
 await page.locator('#zoom-prev').tap();
 assert.equal(await page.locator('#zoom-dialog').getAttribute('data-entry-key'),firstKey,'left-side tap returns');
 await page.mouse.move(206,50);
 await page.screenshot({path:'/tmp/neon-ashes-style-workbench-zoom.jpg',type:'jpeg',quality:45,scale:'css'});
 const downloadPromise=page.waitForEvent('download');
 await page.locator('#download-png').click();
 const download=await downloadPromise;
 assert.match(download.suggestedFilename(),/8x\.png$/);
 const file=await download.path();
 const png=await readFile(file);
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(png.readUInt32BE(16),dimensions.width*8);
 assert.equal(png.readUInt32BE(20),dimensions.height*8);
 assert.deepEqual(errors,[],'style selection and gallery controls should not raise browser errors');
 await context.close();
});
