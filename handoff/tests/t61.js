const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700},hasTouch:true,isMobile:true});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);
await pg.evaluate(()=>{const m=window.xvs&&window.xvs.read?null:null;});
await pg.evaluate(()=>{const p=shopWorld.p;p.x=3.5;p.y=8.3;p.a=-Math.PI/2;shopWorld.draw()});
await pg.evaluate(()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))});await pg.waitForTimeout(800);
const st=await pg.evaluate(()=>{const i=document.querySelector('.inspect');return i?[i.scrollHeight,i.clientHeight,getComputedStyle(i).overflowY]:null});console.log(st);
await pg.screenshot({path:'sv/ins.png'});await b.close()})();
