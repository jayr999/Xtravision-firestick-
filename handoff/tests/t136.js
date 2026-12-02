const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:1});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3500);
let i=0;const snap=async()=>{await p.screenshot({path:'y_'+(i++)+'.png',clip:{x:0,y:100,width:393,height:300}})};
const set=(x,y,a)=>p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);
await set(11.5,6.5,-1.57);await snap();           // look at door from inside? angle guess
await set(11.5,6.5,1.57);await snap();
await set(22,6.5,3.0);await snap();
await set(2.2,8.5,0.9);await snap();
await set(10.5,7.5,1.0);await snap();
await set(11.5,4.0,-1.57);await p.waitForTimeout(100);await snap();
console.log(errs.length?errs:'ok');await b.close()})()
