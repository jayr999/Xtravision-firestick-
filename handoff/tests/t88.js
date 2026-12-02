const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:852},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('requestfailed',r=>errs.push('FAIL '+r.url()));
await p.goto('file://'+process.cwd()+'/pub/skel.html');await p.waitForTimeout(3000);
await p.screenshot({path:'port3.png'});console.log(errs.slice(0,10));await b.close()})()
