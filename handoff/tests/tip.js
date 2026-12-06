const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(3500);
await p.keyboard.press('m');await p.waitForTimeout(400);await p.evaluate(()=>document.querySelector('#panel [data-action="ipod"]').click());await p.waitForTimeout(800);
const head=()=>p.evaluate(()=>document.getElementById('ipHead').textContent+'|'+(document.querySelector('.ipList li.on')?.textContent||document.querySelector('.ipNow')?.textContent));
const out=[];for(const k of ['ArrowDown','ArrowDown','Enter','ArrowDown','ArrowRight','ArrowLeft','ArrowLeft','ArrowDown','ArrowDown','Enter','ArrowDown','ArrowUp','ArrowLeft']){await p.keyboard.press(k);await p.waitForTimeout(150);out.push(k+'→'+await head())}
console.log(out.join('\n'));await p.screenshot({path:'ip1.png'});console.log(errs);
// basket key + shop
await p.evaluate(()=>document.querySelector('.ipodX')?.click());await p.waitForTimeout(400);
await p.keyboard.press('Escape');await p.waitForTimeout(300);
await p.keyboard.press('b');await p.waitForTimeout(500);console.log('screen after b:',await p.evaluate(()=>document.getElementById('panel')?.dataset.screen));
await b.close()})()
