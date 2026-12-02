const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:852}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=11.5;p.y=9.0;p.a=Math.PI/2+0.2;shopWorld.draw()});await pg.waitForTimeout(300);await pg.screenshot({path:'sv/pub2.png'});await b.close()})();
