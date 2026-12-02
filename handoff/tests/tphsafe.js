const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'});
await ctx.route(/image\.tmdb\.org|metahub|api\.themoviedb|fonts\.g|open-meteo/,r=>r.abort());
await ctx.addInitScript(()=>{if(!sessionStorage.__d){sessionStorage.__d=1;localStorage.setItem('xvFirstRun','1');localStorage.setItem('xvRun',JSON.stringify({t:Date.now()-5000,clean:0,phase:'loading'}));localStorage.setItem('xvStrikes','1');localStorage.setItem('xvSafe','1');localStorage.setItem('xvSafeWhy','The app closed unexpectedly twice in a row.')}});
const p=await ctx.newPage();await p.goto('http://localhost:8765/index.html');await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>({safe:window.xvSafe,badge:!document.getElementById('safeBadge').hidden,buf:window.shopWorld.buffer()})));await b.close()})();
