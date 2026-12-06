const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/cap.html?cs=1');await p.waitForTimeout(1200);
await p.evaluate(()=>{window.__ev=[];document.body.innerHTML='<div id=bx class=coinStage style="width:960px;height:540px"></div>';window.xvGames.coinVideo(document.getElementById('bx'),{films:[{title:'Alien'},{title:'Heat'}],call:'tails',sfx:(n)=>window.__ev.push(n),onEnd:w=>{window.__end=w}})});
await p.waitForTimeout(3000);await p.screenshot({path:'cs1.png'});await p.waitForTimeout(9500);await p.screenshot({path:'cs2.png'});await p.waitForTimeout(4500);
console.log(await p.evaluate(()=>JSON.stringify({kids:[...document.getElementById('bx').children].map(e=>e.tagName),end:window.__end,ev:window.__ev.length})));console.log(errs);await b.close()})();
