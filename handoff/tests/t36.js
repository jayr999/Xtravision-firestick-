const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:960,height:540}});const pg=await ctx.newPage();
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(3500);
for(const [x,y,a,n] of [[11.5,9.2,Math.PI/2,'front'],[11.5,15.5,-Math.PI/2,'back'],[8.6,12.5,0,'side'],[9.6,14.5,-Math.PI/4,'diag']]){
await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(400);
await pg.screenshot({path:`sv/g-${n}.png`});}
// position persistence
await pg.waitForTimeout(1800);await pg.reload();await pg.waitForTimeout(3000);
console.log('pos after reload',await pg.evaluate(()=>[shopWorld.p.x,shopWorld.p.y].map(v=>+v.toFixed(1))));
// wheel
await pg.evaluate(()=>document.querySelector('#heldBasket').click());await pg.waitForTimeout(400);
await pg.evaluate(()=>document.querySelector('[data-action=wheel]').click());await pg.waitForTimeout(800);
await pg.evaluate(()=>document.getElementById('spin').click());await pg.waitForTimeout(1500);
await pg.screenshot({path:'sv/g-wheel.png'});
console.log(await pg.evaluate(()=>document.getElementById('wheelTitle').textContent));
await pg.waitForTimeout(5000);console.log(await pg.evaluate(()=>document.getElementById('wheelTitle').textContent));
console.log(errs);await b.close()})();
