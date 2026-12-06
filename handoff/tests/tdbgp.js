const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},deviceScaleFactor:2,userAgent:'Mozilla/5.0 (Linux; Android 11; AFTKM Build/RS7326.3047N; wv) AppleWebKit/537.36 Chrome/152.0.0.0 Mobile Safari/537.36'});
const img=fs.readFileSync('fakeposter.jpg');let n=0;
await ctx.route(/image\.tmdb\.org/,r=>{n++;r.fulfill({status:200,contentType:'image/jpeg',body:img,headers:{'access-control-allow-origin':'*'}})});
await ctx.addInitScript(()=>{window.FireTV=true;try{localStorage.setItem('xvFirstRun','1');const a=[];for(let i=0;i<300;i++)a.push({id:'tt'+(1000000+i),tmdb:50000+i,title:'Film '+i,year:'2000',type:'movie',poster:'https://image.tmdb.org/t/p/w500/x'+i+'.jpg'});localStorage.setItem('xv:v3:trakt',JSON.stringify(a))}catch(e){}});
const p=await ctx.newPage();p.on('console',m=>{if(/poster|fail|cache|art/i.test(m.text()))console.log('C',m.text().slice(0,120))});p.on('requestfailed',r=>console.log('RF',r.url().slice(0,80),r.failure()?.errorText));
await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:100000});await p.waitForTimeout(5000);
console.log('n',n,await p.evaluate(()=>window.__cfail),await p.evaluate(()=>JSON.stringify({s:window.xvCacheStats(),noart:window.xvNoArt,auto:window.xvAutoSafe,ls:[localStorage.xvNoArt,localStorage.xvNoArtAuto,localStorage.xvProfile]})));await b.close()})();
