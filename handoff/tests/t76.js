const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:393,height:700},deviceScaleFactor:1})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3000);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=12.5;p.y=8;p.a=-Math.PI/2;shopWorld.draw()});await pg.waitForTimeout(600);
await pg.screenshot({path:'sv/d1.png'});
// count world redraws in 3s while idle looking at the back wall (TV out of view) and facing TV
const cnt=async()=>pg.evaluate(()=>new Promise(r=>{let n=0;const o=shopWorld.draw;let last=shopWorld.p.x;const id=setInterval(()=>{},1e9);const orig=CanvasRenderingContext2D.prototype.putImageData;CanvasRenderingContext2D.prototype.putImageData=function(){n++;return orig.apply(this,arguments)};setTimeout(()=>{CanvasRenderingContext2D.prototype.putImageData=orig;clearInterval(id);r(n)},3000)}));
await pg.evaluate(()=>{const p=shopWorld.p;p.x=18;p.y=15;p.a=0});await pg.waitForTimeout(400);console.log('away from TV',await cnt());
await pg.evaluate(()=>{const p=shopWorld.p;p.x=11.5;p.y=8;p.a=Math.PI/2;p.y=8.01});await pg.waitForTimeout(300);
console.log('facing TV',await cnt());
await b.close()})();
