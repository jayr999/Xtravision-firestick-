const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&scale=1');await p.waitForSelector('#xvLoad',{state:'detached',timeout:60000});await p.waitForTimeout(2000);
await p.evaluate(()=>{const w=window.shopWorld;w.p.x=11.5;w.p.y=8.5;w.p.a=1.2;w.draw()});await p.waitForTimeout(600);
await p.screenshot({path:'tv_sharp.png'});console.log(await p.evaluate(()=>window.shopWorld.buffer().join('x')));await b.close()})();
