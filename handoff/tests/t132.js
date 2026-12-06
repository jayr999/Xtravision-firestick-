const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3500);
await p.evaluate(()=>{shopWorld.p.x=10.5;shopWorld.p.y=8.5;shopWorld.p.a=0.5;shopWorld.draw()});await p.waitForTimeout(250);
await p.screenshot({path:'k_9.png',clip:{x:0,y:200,width:393,height:400}});
await p.evaluate(()=>{shopWorld.p.x=10.2;shopWorld.p.y=8.5;shopWorld.p.a=-1.3;shopWorld.draw()});await p.waitForTimeout(250);
await p.screenshot({path:'k_8.png',clip:{x:0,y:200,width:393,height:400}});
await b.close()})()
