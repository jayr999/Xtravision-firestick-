const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3000);
console.log(await p.evaluate(()=>Object.keys(shopWorld).join(',')));
await p.evaluate(()=>{shopWorld.p.x=22.2;shopWorld.p.y=4.0;shopWorld.p.a=0;shopWorld.draw()});await p.waitForTimeout(600);await p.screenshot({path:'sn_0.png'});console.log(errs);await b.close()})()
