const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:760},deviceScaleFactor:1});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.action='coinSetup';document.body.appendChild(b);b.click()});await p.waitForTimeout(1200);
await p.click('[data-action=chancePick][data-choice="0"]');await p.waitForTimeout(300);await p.click('[data-action=chancePick][data-choice="1"]');await p.waitForTimeout(900);
await p.click('#coinChoose');
const t0=Date.now();
for(let i=0;i<9;i++){await p.waitForTimeout(i?330:500);await p.screenshot({path:'cf'+i+'.png',clip:{x:20,y:190,width:353,height:440}})}
await p.waitForTimeout(2500);console.log(await p.evaluate(()=>document.querySelector('#panel')?.innerText.slice(0,150)));
console.log(errs);await b.close()})();
