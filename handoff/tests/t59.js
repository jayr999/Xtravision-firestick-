const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);
for(const [x,y,a,n] of [[22.5,5.0,-Math.PI/2,'f'],[22.0,4.6,-Math.PI/2-.7,'s'],[22.5,4.9,-Math.PI/2+.7,'s2']]){
await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(600);await pg.screenshot({path:`sv/pc-${n}.png`})}
await b.close()})();
