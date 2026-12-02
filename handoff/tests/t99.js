const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:1});
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
let i=0;for(const [x,y] of [[11.5,2.6],[11.5,4.5],[8,3]]){await p.evaluate(([x,y])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=-Math.PI/2;shopWorld.draw()},[x,y]);await p.waitForTimeout(900);await p.screenshot({path:`sw${i++}.png`})}
await b.close()})()
