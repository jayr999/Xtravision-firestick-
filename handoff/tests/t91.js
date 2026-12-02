const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:852},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
const codes=['B','H','M','L','I','R'];let i=0;
for(const k of codes){const s=await p.evaluate(k=>shopWorld.sd[k],k);
 await p.evaluate(([x,y,a])=>{const q=shopWorld.p;q.x=x;q.y=y-.5;q.a=a;shopWorld.draw()},[s[3],s[4],s[5]]);
 await p.waitForTimeout(500);await p.screenshot({path:`gi_${i++}.png`,clip:{x:0,y:60,width:393,height:330}});}
console.log(errs);await b.close()})()
