const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [name,ls] of [['stuck soft (auto-set)',{xvGfx:'soft'}],['user chose soft',{xvGfx:'soft',xvGfxUser:'1'}],['GlTry left over',{xvGlTry:'1'}],['fresh',{}],['user picks GPU',{xvGfx:'auto',xvGfxUser:'1'}]]){
const ctx=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'});
await ctx.route(/image\.tmdb\.org|metahub|api\.themoviedb|fonts\.g|open-meteo/,r=>r.abort());
await ctx.addInitScript(x=>{try{if(!sessionStorage.__done){sessionStorage.__done=1;for(const k in x)localStorage.setItem(k,x[k]);localStorage.setItem('xvFirstRun','1')}}catch(e){}},ls);
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,80)));
await p.goto('http://localhost:8765/index.html');await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});await p.waitForTimeout(2500);await p.keyboard.down('ArrowUp');await p.waitForTimeout(9000);await p.keyboard.up('ArrowUp');
console.log(name,JSON.stringify(await p.evaluate(()=>({gpu:window.shopWorld.gpu(),gfx:localStorage.getItem('xvGfx'),try:localStorage.getItem('xvGlTry'),slow:localStorage.getItem('xvGlSlow')}))),errs.join('|'));
await ctx.close()}
await b.close()})();
