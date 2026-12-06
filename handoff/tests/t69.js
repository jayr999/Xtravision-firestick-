const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700},deviceScaleFactor:2});const pg=await ctx.newPage();
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);
for(const [x,y,a,n] of [[20.5,4.8,-1.57,'pop'],[21.5,5.2,-1.9,'pop2'],[22.9,5.6,-2.2,'pc']]){
await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(1500);await pg.screenshot({path:`sv/q-${n}.png`})}
await b.close()})();
