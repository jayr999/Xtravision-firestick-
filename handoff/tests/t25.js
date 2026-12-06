const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const pg=await ctx.newPage();
await pg.goto('http://localhost:8123/index.html?device=ios');await pg.waitForTimeout(2500);
await pg.touchscreen.tap(309,608);await pg.waitForTimeout(700);console.log(await pg.evaluate(()=>document.getElementById('panel').querySelector('h3,.eyebrow')?.textContent));console.log(await pg.evaluate(()=>{const r=document.getElementById('heldBasket').getBoundingClientRect();const x=r.left+r.width*.6,y=r.top+r.height*.8;const e=document.elementFromPoint(x,y);return [e.id||e.className||e.tagName,getComputedStyle(document.getElementById('heldBasket')).pointerEvents,Math.round(x),Math.round(y)]}));
await b.close()})();
