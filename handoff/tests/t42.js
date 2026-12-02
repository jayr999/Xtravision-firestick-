const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:960,height:540}});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(3500);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=11.5;p.y=4.6;p.a=-Math.PI/2;shopWorld.draw()});
for(let i=0;i<4;i++){await pg.waitForTimeout(2500);await pg.evaluate(()=>shopWorld.draw());await pg.screenshot({path:`sv/l-${i}.png`})}
console.log(errs);await b.close()})();
