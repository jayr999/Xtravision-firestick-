const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['iPhone 14 landscape']});const pg=await c.newPage();
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(2500);await pg.screenshot({path:'ui4.png'});await b.close()})();
