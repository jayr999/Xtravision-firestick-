const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:960,height:540}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.FireTV=true;try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});await p.waitForTimeout(1500);
await p.evaluate(()=>{const w=window.shopWorld;w.p.x=6.5;w.p.y=10;w.p.a=3.14;w.draw()});await p.waitForTimeout(600);await p.screenshot({path:'tv_shop.png'});console.log(errs);await b.close()})();
