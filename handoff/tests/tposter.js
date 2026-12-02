const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:844,height:390}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(3000);
await p.screenshot({path:'ps0.png'});
for(const [k,ms,n] of [['ArrowUp',900,'ps1'],['ArrowLeft',500,'ps2'],['ArrowUp',900,'ps3']]){await p.keyboard.down(k);await p.waitForTimeout(ms);await p.keyboard.up(k);await p.waitForTimeout(400);await p.screenshot({path:n+'.png'})}
console.log(errs);await b.close()})()
