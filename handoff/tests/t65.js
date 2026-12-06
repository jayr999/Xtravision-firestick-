const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);
let i=0;for(const [x,y,a] of [[18.6,4.6,0.15],[19.2,4.9,0.35],[19.5,5.6,-0.3],[18.8,3.9,0.0]]){
await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(600);await pg.screenshot({path:`sv/bg${i++}.png`})}
await b.close()})();
