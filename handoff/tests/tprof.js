const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},userAgent:'Mozilla/5.0 (Linux; Android 11; AFTKM Build/RS7326.3047N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36'});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
const c=await ctx.newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate:6});
const t0=Date.now();await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForSelector('#xvLoad',{state:'detached',timeout:170000});
console.log('load s',((Date.now()-t0)/1000).toFixed(1));
console.log(await p.evaluate(()=>({p:window.xvProfile&&[window.xvProfile.label,window.xvProfile.tier,window.xvProfile.skipCal],keys:['xvProfile','xvOutside','xvGfx','xvPreload'].map(k=>localStorage.getItem(k)),gpu:window.shopWorld.gpu()})));
await p.waitForTimeout(1500);await p.screenshot({path:'prof.png'});
console.log('toast',await p.evaluate(()=>document.body.innerText.match(/Detected[^\n]*/)?.[0]));
// relaunch: should not re-apply
await p.evaluate(()=>localStorage.setItem('xvOutside','auto'));await p.reload();await p.waitForSelector('#xvLoad',{state:'detached',timeout:170000});
console.log('after reload keep user choice',await p.evaluate(()=>localStorage.getItem('xvOutside')));console.log(errs);await b.close()})();
