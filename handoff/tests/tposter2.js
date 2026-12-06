const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:844,height:390}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(3000);
const click=a=>p.evaluate(a=>{const x=document.createElement('button');x.dataset.action=a;document.body.appendChild(x);x.click();x.remove()},a);
await click('front');await p.waitForTimeout(1500);await p.screenshot({path:'pp0.png'});
for(const [k,ms,n] of [['ArrowUp',700,'pp1'],['ArrowRight',420,'pp2'],['ArrowUp',700,'pp3']]){await p.keyboard.down(k);await p.waitForTimeout(ms);await p.keyboard.up(k);await p.waitForTimeout(500);await p.screenshot({path:n+'.png'})}
console.log(errs);await b.close()})()
