const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();
p.on('pageerror',e=>console.log('ERR',e.stack.split('\n').slice(0,4).join(' | ')));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2000);await b.close()})();
