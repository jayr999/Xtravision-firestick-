const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3500);
for(const [n,x,y,a] of [['ps',12.0,10.75,Math.PI/2+.25],['ps2',11.7,10.75,Math.PI/2-.05]]){
await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(300);
await p.screenshot({path:'v83_'+n+'.png',clip:{x:0,y:300,width:393,height:300}});}
await b.close()})()
