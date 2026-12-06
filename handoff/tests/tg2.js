const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:520}});
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2000);
const g=await p.evaluate(()=>__grid.map(r=>r.join('')));g.forEach((r,y)=>console.log(String(y).padStart(2),r));await b.close()})();
