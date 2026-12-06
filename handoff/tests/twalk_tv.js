const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},deviceScaleFactor:2,userAgent:'Mozilla/5.0 (Linux; Android 11; AFTKM Build/RS7326.3047N; wv) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36'});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const img=fs.readFileSync('fakeposter.jpg');let nreq=0;
await p.route('**/image.tmdb.org/**',r=>{nreq++;r.fulfill({status:200,contentType:'image/jpeg',body:img,headers:{'access-control-allow-origin':'*'}})});
const N=+process.argv[2]||600;
await p.addInitScript(N=>{window.FireTV=true;try{localStorage.setItem('xvFirstRun','1');const g=['Drama','Comedy','Horror','Action','Thriller','Sci-Fi'];const a=[];for(let i=0;i<N;i++)a.push({id:'tt'+(1000000+i),tmdb:50000+i,title:'Film number '+i,year:String(1960+i%60),type:'movie',poster:'https://image.tmdb.org/t/p/w500/x'+i+'.jpg',genres:[g[i%6]]});localStorage.setItem('xv:v3:trakt',JSON.stringify(a))}catch(e){}
 window.__cv=[];const o=document.createElement.bind(document);document.createElement=function(t,...r){const e=o(t,...r);if(String(t).toLowerCase()==='canvas')e.__st=(new Error().stack||'').split('\n').slice(2,4).map(x=>x.trim().replace(/https?:\/\/[^/]+\//,'').replace(/\?v=\w+/,'')).join(' < ');window.__cv.push(e);return e};
 window.__im=[];const OI=window.Image;window.Image=function(...a){const e=new OI(...a);window.__im.push(e);return e};window.Image.prototype=OI.prototype},N);
await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});await p.waitForTimeout(1000);
const snap=async tag=>{const r=await p.evaluate(()=>{let cp=0,cn=0;for(const c of window.__cv){if(c.width*c.height){cn++;cp+=c.width*c.height*4}}let ip=0,iN=0;for(const e of window.__im){if(e.complete&&e.naturalWidth){iN++;ip+=e.naturalWidth*e.naturalHeight*4}}
 const k=window.__xvCache&&window.__xvCache();return {canvasN:cn,canvasMB:Math.round(cp/1048576),imgN:iN,imgMB:Math.round(ip/1048576),cache:k,heap:Math.round((performance.memory||{}).usedJSHeapSize/1048576)}});console.log(tag,JSON.stringify(r),'posterReq',nreq)};
await snap('start');
// walk the shop
const pts=[];for(let y=5;y<=22;y+=1.5)for(const x of [4,9,14,19,23])pts.push([x,y]);
let i=0;for(const [x,y] of pts){for(const a of [0,1.57,3.14,4.7]){await p.evaluate(([x,y,a])=>{const w=window.shopWorld;w.p&&(w.p.x=x,w.p.y=y,w.p.a=a);try{w.draw()}catch(e){}},[x,y,a])}if(++i%12===0){await p.waitForTimeout(300);await snap('walk'+i)}}
await p.waitForTimeout(1500);await snap('end');
// panels open/close x20
for(let k=0;k<20;k++){await p.evaluate(()=>{for(const act of ['collections','inventory','games']){const b=document.createElement('button');b.dataset.action=act;document.body.appendChild(b);b.click();b.remove();document.querySelector('#panel .close')?.click()}});await p.waitForTimeout(150)}
await snap('afterPanels');console.log(await p.evaluate(()=>{const by={};for(const c of window.__cv){if(!c.width)continue;const k=c.__st;by[k]=by[k]||[0,0];by[k][0]++;by[k][1]+=c.width*c.height*4}return Object.entries(by).sort((a,b)=>b[1][1]-a[1][1]).slice(0,10).map(([k,v])=>Math.round(v[1]/1048576*10)/10+'MB x'+v[0]+' '+k).join('\n')+'\nIMAGES\n'+window.__im.filter(e=>e.complete&&e.naturalWidth).map(e=>[e.naturalWidth*e.naturalHeight*4,e.src.slice(-40),e.naturalWidth+'x'+e.naturalHeight]).sort((a,b)=>b[0]-a[0]).slice(0,8).map(x=>Math.round(x[0]/1048576*10)/10+'MB '+x[2]+' '+x[1]).join('\n')}));console.log(errs.slice(0,3));await b.close()})();
