const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(3500);
const poses=[[13.5,4.5,-1.571],[13.0,3.2,-1.3],[12.0,5,-1.2]];let i=0;
for(const [px,py,a] of poses){await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[px,py,a]);await p.waitForTimeout(300);
await p.screenshot({path:'q_'+(i++)+'.png',clip:{x:0,y:150,width:393,height:420}});}
await b.close()})()
