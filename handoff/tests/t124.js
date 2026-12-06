const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3500);
await p.evaluate(()=>{shopWorld.p.x=21.9;shopWorld.p.y=2.5;shopWorld.p.a=Math.PI/2;shopWorld.draw()});await p.waitForTimeout(400);
await p.screenshot({path:'v89.png',clip:{x:0,y:250,width:393,height:350}});await b.close()})()
