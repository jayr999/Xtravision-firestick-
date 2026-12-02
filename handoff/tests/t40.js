const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(3500);
await pg.evaluate(()=>shopWorld.teleport('I'));await pg.waitForTimeout(500);
await pg.evaluate(()=>document.getElementById('touch-use').click());await pg.waitForTimeout(1500);
await pg.evaluate(()=>document.querySelector('[data-action=skyInspect]').click());await pg.waitForTimeout(1500);
console.log('save btn',await pg.evaluate(()=>!!document.querySelector('.caseControls ~ .caseBasketRow #caseSave, .caseBasketRow #caseSave')));
await pg.screenshot({path:'sv/j-1.png'});
// twin peaks disc preview
await pg.evaluate(()=>{const s=document.createElement('div');document.body.append(s)});
console.log(errs);await b.close()})();
