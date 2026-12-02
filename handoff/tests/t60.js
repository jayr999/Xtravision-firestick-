const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(3500);
for(const [x,y,a,n] of [[11.5,11.0,Math.PI/2,'ps'],[10.9,11.3,Math.PI/2+.5,'ps2'],[22.5,5.0,-Math.PI/2,'pc']]){
await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(700);await pg.screenshot({path:`sv/z-${n}.png`})}
await b.close()})();
