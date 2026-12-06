const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const rate of [1,4]){const p=await b.newPage({viewport:{width:1920,height:1080}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const c=await p.context().newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate});
await p.goto('http://localhost:8765/index.html?tv=1',{timeout:90000});await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});await p.waitForTimeout(2500);
console.log('cpu x'+rate,'buffer',await p.evaluate(()=>JSON.stringify(JSON.parse(window.render_game_to_text()).render)),errs);
if(rate==1)await p.screenshot({path:'cal1.png'});await p.close()}
await b.close()})()
