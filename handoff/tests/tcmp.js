const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:852},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(4000);
await p.evaluate(()=>{const w=window.shopWorld;w.p.x=11.5;w.p.y=9.5;w.p.a=Math.PI/2*.9;w.draw()});await p.waitForTimeout(300);await p.screenshot({path:'cmp_new.png'});console.log(errs);await b.close()})()
