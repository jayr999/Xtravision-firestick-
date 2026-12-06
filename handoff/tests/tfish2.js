const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},deviceScaleFactor:1});
await ctx.route(/image\.tmdb|metahub/,r=>r.fulfill({status:200,contentType:'image/jpeg',body:require('fs').readFileSync('fakeposter.jpg'),headers:{'access-control-allow-origin':'*'}}));await ctx.route(/api\.themoviedb|fonts\.g/,r=>r.abort());
await ctx.addInitScript(()=>{window.FireTV=true;try{localStorage.setItem('xvFirstRun','1');const a=[];for(let i=0;i<60;i++)a.push({id:'tt'+(1000000+i),tmdb:50000+i,title:'Film '+i,year:'2000',type:'movie',poster:'https://image.tmdb.org/t/p/w500/x'+i+'.jpg'});localStorage.setItem('xv:v3:trakt',JSON.stringify(a))}catch(e){}});
const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',e.message.slice(0,100)));
await p.goto('http://localhost:8765/index.html?tv=1&gl=0&debug=1');await p.waitForSelector('#xvLoad',{state:'detached',timeout:100000});await p.waitForTimeout(1500);
const note=()=>p.evaluate(()=>document.getElementById('fishNote')?.textContent||'');
let results=[];
for(let trial=0;trial<5;trial++){
 await p.evaluate(()=>window.xvShow('fish'));await p.waitForTimeout(800);
 await p.keyboard.press('Enter');   // cast
 let outcome='timeout',t0=Date.now(),shot=false,reelStart=0,taps=0;
 while(Date.now()-t0<45000){const n=await note();
  if(/BITE/.test(n)){await p.keyboard.press('Enter');await p.waitForTimeout(150)}
  else if(/Tap SELECT/.test(n)){if(!reelStart)reelStart=Date.now();await p.keyboard.down('Enter');await p.waitForTimeout(60);await p.keyboard.up('Enter');taps++;await p.waitForTimeout(420);if(trial===0&&!shot&&Date.now()-reelStart>1500){await p.screenshot({path:'fish_reel.png'});shot=true}}
  else if(/landed/.test(n)){outcome='caught';break}
  else if(/got away/.test(n)){outcome='lost';break}
  else if(/slipped/.test(n)){outcome='missed bite'; await p.keyboard.press('Enter');}
  else await p.waitForTimeout(100)}
 if(outcome==='caught'&&trial===0){await p.screenshot({path:'fish_catch.png'})}
 results.push(outcome+' ('+taps+' taps, '+Math.round((Date.now()-t0)/1000)+'s)');
 await p.keyboard.press('Escape');await p.waitForTimeout(400)}
console.log(results.join(' | '));await b.close()})();
