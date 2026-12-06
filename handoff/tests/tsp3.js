const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForSelector('#xvLoad',{state:'detached',timeout:60000});await p.waitForTimeout(1500);
const st=()=>p.evaluate(()=>{const j=JSON.parse(window.render_game_to_text());return j.screen+' '+j.position.join(',')});
console.log('start',await st());await p.keyboard.press('Escape');await p.waitForTimeout(600);console.log('esc',await st());
await p.keyboard.down('w');await p.waitForTimeout(1200);await p.keyboard.up('w');console.log('walk',await st());await b.close()})()
