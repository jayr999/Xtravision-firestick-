const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:844,height:390}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(3500);await p.screenshot({path:'bask0.png'});
console.log(await p.evaluate(()=>{const c=document.getElementById('heldBasket');return c?c.style.visibility+' '+document.getElementById('stage').className:'none'}));
const d=await p.evaluate(()=>document.getElementById('heldBasket')?.toDataURL());
require('fs').writeFileSync('bask.png',Buffer.from(d.split(',')[1],'base64'));console.log(errs);await b.close()})()
