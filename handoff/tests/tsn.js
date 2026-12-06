const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await b.newPage({viewport:{width:393,height:700}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2500);
await p.mouse.click(200,300);await p.waitForTimeout(500);
await p.evaluate(()=>{shopWorld.p.x=24.5;shopWorld.p.y=4.5});await p.waitForTimeout(1500);
console.log('errs',errs);await b.close()})();
