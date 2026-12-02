const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForSelector('#xvLoad',{state:'detached',timeout:60000});await p.waitForTimeout(2000);
const el=await p.$('#preloadMode');if(el){await el.scrollIntoViewIfNeeded();await p.waitForTimeout(300)}
await p.screenshot({path:'set_pre.png'});console.log(!!el);await b.close()})();
