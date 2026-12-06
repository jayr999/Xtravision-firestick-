const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:960,height:540}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&gl=0&idle=3');await p.waitForSelector('#xvLoad',{state:'detached',timeout:60000});
await p.waitForTimeout(7000);console.log('idle',await p.evaluate(()=>[window.xvIdle,document.getElementById('idlePano').hidden]));await p.screenshot({path:'idle.png'});
await p.keyboard.press('ArrowUp');await p.waitForTimeout(1600);console.log('after key',await p.evaluate(()=>[window.xvIdle,document.getElementById('idlePano').hidden]));
await p.waitForTimeout(7000);console.log('idle again',await p.evaluate(()=>window.xvIdle));console.log(errs);await b.close()})();
