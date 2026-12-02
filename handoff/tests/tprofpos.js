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
await ctx.addInitScript(x=>{window.__X=x},process.env.EXTRA||'');
await ctx.addInitScript(({N,P})=>{window.FireTV=true;try{for(const kv of (window.__X||'').split(';'))if(kv){const [k,v]=kv.split('=');localStorage.setItem(k,v)}}catch(e){}try{localStorage.setItem('xvFirstRun','1');for(const [k,v] of Object.entries(P))if(k!=='cfg')localStorage.setItem(k,v);if(P.cfg)localStorage.setItem('xv:v3:config',JSON.stringify(P.cfg));const G=['Drama','Comedy','Horror','Action','Thriller','Science Fiction','Animation','Crime'];const a=[];for(let i=0;i<N;i++)a.push({id:'tt'+(1000000+i),tmdb:50000+i,title:'Film number '+i,year:String(1960+i%60),type:'movie',genre:[G[i%8]],poster:'https://image.tmdb.org/t/p/w500/x'+i+'.jpg'});localStorage.setItem('xv:v3:trakt',JSON.stringify(a));localStorage.setItem('xv:v3:picks',JSON.stringify(a.slice(0,4)))}catch(e){}},{N,P:PRESETS[PRE]});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,90)));
const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:RATE});
const t0=Date.now();await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:250000});const loadS=((Date.now()-t0)/1000).toFixed(1);

await p.waitForTimeout(3000);

await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:300});
const AX=process.env.AX||'1.57',PX=process.env.PX||'11.5',PY=process.env.PY||'3.5';
await p.evaluate(([x,y,a])=>{const P=window.shopWorld.p;P.x=+x;P.y=+y;P.a=+a;for(let i=0;i<6;i++)window.shopWorld.draw()},[PX,PY,AX]);
await cdp.send('Profiler.start');
const ms=await p.evaluate(async()=>{const m=[];for(let i=0;i<50;i++){const t=performance.now();window.shopWorld.draw();m.push(performance.now()-t);await new Promise(r=>setTimeout(r,0))}return m});
const {profile}=await cdp.send('Profiler.stop');
console.log('draw ms avg',(ms.reduce((a,b)=>a+b)/ms.length).toFixed(1));
const self={};const nodes=new Map(profile.nodes.map(n=>[n.id,n]));const dt=profile.timeDeltas;let tot=0;
profile.samples.forEach((id,i)=>{const n=nodes.get(id),cf=n.callFrame,key=(cf.functionName||'(anon)')+' '+(cf.url.split('/').pop().split('?')[0])+':'+cf.lineNumber;self[key]=(self[key]||0)+dt[i];tot+=dt[i]});
Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,12).forEach(([k,v])=>console.log((v/tot*100).toFixed(1).padStart(5)+'%',Math.round(v/1000)+'ms',k));
await b.close()})();