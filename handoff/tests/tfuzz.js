const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const variants={
 noyear:i=>({title:'F'+i,type:'movie'}),
 nulltitle:i=>({title:null,year:'2000',type:'movie'}),
 numtitle:i=>({title:i,year:2000,type:'movie'}),
 show:i=>({id:'tt'+i,title:'S'+i,year:'2010',type:'series',seasons:3,poster:null}),
 dup:i=>({id:'tt1',tmdb:1,title:'Same',year:'2000',type:'movie'}),
 weird:i=>({title:'F'+i,year:'2000',type:'movie',genres:'Drama',rating:'x',runtime:'abc',poster:123,cast:null,liked:true,watched:'yes'}),
 empty:i=>({}),
 strs:i=>'Film '+i,
};
for(const [name,f] of Object.entries(variants)){
 const p=await b.newPage({viewport:{width:960,height:540}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(([name,src])=>{const f=eval('('+src+')');try{localStorage.setItem('xvFirstRun','1');const a=[];for(let i=0;i<600;i++)a.push(f(i));const j=JSON.stringify(a);for(const k of ['trakt','letter','watching','picks'])localStorage.setItem('xv:v3:'+k,j)}catch(e){}},[name,variants[name].toString()]);
 const t0=Date.now();await p.goto('http://localhost:8765/index.html?tv=1&gl=0');
 const ok=await p.waitForSelector('#xvLoad',{state:'detached',timeout:40000}).then(()=>true).catch(()=>false);
 console.log(name,ok?'loaded':'STUCK',((Date.now()-t0)/1000).toFixed(1),await p.evaluate(()=>document.getElementById('ldPct')?.textContent),errs.slice(0,2));await p.close()}
await b.close()})();
