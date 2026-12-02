const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:520},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2500);await p.evaluate(()=>{const t=document.getElementById("tip");t&&t.remove();document.querySelectorAll(".toast,.netNote").forEach(e=>e.remove())});
const views=JSON.parse(process.argv[2]);let i=0;
for(const [x,y,a] of views){await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(300);await p.screenshot({path:`${process.argv[3]||'tw'}${i++}.png`})}
await b.close()})();
