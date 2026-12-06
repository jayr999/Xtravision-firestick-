const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:960,height:540}});
await p.addInitScript(N=>{try{localStorage.setItem('xvFirstRun','1');const a=[];for(let i=0;i<N;i++)a.push({id:'tt'+(1000000+i),tmdb:50000+i,title:'Film number '+i,year:String(1960+i%60),type:'movie',poster:'https://image.tmdb.org/t/p/w342/x'+i+'.jpg'});localStorage.setItem('xv:v3:trakt',JSON.stringify(a))}catch(e){}},600);
await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});
console.log(await p.evaluate(()=>{const a=JSON.parse(localStorage.getItem('xv:v3:trakt'));let t=performance.now();for(let i=0;i<10;i++)window.xvs.dedupe(a);const d=(performance.now()-t)/10;
 let n=0;const o=window.xvs.dedupe;window.xvs.dedupe=function(q){n++;return o.apply(this,arguments)};return {dedupeMs:d,len:a.length}}));
// count calls during interactions
const calls=await p.evaluate(async()=>{let n=0,tt=0;const o=window.xvs.dedupe;window.xvs.dedupe=function(q){n++;const t=performance.now();const r=o.apply(this,arguments);tt+=performance.now()-t;return r};
 for(const act of ['inventory','collections','games']){const b=document.createElement('button');b.dataset.action=act==='inventory'?'inventory':act;document.body.appendChild(b);b.click();await new Promise(r=>setTimeout(r,1500));document.querySelector('#panel .close')?.click();await new Promise(r=>setTimeout(r,400))}
 return {n,tt}});console.log(calls);await b.close()})();
