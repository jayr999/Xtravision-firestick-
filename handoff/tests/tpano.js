const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});await p.goto('http://localhost:8765/index.html?scale=1');await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});await p.waitForTimeout(1500);
fs.mkdirSync('pano',{recursive:true});
const N=24;for(let i=0;i<N;i++){await p.evaluate(a=>{const w=window.shopWorld;w.p.a=a;w.p.x=11.5;w.p.y=3.2;w.draw()},Math.PI/2+i*2*Math.PI/N);await p.waitForTimeout(250);
 const d=await p.evaluate(()=>(document.querySelector('#view')||document.querySelector('#stage canvas')).toDataURL('image/png').slice(22));fs.writeFileSync(`pano/p${String(i).padStart(2,'0')}.png`,Buffer.from(d,'base64'))}
console.log(await p.evaluate(()=>{const c=document.querySelector('#view');return c?c.width+'x'+c.height:'noview'}));await b.close()})();
