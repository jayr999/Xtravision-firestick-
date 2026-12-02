const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},deviceScaleFactor:1});
await ctx.route(/image\.tmdb|metahub|api\.themoviedb/,r=>r.abort());
await ctx.addInitScript(()=>{window.FireTV=true;try{localStorage.setItem('xvFirstRun','1');const G=['Drama','Comedy','Horror','Action','Thriller','Science Fiction','Animation','Crime'];const a=[];const T=['Midnight Harbour','The Last Reel','Neon Rain','Iron Canyon','Tiny Pirates','Quiet Heist','Sunday Roast','Brotherhood','Laughing Matters','Dark Lagoon'];for(let i=0;i<300;i++)a.push({id:'tt'+(1000000+i),tmdb:50000+i,title:T[i%10]+' '+(i>9?i:''),year:String(1980+i%40),type:'movie',genre:[G[i%8]],poster:'https://image.tmdb.org/t/p/w500/x'+i+'.jpg'});localStorage.setItem('xv:v3:trakt',JSON.stringify(a))}catch(e){}});
const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',e.message.slice(0,100)));await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});await p.waitForTimeout(2500);
await p.evaluate(()=>document.querySelector('#toast .close,.toast button')?.click());
console.log(await p.evaluate(()=>JSON.stringify(window.shopWorld.p)));
let i=0;for(const [x,y,a] of [[11.5,7,0],[11.5,9,3.14],[11.5,9,0.4]]){await p.evaluate(([x,y,a])=>{const w=window.shopWorld;w.p.x=x;w.p.y=y;w.p.a=a;w.draw()},[x,y,a]);await p.waitForTimeout(600);await p.screenshot({path:'phshop'+(i++)+'.png'})}
await b.close()})();
