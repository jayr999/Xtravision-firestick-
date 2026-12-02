const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3500);
let i=0;for(const [x,y,a] of [[4.5,8.5,Math.PI/2-1.1],[4.5,8.5,Math.PI/2+1.1],[6.5,12.5,Math.PI/2-1.3],[6.5,12.5,Math.PI/2+1.3]]){
await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(250);
await p.screenshot({path:'m_'+(i++)+'.png',clip:{x:0,y:100,width:393,height:450}});}
await b.close()})()
