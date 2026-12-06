const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:393,height:700},deviceScaleFactor:2})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3000);
for(const [x,y,n] of [[13.5,20.2,'far'],[13.5,21.9,'near']]){
await pg.evaluate(([x,y])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=Math.PI/2;shopWorld.draw()},[x,y]);await pg.waitForTimeout(700);
console.log(n,await pg.evaluate(()=>JSON.stringify(shopWorld.p.hit)));await pg.screenshot({path:`sv/w-${n}.png`})}
await b.close()})();
