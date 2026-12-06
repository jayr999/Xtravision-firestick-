const {chromium}=require('playwright');const fs=require('fs');
const RATE=+process.argv[2]||4, N=+process.argv[3]||600, WALK=+process.argv[4]||40000, MAX=process.argv[5]==='max', RUNS=(process.argv[6]||'cold,warm').split(',');
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},deviceScaleFactor:2,userAgent:'Mozilla/5.0 (Linux; Android 11; AFTKM Build/RS7326.3047N; wv) AppleWebKit/537.36 Chrome/152.0.0.0 Mobile Safari/537.36'});
const img=fs.readFileSync('fakeposter.jpg');let nreq=0;
await ctx.route(/image\.tmdb\.org|metahub/,async r=>{nreq++;await new Promise(x=>setTimeout(x,120));r.fulfill({status:200,contentType:'image/jpeg',body:img,headers:{'access-control-allow-origin':'*'}})});
await ctx.route(/api\.themoviedb/,r=>r.abort());
await ctx.addInitScript(({N,MAX})=>{window.FireTV=true;if(!sessionStorage.xvi){sessionStorage.xvi=1;try{if(MAX){localStorage.setItem('xvPreload','1');localStorage.setItem('xvOutside','full');localStorage.setItem('xvNoArt','0');localStorage.setItem('xvGfx','soft');localStorage.setItem('xv:v3:config',JSON.stringify({detail:'detail',street:'full'}))}localStorage.setItem('xvFirstRun','1');const a=[];for(let i=0;i<N;i++)a.push({id:'tt'+(1000000+i),tmdb:50000+i,title:'Film number '+i,year:String(1960+i%60),type:'movie',genres:['Drama','Comedy','Horror','Action','Thriller','Sci-Fi'].slice(i%6,i%6+2),poster:'https://image.tmdb.org/t/p/w500/x'+i+'.jpg'});localStorage.setItem('xv:v3:trakt',JSON.stringify(a))}catch(e){}}
 window.__ft=[];let last=performance.now();const tick=t=>{window.__ft.push(t-last);last=t;requestAnimationFrame(tick)};
 window.__stages=[];const t0=performance.now();addEventListener('DOMContentLoaded',()=>{const o=window.xvStage;});},{N,MAX});
for(const run of RUNS){
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push((e.stack||e.message).split('\n').slice(0,3).join(' / ').slice(0,200)));
 const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:RATE});
 const t0=Date.now();await p.goto('http://localhost:8765/index.html?tv=1&gl=0');
 const marks={};const poll=setInterval(async()=>{try{const s=await p.evaluate(()=>[document.getElementById('ldPct')?.textContent,!!window.xvBootDone]);const e=((Date.now()-t0)/1000).toFixed(1);if(s[1]&&!marks.open)marks.open=e;for(const q of [25,50,75]){if(parseInt(s[0])>=q&&!marks[q])marks[q]=e}}catch(e){}},300);
 await p.waitForSelector('#xvLoad',{state:'detached',timeout:200000});clearInterval(poll);const loadS=((Date.now()-t0)/1000).toFixed(1);
 await p.evaluate(()=>{window.__ft.length=0;let last=performance.now();const tick=t=>{window.__ft.push(t-last);last=t;requestAnimationFrame(tick)};requestAnimationFrame(tick)});
 await p.waitForTimeout(1500);
 const mem=()=>p.evaluate(()=>({heap:Math.round(performance.memory.usedJSHeapSize/1048576),tex:window.__xvCache&&window.__xvCache()}));
 const fpsOf=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);const avg=a.reduce((x,y)=>x+y,0)/a.length;return {fps:+(1000/avg).toFixed(1),p95ms:Math.round(s[Math.floor(s.length*.95)]),worst:Math.round(s[s.length-1]),hitch100:a.filter(x=>x>100).length,frames:a.length}};
 const idle=fpsOf(await p.evaluate(()=>window.__ft.slice()));
 console.log(run,'RATE',RATE,'load(s)',loadS,'marks',JSON.stringify(marks),'idle',JSON.stringify(idle),'posterReq',nreq,'mem',JSON.stringify(await mem()));
 // walk: forward runs with turns
 await p.evaluate(()=>{window.__ft.length=0;window.__p0=[window.shopWorld.p.x,window.shopWorld.p.y]});

 await p.screenshot({path:'sim_'+run+'_pre.png'});console.log(run,'state',await p.evaluate(()=>document.body.className+' | overlayHidden='+document.getElementById('overlay')?.hidden+' | focus='+document.activeElement?.tagName+'#'+document.activeElement?.id));
 const t1=Date.now();let seg=0;const samples=[];let lastS=t1;
 while(Date.now()-t1<WALK){const turn=seg%4===3?'ArrowRight':(seg%4===1?'ArrowLeft':null);
  await p.keyboard.down('ArrowUp');if(turn)await p.keyboard.down(turn);await p.waitForTimeout(turn?700:2200);if(turn)await p.keyboard.up(turn);await p.keyboard.up('ArrowUp');seg++;
  if(Date.now()-lastS>8000){lastS=Date.now();const f=fpsOf(await p.evaluate(()=>{const a=window.__ft.slice();window.__ft.length=0;return a}));samples.push([Math.round((Date.now()-t1)/1000),f.fps,f.p95ms,f.worst,f.hitch100,(await mem()).heap])}}
 console.log(run,'walk samples [t,fps,p95ms,worst,hitch>100,heapMB]:',JSON.stringify(samples));
 const moved=await p.evaluate(()=>{const q=window.shopWorld.p;return [+(q.x-window.__p0[0]).toFixed(1),+(q.y-window.__p0[1]).toFixed(1)]});
 console.log(run,'moved',JSON.stringify(moved),'end mem',JSON.stringify(await mem()),'cache',JSON.stringify(await p.evaluate(()=>window.xvCacheStats&&window.xvCacheStats())),'errs',errs.join('|'));
 await p.close()}
await b.close()})();
