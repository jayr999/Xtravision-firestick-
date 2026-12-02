const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(9000);
console.log(await p.evaluate(()=>{const t=document.getElementById('target');t.hidden=false;document.getElementById('targetTitle').textContent='X';const cs=getComputedStyle(t);const r=t.getBoundingClientRect();return [cs.display,cs.visibility,cs.opacity,cs.zIndex,r.x,r.y,r.width,r.height,cs.bottom,cs.left]}));await b.close()})()
