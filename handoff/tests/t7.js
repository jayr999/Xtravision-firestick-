const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [n,w,h] of [['a',1920,1080],['b',820,1180],['c',390,844]]){
const pg=await b.newPage({viewport:{width:w,height:h}});
await pg.goto('http://localhost:8123/index.html?tv=0');await pg.waitForTimeout(2500);
await pg.screenshot({path:`ui-${n}-shop.png`});
await pg.evaluate(()=>{const p=shopWorld.p;p.x=22.5;p.y=5.0;p.a=-Math.PI/2;shopWorld.draw()});await pg.waitForTimeout(400);
await pg.evaluate(()=>document.getElementById('touch-use').click());await pg.waitForTimeout(800);
await pg.screenshot({path:`ui-${n}-term.png`});
console.log(n,await pg.evaluate(()=>{const r=document.getElementById('panel').getBoundingClientRect();return [r.x,r.y,r.width,r.height,innerWidth,innerHeight].map(Math.round).join(',')}));
await pg.close()}
await b.close()})();
