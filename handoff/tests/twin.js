const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:844,height:390}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(3500);
for(const [n,x,y,a] of [['a',-2.5,3.2,-Math.PI/2],['b',3,3.2,Math.PI+.6],['c',0.5,3.4,-Math.PI/2-.9]]){
await p.evaluate(([x,y,a])=>{const P=window.shopWorld.p;P.x=x;P.y=y;P.a=a;},[x,y,a]);await p.waitForTimeout(700);
await p.screenshot({path:`win_${n}.png`})}
console.log(errs);await b.close()})()
