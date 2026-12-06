const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:2400,height:560}});
await p.goto('http://localhost:8765/_bk.html');await p.waitForTimeout(1500);await p.screenshot({path:'bk.png'});await b.close()})()
