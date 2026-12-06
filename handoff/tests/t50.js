const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=7.5;p.y=7.4;p.a=-Math.PI/2;shopWorld.draw()});await pg.waitForTimeout(500);
console.log(await pg.evaluate(()=>{const h=shopWorld.p.hit;return JSON.stringify(h&&{k:h.kind,c:h.code,m:h.m&&h.m.title})}));
await pg.evaluate(()=>{const p=shopWorld.p;p.x=3.5;p.y=7.4;p.a=-Math.PI/2;shopWorld.draw()});
console.log(await pg.evaluate(()=>{const h=shopWorld.p.hit;return JSON.stringify(h&&{k:h.kind,c:h.code,m:h.m&&h.m.title})}));
await b.close()})();
