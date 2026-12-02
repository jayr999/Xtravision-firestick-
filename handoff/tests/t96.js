const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:500}});
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
let i=0;for(const [x,y,a] of [[3.5,12.6,Math.PI/2],[23.5,12.6,Math.PI/2],[3.5,16.6,-Math.PI/2],[11.5,11,Math.PI/2]]){await p.evaluate(([x,y,a])=>{const q=shopWorld.p;q.x=x;q.y=y;q.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(400);await p.screenshot({path:`lv${i++}.png`})}
await b.close()})()
