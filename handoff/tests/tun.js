const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:800,height:450}});
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});await p.waitForTimeout(800);
console.log(await p.evaluate(()=>{const w=window.shopWorld,o=[];for(const [x,y] of [[26.2,22.9],[25.95,23.1],[24,23.5],[26,15]]){w.p.x=x;w.p.y=y;w.update(.03,1,0,0);o.push([x,y,w.free(w.p.x,w.p.y),+w.p.x.toFixed(2),+w.p.y.toFixed(2)])}return JSON.stringify(o)}));await b.close()})();
