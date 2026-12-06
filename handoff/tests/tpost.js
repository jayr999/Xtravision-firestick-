const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:844,height:390},deviceScaleFactor:2});
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(4000);
const k=await p.evaluate(()=>[...window.shopWorld._faces.keys()].slice(0,6));console.log(k);
await p.evaluate(()=>{const w=window.shopWorld;w.p.x=11.5;w.p.y=2.6;w.p.a=-Math.PI/2;w.draw()});await p.waitForTimeout(400);await p.screenshot({path:'post.png'});await b.close()})()
