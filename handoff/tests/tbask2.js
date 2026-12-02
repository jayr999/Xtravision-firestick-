const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const [n,vp] of [['land',{width:844,height:390}],['port',{width:393,height:760}]]){
const p=await b.newPage({viewport:vp});await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(3500);
await p.evaluate(()=>{const c=document.getElementById('heldBasket');c.style.animation='none';c.style.transform='rotate(-5deg) translateY(-10px)'});
await p.screenshot({path:`bk2_${n}.png`});await p.close()}
await b.close()})()
