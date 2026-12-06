const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:2});
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(2500);
await p.evaluate(()=>{const d=document.createElement('div');d.id='heldDisc';d.innerHTML='<div class="heldCase"><span class="coverFallback">Batman Begins</span></div>';document.getElementById('stage').appendChild(d)});
await p.waitForTimeout(300);await p.screenshot({path:'held.png'});await b.close()})()
