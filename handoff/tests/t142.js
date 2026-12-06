const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(3500);
const vals=[0,0.1,0.3,0.6,1];let i=0;
for(const v of vals){await p.evaluate(([v])=>{shopWorld.p.x=11.5;shopWorld.p.y=3.6;shopWorld.p.a=-1.571;if(v===0)shopWorld.draw();else{if(!shopWorld.door())shopWorld.toggleDoor();shopWorld.update(v===0.1?0.15:v===0.3?0.2:v===0.6?0.25:0.6);shopWorld.p.x=11.5;shopWorld.p.y=3.6;shopWorld.p.a=-1.571;shopWorld.draw()}},[v]);await p.waitForTimeout(100);await p.screenshot({path:'d_'+(i++)+'.png',clip:{x:0,y:200,width:393,height:400}})}
console.log(await p.evaluate(()=>Object.keys(shopWorld).join(',')));await b.close()})()
