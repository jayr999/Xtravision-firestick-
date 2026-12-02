const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=7.5;p.y=7.6;p.a=-Math.PI/2;shopWorld.draw()});await pg.waitForTimeout(800);
const h=await pg.evaluate(()=>JSON.stringify(window.__hit||null));
await pg.keyboard.press('Enter');await pg.waitForTimeout(800);await pg.screenshot({path:'sv/h1.png'});
console.log(await pg.evaluate(()=>!!document.getElementById('heldDisc')));await b.close()})();
