const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const [n,vw,vh,dpr] of [['1080',1920,1080,1],['720d15',1280,720,1.5],['540d2',960,540,2]]){
const p=await b.newPage({viewport:{width:vw,height:vh},deviceScaleFactor:dpr});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html?tv=1');await p.waitForTimeout(4000);
const info=await p.evaluate(()=>{const c=document.querySelector('#stage canvas')||document.querySelector('canvas');const r=c.getBoundingClientRect();const s=document.getElementById('stage').getBoundingClientRect();return {buf:[c.width,c.height],canvas:[r.width|0,r.height|0],stage:[s.width|0,s.height|0],doc:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],dpr:devicePixelRatio}});
console.log(n,JSON.stringify(info),errs);await p.screenshot({path:`tv_${n}.png`});await p.close()}
await b.close()})()
