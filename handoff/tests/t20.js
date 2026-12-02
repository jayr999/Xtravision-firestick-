const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8123/index.html?tv=0');await pg.waitForTimeout(2600);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=12.5;p.y=4.4;p.a=-Math.PI/2;shopWorld.draw()});await pg.waitForTimeout(5000);await pg.screenshot({path:'../st.png'});
console.log(await pg.evaluate(()=>{const g=shopWorld.grid||null;return g?g.flatMap((r,y)=>[...r].map((c,x)=>c==='s'?x+','+y:null)).filter(Boolean).slice(0,4):'nogrid'}));
console.log('errs',errs);await b.close()})();
