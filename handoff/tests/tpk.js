const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});await p.waitForTimeout(800);
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.action='coinSetup';document.body.appendChild(b);b.click()});await p.waitForTimeout(1000);
await p.screenshot({path:'pk.png'});console.log(await p.evaluate(()=>{const e=document.querySelector('#panel .panelBody')||document.querySelector('#panel');return [e.scrollHeight,e.clientHeight]}));console.log(errs);await b.close()})();
