const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:430,height:760}});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(3500);
const views=[[11.5,9.0,Math.PI/2+0.4,'shelf'],[11.5,9.2,-Math.PI/2,'tvwall'],[21.5,5.5,-Math.PI/2+0.3,'counter'],[11.5,14.5,-1.5,'tv'],[22.4,5.2,-1.45,'pc']];
for(const [x,y,a,n] of views){await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(300);await pg.screenshot({path:`sv/n-${n}.png`})}
console.error(JSON.stringify(errs));await b.close()})();
