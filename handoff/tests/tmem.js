const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&scale=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>{const w=window.shopWorld,o=[];for(let i=0;i<80;i++){w.p.x=3+i*.28;w.p.y=4+(i%9)*1.9;w.p.a=i*.4;w.draw()}return JSON.stringify([window.__xvCache(),window.__xvCacheTop()])}),errs);
await b.close()})();
