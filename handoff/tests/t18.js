const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1280,height:720}});
await pg.goto('http://localhost:8123/index.html?tv=0');await pg.waitForTimeout(2600);
const out=[];
for(const [x,y,a] of [[21.9,5.0,-Math.PI/2],[21.5,5.2,-Math.PI/2+.1],[21.9,4.6,-Math.PI/2-.08],[22.1,4.9,-Math.PI/2+.15]]){
await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);out.push(await pg.evaluate(()=>shopWorld.p.hit?.kind))}
console.log(out.join(','));await b.close()})();
