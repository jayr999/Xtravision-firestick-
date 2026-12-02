const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html?tv=1',{waitUntil:'commit'});await p.waitForTimeout(3000);
console.log(await p.evaluate(()=>{const l=document.getElementById('ldLogo'),x=document.getElementById('xvLoad');return JSON.stringify({l:!!l,x:!!x,r:l&&l.getBoundingClientRect(),cls:x&&x.className,vis:l&&getComputedStyle(l).visibility})}));
await p.screenshot({path:'ld_a.png'});console.log(errs);await b.close()})();
