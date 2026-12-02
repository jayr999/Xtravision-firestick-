const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const N of [5,600]){
const ctx=await b.newContext({viewport:{width:960,height:540},deviceScaleFactor:2,userAgent:'Mozilla/5.0 (Linux; Android 11; AFTKM Build/RS7326.3047N; wv) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36'});
const p=await ctx.newPage();
await p.addInitScript(N=>{try{localStorage.setItem('xvFirstRun','1');localStorage.setItem('xvRun','');const a=[];for(let i=0;i<N;i++)a.push({id:'tt'+(1000000+i),tmdb:50000+i,title:'Film number '+i,year:String(1960+i%60),type:'movie',poster:'/x'+i+'.jpg'});localStorage.setItem('xv:v3:trakt',JSON.stringify(a))}catch(e){}
 window.__cv=[];const o=document.createElement.bind(document);document.createElement=function(t,...r){const e=o(t,...r);if(String(t).toLowerCase()==='canvas')window.__cv.push(e);return e}},N);
await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{let px=0,n=0,big=[];for(const c of window.__cv){const a=c.width*c.height;px+=a;n++;if(a>1e6)big.push(c.width+'x'+c.height)}
 return {canvases:n,MB:Math.round(px*4/1048576),big:big.slice(0,12),heap:Math.round(performance.memory.usedJSHeapSize/1048576),cache:window.__xvCache&&window.__xvCache()}});
console.log(N,JSON.stringify(r));await ctx.close()}
await b.close()})();
