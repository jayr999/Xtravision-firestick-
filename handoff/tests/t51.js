const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);
console.log(await pg.evaluate(()=>{let n=0,t=0;for(const [k,v] of shopWorld._faces){t++;if(Array.isArray(v))n+=v.filter(Boolean).length}return [t,n]}));await b.close()})();
