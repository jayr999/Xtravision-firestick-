const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [n,d] of [['p',devices['iPhone 14']],['d',{viewport:{width:1280,height:720}}]]){
const c=await b.newContext(d);const pg=await c.newPage();
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(2500);
await pg.screenshot({path:`bar-${n}.png`,clip:{x:0,y:0,width:d.viewport.width,height:140}});
await pg.evaluate(()=>document.querySelector('[data-action="games"]').click());await pg.waitForTimeout(500);
console.log(n,await pg.evaluate(()=>document.getElementById('panel').dataset.screen));await c.close()}
await b.close()})();
