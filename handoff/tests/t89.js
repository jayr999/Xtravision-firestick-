const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:852}});
p.on('requestfailed',r=>{if(/style|\.js/.test(r.url()))console.log('FAIL',r.url())});
await p.goto('file://'+process.cwd()+'/pub/page.html');await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>[document.compatMode,[...document.styleSheets].map(s=>s.href+':'+(()=>{try{return s.cssRules.length}catch(e){return 'x'}})()),document.querySelectorAll('link').length]));await b.close()})()
