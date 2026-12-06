const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:960,height:540}});const pg=await ctx.newPage();
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(3500);
for(const [x,y,a,n] of [[11.5,16,-Math.PI/2,'tv1'],[11.5,8,Math.PI/2,'tv2'],[21.5,6.2,-Math.PI/2,'till'],[22,5.5,-Math.PI/2,'till2']]){
await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(500);
await pg.screenshot({path:`sv/e-${n}.png`});}
console.log(await pg.evaluate(()=>JSON.stringify(shopWorld.p.hit)),errs);await b.close()})();
