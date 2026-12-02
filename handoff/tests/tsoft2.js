const {chromium}=require('playwright');const fs=require('fs');
const views=[[11.5,3.2,1.57],[8,8,1.57],[14,10,0],[20.5,6,3.14],[22,4.6,0.2],[5,15,1.2],[12,18,4.7],[18,12,2.2],[3,9,0.5],[21,20,3.6],[11.5,5,5.3],[15,3.3,3.2]];
(async()=>{const b=await chromium.launch();
for(const soft of ['0','1']){const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?scale=1&soft='+soft);await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});await p.waitForTimeout(2500);
for(let i=0;i<views.length;i++){const v=views[i];await p.evaluate(v=>{const w=window.shopWorld;w.p.x=v[0];w.p.y=v[1];w.p.a=v[2];w.draw()},v);await p.waitForTimeout(200);
 const d=await p.evaluate(()=>document.querySelector('#view').toDataURL('image/png').slice(22));fs.writeFileSync(`sv${soft}_${i}.png`,Buffer.from(d,'base64'))}
console.log('soft',soft,errs.slice(0,3));await p.close()}
await b.close()})();
