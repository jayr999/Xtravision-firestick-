const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:700},deviceScaleFactor:1});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForTimeout(3500);
const poses=[[10.5,8.5,.5],[10.5,8.5,2.2],[9.9,7.4,1.0],[10.4,6.2,2.3],[10.6,9.9,0],[10.5,7.5,-.4],[10.5,9.3,3.9],[9.5,8.5,4.8]];let i=0;
for(const [x,y,a] of poses){await p.evaluate(([x,y,a])=>{shopWorld.p.x=x;shopWorld.p.y=y;shopWorld.p.a=a;shopWorld.draw()},[x,y,a]);await p.waitForTimeout(150);
await p.screenshot({path:'w_'+(i++)+'.png',clip:{x:0,y:100,width:393,height:300}});}
// key controls (Fire TV remote = arrow keys + Enter/Back)
const k=await p.evaluate(()=>{const s=shopWorld.p;const r={x:s.x,y:s.y,a:s.a};return r});
console.log('errors',errs.length?errs:'none',JSON.stringify(k));await b.close()})()
