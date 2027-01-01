const test=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createStaticServer}=require('./helpers/static-server');

let server,browser,baseURL;
test.before(async()=>{
 server=createStaticServer();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 baseURL='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true});
});
test.after(async()=>{
 if(browser)await browser.close();
 if(server)await new Promise(resolve=>server.close(resolve));
});

test('objective text and the help button stay fully visible on a phone',async()=>{
 const context=await browser.newContext({viewport:{width:412,height:780},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const page=await context.newPage();
 await page.goto(baseURL+'/',{waitUntil:'networkidle'});
 const clipped=await page.locator('#statusText').evaluate(el=>el.scrollWidth>el.clientWidth||el.scrollHeight>el.clientHeight);
 assert.equal(clipped,false,'objective text must not be cut off');
 await page.locator('#menu').click();
 await page.getByText('HOW TO PLAY').click();
 const visible=await page.evaluate(()=>document.getElementById('dialogButton').getBoundingClientRect().bottom<=document.querySelector('.dialog').getBoundingClientRect().bottom);
 assert.equal(visible,true,'GOT IT must be visible without scrolling');
 await context.close();
});
