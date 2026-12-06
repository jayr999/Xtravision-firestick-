const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3500);
console.log(await p.evaluate(()=>JSON.stringify(shopWorld.grid?shopWorld.grid.slice(0,24).map(r=>r.join('')):Object.keys(shopWorld))));
await b.close()})()
