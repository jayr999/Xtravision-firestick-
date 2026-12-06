const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3500);
let i=0;for(const [x,y,a] of [[24.5,5.6,-Math.PI/2],[22.8,4.4,-Math.PI/2+.3],[24.5,3.6,-Math.PI/2]]){
await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(300);
await p.screenshot({path:'f_'+(i++)+'.png',clip:{x:0,y:200,width:393,height:350}});}
await b.close()})()
