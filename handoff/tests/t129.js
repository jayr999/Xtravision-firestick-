const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3500);
const poses=[[10.5,8.5,0.5],[10.9,8.0,0.2],[10.2,7.0,0.7],[9.5,7.6,0.9],[10.5,8.5,1.0],[10.6,9.5,0.0]];
let i=0;for(const [x,y,a] of poses){
await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(250);
await p.screenshot({path:'h_'+(i++)+'.png',clip:{x:0,y:200,width:393,height:400}});}
await b.close()})()
