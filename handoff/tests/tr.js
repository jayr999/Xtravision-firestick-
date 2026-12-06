const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:260}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/t_room.html');await p.waitForTimeout(400);
await p.evaluate(()=>{const P=xvRedRoom._p();P.x=3.5;P.y=7.0;P.a=-Math.PI/2});await p.waitForTimeout(300);await p.screenshot({path:'r0.png'});
await p.evaluate(()=>{const P=xvRedRoom._p();P.y=6.0});await p.waitForTimeout(300);await p.screenshot({path:'r1.png'});await b.close()})();
