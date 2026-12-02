const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:1});
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3500);
const set=(x,y,a)=>p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);
await set(11.5,4.6,-1.57);await p.screenshot({path:'u_0.png',clip:{x:0,y:100,width:393,height:450}});
for(let k=0;k<12;k++){await set(11.5,4.2,-1.57);await p.waitForTimeout(130)} await p.screenshot({path:'u_1.png',clip:{x:0,y:100,width:393,height:450}});
await b.close()})()
