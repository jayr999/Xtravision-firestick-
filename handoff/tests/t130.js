const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3500);
let i=0;for(const [x,y,a] of [[10.3,6.2,2.3],[9.9,8.4,0.9],[9.6,7.2,1.1],[10.5,7.5,-0.4]]){
await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(250);
await p.screenshot({path:'c_'+(i++)+'.png',clip:{x:0,y:200,width:393,height:300}});}
await b.close()})()
