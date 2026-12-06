const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const soft of ['0','1']){const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?scale=1&soft='+soft);await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});await p.waitForTimeout(1500);
const ang=[Math.PI/2,Math.PI/2+.9,Math.PI/2-.9,0,Math.PI];
for(let i=0;i<ang.length;i++){await p.evaluate(a=>{const w=window.shopWorld;w.p.x=11.5;w.p.y=6.2;w.p.a=a;w.draw()},ang[i]);await p.waitForTimeout(300);
 const d=await p.evaluate(()=>document.querySelector('#view').toDataURL('image/png').slice(22));require('fs').writeFileSync(`soft${soft}_${i}.png`,Buffer.from(d,'base64'))}
const ms=await p.evaluate(()=>{const w=window.shopWorld;const t=performance.now();for(let i=0;i<40;i++){w.p.a+=.01;w.draw()}return (performance.now()-t)/40});
console.log('soft',soft,'ms/frame',ms.toFixed(2),'size',await p.evaluate(()=>window.shopWorld.buffer().join('x')),errs.slice(0,3));await p.close()}
await b.close()})();
