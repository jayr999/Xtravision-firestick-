const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},userAgent:'Mozilla/5.0 (Linux; Android 11; AFTKM Build/RS7326.3047N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36'});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));let nreq=0;
await p.route('**/api.themoviedb.org/**',r=>{nreq++;const u=r.request().url();
 const body=/search/.test(u)?{results:[{id:nreq,title:'T',release_date:'2000-01-01',genre_ids:[18],poster_path:'/a.jpg',overview:'x'.repeat(400),vote_average:7}]}:{id:nreq,title:'T',release_date:'2000-01-01',genres:[{id:18,name:'Drama'}],overview:'x'.repeat(600),runtime:100,poster_path:'/a.jpg',credits:{cast:Array.from({length:12},(_,i)=>({name:'Actor '+i,character:'C',profile_path:'/p.jpg'})),crew:[]},videos:{results:[]},external_ids:{imdb_id:'tt1'},vote_average:7};
 r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body),headers:{'access-control-allow-origin':'*'}})});
await p.addInitScript(N=>{try{localStorage.setItem('xvFirstRun','1');localStorage.setItem('xv:v3:tmdb','"abcdef0123456789abcdef0123456789"');const a=[];for(let i=0;i<N;i++)a.push({id:'tt'+(1000000+i),tmdb:50000+i,title:'Film number '+i,year:String(1960+i%60),type:'movie',poster:'/x'+i+'.jpg'});localStorage.setItem('xv:v3:trakt',JSON.stringify(a))}catch(e){}
 window.__lt=[];try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lt.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true})}catch(e){}},600);
const c=await ctx.newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate:+process.argv[2]||6});
const t0=Date.now();await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForSelector('#xvLoad',{state:'detached',timeout:170000}).catch(()=>console.log('STILL LOADING'));
console.log('load s',((Date.now()-t0)/1000).toFixed(1),'tmdb reqs',nreq);
await p.waitForTimeout(15000);
const lt=await p.evaluate(()=>window.__lt);console.log('longtasks',lt.length,'>1s:',lt.filter(x=>x[1]>1000).length,'total ms',lt.reduce((a,x)=>a+x[1],0),'reqs now',nreq);console.log(errs.slice(0,3));await b.close()})();
