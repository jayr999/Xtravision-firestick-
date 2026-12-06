const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
console.log(await p.evaluate(()=>{const g=__g();return [0,1,2,3,4,5,6,7].map(y=>y+': '+g[y].slice(18,27).join(' ')).join('\n')}));await b.close()})()
