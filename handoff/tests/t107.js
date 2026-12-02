const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3000);
let i=0;for(const [x,y,a] of [[22.2,5.4,-Math.PI/2-.2],[21.4,4.6,-Math.PI/2+.5],[10.5,6,-Math.PI/2],[7.5,8.5,Math.PI+0.6]]){await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(700);await p.screenshot({path:`tp_${i++}.png`})}console.log(errs);await b.close()})()
