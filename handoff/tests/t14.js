const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8123/index.html?tv=0');await pg.waitForTimeout(2500);
for(const [n,x,y,a] of [['s1',12.5,4.4,-Math.PI/2],['s2',8,4.2,-Math.PI/2+.5],['s3',18,4.6,-Math.PI/2-.35]]){
await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(6000);await pg.screenshot({path:n+'.png'})}
await pg.evaluate(()=>{const c=document.createElement('canvas');});
console.log(errs.join('|')||'no errors');await b.close()})();
