const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3000);
console.log(await p.evaluate(()=>{const f=shopWorld._faces;return [f.size,[...f.entries()].slice(0,3).map(([k,v])=>k+':'+(v?v.length:v)+':'+(v&&v.filter(Boolean).length))]}));await b.close()})()
