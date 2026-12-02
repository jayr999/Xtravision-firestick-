const {chromium}=require('playwright');const fs=require('fs');
const RATE=+process.argv[2]||4, N=+process.argv[3]||1000, WALK=+process.argv[4]||30000, PRE=process.argv[5]||'mid';
const PRESETS={max:{xvPreload:'1',xvOutside:'full',xvNoArt:'0',xvGfx:'soft',cfg:{detail:'detail',street:'full'}},
 mid:{},
 low:{xvPreload:'0',xvOutside:'simple',xvNoArt:'1',xvNoArtAuto:'0',xvGfx:'soft',cfg:{detail:'lite',street:'simple'}}};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:3,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'});
const img=fs.readFileSync('fakeposter.jpg');
await ctx.route(/image\.tmdb\.org|metahub/,async r=>{await new Promise(x=>setTimeout(x,120));r.fulfill({status:200,contentType:'image/jpeg',body:img,headers:{'access-control-allow-origin':'*'}})});
await ctx.route(/api\.themoviedb|fonts\.g|open-meteo/,r=>r.abort());
await ctx.addInitScript(x=>{window.__X=x},process.env.EXTRA||'');
await ctx.addInitScript(({N,P})=>{try{for(const kv of (window.__X||'').split(';'))if(kv){const [k,v]=kv.split('=');localStorage.setItem(k,v)}}catch(e){}try{localStorage.setItem('xvFirstRun','1');for(const [k,v] of Object.entries(P))if(k!=='cfg')localStorage.setItem(k,v);if(P.cfg)localStorage.setItem('xv:v3:config',JSON.stringify(P.cfg));const G=['Drama','Comedy','Horror','Action','Thriller','Science Fiction','Animation','Crime'];const a=[];for(let i=0;i<N;i++)a.push({id:'tt'+(1000000+i),tmdb:50000+i,title:'Film number '+i,year:String(1960+i%60),type:'movie',genre:[G[i%8]],poster:'https://image.tmdb.org/t/p/w500/x'+i+'.jpg'});localStorage.setItem('xv:v3:trakt',JSON.stringify(a));localStorage.setItem('xv:v3:picks',JSON.stringify(a.slice(0,4)))}catch(e){}},{N,P:PRESETS[PRE]});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,90)));
const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:RATE});
const t0=Date.now();await p.goto('http://localhost:8765/index.html');await p.waitForSelector('#xvLoad',{state:'detached',timeout:250000});const loadS=((Date.now()-t0)/1000).toFixed(1);
await p.evaluate(()=>{window.__ft=[];window.__seg='idle';let last=performance.now();const w=window.shopWorld,d=w.draw;w.draw=function(){const t=performance.now();window.__ft.push([t,t-last,window.__seg]);last=t;return d.apply(this,arguments)};window.__t0=performance.now()});
await p.waitForTimeout(2500);
const t1=Date.now();let k=0;
const seg=n=>p.evaluate(n=>window.__seg=n,n);
const act=async(n,ch)=>{await p.evaluate(([a,ch])=>{const b=document.createElement('button');b.dataset.action=a;if(ch!==undefined)b.dataset.choice=ch;document.body.appendChild(b);b.click();b.remove()},[n,ch])};
const trace=[];
while(Date.now()-t1<WALK){const step=k%9;
 if(step===1||step===5){await seg('turn');const d=step===1?'ArrowLeft':'ArrowRight';await p.keyboard.down('ArrowUp');await p.keyboard.down(d);await p.waitForTimeout(700);await p.keyboard.up(d);await p.keyboard.up('ArrowUp')}
 else if(step===3||step===7){await seg('interact');await p.keyboard.press('Enter');await p.waitForTimeout(700);for(const key of ['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'])await p.keyboard.press(key).then(()=>p.waitForTimeout(150));await p.keyboard.press('Enter');await p.waitForTimeout(500);await p.keyboard.press('Escape');await p.waitForTimeout(400);await p.keyboard.press('Escape');await p.waitForTimeout(400);trace.push(await p.evaluate(()=>document.getElementById('overlay')?.hidden?'closed':'open'))}
 else if(step===4){await seg('panel');await act(['inventory','collections','games'][(k>>3)%3]);await p.waitForTimeout(900);for(let i=0;i<4;i++){await p.keyboard.press('ArrowDown');await p.waitForTimeout(120)}await p.evaluate(()=>document.querySelector('#panel .close,#overlay .close')?.click());await p.keyboard.press('Escape');await p.waitForTimeout(500)}
 else if(step===8){await seg('coin');await act('coinSetup');await p.waitForTimeout(1500);await p.evaluate(()=>{window.__coinUI=!!document.getElementById('inspectCanvas')});await act('coinSide',0);await p.waitForTimeout(6500);trace.push('coin:'+await p.evaluate(()=>(document.getElementById('coinBox')?'flip':'?')+'/'+(document.querySelector('#panel .voteResult')?'result':'-')));await p.keyboard.press('Escape');await p.waitForTimeout(500);await p.keyboard.press('Escape');await p.waitForTimeout(500)}
 else{await seg('fwd');await p.keyboard.down('ArrowUp');await p.waitForTimeout(2000);await p.keyboard.up('ArrowUp')}
 k++}
console.log('interact end states',trace.join(','));
await p.evaluate(()=>window.__seg='stand');await p.waitForTimeout(1500);
const R=await p.evaluate(()=>{const a=window.__ft.slice(2).filter(f=>f[1]<400&&(f[2]==='fwd'||f[2]==='turn')),T0=window.__t0;const st=x=>{if(!x.length)return null;const d=x.map(f=>f[1]).sort((m,n)=>m-n),sum=d.reduce((m,n)=>m+n,0);return {n:x.length,fps:+(1000/(sum/d.length)).toFixed(1),p50:Math.round(d[Math.floor(d.length*.5)]),p95:Math.round(d[Math.floor(d.length*.95)]),p99:Math.round(d[Math.floor(d.length*.99)]),worst:Math.round(d[d.length-1]),over33:d.filter(v=>v>33).length,over50:d.filter(v=>v>50).length,over100:d.filter(v=>v>100).length}};
 const by={};for(const f of a)(by[f[2]]=by[f[2]]||[]).push(f);const out={};for(const k in by)out[k]=st(by[k]);out.all=st(a);
 out.first6s=st(a.filter(f=>f[0]-T0<8500&&f[0]-T0>2500));out.after10s=st(a.filter(f=>f[0]-T0>12500));
 out.worst=a.filter(f=>f[1]>80).slice(0,12).map(f=>[Math.round((f[0]-T0)/100)/10,Math.round(f[1]),f[2]]);
 out.gpu=window.shopWorld.gpu&&window.shopWorld.gpu();out.buf=window.shopWorld.buffer&&window.shopWorld.buffer();out.heap=Math.round(performance.memory.usedJSHeapSize/1048576);out.tex=window.__xvCache&&window.__xvCache();return out});
console.log(JSON.stringify({preset:PRE,rate:RATE,films:N,loadS,errs:errs.slice(0,2)}));
for(const k of ['fwd','turn','all','first6s','after10s'])console.log(' ',k,JSON.stringify(R[k]));console.log('  dips>80ms [t,ms,action]',JSON.stringify(R.worst),'gpu',R.gpu,'buf',JSON.stringify(R.buf),'heap',R.heap,'tex',JSON.stringify(R.tex));
await b.close()})();
