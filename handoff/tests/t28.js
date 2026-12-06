const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const pg=await ctx.newPage();
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8123/index.html?device=ios');await pg.waitForTimeout(3500);
// fridge/snack walls in world: find shelf? just open snacks panel via menu
await pg.click('#heldBasket');await pg.waitForTimeout(500);
await pg.evaluate(()=>{const d=document.createElement('button');d.dataset.action='snacks';document.body.append(d);d.click()});await pg.waitForTimeout(1500);
await pg.screenshot({path:'sv/s-a.png',fullPage:false});
await pg.evaluate(()=>{const p=document.getElementById('panel');p.scrollTo(0,900)});await pg.waitForTimeout(400);await pg.screenshot({path:'sv/s-b.png'});
console.log(errs);await b.close()})();
