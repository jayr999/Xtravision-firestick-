const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:800,height:450}});
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});await p.waitForTimeout(1000);
const r=await p.evaluate(()=>{const w=window.shopWorld;const free=w.free;const st=.03;const out=[];
 const reach=new Set();const q=[[11.5,3.2]];const key=(x,y)=>Math.round(x/.05)+','+Math.round(y/.05);reach.add(key(11.5,3.2));
 while(q.length){const [x,y]=q.pop();for(const [dx,dy] of [[.05,0],[-.05,0],[0,.05],[0,-.05]]){const nx=x+dx,ny=y+dy;if(nx<-4||nx>27||ny<0||ny>24)continue;const k=key(nx,ny);if(reach.has(k))continue;if(free(nx,ny)){reach.add(k);q.push([nx,ny])}}}
 let maxx=0,maxy=0,cnt=0;for(const k of reach){const [a,b]=k.split(',').map(Number);maxx=Math.max(maxx,a*.05);maxy=Math.max(maxy,b*.05);cnt++}
 // free points NOT reachable
 const un=[];for(let y=2;y<24;y+=.1)for(let x=-3.5;x<26.5;x+=.1){if(free(x,y)&&!reach.has(key(x,y)))un.push([+x.toFixed(2),+y.toFixed(2)])}
 return {cnt,maxx,maxy,unreach:un.length,sample:un.filter((_,i)=>i%15===0).slice(0,40)}});
console.log(JSON.stringify(r));await b.close()})();
