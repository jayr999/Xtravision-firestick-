const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const sc of [.5,.8,1]){const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('http://localhost:8765/index.html?tv=1&scale='+sc);await p.waitForSelector('#xvLoad',{state:'detached',timeout:60000});await p.waitForTimeout(1500);
await p.keyboard.down('w');await p.waitForTimeout(3500);await p.keyboard.up('w');await p.keyboard.down('ArrowRight');await p.waitForTimeout(1000);await p.keyboard.up('ArrowRight');
for(let i=0;i<8;i++){await p.keyboard.down('w');await p.waitForTimeout(350);await p.keyboard.up('w')}await p.waitForTimeout(800);
console.log(sc,await p.evaluate(()=>JSON.stringify(JSON.parse(window.render_game_to_text()).render)));await p.screenshot({path:'sc'+sc+'.png'});await p.close()}
await b.close()})()
