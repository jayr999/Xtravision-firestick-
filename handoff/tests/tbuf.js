const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('http://localhost:8765/index.html?tv=1');
for(let i=0;i<8;i++){await p.waitForTimeout(1200);if(i==1)await p.keyboard.down('w');console.log(i,await p.evaluate(()=>JSON.stringify(JSON.parse(window.render_game_to_text()).render)))}
await b.close()})()
