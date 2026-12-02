const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1280,height:720}});
pg.on('response',r=>{if(r.status()===404)console.log('404',r.url())});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8123/index.html?tv=0');await pg.waitForTimeout(3000);
// perf: walk toward cutouts and measure fps
const fps=await pg.evaluate(async()=>{const t0=performance.now();let n=0;await new Promise(r=>{const f=()=>{n++;if(performance.now()-t0>2000)r();else requestAnimationFrame(f)};f()});return n/2});
console.log('fps',fps,errs.join('|')||'no page errors');await b.close()})();
