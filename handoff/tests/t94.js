const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:600},deviceScaleFactor:2});
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
const g=await p.evaluate(()=>shopWorld.grid?shopWorld.grid.map((r,y)=>y+' '+r.join('')).slice(2,23):Object.keys(shopWorld));console.log(g.join('\n'));
let i=0;for(const [x,y,a] of [[11.5,15,-Math.PI/2],[11.5,10,Math.PI/2],[11.5,13,0],[11.5,13,Math.PI]]){await p.evaluate(([x,y,a])=>{const q=shopWorld.p;q.x=x;q.y=y;q.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(500);await p.screenshot({path:`sg${i++}.png`})}
await b.close()})()
