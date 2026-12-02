const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(3500);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=20.5;p.y=4.3;p.a=-Math.PI/2+.4;window.__off=new Map();shopWorld.draw()});
console.log(await pg.evaluate(()=>[...(window.__off||new Map())].slice(0,10).join(' | ')+' total '+(window.__off?window.__off.size:0)));await b.close()})();
