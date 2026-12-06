const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:520},deviceScaleFactor:1});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2500);let i=0;
for(const k of ['c','e','d','f','i','H']){await p.evaluate(k=>{shopWorld.teleport(k);shopWorld.draw()},k);await p.waitForTimeout(400);await p.screenshot({path:`tl2_${i++}.png`})}
console.log(errs);await b.close()})();
