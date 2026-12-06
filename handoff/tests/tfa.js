const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:760},hasTouch:true});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{localStorage.setItem('xv:v3:picks',JSON.stringify([]))});
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.action='fish';document.body.appendChild(b);b.click()});
await p.waitForTimeout(800);await p.screenshot({path:'fa_0.png'});
// cast with keyboard
await p.keyboard.down('Enter');await p.keyboard.up('Enter');
for(let i=0;i<100;i++){if(await p.evaluate(()=>document.getElementById('fishNote').textContent.startsWith('BITE')))break;await p.waitForTimeout(100)}
await p.screenshot({path:'fa_1.png'});
await p.keyboard.down('Enter');await p.keyboard.up('Enter');await p.waitForTimeout(500);
for(let i=0;i<150;i++){if(await p.evaluate(()=>!document.getElementById('fishCatch').hidden))break;
 await p.keyboard.down('Enter');await p.waitForTimeout(110);await p.keyboard.up('Enter');await p.waitForTimeout(60);}
await p.waitForTimeout(500);await p.screenshot({path:'fa_2.png'});
console.log(await p.evaluate(()=>document.getElementById('fishNote').textContent));
await b.close()})();
