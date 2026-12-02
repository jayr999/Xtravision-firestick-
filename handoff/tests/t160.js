const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(3500);
const sd=await p.evaluate(()=>JSON.stringify(shopWorld.sd.D));console.log(sd);
const [,,,x,y]=JSON.parse(sd);
const poses=[[x,y-.15,-1.571],[x-.9,y-.15,-1.2],[x,y+.9,-1.571],[x-.5,y-1.0,-1.571]];let i=0;
for(const [px,py,a] of poses){await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[px,py,a]);await p.waitForTimeout(300);
console.log(await p.evaluate(()=>JSON.stringify({k:shopWorld.p.hit&&shopWorld.p.hit.kind,d:shopWorld.p.hit&&shopWorld.p.hit.d,m:!!(shopWorld.p.hit&&shopWorld.p.hit.m)})));
await p.screenshot({path:'q_'+(i++)+'.png',clip:{x:0,y:200,width:393,height:400}});}
await b.close()})()
