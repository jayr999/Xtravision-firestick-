const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1920,height:1080}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
for(const n of [1,2]){await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForSelector('#xvLoad',{state:'detached',timeout:60000});await p.waitForTimeout(1200);
console.log('launch',n,await p.evaluate(()=>JSON.parse(window.render_game_to_text()).screen))}
console.log(errs);await b.close()})()
