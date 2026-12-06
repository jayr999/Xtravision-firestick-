const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&scale=1');await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});await p.waitForTimeout(1500);
const run=()=>p.evaluate(()=>{const w=window.shopWorld;const out=[];for(const [x,y,a] of [[4,3,1.0],[22,3,1.2],[12,3,-1.57],[12,12,1.57]]){w.p.x=x;w.p.y=y;w.p.a=a;for(let i=0;i<10;i++){w.p.a+=.01;w.draw()}const t=performance.now();for(let i=0;i<60;i++){w.p.a+=.01;w.draw()}out.push(((performance.now()-t)/60).toFixed(1))}return out.join(' ')});
console.log('with street   ',await run());
await p.evaluate(()=>window.shopWorld.setOutside('simple'));
console.log('simple outside',await run());await p.evaluate(()=>{const w=window.shopWorld;w.p.x=12;w.p.y=3;w.p.a=-1.57;w.draw()});await p.screenshot({path:'simple.png'});await p.evaluate(()=>window.shopWorld.setOutside('full'));
await b.close()})();
