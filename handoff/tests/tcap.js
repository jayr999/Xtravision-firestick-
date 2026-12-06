const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const want=process.argv[2];const out=process.argv[3];fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch();const p=await b.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{let seed=1;window.__seed=s=>{seed=s};Math.random=()=>{seed=(seed+0x6D2B79F5)>>>0;let t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
window.__q=[];window.requestAnimationFrame=f=>(window.__q.push(f),window.__q.length);window.cancelAnimationFrame=()=>{};});
await p.goto('http://localhost:8765/cap.html');await p.waitForTimeout(2500);
// find a seed whose landing matches
let seedFound=null;
for(let s=1;s<60&&seedFound==null;s++){
 const r=await p.evaluate(({s,want})=>{window.__seed(s);window.__q=[];const c=document.getElementById('c');let landed=null;
  // peek: Theta chosen first inside coin(); replicate by running coin and reading onEnd later; instead compute via same RNG
  return s},{s,want});
 seedFound=null;break}
// run capture: loop seeds, run full sim headless-fast to learn landed, keep matching
async function run(seed,save){
 return await p.evaluate(async({seed,save,CALL})=>{window.__seed(seed);window.__q=[];const c=document.getElementById('c');
  const ev=[];let landed=null;let T=0;
  const h=window.xvGames.coin(c,{noBadges:true,films:[{title:'A'},{title:'B'}],call:CALL,sfx:(n,a,b)=>ev.push([+T.toFixed(3),n,a,b]),onEnd:w=>{landed=w}});
  const frames=[];const dt=1/30;let t0=1000;
  for(let i=0;i<=Math.round(15.6*30);i++){T=i*dt;const q=window.__q;window.__q=[];const now=t0+i*dt*1000;for(const f of q)f(now);
   if(save)frames.push(c.toDataURL('image/jpeg',.92).slice(23));}
  window.xvGames.stop(c);return {landed,ev,frames}},{seed,save,CALL:process.argv[4]||'heads'})}
for(let s=1;s<30;s++){console.log("try",s);const r=await run(s,false);console.log('seed',s,'landed',r.landed);if(r.landed===(want==='tails'?1:0)){const f=await run(s,true);f.frames.forEach((d,i)=>fs.writeFileSync(`${out}/f${String(i).padStart(4,'0')}.jpg`,Buffer.from(d,'base64')));fs.writeFileSync(out+'.json',JSON.stringify(f.ev.map(e=>e.filter(x=>x!==undefined))));console.log('saved',s,f.frames.length,f.ev.length);break}}
await b.close()})();
