const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3500);
for(const [n,x,y,a] of [['ps',11.4,10.6,Math.PI/2+.05],['sh',3.5,8,Math.PI/2-.9]]){
await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(400);
await p.screenshot({path:'v82_'+n+'.png'});}
await b.close()})()
