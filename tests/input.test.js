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

test('D-pad starts movement promptly and stops when released',async()=>{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await context.newPage();
 await page.goto(baseURL+'/',{waitUntil:'domcontentloaded'});
 await page.locator('#whereText').waitFor({state:'visible'});
 const before=await page.evaluate(async()=>{
  const {state}=await import('/js/state.js');
  return {x:state.x,y:state.y};
 });
 const pad=await page.locator('#joystick').boundingBox();
 assert.ok(pad,'the movement pad must be present');
 await page.clock.install({time:new Date('2026-12-30T12:00:00Z')});
 // install() alone lets real time keep running; pause so load cannot skew the timing.
 await page.clock.pauseAt(new Date('2026-12-30T12:00:01Z'));
 await page.mouse.move(pad.x+pad.width/2+30,pad.y+pad.height/2);
 await page.mouse.down();
 await page.clock.runFor(70);
 const waiting=await page.evaluate(async()=>{
  const {state}=await import('/js/state.js');
  return {x:state.x,y:state.y};
 });
 assert.deepEqual(waiting,before,'movement should not trigger immediately on touch');
 await page.clock.runFor(80);
 const moved=await page.evaluate(async()=>{
  const {state}=await import('/js/state.js');
  return {x:state.x,y:state.y};
 });
 assert.equal(moved.x,before.x+1,'the first D-pad step should arrive within 150ms');
 assert.equal(moved.y,before.y);
 await page.mouse.up();
 await page.clock.runFor(300);
 const released=await page.evaluate(async()=>{
  const {state}=await import('/js/state.js');
  return {x:state.x,y:state.y};
 });
 assert.deepEqual(released,moved,'movement must stop on release');
 await context.close();
});

test('a press near the inner tip of a visible D-pad arrow registers',async()=>{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await context.newPage();
 await page.goto(baseURL+'/',{waitUntil:'domcontentloaded'});
 await page.locator('#whereText').waitFor({state:'visible'});
 const before=await page.evaluate(async()=>{
  const {state}=await import('/js/state.js');
  return {x:state.x,y:state.y};
 });
 const pad=await page.locator('#joystick').boundingBox();
 assert.ok(pad,'the movement pad must be present');
 await page.clock.install({time:new Date('2026-12-30T12:00:00Z')});
 // install() alone lets real time keep running; pause so load cannot skew the timing.
 await page.clock.pauseAt(new Date('2026-12-30T12:00:01Z'));
 const x=pad.x+pad.width/2;
 const y=pad.y+pad.height/2-14;
 await page.mouse.move(x,y);
 await page.mouse.down();
 await page.clock.runFor(150);
 const moved=await page.evaluate(async()=>{
  const {state}=await import('/js/state.js');
  return {x:state.x,y:state.y};
 });
 assert.equal(moved.x,before.x);
 assert.equal(moved.y,before.y-1,'a press near the visible inner tip must move north');
 await page.mouse.up();
 await page.clock.runFor(300);
 const released=await page.evaluate(async()=>{
  const {state}=await import('/js/state.js');
  return {x:state.x,y:state.y};
 });
 assert.deepEqual(released,moved,'movement must stop on release');
 await context.close();
});
