const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n')[1]));
pg.on('response',r=>{if(r.status()>=400&&!/tt\d+/.test(r.url()))console.log(r.status(),r.url())});
await pg.goto('http://localhost:8123/index.html?tv=0');await pg.waitForTimeout(2500);await b.close()})();
