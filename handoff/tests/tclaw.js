const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});await p.waitForTimeout(800);
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.action='claw';document.body.appendChild(b);b.click()});await p.waitForTimeout(1500);
const ms=await p.evaluate(()=>new Promise(r=>{let n=0,t0=performance.now();const f=()=>{n++;if(n<120)requestAnimationFrame(f);else r((performance.now()-t0)/n)};requestAnimationFrame(f)}));
console.log('frame ms',ms.toFixed(1));await p.screenshot({path:'claw.png'});console.log(errs);await b.close()})();
