const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{shopWorld.setBasket(['Batman Begins','The Lord of the Rings: The Fellowship of the Ring','Jurassic Park','Heat']);shopWorld.p.x=21.7;shopWorld.p.y=4.3;shopWorld.p.a=-Math.PI/2-.35;shopWorld.draw()});await p.waitForTimeout(700);await p.screenshot({path:'tm0.png'});
await p.evaluate(()=>{shopWorld.p.x=21.5;shopWorld.p.y=2.5;shopWorld.p.a=Math.PI/2;shopWorld.draw()});await p.waitForTimeout(700);await p.screenshot({path:'tm1.png'});console.log(errs);await b.close()})()
