const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:380}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/t_games.html?g=inspect');await p.waitForTimeout(600);await p.screenshot({path:'i0.png'});
await p.evaluate(()=>rig.turn(1));await p.waitForTimeout(300);await p.screenshot({path:'i1.png'});await p.waitForTimeout(900);await p.screenshot({path:'i2.png'});await b.close()})();
