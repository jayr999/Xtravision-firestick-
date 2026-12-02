const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:844,height:390}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(1500);
await p.evaluate(()=>{document.body.innerHTML='<canvas id=c style="width:600px;height:300px"></canvas>';});
const T=[700,1500,2000,2800,4200];
for(const [a,bb] of [[0,2],[1,0],[2,1],[0,0],[2,0]]){
 await p.evaluate(([a,b])=>{window.xvGames.stop(document.getElementById('c'));window.xvGames.rps(document.getElementById('c'),{moves:[a,b],onEnd:()=>{},onBeat:()=>{}})},[a,bb]);
 let prev=0;for(const t of T){await p.waitForTimeout(t-prev);prev=t;await p.screenshot({path:`rps_${a}${bb}_${t}.png`,clip:{x:0,y:0,width:610,height:310}})}
}
console.log('errs',errs.slice(0,5));await b.close()})()
