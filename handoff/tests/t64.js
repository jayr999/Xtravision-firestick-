const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);
for(const [x,y,a,n] of [[20.3,5.2,-0.6,'a'],[21.2,5.4,-1.3,'b']]){
await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(700);await pg.screenshot({path:`sv/bug-${n}.png`})}
await b.close()})();
