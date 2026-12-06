const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(9000);
console.log(await p.evaluate(()=>{const t=document.getElementById('target');const cs=getComputedStyle(t);const r=t.getBoundingClientRect();return [t.hidden,cs.display,cs.position,r.x,r.y,r.width,r.height,getComputedStyle(t.parentElement).display,t.parentElement.id]}));await b.close()})()
