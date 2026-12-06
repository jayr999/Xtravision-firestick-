const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(/mascot|fail/i.test(m.text()))console.log(m.text())});
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(3500);
console.log(await p.evaluate(()=>typeof shopWorld+' '+(window.xvDieCut?'dc':'nodc')));
await p.evaluate(()=>{shopWorld.p.x=23.5;shopWorld.p.y=6.5;shopWorld.p.a=-1.571;shopWorld.draw()});await p.waitForTimeout(300);
await p.screenshot({path:'m_0.png',clip:{x:0,y:200,width:393,height:400}});await b.close()})()
