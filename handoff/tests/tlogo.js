const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(3500);await p.screenshot({path:'logo1.png',clip:{x:0,y:0,width:1920,height:260}});
console.log(await p.evaluate(()=>{const r=document.querySelector('.brandLogo').getBoundingClientRect(),t=document.getElementById('top').getBoundingClientRect();return [r.width,r.height,t.height]}));await b.close()})()
