const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{shopWorld.p.x=11.5;shopWorld.p.y=19;shopWorld.p.a=Math.PI/2;shopWorld.draw()});
const c=await p.evaluate(()=>1);await p.waitForTimeout(800);await p.screenshot({path:'bw.png'});await b.close()})()
