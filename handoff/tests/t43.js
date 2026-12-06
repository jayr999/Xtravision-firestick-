const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:960,height:540}});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(3500);
for(const [x,y,a,n] of [[11.5,9.2,Math.PI/2,'a'],[10.2,15,-1.2,'b']]){
await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(400);await pg.screenshot({path:`sv/m-${n}.png`})}
console.error(JSON.stringify(errs));await b.close()})();
