const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:500},deviceScaleFactor:2});
await p.goto('http://localhost:8765/_rot.html');await p.waitForTimeout(800);await p.screenshot({path:'rot.png'});await b.close()})()
