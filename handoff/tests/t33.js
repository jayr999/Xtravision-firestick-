const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const pg=await ctx.newPage();
const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('c:'+m.text())});
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(3500);
await pg.evaluate(()=>document.querySelector('#heldBasket').click());await pg.waitForTimeout(500);
console.log('screen',await pg.evaluate(()=>document.querySelector('.re4')?'re4':'other'));
// add 3 films via inventory
for(let k=0;k<3;k++){
 await pg.click('button[data-action=inventory]');await pg.waitForTimeout(900);
 const its=await pg.$$('#panel button[data-item]');await its[k].click();await pg.waitForTimeout(900);
 await pg.click('#caseSave');await pg.waitForTimeout(200);
 await pg.evaluate(()=>document.querySelector('#panel [data-action=close]')?.click());await pg.waitForTimeout(400);
 await pg.evaluate(()=>document.querySelector('#heldBasket').click());await pg.waitForTimeout(500);
}
await pg.screenshot({path:'sv/d-a.png'});
await pg.click('button[data-action=chanceSetup]');await pg.waitForTimeout(800);
await pg.screenshot({path:'sv/d-b.png'});
await pg.click('button[data-action=coinSide][data-choice="1"]');await pg.waitForTimeout(500);
await pg.screenshot({path:'sv/d-c.png'});
await pg.click('button[data-action=flipCoin]');await pg.waitForTimeout(4500);
await pg.screenshot({path:'sv/d-d.png'});
console.log(await pg.evaluate(()=>document.querySelector('.voteResult')?.textContent?.slice(0,120)));
await pg.evaluate(()=>document.querySelector('[data-action=playChanceWinner]').click());await pg.waitForTimeout(800);
console.log('tag',await pg.evaluate(()=>document.getElementById('carryTag')?.textContent));
await pg.screenshot({path:'sv/d-e.png'});console.log(errs);await b.close()})();
