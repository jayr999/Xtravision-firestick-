const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3000);
await p.evaluate(()=>{shopWorld.p.x=22.2;shopWorld.p.y=4.2;shopWorld.p.a=-0.3;shopWorld.draw()});await p.waitForTimeout(900);await p.screenshot({path:'fr0.png'});
await p.evaluate(()=>{shopWorld.p.x=21.5;shopWorld.p.y=3.5;shopWorld.p.a=0;shopWorld.draw()});await p.waitForTimeout(900);await p.screenshot({path:'fr1.png'});console.log(errs);await b.close()})()
