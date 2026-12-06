const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:960,height:540}});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>console.log('C',m.text()));
await p.goto('http://localhost:8765/cap.html');console.log('loaded');await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>Object.keys(window.xvGames||{}).join()));await b.close()})();
