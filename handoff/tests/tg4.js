const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:520},deviceScaleFactor:1});
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2200);let i=0;
for(const [x,y,a] of [[11.5,8,Math.PI],[11.5,8,0],[11.5,19,Math.PI],[11.5,15,Math.PI],[11.5,10.5,Math.PI]]){await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(300);await p.screenshot({path:`g4_${i++}.png`})}
await b.close()})();
