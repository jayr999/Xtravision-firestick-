const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:500},deviceScaleFactor:2});
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
let i=0;for(const [x,y,a] of [[21.1,2.5,Math.atan2(1,0.4)],[21.7,2.6,Math.PI/2],[21.7,4.6,-Math.PI/2]]){await p.evaluate(([x,y,a])=>{const q=shopWorld.p;q.x=x;q.y=y;q.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(400);await p.screenshot({path:`ip${i++}.png`})}
await b.close()})()
