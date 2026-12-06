const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:960,height:540}});
const c=await p.context().newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate:6});await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:1000});
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}
 const t=performance.now();document.addEventListener('DOMContentLoaded',()=>{window.__dcl=performance.now()});});
await c.send('Profiler.start');await p.goto('http://localhost:8765/index.html?tv=1&gl=0',{waitUntil:'commit'});
await p.waitForFunction(()=>window.xvLdProg,{timeout:120000});const tApp=await p.evaluate(()=>performance.now());
const {profile}=await c.send('Profiler.stop');
const idx=new Map(profile.nodes.map(n=>[n.id,n]));const by={};
profile.samples.forEach((id,i)=>{const n=idx.get(id),u=n.callFrame.url.split('/').pop().split('?')[0]||n.callFrame.functionName;by[u]=(by[u]||0)+profile.timeDeltas[i]});
console.log('app.js reached at ms',Math.round(tApp));console.log(Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>(v/1000|0)+'ms '+k).join('\n'));await b.close()})();
