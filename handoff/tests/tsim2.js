const {chromium}=require('playwright');const fs=require('fs');
const RATE=+process.argv[2]||4, N=+process.argv[3]||1000, WALK=+process.argv[4]||30000, PRE=process.argv[5]||'mid';
const PRESETS={max:{xvPreload:'1',xvOutside:'full',xvNoArt:'0',xvGfx:'soft',cfg:{detail:'detail',street:'full'}},
 mid:{},
 low:{xvPreload:'0',xvOutside:'simple',xvNoArt:'1',xvNoArtAuto:'0',xvGfx:'soft',cfg:{detail:'lite',street:'simple'}}};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},deviceScaleFactor:2,userAgent:'Mozilla/5.0 (Linux; Android 11; AFTKM Build/RS7326.3047N; wv) AppleWebKit/537.36 Chrome/152.0.0.0 Mobile Safari/537.36'});
const img=fs.readFileSync('fakeposter.jpg');
await ctx.route(/image\.tmdb\.org|metahub/,async r=>{await new Promise(x=>setTimeout(x,120));r.fulfill({status:200,contentType:'image/jpeg',body:img,headers:{'access-control-allow-origin':'*'}})});
await ctx.route(/api\.themoviedb|fonts\.g|open-meteo/,r=>r.abort());
await ctx.addInitScript(({N,P})=>{window.FireTV=true;try{localStorage.setItem('xvFirstRun','1');for(const [k,v] of Object.entries(P))if(k!=='cfg')localStorage.setItem(k,v);if(P.cfg)localStorage.setItem('xv:v3:config',JSON.stringify(P.cfg));const G=['Drama','Comedy','Horror','Action','Thriller','Science Fiction','Animation','Crime'];const a=[];for(let i=0;i<N;i++)a.push({id:'tt'+(1000000+i),tmdb:50000+i,title:'Film number '+i,year:String(1960+i%60),type:'movie',genre:[G[i%8]],poster:'https://image.tmdb.org/t/p/w500/x'+i+'.jpg'});localStorage.setItem('xv:v3:trakt',JSON.stringify(a))}catch(e){}},{N,P:PRESETS[PRE]});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,90)));
const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:RATE});
const t0=Date.now();await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:250000});const loadS=((Date.now()-t0)/1000).toFixed(1);
await p.evaluate(()=>{window.__ft=[];window.__seg='idle';let last=performance.now();const tick=t=>{window.__ft.push([t,t-last,window.__seg]);last=t;requestAnimationFrame(tick)};requestAnimationFrame(tick);window.__t0=performance.now()});
await p.waitForTimeout(2500);
const t1=Date.now();let k=0;
while(Date.now()-t1<WALK){const turn=k%4===3?'ArrowRight':(k%4===1?'ArrowLeft':null);const name=turn?'turn':'fwd';await p.evaluate(n=>window.__seg=n,name);
 await p.keyboard.down('ArrowUp');if(turn)await p.keyboard.down(turn);await p.waitForTimeout(turn?700:2200);if(turn)await p.keyboard.up(turn);await p.keyboard.up('ArrowUp');k++}
await p.evaluate(()=>window.__seg='stand');await p.waitForTimeout(1500);
const R=await p.evaluate(()=>{const a=window.__ft.slice(2),T0=window.__t0;const st=x=>{if(!x.length)return null;const d=x.map(f=>f[1]).sort((m,n)=>m-n),sum=d.reduce((m,n)=>m+n,0);return {n:x.length,fps:+(1000/(sum/d.length)).toFixed(1),p50:Math.round(d[Math.floor(d.length*.5)]),p95:Math.round(d[Math.floor(d.length*.95)]),p99:Math.round(d[Math.floor(d.length*.99)]),worst:Math.round(d[d.length-1]),over33:d.filter(v=>v>33).length,over50:d.filter(v=>v>50).length,over100:d.filter(v=>v>100).length}};
 const by={};for(const f of a)(by[f[2]]=by[f[2]]||[]).push(f);const out={};for(const k in by)out[k]=st(by[k]);out.all=st(a);
 out.first6s=st(a.filter(f=>f[0]-T0<8500&&f[0]-T0>2500));out.after10s=st(a.filter(f=>f[0]-T0>12500));
 out.worst=a.filter(f=>f[1]>80).slice(0,12).map(f=>[Math.round((f[0]-T0)/100)/10,Math.round(f[1]),f[2]]);
 out.heap=Math.round(performance.memory.usedJSHeapSize/1048576);out.tex=window.__xvCache&&window.__xvCache();return out});
console.log(JSON.stringify({preset:PRE,rate:RATE,films:N,loadS,errs:errs.slice(0,2)}));
for(const k of ['idle','fwd','turn','stand','all','first6s','after10s'])console.log(' ',k,JSON.stringify(R[k]));console.log('  dips>80ms [t,ms,action]',JSON.stringify(R.worst),'heap',R.heap,'tex',JSON.stringify(R.tex));
await b.close()})();
