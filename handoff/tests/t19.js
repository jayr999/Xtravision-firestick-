const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8123/index.html?tv=0');await pg.waitForTimeout(2600);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=21.9;p.y=4.9;p.a=-Math.PI/2;shopWorld.draw()});
await pg.evaluate(()=>document.getElementById('touch-use').click());await pg.waitForTimeout(600);
console.log(await pg.evaluate(()=>document.getElementById('panel')?.dataset.screen));
const r=await pg.evaluate(()=>{const r=document.getElementById('panel').getBoundingClientRect();return [r.width,r.height]});console.log(r);
await pg.click('[data-ip=mid]');await pg.waitForTimeout(200);
await pg.screenshot({path:'../ip1.png'});
await pg.click('[data-ip=next]');await pg.click('[data-ip=mid]');await pg.waitForTimeout(300);
await pg.screenshot({path:'../ip2.png'});
// street view
await pg.keyboard.press('Escape');
await pg.evaluate(()=>{const p=shopWorld.p;p.x=10;p.y=16;p.a=Math.PI/2;shopWorld.draw()});await pg.waitForTimeout(500);
await pg.screenshot({path:'../st.png'});
console.log('errs',errs);await b.close()})();
