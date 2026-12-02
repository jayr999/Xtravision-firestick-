const {chromium}=require('playwright');
(async()=>{const [,, g, times, extra]=process.argv;const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:380},deviceScaleFactor:1});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CON',m.text())});
await p.goto('http://localhost:8765/t_games.html?g='+g+(extra||''));
let last=0;const ts=times.split(',').map(Number);
let ix=0;for(const t of ts){await p.waitForTimeout((t-last)*1000);last=t;await p.screenshot({path:`g_${g}_${ix++}.png`})}
console.log('ended',await p.evaluate(()=>window.ended));await b.close()})();
