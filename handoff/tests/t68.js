const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:700}});const pg=await ctx.newPage();
await pg.goto('http://localhost:8123/index.html');await pg.waitForTimeout(3500);
await pg.evaluate(()=>{window.__log=null;const o=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(...a){if(window.__log){const s=a[0];const dx=a.length===9?a[5]:a[1];window.__log.push([Math.round(dx),(s.width||s.naturalWidth)+'x'+(s.height||s.naturalHeight)])}return o.apply(this,a)}});
let found=0;
for(let X=19.2;X<23;X+=.5)for(let Y=3.9;Y<6;Y+=.7)for(let A=0;A<6.28;A+=.4){
 const r=await pg.evaluate(([x,y,a])=>{const p=shopWorld.p;p.x=x;p.y=y;p.a=a;window.__log=[];shopWorld.draw();const L=window.__log;window.__log=null;
  const by={};for(const [dx,t] of L){(by[dx]??=[]).push(t)}
  let bad=0,ex=null;for(const dx in by){const seq=by[dx];let seenOther=false;for(const t of seq){const sleeve=(t==='156x220'||t==='78x110');if(t==='256x256'||t==='128x256'){}else if(!sleeve)seenOther=true;else if(seenOther){bad++;ex=ex||[dx,seq.join(',')]}}}
  return [bad,ex]},[X,Y,A]);
 if(r[0]>0&&found<3){found++;console.log(X,Y,A.toFixed(2),r[0],JSON.stringify(r[1]))}}
console.log('done',found);await b.close()})();
