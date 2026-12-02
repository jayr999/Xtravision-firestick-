const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:640,height:420}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{document.body.innerHTML='<canvas id=c style="width:600px;height:375px;display:block"></canvas>'});
const mode=process.argv[2]||'cast';
const opt=mode==='cast'?{mode:'cast',voter:2,prior:3}:mode==='draw'?{mode:'draw',pulls:[1],pick:1,slips:[0,1,1,2,1],names:['The Matrix','Jurassic Park','Alien']}:{mode:'draw',pulls:[0,2],pick:2,slips:[0,2,0,2],names:['The Matrix','Jurassic Park','Alien']};
await p.evaluate(o=>{o.sfx=()=>{};o.onEnd=()=>{};window.xvGames.voteHat(document.getElementById('c'),o)},opt);
const T=mode==='cast'?[300,600,900,1100,1300,1600,2000]:mode==='draw'?[500,1100,1700,2300,3000,3700,4400,5200,6200]:[600,1200,1700,2300,3000,3700,4400,5100,5800,6600,7400,9000];
let prev=0;let i=0;for(const t of T){await p.waitForTimeout(t-prev);prev=t;await p.screenshot({path:`vt_${mode}_${i++}.png`,clip:{x:0,y:0,width:600,height:375}})}
console.log(errs);await b.close()})()
