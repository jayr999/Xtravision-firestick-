const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:800,height:450}});
await p.addInitScript(()=>{try{localStorage.setItem('xvFirstRun','1')}catch(e){}});
await p.goto('http://localhost:8765/index.html?tv=1&gl=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:90000});await p.waitForTimeout(1000);
const r=await p.evaluate(()=>{const w=window.shopWorld;const out=[];
 for(let y=15;y<=23;y+=.25)for(let x=19;x<=26.5;x+=.25){
  w.p.x=x;w.p.y=y;w.p.a=0;
  // is the start itself free? try the four moves
  const res=[];let moved=0;
  for(const [mv,st] of [[1,0],[-1,0],[0,1],[0,-1]]){w.p.x=x;w.p.y=y;w.p.a=0;w.update(.1,mv,0,st);if(Math.hypot(w.p.x-x,w.p.y-y)>.01)moved++}
  w.p.x=x;w.p.y=y;
  out.push([x,y,moved])}
 return out.filter(o=>o[2]===0&&w.free(o[0],o[1]))});
console.log(r.length,JSON.stringify(r.slice(0,60)));await b.close()})();
