const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{window.__n=0;const o=window.xvStep;window.xvStep=()=>{__n++;o()}});
await p.evaluate(()=>{for(let i=0;i<60;i++)shopWorld.update(.05,1,0,0)});
console.log('steps',await p.evaluate(()=>__n),'errs',errs);await b.close()})();
