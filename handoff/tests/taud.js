const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},deviceScaleFactor:2,userAgent:'Mozilla/5.0 (Linux; Android 11; AFTKM Build/RS7326.3047N; wv) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36'});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}
 window.__cv=[];const o=document.createElement.bind(document);document.createElement=function(t,...r){const e=o(t,...r);if(String(t).toLowerCase()==='canvas'){const st=(new Error().stack||'').split('\n').slice(2,4).map(s=>s.trim().replace(/https?:\/\/[^/]+\//,'').replace(/\?v=\w+/,'')).join(' < ');e.__st=st;window.__cv.push(e)}return e}});
await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{const by={};let tot=0;for(const c of window.__cv){const a=c.width*c.height*4;tot+=a;const k=c.__st;by[k]=by[k]||[0,0];by[k][0]++;by[k][1]+=a}
 return {n:window.__cv.length,MB:Math.round(tot/1048576),top:Object.entries(by).sort((a,b)=>b[1][1]-a[1][1]).slice(0,14).map(([k,v])=>Math.round(v[1]/1048576*10)/10+'MB x'+v[0]+' '+k)}});
console.log(r.n,r.MB+'MB');console.log(r.top.join('\n'));console.log(errs);await b.close()})();
