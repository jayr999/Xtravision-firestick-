const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:760}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(3000);
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.action='vote';document.body.appendChild(b);b.click()});await p.waitForTimeout(1000);
await p.screenshot({path:'v2_0.png'});
for(let i=0;i<3;i++){const n=await p.$$('[data-action=addNominee]');if(n.length){await n[0].click();await p.waitForTimeout(300)}}
await p.screenshot({path:'v2_1.png'});
console.log(await p.evaluate(()=>[...document.querySelectorAll('[data-action]')].map(b=>b.dataset.action+(b.disabled?'(d)':'')).slice(0,25).join(',')));
await p.click('[data-action=startVote]').catch(e=>console.log('nostart'));await p.waitForTimeout(700);await p.screenshot({path:'v2_2.png'});
await p.click('[data-action=castVote][data-choice="0"]');await p.waitForTimeout(1100);await p.screenshot({path:'v2_3.png'});await p.waitForTimeout(1600);await p.screenshot({path:'v2_4.png'});
await p.click('[data-action=nextVoter]');await p.click('[data-action=castVote][data-choice="1"]');await p.waitForTimeout(3500);
await p.click('[data-action=nextVoter]');await p.click('[data-action=castVote][data-choice="0"]');await p.waitForTimeout(3500);
await p.screenshot({path:'v2_5.png'});
await p.click('[data-action=finishVote]');await p.waitForTimeout(2500);await p.screenshot({path:'v2_6.png'});await p.waitForTimeout(3000);await p.screenshot({path:'v2_7.png'});await p.waitForTimeout(3500);await p.screenshot({path:'v2_8.png'});
console.log(errs);await b.close()})()
