const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:520},deviceScaleFactor:1});
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(2200);
const shot=async n=>{await p.evaluate(()=>{shopWorld.p.x=11.5;shopWorld.p.y=4.3;shopWorld.p.a=Math.PI/2;shopWorld.draw()});await p.waitForTimeout(300);await p.screenshot({path:n})};
await shot('g0.png');
await p.evaluate(()=>{for(const y of [6,9,12,16,20])for(const x of [9,13])__grid[y][x]='.';});
await shot('g1.png');await b.close()})();
