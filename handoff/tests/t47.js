const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(3500);
const v=[[11.5,9.5,Math.PI/2,'tv'],[11.5,10.8,Math.PI/2,'tv2'],[10.5,14.5,-1.4,'shelf'],[11,5,Math.PI/2,'lane']];
for(const [x,y,a,n] of v){await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(1500);await pg.screenshot({path:`sv/q-${n}.png`})}
await b.close()})();
