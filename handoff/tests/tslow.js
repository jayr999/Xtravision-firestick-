const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
const img=fs.readFileSync('fakeposter.jpg');let nreq=0;
await p.route('**/image.tmdb.org/**',r=>{nreq++;r.fulfill({status:200,contentType:'image/jpeg',body:img,headers:{'access-control-allow-origin':'*'}})});
const N=+process.argv[2],RATE=+process.argv[3]||6;
await p.addInitScript(N=>{try{localStorage.setItem('xvFirstRun','1');const a=[];for(let i=0;i<N;i++)a.push({id:'tt'+(1000000+i),tmdb:50000+i,title:'Film number '+i,year:String(1960+i%60),type:'movie',poster:'https://image.tmdb.org/t/p/w342/x'+i+'.jpg'});localStorage.setItem('xv:v3:trakt',JSON.stringify(a))}catch(e){}
 window.__lt=[];try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lt.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true})}catch(e){}},N);
const c=await p.context().newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate:RATE});
const t0=Date.now();await p.goto('http://localhost:8765/index.html?tv=1&gl=0');
await p.waitForSelector('#xvLoad',{state:'detached',timeout:170000});
console.log('N',N,'rate',RATE,'load s',((Date.now()-t0)/1000).toFixed(1),'imgreq',nreq);
const lt=await p.evaluate(()=>window.__lt);const big=lt.filter(x=>x[1]>400);console.log('longtasks',lt.length,'>400ms:',big.length,'max',Math.max(0,...lt.map(x=>x[1])),JSON.stringify(big.slice(0,8)));console.log(errs.slice(0,3));await b.close()})();
