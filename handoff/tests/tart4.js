const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(9000);
await p.keyboard.down('w');await p.waitForTimeout(3500);await p.keyboard.up('w');await p.keyboard.down('ArrowRight');await p.waitForTimeout(1000);await p.keyboard.up('ArrowRight');
for(let i=0;i<11;i++){await p.keyboard.down('w');await p.waitForTimeout(350);await p.keyboard.up('w')}
await p.evaluate(()=>{window.shopWorld.p.hit&&0});await p.waitForTimeout(800);
console.log(await p.evaluate(()=>{const f=document.getElementById('focusCard');return [f.hidden,document.getElementById('fcTitle').textContent,document.getElementById('fcType').textContent]}));
await p.screenshot({path:'tv-art.png'});console.log(errs);await b.close()})()
