const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const pg=await ctx.newPage();
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(3500);
await pg.evaluate(()=>document.querySelector('#heldBasket').click());await pg.waitForTimeout(400);
await pg.click('button[data-action=inventory]');await pg.waitForTimeout(1000);
const f=await pg.$$('#panel button[data-item]');let ok=0;
for(const q of ['input[type=search]','#panel input']){const i=await pg.$(q);if(i){await i.fill('Twin Peaks');await pg.waitForTimeout(600);break}}
await pg.click('#panel button[data-item]');await pg.waitForTimeout(1200);
await pg.evaluate(()=>document.getElementById('caseOpen').click());await pg.waitForTimeout(600);
ok=await pg.evaluate(()=>{const b=document.querySelector('.secretDisc');if(b&&!b.hidden){b.click();return 1}return 0});await pg.waitForTimeout(2000);
console.log('room',ok,await pg.evaluate(()=>[!!document.getElementById('roomHint'),!!document.getElementById('roomWake'),!!document.getElementById('roomCv')]));
await pg.screenshot({path:'sv/c-b.png'});console.log(errs);await b.close()})();
