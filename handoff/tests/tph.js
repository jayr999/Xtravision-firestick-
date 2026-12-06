const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const tv of [true,false]){
const ctx=await b.newContext({viewport:{width:960,height:540},deviceScaleFactor:2});await ctx.route(/image\.tmdb|metahub|api\.themoviedb|fonts/,r=>r.abort());
await ctx.addInitScript(tv=>{if(tv)window.FireTV=true;try{localStorage.setItem('xvFirstRun','1')}catch(e){}},tv);
const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',e.message.slice(0,100)));
await p.goto('http://localhost:8765/index.html'+(tv?'?tv=1&gl=0':'?gl=0'));await p.waitForSelector('#xvLoad',{state:'detached',timeout:120000});await p.waitForTimeout(800);
const films=[['The Last Horizon','1998',['Science Fiction']],['Midnight in Dundalk','2004',['Horror','Thriller']],['Laughing Matters','1993',['Comedy']],['Whispers of the Harbour','2011',['Drama','Romance']],['Iron Canyon','1987',['Western']],['Brotherhood of the Ring Road','2016',['Action']],['Tiny Pirates','2009',['Animation','Family']],['The Quiet Heist','2019',['Crime']],['A','1999',[]],['An Extremely Long Film Title That Keeps Going On And On Forever','2022',['Documentary']],['Neon Rain','1986',['Sci-Fi']],['Sunday Roast','2001',['Comedy','Drama']]];
const r=await p.evaluate(films=>{const out=document.createElement('canvas');const K=4;out.width=6*100*K/2;out.height=2*150*K/2;const o=out.getContext('2d');o.fillStyle='#222';o.fillRect(0,0,out.width,out.height);
 films.forEach((f,i)=>{const c=window.xvPlaceholderArt({title:f[0],year:f[1],genre:f[2]});o.drawImage(c,(i%6)*200+4,Math.floor(i/6)*300+4,192,288)});return out.toDataURL('image/png').split(',')[1]},films);
require('fs').writeFileSync('ph_'+(tv?'tv':'desk')+'.png',Buffer.from(r,'base64'));console.log(tv?'tv':'desk','done');await ctx.close()}
await b.close()})();
