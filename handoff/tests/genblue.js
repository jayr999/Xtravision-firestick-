// Dumps the shop layout from the running game into blueprint files.
const {chromium}=require('playwright');const fs=require('fs');
const OUT=process.argv[2]||'blueprint';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:960,height:540}});
await ctx.route(/image\.tmdb\.org|metahub|api\.themoviedb|fonts\.g|open-meteo/,r=>r.abort());
await ctx.addInitScript(()=>{localStorage.setItem('xvFirstRun','1')});
const p=await ctx.newPage();await p.goto('http://localhost:8765/index.html?gl=0&spawn=0');await p.waitForSelector('#xvLoad',{state:'detached',timeout:150000});await p.waitForTimeout(1500);
const L=await p.evaluate(()=>{const w=window.shopWorld,lay=w.layout();
 // walkable mask at 0.25 tile resolution, using the game's own collision test
 const R=4,x0=-lay.OX,x1=lay.width,y0=0,y1=lay.depth,rows=[];
 for(let j=0;j<(y1-y0)*R;j++){let s='';for(let i=0;i<(x1-x0)*R;i++){const x=x0+(i+.5)/R,y=y0+(j+.5)/R;s+=w.free(x,y)?'.':'#'}rows.push(s)}
 lay.walk={res:R,x0,y0,cols:(x1-x0)*R,rows:(y1-y0)*R,data:rows};return lay});
fs.writeFileSync(OUT+'/shop-layout.json',JSON.stringify(L,null,1));
// tile legend: where every tile code appears
const at={};L.grid.forEach((r,j)=>[...r].forEach((ch,i)=>{if(ch===' ')return;(at[ch]=at[ch]||[]).push([i-L.OX,j])}));
// walking distance between zones (BFS over the walkable mask)
const wk=L.walk,R=wk.res,W=wk.cols,H=wk.rows,ok=(i,j)=>i>=0&&j>=0&&i<W&&j<H&&wk.data[j][i]==='.';
const cell=(x,y)=>[Math.floor((x-wk.x0)*R),Math.floor((y-wk.y0)*R)];
const zk=Object.keys(L.zones).filter(k=>L.zones[k].x||L.zones[k].y);
function bfs(sx,sy){const d=new Float32Array(W*H).fill(-1);let [i0,j0]=cell(sx,sy);if(!ok(i0,j0)){let best=null;for(let r=1;r<8&&!best;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++)if(ok(i0+di,j0+dj)){best=[i0+di,j0+dj];break}if(!best)return d;[i0,j0]=best}
 const q=[[i0,j0]];d[j0*W+i0]=0;for(let h=0;h<q.length;h++){const [i,j]=q[h],c=d[j*W+i];for(const [di,dj,w] of [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1]]){const a=i+di,bq=j+dj;if(ok(a,bq)&&d[bq*W+a]<0){d[bq*W+a]=c+1/R;q.push([a,bq])}}}return d}
const D={};for(const a of zk){const d=bfs(L.zones[a].x,L.zones[a].y);D[a]={};for(const c of zk){const [i,j]=cell(L.zones[c].x,L.zones[c].y);let v=d[j*W+i];if(v<0){let m=-1;for(let r=1;r<6&&m<0;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){const vv=d[(j+dj)*W+i+di];if(i+di>=0&&i+di<W&&j+dj>=0&&j+dj<H&&vv>=0&&(m<0||vv<m))m=vv}v=m}D[a][c]={straight:+Math.hypot(L.zones[a].x-L.zones[c].x,L.zones[a].y-L.zones[c].y).toFixed(2),walk:v<0?null:+v.toFixed(2)}}}
fs.writeFileSync(OUT+'/zone-distances.json',JSON.stringify({units:'tiles',zones:zk.map(k=>({code:k,name:L.zones[k].name})),d:D},null,1));
// top-down SVG
const S=24,PAD=40,Wt=L.width+L.OX,Ht=L.depth,col={'#':'#3a3f48','.':'#16202c','|':'#6fb7e6','^':'#10151c','@':'#d9ae49','$':'#c08a3e','§':'#8f5f2a','z':'#a9763a','k':'#b02a25','j':'#8a5a2c','b':'#b65f30','a':'#7a4a2a','?':'#ae4b53','m':'#be5440','g':'#4b72ad','s':'#e6c47c','*':'#4d5a6b','&':'#6a4f7a','!':'#9a8a5a','~':'#2f5f4f','=':'#444','+':'#555','U':'#a27244','u':'#a27244','v':'#a27244','w':'#a27244','q':'#5a7d9a','¤':'#e0503c'};
let svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wt*S+PAD*2} ${Ht*S+PAD*2+40}" font-family="Arial,sans-serif"><rect width="100%" height="100%" fill="#0b0f14"/>`;
const X=x=>PAD+(x+L.OX)*S,Y=y=>PAD+y*S;
L.grid.forEach((r,j)=>[...r].forEach((ch,i)=>{if(ch===' ')return;const c=col[ch]||(/[A-Za-z]/.test(ch)?'#6e5a3a':/[0-9]/.test(ch)?'#8a7a4a':'#444');svg+=`<rect x="${PAD+i*S}" y="${PAD+j*S}" width="${S-1}" height="${S-1}" fill="${c}"/>`;if(/[A-Za-z0-9]/.test(ch)&&!'zkjbamgsqUuvwx'.includes(ch))svg+=`<text x="${PAD+i*S+S/2}" y="${PAD+j*S+S/2+4}" font-size="11" fill="#fff" text-anchor="middle" opacity=".7">${ch}</text>`}));
for(const [k,z] of Object.entries(L.zones)){if(!z.x&&!z.y)continue;const x=X(z.x),y=Y(z.y);svg+=`<circle cx="${x}" cy="${y}" r="4" fill="#ffd36b"/><line x1="${x}" y1="${y}" x2="${x+Math.cos(z.a)*14}" y2="${y+Math.sin(z.a)*14}" stroke="#ffd36b" stroke-width="2"/>`}
for(const [n,bx] of Object.entries(L.boxes)){if(n==='popBoxes'){for(const q of bx)svg+=`<rect x="${X(q[0])}" y="${Y(q[1])}" width="${(q[2]-q[0])*S}" height="${(q[3]-q[1])*S}" fill="none" stroke="#fff" stroke-width="1" opacity=".5"/>`;continue}if(bx.length===4)svg+=`<rect x="${X(bx[0])}" y="${Y(bx[1])}" width="${(bx[2]-bx[0])*S}" height="${(bx[3]-bx[1])*S}" fill="none" stroke="#fff" stroke-width="1" opacity=".6"><title>${n}</title></rect>`}
svg+=`<text x="${PAD}" y="${PAD-22}" fill="#f0c75c" font-size="16" font-weight="700">Xtra-Vision shop floor plan · 1 square = 1 tile</text><text x="${PAD}" y="${PAD-6}" fill="#b9b19a" font-size="12">street and front window at the top · yellow dots = viewing spots, the line shows which way they face</text></svg>`;
fs.writeFileSync(OUT+'/shop-topdown.svg',svg);
console.log(JSON.stringify({tiles:Object.fromEntries(Object.entries(at).map(([k,v])=>[k,v.length])),zones:zk.length,walkRows:L.walk.rows}));
await b.close()})();
