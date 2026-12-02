const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&scale=1');await p.waitForSelector('#xvLoad',{state:'detached',timeout:60000});await p.waitForTimeout(2000);
const r=await p.evaluate(()=>{const w=window.shopWorld;const out=[];for(let x=4;x<=24;x+=2)for(let y=3;y<=22;y+=3){w.p.x=x;w.p.y=y;let t=0;for(const a of [0,1.57,3.14,4.7]){w.p.a=a;w.draw();const s=performance.now();for(let i=0;i<4;i++){w.p.a+=.01;w.draw()}t+=(performance.now()-s)/4}out.push([x,y,+(t/4).toFixed(1)])}return out});
r.sort((a,b)=>b[2]-a[2]);console.log(r.slice(0,12).map(v=>v.join(',')).join(' | '));console.log('median',r[Math.floor(r.length/2)][2]);await b.close()})();
