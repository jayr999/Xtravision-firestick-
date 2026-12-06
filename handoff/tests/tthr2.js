const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const soft of ['0','1']){const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
const c=await p.context().newCDPSession(p);
await p.goto('http://localhost:8765/index.html?tv=1&scale=1&soft='+soft);await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});await p.waitForTimeout(1500);
await c.send('Emulation.setCPUThrottlingRate',{rate:6});
const r=await p.evaluate(()=>new Promise(res=>{const w=window.shopWorld;w.p.x=11.5;w.p.y=6.2;let n=0,t=performance.now(),ms=0;const f=()=>{w.p.a+=.02;const a=performance.now();w.draw();ms+=performance.now()-a;if(++n<40)requestAnimationFrame(f);else res({fps:n/((performance.now()-t)/1000),drawMs:ms/n,buf:w.buffer().join('x')})};requestAnimationFrame(f)}));
console.log('soft',soft,'6x throttle',JSON.stringify(r,(k,v)=>typeof v==='number'?+v.toFixed(1):v));await p.close()}
await b.close()})();
