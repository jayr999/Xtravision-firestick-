const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},userAgent:'Mozilla/5.0 (Linux; Android 11; AFTKM Build/RS7326.3047N; wv) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36'});
const p=await ctx.newPage();
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1');localStorage.setItem('xvRun',JSON.stringify({t:Date.now()-60000,phase:'loading',screen:'loading',clean:0,stage:'loaded world.js',errors:[],up:41,pre:0,fps:0,heapMB:210}))}catch(e){}});
const c=await ctx.newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate:6});
let n=0;const t0=Date.now();c.on('Page.screencastFrame',async f=>{n++;if(n===1||n===6||n===16){fs.writeFileSync('sc'+n+'.jpg',Buffer.from(f.data,'base64'));console.log('frame',n,'at ms',Date.now()-t0)}try{await c.send('Page.screencastFrameAck',{sessionId:f.sessionId})}catch(e){}});
await c.send('Page.startScreencast',{format:'jpeg',quality:60,everyNthFrame:1});
p.goto('http://localhost:8765/index.html?tv=1',{waitUntil:'commit'}).catch(()=>{});
await new Promise(r=>setTimeout(r,12000));console.log('frames',n);await b.close()})();
