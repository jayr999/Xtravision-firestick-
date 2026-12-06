const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3000);
let i=0;for(const [x,y,a] of [[11.6,10.6,Math.PI/2],[12.3,10.9,Math.PI/2+.45]]){await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(800);await p.screenshot({path:`ps_${i++}.png`})}console.log(errs);await b.close()})()
