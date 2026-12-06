const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&hold=1');await p.waitForSelector('#xvLoad',{state:'detached',timeout:60000});await p.waitForTimeout(1500);
console.log(await p.evaluate(async()=>{const w=window.shopWorld;const out=[];const t=performance.now();const r=await w.calibrate(()=>{});out.push('picked '+r+' buf '+w.buffer().join('x')+' took '+Math.round(performance.now()-t));return out.join(' | ')}));
console.log(await p.evaluate(()=>[window.__xvMs,document.getElementById('view').width]));await b.close()})();
