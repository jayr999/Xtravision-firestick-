const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:844,height:390},deviceScaleFactor:1});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(3000);
await p.evaluate(()=>{const bt=document.createElement('button');bt.dataset.action='claw';document.body.appendChild(bt);bt.click()});
await p.waitForTimeout(2000);await p.screenshot({path:'cw_0.png'});
await p.evaluate(()=>{Math.random=()=>0.01});
await p.click('[data-action=aimLeft]').catch(()=>{});
await p.click('.dropBtn');
for(let i=1;i<=9;i++){await p.waitForTimeout(1100);await p.screenshot({path:'cw_'+i+'.png'})}
console.log(errs.length?errs:'ok');await b.close()})()
