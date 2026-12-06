const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [n,o] of [['d',{viewport:{width:1100,height:640}}],['p',devices['iPhone 13']]]){
const ctx=await b.newContext(o);const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(3500);
await pg.evaluate(()=>{shopWorld.teleport('I');});await pg.waitForTimeout(600);
await pg.evaluate(()=>{const b=document.getElementById('touch-use');if(b)b.click();else document.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))});await pg.waitForTimeout(1800);
await pg.screenshot({path:`sv/f-${n}.png`});
await pg.keyboard.press('ArrowRight');await pg.keyboard.press('ArrowRight');await pg.waitForTimeout(500);
await pg.screenshot({path:`sv/f-${n}2.png`});console.log(n,await pg.evaluate(()=>document.querySelector('#panel')?.dataset.screen),errs);await ctx.close()}
await b.close()})();
