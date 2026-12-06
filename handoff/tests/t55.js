const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=7.5;p.y=7.7;p.a=-Math.PI/2;shopWorld.draw()});await pg.waitForTimeout(400);
const box=await pg.evaluate(()=>{const r=document.querySelector('#stage canvas').getBoundingClientRect();return [r.left,r.top,r.width,r.height]});
console.log(box);
for(const fx of [.2,.5,.8])for(const fy of [.3,.5]){await pg.mouse.move(box[0]+box[2]*fx,box[1]+box[3]*fy);console.log(fx,fy,await pg.evaluate(()=>JSON.stringify([shopWorld.p.aimX,shopWorld.p.aimY,shopWorld.p.hit&&[shopWorld.p.hit.kind,shopWorld.p.hit.code,shopWorld.p.hit.m&&1]])))}
await b.close()})();
