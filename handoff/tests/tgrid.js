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
const R=await p.evaluate(async()=>{const w=window.shopWorld,P=w.p,out=[];const sd=w.sd||{};
 for(const k of Object.keys(sd)){const v=sd[k];if(!Array.isArray(v)||v.length<6)continue;
  for(const da of [0,.6,-.6,1.57,-1.57,3.14]){P.x=v[3];P.y=v[4];P.a=v[5]+da;
  const ms=[];for(let i=0;i<5;i++){w.draw();await new Promise(r=>setTimeout(r,30))}for(let i=0;i<5;i++){const t=performance.now();w.draw();ms.push(performance.now()-t);await new Promise(r=>setTimeout(r,0))}
  out.push([k,v[0],+P.x.toFixed(1),+P.y.toFixed(1),+(v[5]+da).toFixed(2),Math.round(Math.min(...ms))])}}
 return {bounds:{n:Object.keys(sd).length},out}});
console.log(JSON.stringify(R.bounds),R.out.length);
const o=R.out.sort((a,b)=>b[5]-a[5]);console.log('worst',JSON.stringify(o.slice(0,6)));console.log('FRONT',JSON.stringify(o.filter(r=>/front|entr|till|counter|window|street|door|rental|snack/i.test(r[1])).slice(0,24)));console.log('median',o[o.length>>1][5],'best',o[o.length-1][5]);
await b.close()})();