const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:600},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{const q=shopWorld.p;q.x=11.5;q.y=4.2;q.a=Math.PI/2;shopWorld.draw()});await p.waitForTimeout(600);
await p.screenshot({path:'bs0.png'});
await p.evaluate(()=>{const q=shopWorld.p;q.x=11.5;q.y=8.2;q.a=Math.PI/2;shopWorld.draw()});await p.waitForTimeout(600);
await p.screenshot({path:'bs1.png'});console.log(errs);await b.close()})()
