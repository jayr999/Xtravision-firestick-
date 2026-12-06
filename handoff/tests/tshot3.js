const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540},deviceScaleFactor:1});
await ctx.route(/image\.tmdb\.org/,r=>r.fulfill({status:200,contentType:'image/jpeg',body:fs.readFileSync('fakeposter.jpg'),headers:{'access-control-allow-origin':'*'}}));
await ctx.addInitScript(()=>{window.FireTV=true;try{localStorage.setItem('xvFirstRun','1');const a=[];for(let i=0;i<120;i++)a.push({id:'tt'+(1000000+i),tmdb:50000+i,title:'Film number '+i,year:String(1960+i%60),type:'movie',poster:'https://image.tmdb.org/t/p/w500/x'+i+'.jpg'});localStorage.setItem('xv:v3:trakt',JSON.stringify(a))}catch(e){}});
const p=await ctx.newPage();await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});await p.waitForTimeout(3000);
await p.screenshot({path:'tv_small.png'});await b.close()})();
