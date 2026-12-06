const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});await p.waitForTimeout(1000);
let ok=false;
for(const [x,y,a] of [[12,9,0],[11.5,8,0],[9,9.5,-1.57],[14,7.5,1.57],[6,9,3.14],[12,10.5,1.57],[12,6.8,-1.57]]){
 await p.evaluate(([x,y,a])=>{const w=window.shopWorld;w.p.x=x;w.p.y=y;w.p.a=a;w.draw()},[x,y,a]);
 await p.keyboard.press('Enter');await p.waitForTimeout(500);
 if(await p.evaluate(()=>!!document.getElementById('heldDisc'))){ok=true;break}
 await p.keyboard.press('Escape');await p.waitForTimeout(200)}
console.log('held',ok,'focus',await p.evaluate(()=>document.activeElement.dataset.action||document.activeElement.tagName));
if(ok){await p.screenshot({path:'held.png'});await p.keyboard.press('ArrowRight');console.log('after right',await p.evaluate(()=>document.activeElement.dataset.action));await p.keyboard.press('ArrowDown');console.log('after down',await p.evaluate(()=>document.activeElement.dataset.action));await p.keyboard.press('Enter');await p.waitForTimeout(500);console.log('held after enter',await p.evaluate(()=>!!document.getElementById('heldDisc')))}
console.log(errs);await b.close()})();
