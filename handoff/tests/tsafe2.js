const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
async function run(name,url,init,after){const ctx=await b.newContext({viewport:{width:960,height:540},deviceScaleFactor:1});
 await ctx.route(/image\.tmdb|metahub|api\.themoviedb|fonts\.g/,r=>r.abort());
 await ctx.addInitScript(i=>{window.FireTV=true;if(!sessionStorage.xi){sessionStorage.xi=1;try{localStorage.setItem('xvFirstRun','1');for(const [k,v] of Object.entries(i))localStorage.setItem(k,v)}catch(e){}}},init);
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,80)));
 await p.goto(url);await p.waitForSelector('#xvLoad',{state:'detached',timeout:100000});await p.waitForTimeout(3500);
 const r=await p.evaluate(()=>({safe:window.xvSafe,why:window.xvSafeWhy,auto:window.xvAutoSafe,noArt:window.xvNoArt,badge:!document.getElementById('safeBadge').hidden,buf:window.shopWorld.buffer(),outside:localStorage.xvOutside,userDetail:localStorage.getItem('xv:v3:config'),lock:window.xvLockFps(),strikes:localStorage.xvStrikes}));
 console.log(name,JSON.stringify(r),errs.join('|'));if(after)await after(p,ctx);await ctx.close()}
await run('normal','http://localhost:8765/index.html?tv=1&gl=0',{xvOutside:'full'});
await run('forced ?safe=1','http://localhost:8765/index.html?tv=1&gl=0&safe=1',{xvOutside:'full'},async p=>{await p.screenshot({path:'safe_a.png'})});
await run('auto after crash-while-loading','http://localhost:8765/index.html?tv=1&gl=0',{xvOutside:'full',xvRun:JSON.stringify({stage:'start',t:Date.now()-60000,phase:'loading',clean:0,errors:[]})});
await run('auto after 2 unexpected closes','http://localhost:8765/index.html?tv=1&gl=0',{xvOutside:'full',xvStrikes:'1',xvRun:JSON.stringify({stage:'x',t:Date.now()-60000,phase:'running',clean:0,errors:[]})});
await run('one unexpected close only (should stay normal)','http://localhost:8765/index.html?tv=1&gl=0',{xvOutside:'full',xvRun:JSON.stringify({stage:'x',t:Date.now()-60000,phase:'running',clean:0,errors:[]})});
await run('turned off with ?safe=0','http://localhost:8765/index.html?tv=1&gl=0&safe=0',{xvSafe:'1',xvOutside:'full'});
await b.close()})();
