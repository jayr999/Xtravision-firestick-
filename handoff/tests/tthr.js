const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const rate of [1,6,10]){const p=await b.newPage({viewport:{width:1920,height:1080},userAgent:'Mozilla/5.0 (Linux; Android 9; AFTMM Build/PS7233) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.0 like Chrome/120.0 Safari/537.36'});
const c=await p.context().newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate});
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(12000);
await p.keyboard.down('w');
const r=await p.evaluate(()=>new Promise(res=>{let n=0,t0=performance.now();const f=()=>{n++;if(performance.now()-t0>8000)res(n/8);else requestAnimationFrame(f)};requestAnimationFrame(f)}));
const buf=await p.evaluate(()=>JSON.parse(window.render_game_to_text()).render);await p.keyboard.up('w');
console.log('cpu x'+rate,'raf fps',r.toFixed(1),'buffer',buf);await p.close()}
await b.close()})()
