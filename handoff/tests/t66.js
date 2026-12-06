const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3500);
let i=0;for(const [x,y,a] of [[21.0,3.9,3.14],[20.2,5.3,-0.2],[22.5,4.8,-1.2]]){
await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;shopWorld.draw()},[x,y,a]);await pg.waitForTimeout(600);await pg.screenshot({path:`sv/fx${i++}.png`})}
await pg.mouse.click(100,300);await pg.waitForTimeout(800);
console.log(await pg.evaluate(()=>window.xvAudioState||'n/a'));
await b.close()})();
