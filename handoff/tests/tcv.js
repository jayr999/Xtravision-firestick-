const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/cap.html');await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>document.createElement('video').canPlayType('video/mp4; codecs="avc1.64001f"')));
await p.evaluate(()=>{document.body.innerHTML='<div id=bx class=coinStage style="width:960px;height:540px"></div>';window.xvGames.coinVideo(document.getElementById('bx'),{films:[{title:'Alien'},{title:'Heat'}],call:'tails',onEnd:w=>{window.__end=w}})});
await p.waitForTimeout(7000);
console.log(await p.evaluate(()=>JSON.stringify({kids:[...document.getElementById('bx').children].map(e=>e.tagName),end:window.__end})));
await p.screenshot({path:'cv.png'});console.log(errs);await b.close()})();
