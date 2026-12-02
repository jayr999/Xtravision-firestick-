const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [n,d] of [['p',devices['iPhone 14']],['s',{viewport:{width:360,height:640},deviceScaleFactor:2,hasTouch:true,isMobile:true,userAgent:devices['iPhone 14'].userAgent}]]){
const c=await b.newContext(d);const pg=await c.newPage();
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(2500);
await pg.screenshot({path:`hud-${n}.png`});
console.log(n,await pg.evaluate(()=>{const r=document.getElementById('top').getBoundingClientRect();const q=document.querySelector('#top nav').getBoundingClientRect();return [r.height,q.height,q.right,innerWidth].map(Math.round)}));await c.close()}
await b.close()})();
