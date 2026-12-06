const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const rate of [1,6]){const p=await b.newPage({viewport:{width:1920,height:1080}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const c=await p.context().newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate});
await p.goto('http://localhost:8765/index.html?tv=1',{timeout:90000});await p.waitForTimeout(600);await p.screenshot({path:'load'+rate+'.png'});
const t0=Date.now();await p.waitForSelector('#xvLoad',{state:'detached',timeout:60000});
console.log('cpu x'+rate,'loading ended after',((Date.now()-t0)/1000).toFixed(1)+'s (after load)','buffer',await p.evaluate(()=>JSON.stringify(JSON.parse(window.render_game_to_text()).render)),errs);await p.close()}
await b.close()})()
