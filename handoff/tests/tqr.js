const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/oauth/device/code',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({device_code:'dc',user_code:'A1B2C3D4',verification_url:'https://trakt.tv/activate',expires_in:600,interval:5})}));
await p.route('**/oauth/device/token',r=>r.fulfill({status:400,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{}'}));
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(3500);
await p.keyboard.press('m');await p.waitForTimeout(500);await p.evaluate(()=>document.querySelector('#panel [data-action="settings"]').click());await p.waitForTimeout(800);
await p.fill('#traktId','abc123');await p.evaluate(()=>document.getElementById('traktLink').click());await p.waitForTimeout(1500);
await p.evaluate(()=>document.querySelector('#traktCode').scrollIntoView({block:'center'}));await p.waitForTimeout(300);
await p.screenshot({path:'qr1.png'});
console.log(await p.evaluate(()=>document.querySelector('#traktCode').innerHTML.slice(0,120)),errs);
await p.evaluate(()=>document.querySelector('[data-action="qrTrakt"]').click());await p.waitForTimeout(800);await p.screenshot({path:'qr2.png'});
await b.close()})()
