const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const pg=await (await b.newContext({viewport:{width:393,height:700}})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));pg.on('console',m=>{if(m.type()==='error')console.log('CE',m.text())});
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(2500);await pg.mouse.click(200,400);
await pg.evaluate(()=>{shopWorld.p.x=22.5;shopWorld.p.y=4.8;shopWorld.draw()});await pg.waitForTimeout(3000);
console.log('ok');await b.close()})();
