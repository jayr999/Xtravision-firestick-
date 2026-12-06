const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},deviceScaleFactor:2,userAgent:'Mozilla/5.0 (Linux; Android 11; AFTKM Build/RS7326.3047N; wv) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36'});
const p=await ctx.newPage();
await p.addInitScript(()=>{window.FireTV=true;try{localStorage.setItem('xvFirstRun','1');localStorage.setItem('xvRun','');const a=[];for(let i=0;i<600;i++)a.push({id:'tt'+(1000000+i),tmdb:50000+i,title:'Film number '+i,year:String(1960+i%60),type:'movie',poster:'/x'+i+'.jpg'});localStorage.setItem('xv:v3:trakt',JSON.stringify(a))}catch(e){}
 window.__cv=[];const o=document.createElement.bind(document);document.createElement=function(t,...r){const e=o(t,...r);if(String(t).toLowerCase()==='canvas'){e.__s=(new Error().stack||'').split('\n').slice(2,4).map(x=>x.replace(/.*\//,'').trim()).join('<');window.__cv.push(e)}return e}});
await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{const m={};for(const c of window.__cv){const k=c.__s;const a=c.width*c.height*4;m[k]=m[k]||{n:0,MB:0,sz:''};m[k].n++;m[k].MB+=a/1048576;m[k].sz=c.width+'x'+c.height}return Object.entries(m).map(([k,v])=>[k,v.n,Math.round(v.MB*10)/10,v.sz]).sort((a,b)=>b[2]-a[2]).slice(0,14)});
for(const x of r)console.log(x.join(' | '));await b.close()})();
