const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-gl=angle']});
for(const q of ['?tv=1&scale=1','?tv=1&scale=1&gl=0']){const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html'+q);await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});await p.waitForTimeout(2500);
console.log(q,'gpu',await p.evaluate(()=>window.shopWorld.gpu()),errs);await p.close()}
await b.close()})();
