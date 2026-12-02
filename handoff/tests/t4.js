const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1280,height:720}});
await pg.goto('http://localhost:8123/index.html?tv=0');await pg.waitForTimeout(2500);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=22.5;p.y=5.0;p.a=-Math.PI/2;shopWorld.draw()});await pg.waitForTimeout(500);
await pg.evaluate(()=>document.getElementById('touch-use').click());await pg.waitForTimeout(900);await pg.screenshot({path:'term2.png'});
await b.close()})();
