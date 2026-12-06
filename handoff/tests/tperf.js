const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:852},deviceScaleFactor:3});
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(4000);
const cdp=await p.context().newCDPSession(p);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:200});await cdp.send('Profiler.start');
const r=await p.evaluate(()=>{const w=window.shopWorld;const out=[];const t0=performance.now();let n=0;
 for(let i=0;i<60;i++){w.p.a+=.03;w.p.x+=.01;const s=performance.now();w.draw();out.push(performance.now()-s)}
 out.sort((a,b)=>a-b);return {buf:w.buffer(),med:out[30],p90:out[54]}});
console.log(r);
const {profile}=await cdp.send('Profiler.stop');
const self={};const dt=profile.timeDeltas;const idx={};profile.nodes.forEach(n=>idx[n.id]=n);
profile.samples.forEach((id,i)=>{const n=idx[id];const k=n.callFrame.functionName+':'+n.callFrame.lineNumber;self[k]=(self[k]||0)+dt[i]});
console.log(Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([k,v])=>k+' '+(v/1000|0)+'ms').join('\n'));
await b.close()})()
