const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/gist.githubusercontent.com/**',r=>r.fulfill({status:200,contentType:'text/plain',headers:{'access-control-allow-origin':'*'},body:'Date,Name,Year,Letterboxd URI\n2024-01-01,Heat,1995,https://boxd.it/a\n2024-01-02,Alien,1979,https://boxd.it/b\n'}));
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(3500);
await p.keyboard.press('m');await p.waitForTimeout(400);await p.evaluate(()=>document.querySelector('#panel [data-action="settings"]').click());await p.waitForTimeout(800);
console.log('hidden at start',await p.evaluate(()=>document.getElementById('csvLinkBox').hidden));
await p.evaluate(()=>document.getElementById('csvDrop').click());await p.waitForTimeout(300);
await p.evaluate(()=>document.getElementById('csvDrop').scrollIntoView({block:'start'}));await p.screenshot({path:'csv1.png'});
await p.fill('#csvUrl','gist.github.com/someone/0123456789abcdef');await p.evaluate(()=>document.getElementById('csvLink').click());await p.waitForTimeout(800);
console.log(await p.evaluate(()=>document.getElementById('letterStatus').textContent),errs);await b.close()})()
