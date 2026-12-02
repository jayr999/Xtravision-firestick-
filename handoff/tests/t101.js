const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700}});
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
const d=await p.evaluate(()=>{const cs=[...document.querySelectorAll('canvas')];return null});
await b.close()})()
