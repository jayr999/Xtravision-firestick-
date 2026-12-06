const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:393,height:700},deviceScaleFactor:1})).newPage();
pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('http://localhost:8124/page.html');await pg.waitForTimeout(3000);
// walk from the door to the fridge with the real movement code
const r=await pg.evaluate(async()=>{const p=shopWorld.p;p.x=11.5;p.y=2.48;p.a=0;const path=[[23.8,2.6],[23.8,3.4]];const log=[];
 for(const [tx,ty] of path){for(let i=0;i<900;i++){const dx=tx-p.x,dy=ty-p.y;if(Math.hypot(dx,dy)<.15)break;const want=Math.atan2(dy,dx);let da=want-p.a;da=Math.atan2(Math.sin(da),Math.cos(da));shopWorld.update(1/30,Math.abs(da)<.4?1:0,Math.max(-1,Math.min(1,da*3)),0)}log.push([+p.x.toFixed(2),+p.y.toFixed(2)])}
 p.a=-Math.PI/2;p.x=23.8;p.y=3.4;shopWorld.draw();return {log,hit:JSON.stringify(p.hit),zone:p.zone}});
console.log(JSON.stringify(r));await pg.screenshot({path:'sv/f1.png'});await b.close()})();
