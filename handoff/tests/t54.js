const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);
await pg.evaluate(()=>{const p=shopWorld.p;p.x=3.5;p.y=7.7;p.a=-Math.PI/2;shopWorld.draw()});await pg.waitForTimeout(400);
const box=await pg.evaluate(()=>{const r=document.querySelector('#stage canvas').getBoundingClientRect();return [r.left,r.top,r.width,r.height]});
for(const fx of [.1,.2,.3,.4,.5,.6,.7,.8,.9])for(const fy of [.3,.4,.5,.6]){
 await pg.mouse.move(box[0]+box[2]*fx,box[1]+box[3]*fy);
 const m=await pg.evaluate(()=>shopWorld.p.hit&&shopWorld.p.hit.m&&shopWorld.p.hit.m.title);
 if(m){console.log(fx,fy,m);await pg.mouse.click(box[0]+box[2]*fx,box[1]+box[3]*fy);await pg.waitForTimeout(600);console.log(await pg.evaluate(()=>!!document.getElementById('heldDisc')));await pg.screenshot({path:'sv/h2.png'});await b.close();return}}
console.log('none');await b.close()})();
