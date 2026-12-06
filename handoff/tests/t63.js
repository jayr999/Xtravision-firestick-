const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=3.5;p.y=11.3;p.a=-Math.PI/2;shopWorld.draw()});
const box=await pg.evaluate(()=>{const r=document.querySelector('#stage canvas').getBoundingClientRect();return [r.left,r.top,r.width,r.height]});
await pg.mouse.move(box[0]+box[2]*.3,box[1]+box[3]*.22);await pg.mouse.click(box[0]+box[2]*.3,box[1]+box[3]*.22);await pg.waitForTimeout(400);
await pg.click('[data-action=heldBasket]');await pg.waitForTimeout(2000);
// simulate storage blocked + reload: clear localStorage to test the window.name fallback
await pg.evaluate(()=>{localStorage.removeItem('xv:v3:picks')});
await pg.reload();await pg.waitForTimeout(3500);
console.log(await pg.evaluate(()=>[JSON.stringify(window.xvs.read('picks',[]).map(m=>m.title)),shopWorld.p.x,shopWorld.p.y]));await b.close()})();
