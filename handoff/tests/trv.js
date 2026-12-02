const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await b.newPage({viewport:{width:393,height:760},deviceScaleFactor:1});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/404|ERR_/.test(m.text()))errs.push(m.text())});
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2500);await p.mouse.click(200,300);
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.action='coinSetup';document.body.appendChild(b);b.click()});await p.waitForTimeout(1200);
await p.click('[data-action=chancePick][data-choice="0"]');await p.waitForTimeout(300);await p.click('[data-action=chancePick][data-choice="1"]');await p.waitForTimeout(900);
await p.click('#coinChoose');await p.waitForTimeout(4200);
for(let i=0;i<10;i++){await p.screenshot({path:'rv'+i+'.png',clip:{x:20,y:190,width:353,height:440}});await p.waitForTimeout(280)}
await p.waitForTimeout(1500);console.log(await p.evaluate(()=>document.querySelector('#panel')?.innerText.slice(0,120)));console.log(errs);await b.close()})();
