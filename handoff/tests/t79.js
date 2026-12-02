const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:393,height:700},deviceScaleFactor:2})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3000);
for(const [x,y,a,n] of [[24.5,4.3,-Math.PI/2,'fridge'],[23.6,4.6,-Math.PI/2-.5,'fridge2'],[22.5,4.9,-Math.PI/2,'pc']]){
await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(500);
console.log(n,await pg.evaluate(()=>JSON.stringify(shopWorld.p.hit)));await pg.screenshot({path:`sv/g-${n}.png`})}
await pg.evaluate(()=>{const p=shopWorld.p;p.x=24.5;p.y=4.3;p.a=-Math.PI/2;shopWorld.draw()});await pg.waitForTimeout(400);await pg.keyboard.press('Enter');await pg.waitForTimeout(800);await pg.screenshot({path:'sv/g-panel.png'});
await b.close()})();
