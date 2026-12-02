const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext()).newPage();
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(2500);
const u=await pg.evaluate(()=>shopWorld._ps2Top());fs.writeFileSync('sv/ps2top.png',Buffer.from(u.split(',')[1],'base64'));await b.close()})();
