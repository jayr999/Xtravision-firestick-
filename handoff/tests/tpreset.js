const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},userAgent:'Mozilla/5.0 (Linux; Android 11; AFTKM Build/RS7326.3047N; wv) AppleWebKit/537.36 Chrome/152.0.0.0 Mobile Safari/537.36'});
await ctx.route(/image\.tmdb\.org|metahub|api\.themoviedb|fonts\.g|open-meteo/,r=>r.abort());
await ctx.addInitScript(()=>{window.FireTV=true;localStorage.setItem('xvFirstRun','1')});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:8765/index.html?tv=1&gl=0&spawn=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.action='settings';document.body.appendChild(b);b.click()});await p.waitForTimeout(1000);
for(const v of ['fast','sharp','balanced']){await p.selectOption('#presetMode',v);await p.waitForTimeout(300);console.log(v,JSON.stringify(await p.evaluate(()=>({lock:localStorage.getItem('xvLock'),out:localStorage.getItem('xvOutside'),art:localStorage.getItem('xvNoArt'),cfg:JSON.parse(localStorage.getItem('xv:v3:config')||'{}'),pre:localStorage.getItem('xvPreset')}))))}
console.log(errs);await b.close()})();
