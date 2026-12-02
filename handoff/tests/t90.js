const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:844,height:390}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
console.log(await p.evaluate(()=>({lb:localStorage.getItem('xv:v3:letter'),seed:localStorage.getItem('xv:v3:letterSeedV1'),XV:typeof window.XV_LB})));
await p.evaluate(()=>{window.dispatchEvent(new Event('pagehide'))});
console.log(await p.evaluate(()=>Object.keys(localStorage).filter(k=>/letter|trakt|picks|watching/.test(k))));
console.log(errs);await b.close()})()
