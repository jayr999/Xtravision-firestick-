const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:852}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));pg.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())});pg.on('requestfailed',r=>console.log('FAIL',r.url()));pg.on('console',m=>{if(m.type()==='error')console.log('CON',m.text())});
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);await pg.screenshot({path:'sv/pub.png'});await b.close()})();
