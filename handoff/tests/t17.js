const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1280,height:720}});
await pg.goto('http://localhost:8123/index.html?tv=0');await pg.waitForTimeout(2600);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=22.55;p.y=4.9;p.a=-Math.PI/2;shopWorld.draw()});await pg.waitForTimeout(400);
console.log(await pg.evaluate(()=>shopWorld.p.hit?.kind));await pg.screenshot({path:'w97.png'});
await pg.evaluate(()=>document.getElementById('touch-use').click());await pg.waitForTimeout(700);await pg.screenshot({path:'w97-ui.png'});await b.close()})();
