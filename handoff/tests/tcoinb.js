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
const act=async(n,ch)=>{await p.evaluate(([a,ch])=>{const b=document.createElement('button');b.dataset.action=a;if(ch!==undefined)b.dataset.choice=ch;document.body.appendChild(b);b.click();b.remove()},[n,ch])};
await act('coinSetup');await p.waitForTimeout(2500);
await p.evaluate(()=>{window.__t=[];const t0=performance.now();window.__t0=t0;const iv=setInterval(()=>{const c=document.querySelector('#coinBox canvas.coinVid');let m=-1;if(c){try{const d=c.getContext('2d').getImageData(0,0,960,540,{}).data;m=0;for(let k=0;k<d.length;k+=4*997)m=Math.max(m,d[k],d[k+1],d[k+2])}catch(e){m=-2}}window.__t.push([Math.round(performance.now()-t0),!!document.getElementById('coinBox'),m])},100);window.__iv=iv});
await act('coinSide',0);await p.waitForTimeout(9000);
const T=await p.evaluate(()=>window.__t);const first=T.find(x=>x[2]>12);console.log('box appears',(T.find(x=>x[1])||[])[0],'first lit frame',first&&first[0]);console.log(JSON.stringify(T.filter((x,i)=>i%4==0).slice(0,22)));
await b.close()})();