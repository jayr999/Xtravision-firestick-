const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:420}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/t_claw.html');await p.waitForTimeout(1500);await p.screenshot({path:'cl.png'});await b.close()})();
