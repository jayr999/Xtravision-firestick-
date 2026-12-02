const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:760},deviceScaleFactor:1});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.action='coinSetup';b.id='tmpc';document.body.appendChild(b);b.click()});await p.waitForTimeout(1200);
console.log(await p.evaluate(()=>document.querySelector('#panel')?.innerText.slice(0,200)));
await p.click('[data-action=chancePick][data-choice="0"]');await p.waitForTimeout(300);await p.click('[data-action=chancePick][data-choice="1"]');await p.waitForTimeout(900);await p.screenshot({path:'coin0.png'});console.log('choose?',await p.evaluate(()=>!!document.getElementById('coinChoose')));await p.click('#coinChoose');await p.waitForTimeout(1250);await p.screenshot({path:'coinA.png'});await p.waitForTimeout(700);await p.screenshot({path:'coinB.png'});
console.log('canvas',await p.evaluate(()=>!!document.getElementById('coinCanvas')));
await p.screenshot({path:'coin1.png'});await p.waitForTimeout(6000);console.log(await p.evaluate(()=>document.querySelector('#panel')?.innerText.slice(0,160)));console.log(errs);await b.close()})();
