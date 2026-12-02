const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const pg=await ctx.newPage();
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8123/index.html?device=ios');await pg.waitForTimeout(3500);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=24;p.y=4.9;p.a=-Math.PI/2;shopWorld.draw()});await pg.waitForTimeout(1500);await pg.screenshot({path:'sv/w-snack.png'});
await pg.evaluate(()=>{const p=shopWorld.p;p.x=24;p.y=4.4;p.a=-Math.PI/2+.0;shopWorld.draw()});
await pg.evaluate(()=>{const d=document.createElement('div');d.id='tt';d.style.cssText='position:fixed;inset:0;z-index:99999;background:#171b21;overflow:auto;padding:10px';d.innerHTML=xvSnacks.html();document.body.append(d)});await pg.waitForTimeout(2500);
await pg.evaluate(()=>document.getElementById('tt').scrollTo(0,1100));await pg.screenshot({path:'sv/p-snack.png'});
console.log(errs);await b.close()})();
