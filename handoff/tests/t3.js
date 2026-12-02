const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];pg.on('pageerror',e=>errs.push('PAGEERR '+e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
await pg.goto('http://localhost:8123/index.html?tv=0');await pg.waitForTimeout(3000);
const shot=async(n,js)=>{if(js)await pg.evaluate(js);await pg.waitForTimeout(900);await pg.screenshot({path:n})};
// window view: stand near the front window looking out (-y)
await shot('w1.png',()=>{const p=shopWorld.p;p.x=12.5;p.y=4.6;p.a=-Math.PI/2;shopWorld.draw()});
await shot('w2.png',()=>{const p=shopWorld.p;p.x=8;p.y=4.2;p.a=-Math.PI/2+.5;shopWorld.draw()});
await shot('w3.png',()=>{const p=shopWorld.p;p.x=18;p.y=5.5;p.a=-Math.PI/2-.4;shopWorld.draw()});
// terminal
await shot('term.png',()=>{const p=shopWorld.p;p.x=22.5;p.y=5.0;p.a=-Math.PI/2;shopWorld.draw()});
console.log(await pg.evaluate(()=>JSON.stringify(shopWorld.p.hit)));
await shot('term-open.png',()=>{document.getElementById('touch-use').click()});
await shot('games.png',()=>{document.querySelector('[data-action="close"]')?.click();document.querySelector('[data-action="games"]').click()});
await shot('fridge.png',()=>{document.querySelector('[data-action="close"]')?.click();const p=shopWorld.p;p.x=22.5;p.y=4.6;p.a=0;shopWorld.draw()});
await shot('snack.png',()=>{const p=shopWorld.p;p.x=22.6;p.y=5.3;p.a=-.3;shopWorld.draw()});
console.log(errs.slice(0,8).join('\n')||'no errors');await b.close()})();
