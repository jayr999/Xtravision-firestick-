const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const [n,vw,vh] of [['L',960,540],['P',390,844]]){
const p=await b.newPage({viewport:{width:vw,height:vh}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&hold=1&gl=0');
await p.waitForTimeout(2500);await p.screenshot({path:'dl'+n+'1.png'});
await p.evaluate(()=>0);
await p.waitForTimeout(3800);await p.screenshot({path:'dl'+n+'2.png'});
console.log(n,await p.evaluate(()=>[document.getElementById('ldPct')?.textContent,document.getElementById('ldMph')?.textContent]),errs);await p.close()}
await b.close()})();
