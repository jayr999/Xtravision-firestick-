const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},deviceScaleFactor:2});
let net=0;await ctx.route(/image\.tmdb\.org|metahub/,r=>{net++;r.fulfill({status:200,contentType:'image/jpeg',body:fs.readFileSync('fakeposter.jpg'),headers:{'access-control-allow-origin':'*'}})});
await ctx.route(/api\.themoviedb/,r=>r.abort());
await ctx.addInitScript(()=>{window.FireTV=true;if(!sessionStorage.xvi){sessionStorage.xvi=1;try{localStorage.setItem('xvFirstRun','1');const a=[];for(let i=0;i<120;i++)a.push({id:'tt'+(1000000+i),tmdb:50000+i,title:'Film number '+i,year:String(1960+i%60),type:'movie',poster:'https://image.tmdb.org/t/p/w500/x'+i+'.jpg'});localStorage.setItem('xv:v3:trakt',JSON.stringify(a))}catch(e){}}});
for(const run of [1,2]){const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,80)));
 const t0=Date.now();await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});const tl=Date.now()-t0;
 await p.waitForTimeout(6000);
 const r=await p.evaluate(async()=>{const st=window.xvCacheStats&&window.xvCacheStats();let sz=0,n=0;try{const c=await caches.open('xv-posters-s1');const ks=await c.keys();n=ks.length;for(const k of ks){const x=await c.match(k);sz+=(await x.blob()).size}}catch(e){}return {st,n,KB:Math.round(sz/1024),old:await caches.has('xv-posters-v1'),heap:Math.round(performance.memory.usedJSHeapSize/1048576),cache:window.__xvCache&&window.__xvCache()}});
 console.log('run',run,'loadMs',tl,'network',net,JSON.stringify(r),errs.join('|'));await p.close()}
await b.close()})();
