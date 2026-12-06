const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3000);
await p.evaluate(()=>{shopWorld.p.x=4;shopWorld.p.y=8;shopWorld.p.a=Math.PI/2-.2;shopWorld.draw()});
console.log(await p.evaluate(()=>Object.keys(window.__d||{}).join(' ')));await b.close()})()
