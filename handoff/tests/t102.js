const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700}});
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{shopWorld.p.x=22.3;shopWorld.p.y=6.5;shopWorld.p.a=-0.75;shopWorld.draw()});await p.waitForTimeout(700);await p.screenshot({path:'sn0.png'});
await p.evaluate(()=>{shopWorld.p.x=22.5;shopWorld.p.y=4.5;shopWorld.p.a=0;shopWorld.draw()});await p.waitForTimeout(700);await p.screenshot({path:'sn1.png'});await b.close()})()
