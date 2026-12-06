const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:844,height:390},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{const q=shopWorld.p;q.x=21.75;q.y=2.75;q.a=Math.PI/2;shopWorld.draw()});
await p.waitForTimeout(900);await p.screenshot({path:'spot_c.png'});
console.log(errs);await b.close()})()
