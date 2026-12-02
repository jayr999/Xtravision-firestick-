const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(3500);
for(const [n,open] of [['e0',false],['e1',true]]){await p.evaluate(([open])=>{shopWorld.p.x=11.5;shopWorld.p.y=3.6;shopWorld.p.a=-1.571;if(open&&!shopWorld.door())shopWorld.toggleDoor();shopWorld.draw()},[open]);await p.waitForTimeout(40);
await p.evaluate(()=>{shopWorld.p.x=11.5;shopWorld.p.y=3.6;shopWorld.p.a=-1.571;shopWorld.draw()});
await p.screenshot({path:n+'.png',clip:{x:0,y:200,width:393,height:400}})}
await b.close()})()
