const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);
const box=await pg.evaluate(()=>{const r=document.querySelector('#stage canvas').getBoundingClientRect();return [r.left,r.top,r.width,r.height]});
for(const lv of [9,16,20])for(const bx of [3.5,15.5,19.5]){
 await pg.evaluate(([x,y])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=-Math.PI/2;shopWorld.draw()},[bx,lv+2.3]);
 for(const fx of [.15,.3,.45,.6,.75,.9])for(const fy of [.22,.3,.38,.46,.55]){
  await pg.mouse.move(box[0]+box[2]*fx,box[1]+box[3]*fy);
  const m=await pg.evaluate(()=>shopWorld.p.hit&&shopWorld.p.hit.m&&shopWorld.p.hit.m.title);
  if(m){console.log(lv,bx,fx,fy,m);await pg.mouse.click(box[0]+box[2]*fx,box[1]+box[3]*fy);await pg.waitForTimeout(700);console.log(await pg.evaluate(()=>[!!document.getElementById('heldDisc'),document.getElementById('heldDisc')?.innerText]));await pg.screenshot({path:'sv/h2.png'});await b.close();return}}}
console.log('none');await b.close()})();
