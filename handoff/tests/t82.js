const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:844,height:390},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
for(const [i,[x,y,a]] of [[11.5,11.55,Math.PI/2],[11.05,11.5,Math.PI/2-.5],[11.95,11.5,Math.PI/2+.5]].entries()){
await p.evaluate(([x,y,a])=>{const q=shopWorld.p;q.x=x;q.y=y;q.a=a;shopWorld.draw()},[x,y,a]);
await p.waitForTimeout(800);await p.screenshot({path:`ps2_${i}.png`,clip:{x:222,y:120,width:400,height:240}});}
console.log(errs);await b.close()})()
