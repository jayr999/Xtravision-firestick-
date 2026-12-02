const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await b.newPage({viewport:{width:393,height:760},deviceScaleFactor:1});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/404|ERR_/.test(m.text()))errs.push(m.text())});
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2500);await p.mouse.click(200,300);
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.action='coinSetup';document.body.appendChild(b);b.click()});await p.waitForTimeout(1200);
await p.click('[data-action=chancePick][data-choice="0"]');await p.waitForTimeout(300);await p.click('[data-action=chancePick][data-choice="1"]');await p.waitForTimeout(900);
await p.click('#coinChoose');const t0=Date.now();
const marks=[2.9,3.25,3.45,3.75,4.6,6.5,8.4,9.5,10.2,11.2];
for(let i=0;i<marks.length;i++){const wait=marks[i]*1000-(Date.now()-t0);if(wait>0)await p.waitForTimeout(wait);await p.screenshot({path:'rs'+i+'.png',clip:{x:20,y:190,width:353,height:440}})}
await p.waitForTimeout(3000);console.log(await p.evaluate(()=>document.querySelector('#panel')?.innerText.slice(0,110)));console.log(errs);await b.close()})();
