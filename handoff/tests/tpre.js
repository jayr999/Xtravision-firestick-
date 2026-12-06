const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1');localStorage.setItem('xvPreload','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForSelector('#ldLogo',{timeout:20000});
const msgs=new Set();const t=Date.now();while(Date.now()-t<30000&&await p.$('#xvLoad')){msgs.add(await p.evaluate(()=>document.getElementById('ldMsg')?.textContent));await p.waitForTimeout(500)}
console.log([...msgs],'done in',Date.now()-t,errs);await b.close()})();
