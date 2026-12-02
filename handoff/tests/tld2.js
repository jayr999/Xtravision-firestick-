const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.route('**/world.js*',async r=>{await new Promise(s=>setTimeout(s,2500));r.continue()});
await p.goto('http://localhost:8765/index.html?tv=1',{waitUntil:'commit'});await p.waitForTimeout(1500);await p.screenshot({path:'load-screen.png'});await b.close()})()
