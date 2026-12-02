const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(3500);
await p.keyboard.press('m');await p.waitForTimeout(400);await p.evaluate(()=>document.querySelector('#panel [data-action="ipod"]').click());await p.waitForTimeout(800);
for(const k of ['ArrowDown','Enter','ArrowDown','Enter']){await p.keyboard.press(k);await p.waitForTimeout(150)}
await p.keyboard.press('Escape');await p.waitForTimeout(200);console.log(await p.evaluate(()=>document.getElementById('ipHead').textContent));
await p.keyboard.press('Escape');await p.waitForTimeout(200);console.log(await p.evaluate(()=>document.getElementById('ipHead').textContent));
await p.keyboard.press('Escape');await p.waitForTimeout(300);console.log(await p.evaluate(()=>document.getElementById('panel')?.dataset.screen));console.log(errs);await b.close()})()
