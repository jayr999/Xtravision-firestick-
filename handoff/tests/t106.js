const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3000);
await p.evaluate(()=>{shopWorld.p.x=7.5;shopWorld.p.y=8.5;shopWorld.p.a=Math.PI+0.6;shopWorld.draw()});await p.waitForTimeout(900);await p.screenshot({path:'sh0.png'});
await p.evaluate(()=>{shopWorld.p.x=9.5;shopWorld.p.y=8;shopWorld.p.a=Math.PI+0.0;shopWorld.draw()});await p.waitForTimeout(900);await p.screenshot({path:'sh1.png'});await b.close()})()
