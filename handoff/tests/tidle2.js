const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},deviceScaleFactor:1,userAgent:'Mozilla/5.0 (Linux; Android 11; AFTKM Build/RS7326.3047N; wv) AppleWebKit/537.36 Chrome/152.0.0.0 Mobile Safari/537.36'});
await ctx.route(/image\.tmdb\.org|metahub|api\.themoviedb|fonts\.g|open-meteo/,r=>r.abort());
await ctx.addInitScript(()=>{window.FireTV=true;localStorage.setItem('xvFirstRun','1')});
const p=await ctx.newPage();await p.goto('http://localhost:8765/index.html?tv=1&gl=0&idle=4');await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});
await p.waitForTimeout(1500);await p.screenshot({path:'idle0.png'});
await p.waitForTimeout(7000);await p.screenshot({path:'idle1.png'});await p.waitForTimeout(5500);await p.screenshot({path:'idle2.png'});
console.log(await p.evaluate(()=>({on:document.getElementById('idlePano').className,blur:document.body.classList.contains('xvIdleOn'),idle:window.xvIdle,branch:!!document.querySelector('.xvBranch')})));
await p.keyboard.press('ArrowUp');await p.waitForTimeout(1600);console.log(await p.evaluate(()=>({hidden:document.getElementById('idlePano').hidden,blur:document.body.classList.contains('xvIdleOn'),idle:window.xvIdle})));await b.close()})();
