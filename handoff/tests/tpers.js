const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:800,height:450}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__store={xvls:JSON.stringify({xvFps:'1',xvOutside:'simple',xvFirstRun:'1'})};window.xvNativePrefs={get:k=>window.__store[k]??null,set:(k,v)=>{window.__store[k]=v;return true},remove:k=>{delete window.__store[k]}}});
await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForTimeout(2000);
console.log(await p.evaluate(()=>[localStorage.getItem('xvFps'),localStorage.getItem('xvOutside'),document.getElementById('fpsBadge').hidden]));
await p.evaluate(()=>localStorage.setItem('xvPreload','1'));await p.waitForTimeout(1200);
console.log(await p.evaluate(()=>JSON.parse(window.__store.xvls).xvPreload));console.log(errs);await b.close()})();
