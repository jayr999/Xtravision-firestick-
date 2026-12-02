const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:393,height:700},deviceScaleFactor:2})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3000);
await pg.evaluate(()=>{shopWorld._t(38);const p=shopWorld.p;p.x=11.45;p.y=10.2;p.a=Math.PI/2;shopWorld.draw()});await pg.waitForTimeout(500);
await pg.evaluate(()=>shopWorld._t(38));await pg.waitForTimeout(400);await pg.screenshot({path:'sv/s1.png'});
await b.close()})();
