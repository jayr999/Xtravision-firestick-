const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:844,height:390},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{const q=shopWorld.p;q.x=21.75;q.y=4.15;q.a=-Math.PI/2-.12;shopWorld.draw()});
await p.waitForTimeout(800);await p.screenshot({path:`spot_0.png`,clip:{x:222,y:120,width:400,height:240}});
console.log(errs);await b.close()})()
