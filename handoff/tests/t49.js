const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);
for(const [x,y,a] of [[7.5,7.4,-Math.PI/2],[7.5,5.4,Math.PI/2],[3.5,7.4,-Math.PI/2]]){
await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(600);
await pg.screenshot({path:'sv/h0.png'});
const kinds=await pg.evaluate(()=>{const s=document.querySelector('#targetType');return s?s.textContent:null});console.log('tgt',kinds);
await pg.evaluate(()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'e',code:'KeyE',bubbles:true})));await pg.waitForTimeout(500);
console.log(await pg.evaluate(()=>!!document.getElementById('heldDisc')));}
await pg.screenshot({path:'sv/h1.png'});await b.close()})();
