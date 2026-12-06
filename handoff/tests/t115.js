const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3000);
let i=0;for(const [x,y,a] of [[10.2,13.8,-Math.PI/2],[4,8,Math.PI/2-.2]]){await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(600);await p.screenshot({path:`bn_${i++}.png`})}console.log(errs);await b.close()})()
