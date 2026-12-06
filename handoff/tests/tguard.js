const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-gl=angle']});
const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1');if(!sessionStorage.getItem('done')){sessionStorage.setItem('done','1');localStorage.setItem('xvGlTry','1')}}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&scale=1');await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});await p.waitForTimeout(3500);
console.log('gpu',await p.evaluate(()=>[window.shopWorld.gpu(),localStorage.getItem('xvGfx'),document.getElementById('tip')&&document.getElementById('tip').textContent.slice(0,60)]),errs);await b.close()})();
