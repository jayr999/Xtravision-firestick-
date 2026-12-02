const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});const bad=[];
p.on('response',r=>{if(r.status()>=400&&r.url().includes('localhost'))bad.push(r.status()+' '+r.url())});p.on('requestfailed',r=>{if(r.url().includes('localhost'))bad.push('fail '+r.url())});
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(3500);
for(const a of ['snacks','games','ipod','vote','claw','basket','battle','chance','wheel','settings','inventory','directory']){
 await p.keyboard.press('Escape').catch(()=>{});await p.evaluate(()=>document.querySelector('[data-action="close"]')?.click());await p.waitForTimeout(150);
 await p.keyboard.press('m');await p.waitForTimeout(250);
 await p.evaluate(a=>document.querySelector(`#panel [data-action="${a}"]`)?.click(),a);await p.waitForTimeout(700)}
await p.keyboard.down('w');await p.waitForTimeout(2500);await p.keyboard.up('w');
console.log([...new Set(bad)]);await b.close()})()
