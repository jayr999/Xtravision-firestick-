const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1700,height:620}});
const e=[];p.on('pageerror',x=>e.push(x.message));p.on('console',m=>{if(m.type()==='error')e.push(m.text())});
await p.goto('http://localhost:8765/_gal2.html');await p.waitForTimeout(2500);await p.screenshot({path:'gal.png'});console.log(e);await b.close()})();
