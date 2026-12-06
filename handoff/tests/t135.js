const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:1});
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3500);
const poses=[[1.5,5.0,0],[1.5,5.0,1.57],[1.5,5.0,3.14],[1.5,5.0,4.71],[1.5,12.5,1.57],[1.5,12.5,4.71],[8,5,3.14],[8,5,4.71]];let i=0;
for(const [x,y,a] of poses){await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(150);
await p.screenshot({path:'v_'+(i++)+'.png',clip:{x:0,y:100,width:393,height:300}});}
await b.close()})()
