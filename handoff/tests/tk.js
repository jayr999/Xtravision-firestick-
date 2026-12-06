const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(3000);
console.log(await p.evaluate(()=>[getComputedStyle(document.documentElement).getPropertyValue('--k'),getComputedStyle(document.body).getPropertyValue('--k'),getComputedStyle(document.body).getPropertyValue('--tiny'),document.body.className]));await b.close()})()
