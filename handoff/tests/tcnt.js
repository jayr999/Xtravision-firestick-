const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&scale=1');await p.waitForSelector('#xvLoad',{state:'detached',timeout:60000});await p.waitForTimeout(2000);
for(const [x,y,a] of [[22,3,1.0],[11.5,8,1.57],[4,3,1.0]]){console.log(x,y,await p.evaluate(([x,y,a])=>{const w=window.shopWorld;w.p.x=x;w.p.y=y;w.p.a=a;w.draw();window.__fr=0;window.__frh=0;w.draw();return JSON.stringify({calls:window.__fr,pixRows:Math.round(window.__frh),W:w.buffer()[0]})},[x,y,a]))}
await b.close()})();
