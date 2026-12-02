const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:960,height:540}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1');if(!sessionStorage.getItem('s')){sessionStorage.setItem('s','1');localStorage.setItem('xvRun',JSON.stringify({t:Date.now()-5000,phase:'loading',screen:'loading',clean:0,stage:'loaded world.js',errors:[],up:3}))}}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&gl=0');
await p.waitForSelector('#xcClose',{timeout:20000});
console.log(await p.evaluate(()=>[window.xvNoArt,window.xvAutoSafe,['xvNoArt','xvOutside','xvGfx'].map(k=>localStorage.getItem(k)),document.querySelector('#xvCrash li')?.textContent.slice(0,80)]));
await p.evaluate(()=>document.getElementById('xcClose').click());
await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});await p.waitForTimeout(800);
console.log('opened',await p.evaluate(()=>!!window.shopWorld),errs);await p.screenshot({path:'safe.png'});await b.close()})();
