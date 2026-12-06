const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:844,height:390},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
for(const [i,[x,y,a]] of [[23.2,4.5,0],[22.8,3.3,.5],[23.5,6.6,-.9],[11.5,6.5,Math.PI/2]].entries()){
await p.evaluate(([x,y,a])=>{const q=shopWorld.p;q.x=x;q.y=y;q.a=a;shopWorld.draw()},[x,y,a]);
await p.waitForTimeout(800);await p.screenshot({path:`sw_${i}.png`});}
console.log(errs);await b.close()})()
