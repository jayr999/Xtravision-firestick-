const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720},userAgent:'Mozilla/5.0 (Linux; Android 9; AFTMM Build/PS7233) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1');if(!sessionStorage.getItem('d')){sessionStorage.setItem('d','1');localStorage.setItem('xvRun',JSON.stringify({t:Date.now()-600000,phase:'shop',screen:'shop',clean:0,errors:['Out of memory'],gpu:true,gpuFrames:120,size:[576,324],fps:14,heapMB:340,up:48,pre:1}))}}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});await p.waitForTimeout(3000);
console.log('dialog',await p.evaluate(()=>!!document.getElementById('xvCrash')),'focus',await p.evaluate(()=>document.activeElement.id));
await p.screenshot({path:'crash.png'});
await p.keyboard.press('Escape');await p.waitForTimeout(300);console.log('closed',await p.evaluate(()=>!document.getElementById('xvCrash')));
await p.evaluate(()=>window.xvCrash.specs());await p.waitForTimeout(300);await p.screenshot({path:'specs.png'});
console.log(errs);await b.close()})();
