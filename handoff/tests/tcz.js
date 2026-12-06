const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:760},deviceScaleFactor:3});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.action='coinSetup';document.body.appendChild(b);b.click()});await p.waitForTimeout(1200);
await p.click('[data-action=chancePick][data-choice="0"]');await p.waitForTimeout(300);await p.click('[data-action=chancePick][data-choice="1"]');await p.waitForTimeout(900);
await p.screenshot({path:'inspz.png',clip:{x:20,y:180,width:353,height:300}});
await p.click('#coinChoose');
for(let i=0;i<5;i++){await p.waitForTimeout(i?160:1000);await p.screenshot({path:'cz'+i+'.png',clip:{x:90,y:260,width:220,height:160}})}
console.log(errs);await b.close()})();
