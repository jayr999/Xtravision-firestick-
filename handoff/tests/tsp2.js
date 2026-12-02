const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForSelector('#xvLoad',{state:'detached',timeout:60000});await p.waitForTimeout(1500);
const s=()=>p.evaluate(()=>document.getElementById('panel')?.dataset.screen+'|hidden:'+document.getElementById('overlay')?.hidden);
console.log('start',await s());
await p.keyboard.press('Escape');await p.waitForTimeout(500);console.log('esc1',await s());
await p.keyboard.press('Escape');await p.waitForTimeout(500);console.log('esc2',await s());
await p.keyboard.press('Enter');await p.waitForTimeout(500);console.log('enter',await s());
await p.keyboard.down('w');await p.waitForTimeout(800);await p.keyboard.up('w');console.log(await p.evaluate(()=>JSON.parse(window.render_game_to_text()).position.join(',')));await b.close()})()
