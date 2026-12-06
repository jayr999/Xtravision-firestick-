const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3500);
let i=0;for(const [x,y,a] of [[12.6,10.8,Math.PI/2+.8],[12.2,11.0,Math.PI/2+.6],[10.6,10.8,Math.PI/2-.6],[11.4,10.6,Math.PI/2],[10.4,11.6,Math.PI/2-.9],[12.5,11.8,Math.PI/2+1.1]]){
await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(250);
await p.screenshot({path:'q_'+(i++)+'.png',clip:{x:0,y:250,width:393,height:300}});}
await b.close()})()
