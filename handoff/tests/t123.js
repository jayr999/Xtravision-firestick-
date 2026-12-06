const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3500);
for(const [n,x,y,a] of [['w',7,6,-Math.PI/2-.3],['c',4.5,8.5,Math.PI/2-1.1]]){
await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(300);
await p.screenshot({path:'v88_'+n+'.png',clip:{x:0,y:100,width:393,height:450}});}
await b.close()})()
