const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(3500);
let i=0;const poses=[[23.5,3.4,-1.571],[23.0,3.0,-1.4],[16.5,3.4,-1.571],[17.5,3.3,-1.2]];
for(const [x,y,a] of poses){await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(250);
await p.screenshot({path:'q_'+(i++)+'.png',clip:{x:0,y:200,width:393,height:400}});}
await b.close()})()
