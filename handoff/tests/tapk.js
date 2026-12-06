const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},userAgent:'Mozilla/5.0 (Linux; Android 11; AFTKM Build/RS7326.3047N; wv) AppleWebKit/537.36 Chrome/152.0.0.0 Mobile Safari/537.36'});
await ctx.route(/image\.tmdb\.org|metahub|api\.themoviedb|fonts\.g|open-meteo/,r=>r.abort());
await ctx.addInitScript(()=>{window.FireTV=true;localStorage.setItem('xvFirstRun','1');window.__log=[];let st='idle',n=0;window.prompt=(m,v)=>{if(!m.startsWith('xv:'))return null;const c=m.slice(3);window.__log.push(c);
 if(c==='apkcheck'){st='checking';setTimeout(()=>st='available',900)}
 if(c==='apkinstall'){st='downloading:10';setTimeout(()=>st='downloading:70',700);setTimeout(()=>st='installing',1500)}
 if(c==='apkstate')return st;if(c==='liveinfo')return '0|0';return ''}});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.action='settings';document.body.appendChild(b);b.click()});await p.waitForTimeout(1200);
const g=()=>p.evaluate(()=>({btn:document.getElementById('apkBtn')?.textContent,hid:document.getElementById('apkBtn')?.hidden,note:document.getElementById('apkNote')?.textContent}));
console.log(JSON.stringify(await g()));
await p.evaluate(()=>document.getElementById('apkBtn').click());await p.waitForTimeout(400);console.log(JSON.stringify(await g()));
await p.waitForTimeout(1500);console.log(JSON.stringify(await g()));
await p.evaluate(()=>document.getElementById('apkBtn').click());await p.waitForTimeout(900);console.log(JSON.stringify(await g()));
await p.waitForTimeout(1500);console.log(JSON.stringify(await g()));console.log(await p.evaluate(()=>window.__log.filter(x=>x!=='apkstate').join(',')),errs);await b.close()})();
