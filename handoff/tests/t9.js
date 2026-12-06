const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [n,d] of [['ip',devices['iPhone 14']],['ipl',devices['iPhone 14 landscape']],['ipad',devices['iPad Pro 11']]]){
const c=await b.newContext({...d});const pg=await c.newPage();
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(3000);
await pg.screenshot({path:`ui3-${n}.png`});await c.close()}
await b.close()})();
