const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [n,vp] of [['p',{width:393,height:760}],['l',{width:844,height:390}]]){
const p=await b.newPage({viewport:vp,deviceScaleFactor:1});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3000);
await p.evaluate(()=>{const bt=document.createElement('button');bt.dataset.action='claw';bt.id='tmpclaw';document.body.appendChild(bt);bt.click()});
await p.waitForTimeout(2500);await p.screenshot({path:'cl_'+n+'.png'});console.log(n,errs.length?errs:'ok',await p.evaluate(()=>document.querySelector('#panel')?.dataset.screen));}
await b.close()})()
