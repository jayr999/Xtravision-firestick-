const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:844,height:390}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2000);
const click=a=>p.evaluate(a=>{const x=document.createElement('button');x.dataset.action=a;document.body.appendChild(x);x.click();x.remove()},a);
const btn=s=>p.evaluate(s=>{const x=[...document.querySelectorAll('#content button')].find(b=>b.dataset.action===s);x&&x.click();return !!x},s);
await click('rpsSetup');await p.waitForTimeout(300);
await p.click('#content [data-action=chancePick] >> nth=0');await p.waitForTimeout(200);
await p.click('#content [data-action=chancePick] >> nth=1').catch(()=>{});await p.waitForTimeout(300);
console.log((await p.innerText('#content')).slice(0,120));
await btn('rpsShow');await p.waitForTimeout(1300);await p.screenshot({path:'b1.png'});
await p.click('#content [data-action=chanceRps] >> nth=0');await p.waitForTimeout(200);
await btn('rpsShow');await p.waitForTimeout(300);
console.log('timer?',await p.evaluate(()=>!!document.querySelector('.gameTimer')));
await p.waitForTimeout(8400); // expire -> auto move -> reveal
await p.screenshot({path:'b2.png'});
await p.waitForTimeout(1500);await p.screenshot({path:"b3.png"});
await p.waitForTimeout(4500);await p.screenshot({path:'b4.png'});
console.log((await p.innerText('#content')).slice(0,200));
await b.close();console.log(errs)})()
