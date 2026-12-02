const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:960,height:540}});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(3500);
for(const [x,y,a,n] of [[22.5,5.2,-Math.PI/2,'pcback'],[22.5,2.4,Math.PI/2,'pcfront']]){
await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(400);await pg.screenshot({path:`sv/h-${n}.png`})}
console.log(errs);await b.close()})();
