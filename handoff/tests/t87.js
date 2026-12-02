const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:844,height:390},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
const pos=await p.evaluate(()=>({L:shopWorld.sd.L,T:shopWorld.sd.T}));console.log(JSON.stringify(pos));
let i=0;for(const k of ['L','T']){const s=pos[k];
 for(const off of [[0,1.6],[0,-1.6]]){
  await p.evaluate(([x,y,a])=>{const q=shopWorld.p;q.x=x;q.y=y;q.a=a;shopWorld.draw()},[s[3]+off[0],s[4]+off[1],off[1]>0?-Math.PI/2:Math.PI/2]);
  await p.waitForTimeout(700);await p.screenshot({path:`brand_${k}${i++}.png`});}}
console.log(errs);await b.close()})()
