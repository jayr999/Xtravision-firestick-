const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=3.5;p.y=7.7;p.a=-Math.PI/2;shopWorld.draw()});await pg.waitForTimeout(400);
const box=await pg.evaluate(()=>{const r=document.querySelector('#stage canvas').getBoundingClientRect();return [r.left,r.top,r.width,r.height]});
await pg.mouse.move(box[0]+box[2]*.5,box[1]+box[3]*.32);await pg.waitForTimeout(500);await pg.screenshot({path:'sv/h0.png'});
await pg.mouse.click(box[0]+box[2]*.5,box[1]+box[3]*.32);await pg.waitForTimeout(800);
console.log(await pg.evaluate(()=>[!!document.getElementById('heldDisc'),document.getElementById('heldDisc')?.innerText]));await pg.screenshot({path:'sv/h1.png'});await b.close()})();
