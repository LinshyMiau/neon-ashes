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

test('building gallery covers every recipe, configured footprint and door tile',async()=>{
 const {context,page,errors}=await openGallery();
 const matrix=await page.evaluate(async()=>{
  const [{BUILDING_RECIPES},{DISTRICTS,DISTRICT_GENERATION_PLANS}]=await Promise.all([
   import('/js/building-kit.js'),import('/js/district-data.js')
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
   themes:document.querySelectorAll('#theme-filter option').length-1,
   types:document.querySelectorAll('#type-filter option').length-1,
   failures:document.querySelectorAll('.failure-item').length,
   fitBadges:[...document.querySelectorAll('.gallery-card')].filter(card=>card.dataset.fit==='fail').length
  };
 });
 assert.deepEqual(errors,[],'gallery page should not raise browser errors');
 assert.equal(matrix.actual,matrix.expected,'each recipe must be shown for every footprint and door column');
 assert.equal(matrix.recipes.length,matrix.recipeCount);
 assert.ok(matrix.themes>0&&matrix.types>0);
 assert.equal(matrix.failures,matrix.fitBadges,'every rejected combination must be listed with a reason');
 const missingReason=await page.locator('.gallery-card[data-fit=\"fail\"]:not(:has(.card-reason))').count();
 assert.equal(missingReason,0,'each rejected combination must show its fitting reason');
 assert.ok(await page.locator('.failure-item span').evaluateAll(items=>items.every(item=>item.textContent.trim().length>0)));
 await page.screenshot({path:'/tmp/neon-ashes-building-gallery.jpg',type:'jpeg',quality:42,scale:'css'});
 await context.close();
});

test('filters, aspect-safe touch navigation and crisp high-resolution PNG download work',async()=>{
 const {context,page,errors}=await openGallery();
 const allCount=await page.locator('.gallery-card').count();
 await page.locator('#theme-filter').selectOption({index:1});
 const byTheme=await page.locator('.gallery-card:not([hidden])').count();
 assert.ok(byTheme>0&&byTheme<allCount,'theme filter narrows the grid');
 await page.locator('#theme-filter').selectOption('all');
 await page.locator('#type-filter').selectOption({index:1});
 const byType=await page.locator('.gallery-card:not([hidden])').count();
 assert.ok(byType>0&&byType<allCount,'building-type filter narrows the grid');
 await page.locator('#theme-filter').selectOption('all');
 await page.locator('#type-filter').selectOption('all');

 const houseCards=page.locator('.gallery-card[data-recipe="terraceHouse"]');
 const houseCount=await houseCards.count();
 assert.ok(houseCount>2,'the gallery includes multiple terrace-house variants');
 const candidates=[0,Math.floor(houseCount/2),houseCount-1];
 let downloadDimensions=null;
 for(let candidateIndex=0;candidateIndex<candidates.length;candidateIndex++){
  const card=houseCards.nth(candidates[candidateIndex]);
  const source=card.locator('canvas');
  const dimensions=await source.evaluate(canvas=>({width:canvas.width,height:canvas.height}));
  await card.locator('.preview-trigger').click();
  assert.equal(await page.locator('#zoom-dialog').evaluate(dialog=>dialog.open),true);
  assert.ok(['pixelated','crisp-edges'].includes(await page.locator('#zoom-canvas').evaluate(canvas=>getComputedStyle(canvas).imageRendering)));
  const aspect=await page.locator('#zoom-canvas').evaluate(canvas=>{
   const rect=canvas.getBoundingClientRect();
   return {source:canvas.width/canvas.height,display:rect.width/rect.height,width:rect.width,height:rect.height};
  });
  assert.ok(aspect.width>0&&aspect.height>0,'zoom canvas is visible');
  assert.ok(Math.abs(aspect.source-aspect.display)<0.01,
   'zoom must preserve the source aspect ratio ('+aspect.source+' vs '+aspect.display+')');

  if(candidateIndex===0){
   downloadDimensions=dimensions;
   const firstKey=await page.locator('#zoom-dialog').getAttribute('data-entry-key');
   await page.locator('#zoom-next').tap();
   const nextKey=await page.locator('#zoom-dialog').getAttribute('data-entry-key');
   assert.notEqual(nextKey,firstKey,'right-side tap advances to the next visible image');
   await page.locator('#zoom-prev').tap();
   assert.equal(await page.locator('#zoom-dialog').getAttribute('data-entry-key'),firstKey,
    'left-side tap returns to the previous image');
   await page.locator('#zoom-prev').tap();
   const lastKey=await page.locator('#zoom-dialog').getAttribute('data-entry-key');
   assert.notEqual(lastKey,firstKey,'previous navigation wraps at the beginning');
   await page.locator('#zoom-next').tap();
   assert.equal(await page.locator('#zoom-dialog').getAttribute('data-entry-key'),firstKey,
    'next navigation wraps at the end');
   await page.mouse.move(206,50);
   await page.screenshot({path:'/tmp/neon-ashes-building-gallery-zoom.jpg',type:'jpeg',quality:48,scale:'css'});
  }
  await page.locator('#zoom-close').click();
 }
 const downloadCard=houseCards.nth(0);
 await downloadCard.locator('.preview-trigger').click();
 const downloadPromise=page.waitForEvent('download');
 await page.locator('#download-png').click();
 const download=await downloadPromise;
 assert.match(download.suggestedFilename(),/8x\.png$/);
 const file=await download.path();
 const png=await readFile(file);
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(png.readUInt32BE(16),downloadDimensions.width*8);
 assert.equal(png.readUInt32BE(20),downloadDimensions.height*8);
 assert.deepEqual(errors,[],'gallery controls should not raise browser errors');
 await context.close();
});


async function galleryPixelHashes(page){
 return page.evaluate(async()=>{
  const cards=[...document.querySelectorAll('.gallery-card')];
  return Promise.all(cards.map(async card=>{
   const canvas=card.querySelector('.preview-trigger canvas');
   const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
   const digest=await crypto.subtle.digest('SHA-256',pixels);
   const pixelHash=[...new Uint8Array(digest)].map(value=>value.toString(16).padStart(2,'0')).join('');
   return {
    key:[card.dataset.recipe,card.dataset.footprint,card.dataset.doorColumn].join(':'),
    width:canvas.width,height:canvas.height,pixelHash
   };
  }));
 });
}

test('gallery Current is pixel-identical to main and palette selection is reversible',async()=>{
 const {context,page,errors}=await openGallery();
 const baseline=JSON.parse(await readFile(__dirname+'/fixtures/building-gallery-main-pixels.json','utf8'));
 const expected=baseline.entries.map(({key,width,height,pixelHash})=>({key,width,height,pixelHash}));
 assert.equal(await page.locator('#palette-filter').inputValue(),'',
  'Current is selected by default');
 assert.equal(await page.locator('#palette-filter option').count(),6,
  'the selector contains Current and all five palettes');
 const current=await galleryPixelHashes(page);
 assert.equal(current.length,baseline.count);
 assert.deepEqual(current,expected,
  'no palette selection must preserve every main-branch RGBA pixel');

 const paletteIds=await page.locator('#palette-filter option').evaluateAll(options=>
  options.map(option=>option.value).filter(Boolean));
 for(const paletteId of paletteIds){
  await page.locator('#palette-filter').selectOption(paletteId);
  const selected=await galleryPixelHashes(page);
  const changed=selected.filter((entry,index)=>entry.pixelHash!==expected[index].pixelHash).length;
  assert.ok(changed>0,paletteId+' must change at least one building preview');
  await page.locator('#palette-filter').selectOption('');
  assert.deepEqual(await galleryPixelHashes(page),expected,
   paletteId+' -> Current must restore the original pixels');
 }
 const resolver=await page.evaluate(async()=>{
  const {BUILDING_PALETTES,resolveBuildingPalette}=await import('/js/district-styles.js');
  let rejectsUnknown=false;
  try{resolveBuildingPalette('not-a-palette');}
  catch(error){rejectsUnknown=error instanceof RangeError;}
  return {ids:Object.keys(BUILDING_PALETTES),rejectsUnknown};
 });
 assert.equal(resolver.ids.length,5);
 assert.equal(resolver.rejectsUnknown,true,'unknown palette IDs are rejected');
 assert.deepEqual(errors,[],'palette controls should not raise browser errors');
 await context.close();
});

test('existing buildingThemes overrides take priority over visualStyle.paletteId',async()=>{
 const {context,page,errors}=await openGallery();
 const hashes=await page.evaluate(async()=>{
  const [{drawBuilding},{ctx,T},{BUILDING_ARCHETYPES}]=await Promise.all([
   import('/js/draw-environment.js'),import('/js/config.js'),import('/js/environment-archetypes.js')
  ]);
  const [archetypeId,archetype]=Object.entries(BUILDING_ARCHETYPES)
   .find(([,value])=>value.kitRecipe==='terraceHouse');
  const building={
   id:'palette-priority-test',x:0,y:0,w:5,h:4,style:archetype.style,archetype:archetypeId,
   access:'open',door:{threshold:{x:0,y:4},outsideSpawn:{x:0,y:5}}
  };
  const render=async district=>{
   ctx.canvas.width=5*T+32;ctx.canvas.height=4*T+48;
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
   drawBuilding(building,{district});
   const pixels=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data;
   const digest=await crypto.subtle.digest('SHA-256',pixels);
   return [...new Uint8Array(digest)].map(value=>value.toString(16).padStart(2,'0')).join('');
  };
  const buildingThemes={'terrace-house':'closedWorkshop'};
  const overrideOnly=await render({rendering:{buildingThemes}});
  const overrideAndPalette=await render({rendering:{buildingThemes,visualStyle:{paletteId:'not-a-palette'}}});
  return {overrideOnly,overrideAndPalette};
 });
 assert.equal(hashes.overrideAndPalette,hashes.overrideOnly,
  'the existing per-recipe theme override must suppress the optional palette');
 assert.deepEqual(errors,[],'override rendering should not raise browser errors');
 await context.close();
});
