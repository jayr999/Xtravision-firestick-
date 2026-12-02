const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1280,height:720}});
await pg.goto('http://localhost:8123/index.html?tv=0');await pg.waitForTimeout(2500);
await pg.evaluate(()=>{shopWorld.teleport('k');shopWorld.draw()});await pg.waitForTimeout(700);await pg.screenshot({path:'fr.png'});
await b.close()})();
