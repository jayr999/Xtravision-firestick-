const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:500},deviceScaleFactor:1});
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
console.log(JSON.stringify(await p.evaluate(()=>['S','P','A','%','&'].map(k=>[k,...shopWorld.sd[k].slice(0,1),...shopWorld.sd[k].slice(3)]))));
let i=0;for(const k of ['S','P','A','%','&']){await p.evaluate(k=>{shopWorld.teleport(k);shopWorld.p.y+=1.5;shopWorld.p.a=-Math.PI/2;shopWorld.draw()},k);await p.waitForTimeout(400);await p.screenshot({path:`tp${i++}.png`})}
await b.close()})()
