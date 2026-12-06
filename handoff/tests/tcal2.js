const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const rate of [1]){const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
const c=await p.context().newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate});
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});await p.waitForTimeout(2500);
for(let i=0;i<30;i++){await p.keyboard.down('w');await p.waitForTimeout(200);await p.keyboard.up('w')}
await p.waitForTimeout(2500);
console.log('throttle',rate,'x ->',await p.evaluate(()=>window.shopWorld.buffer().join('x')+' ms '+Math.round(window.__xvMs)+' '+JSON.stringify(window.__rsLog)));await p.close()}
await b.close()})();
