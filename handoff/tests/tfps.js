const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});await p.waitForTimeout(800);
await p.evaluate(()=>localStorage.setItem('xvFps','1'));await p.reload();await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});
await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>{const f=document.getElementById('fpsBadge');return [f.hidden,f.textContent,JSON.stringify(f.getBoundingClientRect())]}));
await p.screenshot({path:'fps.png'});console.log(errs);await b.close()})();
