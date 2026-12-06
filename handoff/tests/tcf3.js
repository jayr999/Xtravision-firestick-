const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:760},deviceScaleFactor:1});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.action='coinSetup';document.body.appendChild(b);b.click()});await p.waitForTimeout(1200);
await p.click('[data-action=chancePick][data-choice="0"]');await p.waitForTimeout(300);await p.click('[data-action=chancePick][data-choice="1"]');await p.waitForTimeout(900);
await p.click('#coinChoose');
const T=[.62,.7,.78,.88,1.0,1.15,1.4,1.8];const t0=Date.now();
for(let i=0;i<T.length;i++){const w=T[i]*1000-(Date.now()-t0);if(w>0)await p.waitForTimeout(w);await p.screenshot({path:'tg'+i+'.png',clip:{x:20,y:190,width:353,height:440}})}
console.log(errs);await b.close()})();
