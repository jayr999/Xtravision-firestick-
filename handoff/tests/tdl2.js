const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const [n,vw,vh] of [['L',960,540],['P',390,844]]){
const p=await b.newPage({viewport:{width:vw,height:vh}});
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&hold=1&gl=0',{waitUntil:'commit'});
await p.waitForFunction(()=>window.xvLdProg);
await p.evaluate(()=>{window.xvLdProg(.5,true)});await p.waitForTimeout(900);await p.screenshot({path:'dm'+n+'.png'});await p.close()}
await b.close()})();
