const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3000);
let i=0;for(const [x,y,a] of [[6.5,8.5,Math.PI/2],[3.2,6.5,0.3],[5.4,9.6,1.0],[8,9.5,2.2]]){await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(600);await p.screenshot({path:`ec_${i++}.png`})}console.log(errs);await b.close()})()
