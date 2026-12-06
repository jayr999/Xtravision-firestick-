const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:844,height:390}});
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2000);
const act=a=>p.evaluate(a=>{const x=document.createElement('button');x.dataset.action=a;document.body.appendChild(x);x.click();x.remove()},a);
await act('claw');await p.waitForTimeout(1200);await p.screenshot({path:'claw0.png'});
await act('dropClaw');
for(let i=1;i<=7;i++){await p.waitForTimeout(1000);await p.screenshot({path:`claw${i}.png`,clip:{x:150,y:60,width:380,height:200}})}
await b.close()})()
