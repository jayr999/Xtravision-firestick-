const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:640}});
await p.goto('http://localhost:8765/t_rip.html');await p.waitForTimeout(450);await p.screenshot({path:'rp0.png'});await p.waitForTimeout(1200);await p.screenshot({path:'rp1.png'});await b.close()})();
