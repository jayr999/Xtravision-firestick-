const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3000);
await pg.mouse.click(200,300);await pg.waitForTimeout(1500);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=11.5;p.y=3;p.a=-Math.PI/2;shopWorld.draw()});await pg.waitForTimeout(1500);await pg.screenshot({path:'sv/w.png'});await b.close()})();
