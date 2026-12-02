const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:960,height:540}});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(3500);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=22.6;p.y=6.8;p.a=-Math.PI/4;shopWorld.draw()});await pg.waitForTimeout(500);await pg.screenshot({path:'sv/i-1.png'});
await pg.evaluate(()=>{shopWorld.teleport('j');shopWorld.draw()});await pg.waitForTimeout(500);await pg.screenshot({path:'sv/i-2.png'});
await pg.evaluate(()=>{shopWorld.teleport('k');shopWorld.draw()});await pg.waitForTimeout(500);await pg.screenshot({path:'sv/i-3.png'});
console.log(errs);await b.close()})();
