const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:393,height:700},deviceScaleFactor:2})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3000);
for(const [x,y,a,n] of [[11.45,10.75,Math.PI/2,'a'],[11.9,10.4,Math.PI/2+.3,'b'],[11.0,10.4,Math.PI/2-.3,'c']]){
await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(800);await pg.screenshot({path:`sv/p2-${n}.png`})}
await b.close()})();
