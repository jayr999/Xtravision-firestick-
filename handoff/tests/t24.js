const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const pg=await ctx.newPage();
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8123/index.html?device=ios');await pg.waitForTimeout(3000);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=12.5;p.y=4.2;p.a=-Math.PI/2+.5;shopWorld.draw()});await pg.waitForTimeout(5000);await pg.screenshot({path:'sv/m-a.png'});
await pg.click('#basketHint');await pg.waitForTimeout(800);
console.log(await pg.evaluate(()=>document.getElementById('panel').className+'|'+document.getElementById('panel').hidden+'|'+document.getElementById('overlay')?.hidden));await pg.screenshot({path:'sv/m-b.png'});
console.log(errs);await b.close()})();
