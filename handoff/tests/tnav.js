const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(3500);
const lab=()=>p.evaluate(()=>{const a=document.activeElement;return a?(a.id||a.dataset?.action||a.placeholder||a.textContent.trim().slice(0,22)||a.tagName):'none'});
await p.keyboard.press('m');await p.waitForTimeout(600);
console.log('menu items:',await p.evaluate(()=>[...document.querySelectorAll('#panel button,#panel input,#panel select')].map(e=>(e.id||e.dataset.action||e.placeholder||e.textContent.trim().slice(0,18)))));
// open settings through its menu button if present
const hasS=await p.evaluate(()=>!!document.querySelector('#panel [data-action="settings"]'));console.log('settings btn',hasS);
if(hasS){await p.evaluate(()=>document.querySelector('#panel [data-action="settings"]').click());await p.waitForTimeout(800)}
const seq=[];for(let i=0;i<40;i++){seq.push(await lab());await p.keyboard.press('ArrowDown');await p.waitForTimeout(60)}
console.log('DOWN:',seq.join(' > '));
const total=await p.evaluate(()=>[...document.querySelectorAll('#panel button:not(:disabled),#panel input:not(:disabled),#panel select:not(:disabled),#panel textarea')].filter(e=>e.getClientRects().length).map(e=>(e.id||e.dataset.action||e.placeholder||e.textContent.trim().slice(0,22))));
console.log('ALL visible focusables (',total.length,'):',total.join(' | '));
await p.screenshot({path:'nav.png'});console.log(errs);await b.close()})()
