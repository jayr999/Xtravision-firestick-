const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},userAgent:'Mozilla/5.0 (Linux; Android 11; AFTKM Build/RS7326.3047N; wv) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36'});
const p=await ctx.newPage();
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1');const a=[];for(let i=0;i<600;i++)a.push({id:'tt'+(1000000+i),tmdb:50000+i,title:'Film number '+i,year:String(1960+i%60),type:'movie',poster:'https://image.tmdb.org/t/p/w500/x'+i+'.jpg'});localStorage.setItem('xv:v3:trakt',JSON.stringify(a))}catch(e){}
 window.__st=[];const t0=performance.now();const iv=setInterval(()=>{try{const r=JSON.parse(localStorage.getItem('xvRun')||'{}');const l=window.__st[window.__st.length-1];if(!l||l[1]!==r.stage)window.__st.push([Math.round(performance.now()-t0),r.stage,document.getElementById('ldPct')?.textContent])}catch(e){}},200)});
const c=await ctx.newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate:+process.argv[2]||20});
const t0=Date.now();p.goto('http://localhost:8765/index.html?tv=1',{waitUntil:'commit'}).catch(()=>{});
await p.waitForSelector('#xvLoad',{state:'attached',timeout:60000});const ok=await p.waitForSelector('#xvLoad',{state:'detached',timeout:170000}).then(()=>true).catch(()=>false);
console.log('opened',ok,(Date.now()-t0)/1000);console.log(JSON.stringify(await p.evaluate(()=>window.__st)));await b.close()})();
