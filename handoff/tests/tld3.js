const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8765/index.html?tv=1&hold=1');await p.waitForSelector('#ldLogo',{timeout:20000});
await p.waitForTimeout(2500);await p.screenshot({path:'ld_a.png'});await p.waitForTimeout(3000);await p.screenshot({path:'ld_b.png'});
await p.waitForSelector('#xvLoad',{state:'detached',timeout:60000});await p.waitForTimeout(1500);await p.screenshot({path:'ld_c.png'});
console.log('errs',JSON.stringify(errs.slice(0,6)));await b.close()})();
