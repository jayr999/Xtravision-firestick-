const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},userAgent:'Mozilla/5.0 (Linux; Android 11; AFTKM Build/RS7326.3047N; wv) AppleWebKit/537.36 Chrome/152.0.0.0 Mobile Safari/537.36'});
await ctx.route(/image\.tmdb\.org|metahub|api\.themoviedb|fonts\.g|open-meteo/,r=>r.abort());
await ctx.addInitScript(()=>{window.FireTV=true;localStorage.setItem('xvFirstRun','1');localStorage.setItem('xvPos',JSON.stringify({x:5,y:12,a:1,t:Date.now()}));localStorage.setItem('xvFps','1')});
const p=await ctx.newPage();await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});await p.waitForTimeout(2500);
console.log(await p.evaluate(()=>({p:[window.shopWorld.p.x,window.shopWorld.p.y,window.shopWorld.p.a],zone:window.shopWorld.p.zone,hit:window.shopWorld.p.hit&&window.shopWorld.p.hit.kind,fps:document.getElementById('fpsBadge').textContent})));
await p.screenshot({path:'spawn.png'});await b.close()})();
