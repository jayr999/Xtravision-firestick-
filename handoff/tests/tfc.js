const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:760},hasTouch:true});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{const b=document.createElement('button');b.dataset.action='fish';document.body.appendChild(b);b.click()});
await p.waitForTimeout(600);
await p.keyboard.down('Enter');await p.keyboard.up('Enter');
for(let i=0;i<120;i++){if(await p.evaluate(()=>document.getElementById('fishNote').textContent.startsWith('BITE')))break;await p.waitForTimeout(100)}
await p.keyboard.down('Enter');await p.keyboard.up('Enter');await p.waitForTimeout(300);
let shot=false;
for(let i=0;i<400;i++){
 const d=await p.evaluate(()=>({c:!document.getElementById('fishCatch').hidden,t:window.__fd.bar.b+window.__fd.bar.size*.45<window.__fd.fsh.p}));
 if(d.c)break;
 if(d.t)await p.keyboard.down('Enter');else await p.keyboard.up('Enter');
 await p.waitForTimeout(25);
 if(i===60&&!shot){shot=true;await p.screenshot({path:'fc_reel.png'})}
}
await p.keyboard.up('Enter');
await p.waitForTimeout(600);await p.screenshot({path:'fc_card.png'});
console.log(await p.evaluate(()=>[document.getElementById('fishCatch').hidden,document.activeElement?.id]));
await p.keyboard.press('Enter');await p.waitForTimeout(600);
console.log(await p.evaluate(()=>[document.getElementById('fishCatch').hidden,document.getElementById('fishNote').textContent,JSON.parse(localStorage.getItem('xv:v3:picks')||'[]').length]));
await b.close()})();
