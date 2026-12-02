const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:393,height:700},deviceScaleFactor:1})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3000);
const shots=[[11.5,2.48,Math.PI/2,'in'],[11.5,12,-Math.PI/2,'door'],[11.5,19,Math.PI/2,'back']];
for(const [x,y,a,n] of shots){await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(500);await pg.screenshot({path:`sv/c-${n}.png`})}
await b.close()})();
