const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);
for(const [x,y,a,n] of [[11.5,10.9,Math.PI/2,'tv'],[22.9,5.6,-2.2,'pc'],[11.5,3.2,-Math.PI/2,'win']]){
await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(2500);await pg.screenshot({path:`sv/r-${n}.png`})}
await b.close()})();
