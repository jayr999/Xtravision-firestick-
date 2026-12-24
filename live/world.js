(() => {
'use strict';
const $=id=>document.getElementById(id), cv=$('view'),rctx=cv.getContext('2d',{alpha:false});
let ctx=rctx;
const PI=Math.PI, clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
/* Shelf layout: the bays are slots, six to an aisle, saved by the app (Settings > Shop layout, or the shop map). The first five aisles
   are the shop as it always was; every aisle added past them makes the shop four tiles longer at the back (up to LEVELS.length aisles). */
const LAYOUT_DEF='cITBLFeDNEVWdHSPAXfZYRMQiJKCOG',LEVELS=[6,9,12,16,20,24,28,32];
const layout=(()=>{let s='';try{const j=JSON.parse(localStorage.getItem('xvLayout')||'null');if(j&&typeof j.slots==='string')s=j.slots}catch(e){}
 s=String(s||LAYOUT_DEF).slice(0,LEVELS.length*6);const seen=new Set(),B=window.xvShelving.bays;
 s=[...s].map(ch=>ch!=='.'&&ch!=='%'&&ch!=='&'&&B[ch]&&!seen.has(ch)?(seen.add(ch),ch):'.').join('');let n=s.length;while(n>0&&s[n-1]==='.')n--;
 const lv=Math.max(5,Math.ceil(n/6));return s.padEnd(lv*6,'.').slice(0,lv*6)})();
const nLevels=layout.length/6,EXT=(nLevels-5)*4,BACK=EXT;   /* BACK: how far the back wall moved */
const width=27, depth=24+EXT, cols=6, rows=4, sd={}, faces=new Map(), first=['I','N','A','H','C','V','L','T'];
const OX=4, KS=width+2*OX, tkey=(y,x)=>y*KS+x+OX;   // the shop was widened by one bay on the low-x side: columns -4..-1 live at negative keys so no existing coordinate moves
const grid=Array.from({length:depth},(_,y)=>{const r=Array.from({length:width},(_,x)=>y<=1||y===depth-1||x===width-1?'#':'.');for(let x=-OX;x<0;x++)r[x]=y<=1||y===depth-1||x===-OX?'#':'.';return r});
const names=window.xvShelving.bays, bays=[-2,2,6,14,18,22];
const row=(y,start,end,ch)=>{for(let x=start;x<=end;x++)grid[y][x]=ch};
const shelfTiles=new Map();
const AISLE_LIST=LEVELS.slice(0,nLevels).map((lv,i)=>[lv,layout.slice(i*6,i*6+6)]);
for(const [level,aisles] of AISLE_LIST){
 [...aisles].forEach((ch,j)=>{if(ch==='.')return;const x=bays[j];row(level,x,x+2,ch);
  shelfTiles.set(ch,[1,0,2].map(i=>tkey(level,x+i)));
  sd[ch]=[names[ch][0],['L','T'].includes(ch)?'Personal shelf':`Aisle ${String(level).padStart(2,'0')} / Bay ${j+1}`,names[ch][1],x+1.48,level+(level===14?1.62:2.38),-PI/2];
  // Keep the start clear of the short endcaps immediately behind these bays.
  if(level===12&&(j===1||j===5))sd[ch][4]=13.40;
 });
}
for(const k of ['%','&'])sd[k]=[names[k][0],'Wall display',names[k][1],0,0,0];   // retired bays: only the wall decor still uses their artwork, they are not places you can go
// real Trakt / Letterboxd marks (user-supplied images); textures that use them are redrawn once the images load
let woodC=null;const brandImgs={};let brandUsed=false;const brandTexes=[];
for(const [k,src] of [['T','art/trakt-logo.png?v=1'],['L','art/letterboxd-logo.png?v=2'],['S','art/spotify-logo.png?v=1'],['W','art/wood.jpg?v=1']]){
 const im=new Image();im.onload=()=>{im._ok=true;for(const c of brandTexes){const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);c._f(x,c.width,c.height)}try{window.__pb&&window.__pb()}catch(e){}};im.src=src;brandImgs[k]=im
}
function brandW(which,bh){return which==='T'?bh:bh*1.9}
function brandBadge(c,x,y,bh,which){
 brandUsed=true;const im=brandImgs[which],bw=brandW(which,bh);if(!im||!im._ok)return;
 c.save();c.translate(x,y);
 if(which==='T'){c.drawImage(im,-bw/2,-bh/2,bw,bh)}
 else{const h=bh*.78,r=h*.22;c.beginPath();c.moveTo(-bw/2+r,-h/2);c.arcTo(bw/2,-h/2,bw/2,h/2,r);c.arcTo(bw/2,h/2,-bw/2,h/2,r);c.arcTo(-bw/2,h/2,-bw/2,-h/2,r);c.arcTo(-bw/2,-h/2,bw/2,-h/2,r);c.closePath();c.save();c.clip();c.drawImage(im,-bw/2,-h/2,bw,h);c.restore();c.lineWidth=Math.max(1.5,bh*.06);c.strokeStyle='#ffe9bb';c.stroke()}
 c.restore()
}
// a name with no logo: shrunk to fit, centred exactly on cx (renamed bays with no single source)
function plainLine(c,str,cx,y,maxW,size,weight,fill,bh){
 let sz=size;c.font=`${weight} ${sz}px ${SIGN_FONT}`;while(sz>10&&c.measureText(str).width>maxW){sz-=2;c.font=`${weight} ${sz}px ${SIGN_FONT}`}
 let mt=c.measureText(str);while(sz>10&&(mt.actualBoundingBoxAscent||0)+(mt.actualBoundingBoxDescent||0)>bh*.86){sz-=2;c.font=`${weight} ${sz}px ${SIGN_FONT}`;mt=c.measureText(str)}
 popText(c,str,cx,y+((mt.actualBoundingBoxAscent||0)-(mt.actualBoundingBoxDescent||0))/2,1e4,sz,weight,fill)}
// name with its logo to the left, the pair centred on cx
function brandLine(c,str,cx,y,maxW,size,weight,fill,which,bh){
 if(!which||which==='W'||!brandImgs[which]){plainLine(c,str,cx,y,maxW,size,weight,fill,bh);return}   /* no logo for this one: don't leave room for one (that pushed the text off centre) */
 const bw=brandW(which,bh),gap=bh*.28;let sz=size;c.font=`${weight} ${sz}px ${SIGN_FONT}`;
 while(sz>10&&c.measureText(str).width>maxW-bw-gap){sz-=2;c.font=`${weight} ${sz}px ${SIGN_FONT}`}
 let mt=c.measureText(str);while(sz>10&&(mt.actualBoundingBoxAscent||0)+(mt.actualBoundingBoxDescent||0)>bh*.86){sz-=2;c.font=`${weight} ${sz}px ${SIGN_FONT}`;mt=c.measureText(str)}
 const tw=mt.width,start=cx-(bw+gap+tw)/2,ty=y+((mt.actualBoundingBoxAscent||0)-(mt.actualBoundingBoxDescent||0))/2;
 brandBadge(c,start+bw/2,y,bh,which);popText(c,str,start+bw+gap+tw/2,ty,1e4,sz,weight,fill)
}
// Hanging aisle banners over the central walkway, naming the bays either side.
const SIGN_FONT='"Barlow Condensed","Oswald","Arial Narrow","Helvetica Neue",Arial,sans-serif';
const signCodes=['1','2','3','4','5','7','8','0'], signTexes={};   /* '6' is the TV sign, '9' the popcorn buckets */
const signA={}, signB={}, signY={}, bayBrand={};   /* bayBrand: logo for a renamed (personal) bay, 'T', 'L' or none */
const AISLES=Object.fromEntries(AISLE_LIST);
/* a stack of boards at the end of each bay: one board per category in that direction, nearest first, each with its own icon and arrow.
   Painted from the bays' current names, and painted again when a bay is renamed (a new Letterboxd / Trakt aisle gets its own board). */
function aisleSigns(only){
 for(const [i,level] of LEVELS.slice(0,nLevels).entries()){
  for(const [gx,js,dir] of [[9,[2,1,0],-1],[13,[3,4,5],1]]){
   const codes=js.map(j=>AISLES[level][j]).filter(ch=>ch!=='.'),k=signCodes[i]+gx;if(!codes.length){if(grid[level][gx]===signCodes[i])grid[level][gx]='.';continue}if(only&&!codes.some(ch=>only.includes(ch)))continue;   /* an aisle side with no bays has no board */
   const nm=ch=>{lastSign[ch]=(sd[ch]?.[0]||names[ch][0])+'|'+(bayBrand[ch]??'');return String(sd[ch]?.[0]||names[ch][0]).toUpperCase()};
   signA[k]=codes.map(ch=>bayTex(nm(ch),dir,ch));signB[k]=codes.map(ch=>bayTex(nm(ch),-dir,ch));
   grid[level][gx]=signCodes[i];
  }
 }
}
const lastSign={};let signDirty=new Set(),signT=0;
function queueSigns(codes){for(const c of codes)signDirty.add(c);clearTimeout(signT);signT=setTimeout(()=>{const ch=[...signDirty].filter(c=>lastSign[c]!==(sd[c]?.[0]||names[c]?.[0])+'|'+(bayBrand[c]??''));signDirty.clear();if(ch.length){aisleSigns(ch);paintShopMaps();invalidate()}},0)}   /* bays are reset and renamed together on every restock: repaint only boards whose name really changed */
aisleSigns();
sd.q=['Reviews screen','Trakt & Letterboxd lists and reviews','#5a7d9a',11.5,21.4+BACK,PI/2];
sd.U=['Trailer TV','On-demand previews','#a27244',24.48,21.50+BACK,PI/2];
sd.u=['Aisle Trailer TV','On-demand previews','#a27244',-1.95,10.50,PI];
sd.v=['Front Trailer TV','On-demand previews','#a27244',24.50,9.50,0];
sd.w=['Back Wall Trailer TV','On-demand previews','#a27244',-1.92,18.50,PI];
sd['@']=['Front Entrance','Dundalk high street','#526a78',11.5,3.45,PI/2];
sd['$']=['Concessions & terminal','Popcorn, snacks & settings','#925633',20.97,5.48,-1.36];
sd.b=['Bargain Bin','So bad it’s good','#b65f30',7.5,4.3,-PI/2];
sd.k=['Coke fridge','Chilled drinks','#b02a25',24.5,4.3,-PI/2];
sd.j=['Snack shelf','Crisps, chocolate & sweets','#8a5a2c',24.1,4.0,0];
sd['?']=['Claw machine','Free play arcade','#ae4b53',5.48,4.69,-PI/2];
sd.m=['Movie Deal','Friday night rental offer','#be5440',15.5,3.37,-PI/2];
sd.g=['Games Deal','Xtra-Game weekend offer','#4b72ad',18.5,3.38,-PI/2];
const tvTiles=new Set(['U','u','v','w']),ordered=Object.fromEntries([...first,...Object.keys(names).filter(k=>!first.includes(k)),'@','b','$','?','m','g','k','j','U','u','v','w','q'].filter(k=>sd[k]&&k!=='%'&&k!=='&').map(k=>[k,sd[k]]));
row(0,1-OX,width-2,'^');   // the street shows behind the new bay too
for(const [a,b] of [[1-OX,5],[7,10],[12,18],[20,25]])row(1,a,b,'|');   // front window runs the whole way along, including the widened bay
grid[1][11]='@';grid[1][6]='!';grid[1][19]='#';grid[1][15]='m';grid[1][18]='g';grid[2][5]='?';
row(3,20,22,'$');row(2,15,18,'z');row(2,24,24,'k');grid[2][25]='#';for(const y of [3,4])grid[y][25]='j';   // drinks along the back wall, snacks down the side wall: an L in the corner
grid[2][7]='b';grid[2][23]='a';grid[2][13]='\u00a4';   // neon OPEN LATE sign hanging in the window
row(2,20,22,'§');grid[12][11]='~';grid[12][10]='6';grid[12][12]='6';
const cutoutDefs={'3,2':{face:'+y',i:0},'9,2':{face:'+y',i:1},'1,8':{face:'+x',i:2},'1,16':{face:'+x',i:3},'25,8':{face:'-x',i:4},'25,16':{face:'-x',i:5},'5,22':{face:'-y',i:6},'22,22':{face:'-y',i:7},'19,2':{face:'+y',i:8,lean:true}};
for(const k of ['19,2']){const [cx,cy]=k.split(',').map(Number);grid[cy][cx]='s'}   // the stand-up cut-outs in the aisles are gone; only the popcorn mascot by the window stays
grid[depth-1][24]='U';for(const x of [9,10,11,12,13])grid[depth-1][x]='q';
for(const x of [2,3,7,8,14,15,18,19,21])grid[depth-1][x]='*';
for(const y of [4,7,10,14,18,21]){grid[y][-OX]=y%2?'#':'*';grid[y][width-1]=y%2?'*':'#'}
grid[5][-OX]='!';grid[11][width-1]='*';grid[4][width-1]='#';
/* the four speakers stand in the corners of the shop: front left, front right (just past the snack shelf) and both back corners */
grid[3][-OX]='&';grid[5][width-1]='&';grid[depth-2][-OX]='&';grid[depth-2][width-1]='&';
grid[10][-OX]='u';grid[9][width-1]='v';grid[18][-OX]='w';
/* a longer shop: the side walls carry on with the same rhythm of posters, and a speaker halfway along each side */
for(let y=25;y<depth-1;y+=3){if(y===depth-2)continue;grid[y][-OX]=y%2?'#':'*';grid[y][width-1]=y%2?'*':'#'}
if(EXT>=8){const ym=22+Math.round(EXT/2);grid[ym][-OX]='&';grid[ym][width-1]='&'}
/* the standing map board is gone: you carry a live map in your left hand instead (app.js, held map) */
const speakers=[[-3.55,3.5],[26.55,5.5],[-3.55,22.5+BACK],[26.55,22.5+BACK],...(EXT>=8?[[-3.55,22.5+Math.round(EXT/2)],[26.55,22.5+Math.round(EXT/2)]]:[])];
let seed=94517;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
/* textures whose signs use the display faces (Luckiest Guy, Orbitron...): painted again once the font stylesheet has arrived */
const fontTexes=[];
function themedTex(w,h,f){const t=texture(w,h,f);t._f=f;t._mipOK=true;fontTexes.push(t);return t}
function signTexRedo(){try{for(const t of fontTexes){t._mip=null;const x=t.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,t.width,t.height);t._f(x,t.width,t.height)}repaintFood();window.__pb&&window.__pb();invalidate()}catch(e){}}
function texture(w,h,f){let c=document.createElement('canvas');c.width=w;c.height=h;brandUsed=false;const x0=c.getContext('2d',{willReadFrequently:true}),di=x0.drawImage;x0.drawImage=function(im,...a){if(woodC&&im===woodC)brandUsed=true;return di.call(this,im,...a)};f(x0,w,h);delete x0.drawImage;if(brandUsed){c._f=f;brandTexes.push(c)}return c}
function noise(c,w,h,n,a){
 if(window.FireTV||/[?&](tv|remote)=1/.test(location.search)){n=n*.4}   // TV: far less speckle, so cover titles and signs read cleanly at low resolution
 // grain: blend the specks straight into the pixel data in one go (was ~300k separate fillRect calls at start-up)
 let t=null;try{t=c.getTransform()}catch(e){}
 // any plain scale/offset (the Fire TV paints many textures at half size) works in device pixels too:
 // the old fallback below was thousands of separate fillRect calls, the biggest cost of building a shelf sign on the stick
 if(t&&t.b===0&&t.c===0&&t.a>0&&t.d>0&&c.globalAlpha===1&&c.globalCompositeOperation==='source-over'){
  try{
   const ox=Math.round(t.e),oy=Math.round(t.f),dw=w*t.a,dh=h*t.d,W=Math.max(1,Math.min(c.canvas.width-ox,Math.ceil(dw))),Hh=Math.max(1,Math.min(c.canvas.height-oy,Math.ceil(dh))),id=c.getImageData(ox,oy,W,Hh),d=id.data;
   for(let i=0;i<n;i++){
    const dark=rng()<.6,al=rng()*a,x=rng()*dw|0,y=rng()*dh|0,ww=rng()<.85?1:2;
    if(y>=Hh)continue;const r=dark?0:250,g=dark?0:234,b=dark?0:192;
    for(let k=0;k<ww;k++){const xx=x+k;if(xx>=W)break;const o=(y*W+xx)*4,da=d[o+3]/255,oa=al+da*(1-al);
     if(oa>0){const f=da*(1-al);d[o]=(r*al+d[o]*f)/oa;d[o+1]=(g*al+d[o+1]*f)/oa;d[o+2]=(b*al+d[o+2]*f)/oa;d[o+3]=oa*255}}
   }
   c.putImageData(id,ox,oy);return
  }catch(e){}
 }
 for(let i=0;i<n;i++){c.fillStyle=rng()<.6?`rgba(0,0,0,${rng()*a})`:`rgba(250,234,192,${rng()*a})`;c.fillRect(rng()*w|0,rng()*h|0,rng()<.85?1:2,1)}}
function grad(c,w,h,colors){const g=c.createLinearGradient(0,0,0,h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));c.fillStyle=g;c.fillRect(0,0,w,h)}
const floor=texture(128,128,(c,w,h)=>{
 c.fillStyle='#273d59';c.fillRect(0,0,w,h);
 for(let y=-32;y<h+32;y+=32)for(let x=-32;x<w+32;x+=32){
  const xx=x+((y/32)&1)*16;c.strokeStyle='#436581';c.lineWidth=2;c.beginPath();c.moveTo(xx-9,y+1);c.lineTo(xx+1,y+11);c.lineTo(xx+10,y+2);c.stroke();
  c.strokeStyle='#a0835f';c.lineWidth=1;c.beginPath();c.moveTo(xx-4,y+22);c.lineTo(xx,y+18);c.lineTo(xx+4,y+22);c.stroke();
 }
 for(let i=0;i<11600;i++){
  const light=22+rng()*25;c.globalAlpha=.14+rng()*.34;c.fillStyle=`hsl(${201+rng()*37},${16+rng()*39}%,${light}%)`;
  c.fillRect(rng()*w|0,rng()*h|0,1+rng()*.6,1+rng()*2.8);
 }
 c.globalAlpha=1;
});
const ceiling=(lit)=>texture(128,128,(c,w,h)=>{
 c.fillStyle='#c9c6b7';c.fillRect(0,0,w,h);noise(c,w,h,4500,.18);c.fillStyle='#989b92';c.fillRect(0,0,w,2);c.fillRect(0,0,2,h);c.fillStyle='#eeebd8';c.fillRect(2,2,w,1);c.fillRect(2,2,1,h);
 if(lit){
  const glow=c.createRadialGradient(64,64,19,64,64,62);glow.addColorStop(0,'#fffbd277');glow.addColorStop(1,'#fffbd200');c.fillStyle=glow;c.fillRect(1,1,w-2,h-2);
  c.fillStyle='#767c76';c.fillRect(11,23,106,82);c.fillStyle='#c0c4b5';c.fillRect(13,25,101,78);
  c.fillStyle='#fffbd8';c.fillRect(17,29,94,70);c.fillStyle='#fdfdfa';c.fillRect(20,33,88,62);
  c.fillStyle='#e2e9dd';for(let y=38;y<94;y+=11)c.fillRect(20,y,88,1);
  c.fillStyle='#fff';c.fillRect(22,41,84,8);c.fillRect(22,75,84,8);
 }
});
const wallMk=bn=>texture(256,256,(c,w,h)=>{
 grad(c,w,h,['#d8c9a9','#b9a98c','#762c2b','#6a2b2a','#5b2b26']);c.fillStyle='#a23d2e';c.fillRect(0,105,w,151);c.fillStyle='#d7a745';c.fillRect(0,87,w,18);c.fillStyle='#efc358';c.fillRect(0,87,w,2);c.fillStyle='#463433';c.fillRect(0,102,w,3);
 // hanging aisle banners
 for(const [bx,bw,label,col] of bn?[bn===1?[99,58,'2 FOR €6','#8f2f28']:[91,74,'OPEN LATE','#8f2f28']]:[]){   // sparse: only some wall tiles carry a hanging deal sign
  c.strokeStyle='#3a3330';c.lineWidth=1;c.beginPath();c.moveTo(bx+bw*.18,0);c.lineTo(bx+bw*.18,10);c.moveTo(bx+bw*.82,0);c.lineTo(bx+bw*.82,10);c.stroke();
  c.fillStyle=col;c.fillRect(bx,10,bw,24);c.fillStyle='#e2b45c';c.fillRect(bx,10,bw,2);c.fillRect(bx,32,bw,2);
  c.fillStyle='#ffe9bb';c.font='800 11px "Barlow Condensed",sans-serif';c.textAlign='center';c.fillText(label,bx+bw/2,26,bw-6)
 }
 for(let y=115;y<242;y+=21){c.fillStyle='#5e2e2d';c.fillRect(0,y,w,1);for(let x=(y%2)*30;x<w;x+=60)c.fillRect(x,y,1,21)}
 c.fillStyle='#292827';c.fillRect(0,247,w,9);noise(c,w,h,15500,.26)
});
const wall=wallMk(0),wallDeal=[wallMk(1),wallMk(2)];
const wallAt=(a,b)=>{const k=(a*7+b*3)%5;return k===0?wallDeal[0]:k===3?wallDeal[1]:wall};
// Television chassis. The screen area stays empty here; the trailer feed is
// composited over it a few times a second so the sets actually play something.
const wallTV=texture(256,256,(c,w,h)=>{
 c.drawImage(wall,0,0);
 c.fillStyle='#11161d';c.fillRect(9,22,238,141);c.fillStyle='#505259';c.fillRect(10,23,236,3);
 c.fillStyle='#080c12';c.fillRect(17,31,222,118);c.fillStyle='#0a1118';c.fillRect(21,34,214,111);
 c.fillStyle='#bf9252';c.fillRect(220,154,10,3);c.fillStyle='#1a1b20';c.fillRect(186,156,32,4);
 c.fillStyle='#d6ded9';letters(c,'TRAILER TV',128,168,13,150);
});
const tvFeed=document.createElement('canvas');tvFeed.width=320;tvFeed.height=180;
const tvTex={},tvBase={};
let tvOn=true,tvTitles=[],tvIdx=0,tvPhase=0,tvClock=0,tvTimer=0,tvDirty=true;
for(const code of tvTiles){tvBase[code]=wallTV;tvTex[code]=texture(256,256,(c)=>{c.drawImage(wallTV,0,0)})}
const tvBg=new Map();
function bgImg(m){const u=m&&(m.bg||m.db?.backdrop);if(!u||!/^(https?:|art\/|data:)/.test(u))return null;let e=tvBg.get(u);if(!e){e=new Image();e.onload=()=>{tvDirty=true};e.onerror=()=>{};e.src=u;tvBg.set(u,e)}return e.complete&&e.naturalWidth?e:null}
function tvFeedDraw(){
 const c=tvFeed.getContext('2d'),w=tvFeed.width,h=tvFeed.height,m=tvTitles[tvIdx%Math.max(1,tvTitles.length)];
 c.fillStyle='#05080c';c.fillRect(0,0,w,h);
 if(!m){c.fillStyle='#8d9aa6';letters(c,'NO SIGNAL',w/2,h/2,26,200);return}
 const im=bgImg(m),t=Math.min(1,tvPhase/7.5);
 if(im){const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,zoom=1.05+t*.11,scale=Math.max(w/iw,h/ih)*zoom,dw=iw*scale,dh=ih*scale;
  c.drawImage(im,(w-dw)/2+(t-.5)*w*.05,(h-dh)/2-(t-.5)*h*.04,dw,dh)}
 else{const g0=c.createLinearGradient(0,0,w,h);g0.addColorStop(0,'#22344a');g0.addColorStop(1,'#0a0f16');c.fillStyle=g0;c.fillRect(0,0,w,h)}   // landscape stills only: never the portrait box art
 const g=c.createLinearGradient(0,h*.42,0,h);g.addColorStop(0,'#05080c00');g.addColorStop(.55,'#05080ccc');g.addColorStop(1,'#05080cf2');
 c.fillStyle=g;c.fillRect(0,h*.42,w,h*.58);
 c.fillStyle='#f0c65e';c.font='800 11px "Barlow Condensed",sans-serif';c.textAlign='left';c.fillText('TRAILER',8,16,70);
 c.fillStyle='#f7ecc9';c.font='800 25px "Barlow Condensed",sans-serif';c.fillText(String(m.title||'').toUpperCase(),8,h-26,w-16);
 c.fillStyle='#cfd6c9';c.font='700 12px "Barlow Condensed",sans-serif';
 const bits=[m.year,m.runtime,m.db?.rating!=null?`TMDB ${Number(m.db.rating).toFixed(1)}`:(m.rating?`IMDb ${m.rating}`:'')].filter(Boolean);
 c.fillText(bits.join('  ·  '),8,h-12,w-16);
 c.fillStyle='#ffffff22';c.fillRect(0,h-4,w,3);c.fillStyle='#e8b454';c.fillRect(0,h-4,w*t,3);
 c.fillStyle='#ffffff0d';for(let y=0;y<h;y+=3)c.fillRect(0,y,w,1);
}
const ctvBase=texture(256,256,(c,w,h)=>{
 c.fillStyle='#b9bcc0';c.fillRect(0,0,w,h);let g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#ffffff55');g.addColorStop(.5,'#ffffff00');g.addColorStop(1,'#00000035');c.fillStyle=g;c.fillRect(0,0,w,h);
 c.fillStyle='#8e9196';c.fillRect(8,6,w-16,150);c.fillStyle='#0a0d12';c.fillRect(20,16,216,134);
 c.fillStyle='#9fa3a8';c.fillRect(8,158,w-16,14);c.fillStyle='#14171c';c.fillRect(108,161,40,8);c.fillStyle='#4c4';c.fillRect(200,163,4,3);
 c.fillStyle='#a7abb0';c.fillRect(8,176,w-16,74);for(let x=16;x<w-16;x+=4){c.fillStyle='#00000030';c.fillRect(x,182,1,62)}
 c.fillStyle='#d8dade';letters(c,'Z',128,222,16,24);noise(c,w,h,500,.10)
});
const ctvTex=texture(256,256,c=>c.drawImage(ctvBase,0,0));
// Sides: pale silver moulding with a perforated vent block (dot grid) and a slotted lower vent.
const ctvSide=texture(256,256,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#d3d7d4');g.addColorStop(.6,'#b9beba');g.addColorStop(1,'#9fa5a2');c.fillStyle=g;c.fillRect(0,0,w,h);
 c.fillStyle='#ffffff55';c.fillRect(0,0,w,8);c.fillStyle='#00000022';c.fillRect(0,8,w,3);
 const dots=(x0,y0,x1,y1)=>{for(let y=y0;y<y1;y+=4)for(let x=x0;x<x1;x+=4){c.fillStyle='#4d5350';c.fillRect(x,y,2,2)}};
 dots(110,52,200,122);dots(110,132,150,160);dots(160,132,200,170);
 c.fillStyle='#aeb4b0';c.fillRect(150,124,10,40);
 for(let i=0;i<10;i++){c.fillStyle='#5c635f';c.fillRect(60+i*9,196,6,3)}
 c.fillStyle='#00000030';c.fillRect(0,214,w,42);c.fillStyle='#ffffff30';c.fillRect(0,213,w,1);
 g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ffffff22');g.addColorStop(.5,'#ffffff00');g.addColorStop(1,'#00000030');c.fillStyle=g;c.fillRect(0,0,w,h);noise(c,w,h,500,.08)
});
// Back: dark matte charcoal moulding with rating stickers and a small port panel.
const ctvBack=texture(256,256,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#3d3f43');g.addColorStop(.5,'#2c2e31');g.addColorStop(1,'#232427');c.fillStyle=g;c.fillRect(0,0,w,h);
 g=c.createRadialGradient(w*.5,h*.35,10,w*.5,h*.35,w*.7);g.addColorStop(0,'#ffffff12');g.addColorStop(1,'#00000030');c.fillStyle=g;c.fillRect(0,0,w,h);
 c.fillStyle='#ffffff14';c.fillRect(0,0,w,6);c.fillStyle='#00000040';c.fillRect(0,6,w,4);
 c.fillStyle='#e7e5de';c.fillRect(46,92,70,46);c.fillStyle='#777';for(let i=0;i<7;i++)c.fillRect(50,98+i*5,62,1);c.fillStyle='#222';c.fillRect(50,94,26,3);
 c.fillStyle='#ecebe6';c.fillRect(124,120,40,30);for(let i=0;i<9;i++){c.fillStyle='#333';c.fillRect(128+i*4,142,2,6)}
 c.fillStyle='#d9d7cf';c.fillRect(30,150,24,12);
 c.fillStyle='#17181b';c.fillRect(172,142,56,26);c.fillStyle='#888';for(let i=0;i<4;i++){c.beginPath();c.arc(180+i*7,152,2,0,7);c.fill()}c.fillStyle='#aaa';c.beginPath();c.arc(214,154,5,0,7);c.fill();
 c.fillStyle='#222427';c.beginPath();c.ellipse(222,26,14,5,0,0,7);c.fill();c.beginPath();c.ellipse(222,190,14,5,0,0,7);c.fill();
 c.fillStyle='#00000040';c.fillRect(0,222,w,34);c.fillStyle='#ffffff14';c.fillRect(0,221,w,1);noise(c,w,h,600,.07)
});
function tvComposite(){
 tvFeedDraw();
 for(const code of tvTiles){
  const c=tvTex[code].getContext('2d');c.drawImage(tvBase[code],0,0);
  if(tvOn){c.save();c.beginPath();c.rect(21,34,214,111);c.clip();c.drawImage(tvFeed,21,34,214,111);c.fillStyle='#dae8ef0e';for(let y=35;y<145;y+=3)c.fillRect(21,y,214,1);c.restore()}
  else{c.fillStyle='#0a1118';c.fillRect(21,34,214,111);c.fillStyle='#5c6570';letters(c,'SWITCHED OFF',128,96,15,180)}
 }
 tvDirty=false;invalidate()
}
function tvStep(){
 if(document.hidden||!tvOn||!tvTitles.length)return;
 tvPhase+=.25;tvClock++;
 if(tvPhase>7.5){tvPhase=0;tvIdx=(tvIdx+1)%tvTitles.length}
 tvComposite()
}
function setTrailers(list,on){
 tvTitles=Array.isArray(list)?list.filter(Boolean):[];
 if(typeof on==='boolean')tvOn=on;
 tvPhase=0;tvIdx=0;tvComposite();
 clearInterval(tvTimer);if(tvOn&&tvTitles.length)tvTimer=setInterval(tvStep,250)
}
const speaker=texture(256,256,(c,w,h)=>{c.drawImage(wall,0,0);c.fillStyle='#23262b';c.fillRect(78,24,100,50);noise(c,w,h,2600,.2);for(let y=27;y<71;y+=3)for(let x=81;x<176;x+=3){c.fillStyle='#080a0e';c.fillRect(x,y,1,1)}c.fillStyle='#f3a354';c.fillRect(162,65,5,3)});
// The real early-2000s Xtra-Vision lockup: yellow script on a red plate.
const logoImg=new Image();logoImg.onload=()=>{bakeBrand();invalidate()};
function drawLogo(c,x,y,w){
 const ratio=48/233,h=w*ratio;
 if(logoImg.complete&&logoImg.naturalWidth){c.drawImage(logoImg,x,y,w,h);return h}
 c.fillStyle='#ee1b2e';c.fillRect(x,y,w,h);c.fillStyle='#faf633';c.font=`italic 800 ${Math.round(h*.62)}px "Barlow Condensed",sans-serif`;c.textAlign='center';c.fillText('XTRA–VISION',x+w/2,y+h*.72,w-8);return h
}
const brand=texture(256,256,(c,w,h)=>{c.drawImage(wall,0,0)});
function bakeBrand(){
 const c=brand.getContext('2d');c.drawImage(wall,0,0);
 c.fillStyle='#f5c95d';c.fillRect(6,92,244,52);c.fillStyle='#8c3028';c.fillRect(8,95,240,46);
 drawLogo(c,14,99,228);noise(c,brand.width,brand.height,3900,.22)
}
logoImg.src='art/xtra-vision-logo.png';bakeBrand();
const snackPalette=['#a74938','#686199','#29728c','#a97f41','#397963','#bb6752'];
/* ---- advertising: printed posters built from real film artwork ---- */
const adImgs={};
const adIds=['tt0088763', 'tt0076759', 'tt0073195', 'tt0083866', 'tt0083658', 'tt0088247', 'tt0078748', 'tt0068646', 'tt0081505', 'tt0082971', 'tt0087332', 'tt0078788', 'tt0077651', 'tt0075314', 'tt0080455', 'tt0086250'];
const adPaths={tt0088763:'art/tt0088763.jpg',tt0076759:'art/tt0076759.jpg',tt0073195:'art/tt0073195.jpg',tt0083866:'art/tt0083866.jpg',tt0083658:'art/tt0083658.jpg',tt0088247:'art/tt0088247.jpg',tt0078748:'art/tt0078748.jpg',tt0068646:'art/tt0068646.jpg',tt0081505:'art/tt0081505.jpg',tt0082971:'art/tt0082971.jpg',tt0087332:'art/tt0087332.jpg',tt0078788:'art/tt0078788.jpg',tt0077651:'art/tt0077651.jpg',tt0075314:'art/tt0075314.jpg',tt0080455:'art/tt0080455.jpg',tt0086250:'art/tt0086250.jpg'};
const adRedo=[];
function redo(cv,fn){const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);fn(c,cv.width,cv.height)}
for(const id of adIds){const im=new Image();im.onload=()=>{adImgs[id]=im;for(const [cv,fn] of adRedo)redo(cv,fn);invalidate()};im.src=adPaths[id]}
/* ---- printed gloss: crumpled, creased poster stock with a plastic-coated sheen (used by every poster in the shop) ---- */
const hashStr=v=>[...String(v)].reduce((a,ch)=>(a*31+ch.charCodeAt(0))|0,7);
function gloss(c,x,y,w,h,seed){
 let s=((seed|0)*2654435761>>>0)||12345;const r=()=>((s=(s*1664525+1013904223)>>>0)/4294967296),mn=Math.min(w,h);
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 // crumple: soft paired highlights and shadows (no hard edges), like a poster that has been rolled and unrolled
 const nf=Math.round(w*h/4000)+3;
 for(let i=0;i<nf;i++){const fx=x+r()*w,fy=y+r()*h,fr=mn*(.14+r()*.22),a=r()*6.283,dx=Math.cos(a)*fr*.45,dy=Math.sin(a)*fr*.45;
  let g=c.createRadialGradient(fx-dx,fy-dy,0,fx-dx,fy-dy,fr);g.addColorStop(0,'rgba(255,255,255,.04)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(fx-dx-fr,fy-dy-fr,fr*2,fr*2);
  g=c.createRadialGradient(fx+dx,fy+dy,0,fx+dx,fy+dy,fr);g.addColorStop(0,'rgba(0,0,0,.045)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(fx+dx-fr,fy+dy-fr,fr*2,fr*2)}
 // creases: a few fine ridges, mostly running the same way, tapering out
 const main=(r()-.5)*1.1+(r()<.5?0:1.5708),nc=0;   // creases removed: the fine ridge lines read as scratches
 for(let i=0;i<nc;i++){const x0=x+r()*w,y0=y+r()*h,ang=(r()<.78?main:main+1.5708)+(r()-.5)*.5,len=Math.max(w,h)*(.22+r()*.45),bw=Math.max(1.2,mn*(.012+r()*.016));
  c.save();c.translate(x0,y0);c.rotate(ang);
  const g=c.createLinearGradient(0,-bw,0,bw);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.42,'rgba(255,255,255,.16)');g.addColorStop(.58,'rgba(0,0,0,.15)');g.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=g;c.beginPath();c.moveTo(-len/2,0);c.quadraticCurveTo(-len*.2,-bw,0,-bw*.8);c.quadraticCurveTo(len*.2,-bw,len/2,0);c.quadraticCurveTo(len*.2,bw,0,bw*.8);c.quadraticCurveTo(-len*.2,bw,-len/2,0);c.fill();
  c.lineWidth=Math.max(.5,mn*.004);c.strokeStyle='rgba(255,255,255,.2)';c.beginPath();c.moveTo(-len*.4,-.3);c.quadraticCurveTo(0,-bw*.25+(r()-.5)*1.6,len*.4,-.3);c.stroke();
  c.strokeStyle='rgba(0,0,0,.16)';c.beginPath();c.moveTo(-len*.4,.6);c.quadraticCurveTo(0,bw*.25+(r()-.5)*1.6,len*.4,.6);c.stroke();
  c.restore()}
 // plastic-coated gloss: a wet sheen, one narrow specular streak, a bright edge
 const sh=c.createLinearGradient(x,y,x+w*.9,y+h);
 sh.addColorStop(0,'rgba(255,255,255,.22)');sh.addColorStop(.22,'rgba(255,255,255,.02)');sh.addColorStop(.36,'rgba(255,255,255,.15)');sh.addColorStop(.44,'rgba(255,255,255,.01)');sh.addColorStop(.75,'rgba(255,255,255,0)');sh.addColorStop(1,'rgba(255,255,255,.08)');
 c.fillStyle=sh;c.fillRect(x,y,w,h);
 const sx=x+w*(.3+r()*.25);c.fillStyle='rgba(255,255,255,.14)';c.beginPath();c.moveTo(sx,y);c.lineTo(sx+w*.035,y);c.lineTo(sx-w*.2,y+h);c.lineTo(sx-w*.235,y+h);c.closePath();c.fill();
 c.strokeStyle='rgba(255,255,255,.32)';c.lineWidth=Math.max(1,mn*.01);c.strokeRect(x+.5,y+.5,w-1,h-1);
 c.restore()
}
function drawPoster(c,id,x,y,pw,ph,tilt){
 const im=adImgs[id];c.save();c.translate(x+pw/2,y+ph/2);c.rotate(tilt||0);
 c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=7;c.shadowOffsetY=3;c.fillStyle='#f3ead2';c.fillRect(-pw/2-2,-ph/2-2,pw+4,ph+4);c.shadowColor='transparent';
 if(im)c.drawImage(im,0,0,im.naturalWidth,im.naturalHeight,-pw/2,-ph/2,pw,ph);else{c.fillStyle='#2a3140';c.fillRect(-pw/2,-ph/2,pw,ph)}
 const g=c.createLinearGradient(-pw/2,-ph/2,pw/2,ph/2);g.addColorStop(0,'rgba(255,255,255,.28)');g.addColorStop(.35,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(-pw/2,-ph/2,pw,ph);gloss(c,-pw/2,-ph/2,pw,ph,hashStr(id)+(x|0));
 c.restore()
}
const deals={};
for(const [k,body,badge,big,a,b,ids] of [['m','#7d1d19','#f9d050','2 FOR €6','NEW RELEASES','TWO NIGHTS',['tt0088763','tt0076759','tt0073195']],['g','#13305f','#ffcb56','3 FOR €10','PRE-OWNED DVDs','WEEKEND SPECIAL',['tt0083658','tt0088247','tt0078748']]]){
 const paint=(c,w,h)=>{
  c.drawImage(wall,0,0);c.fillStyle='#241917';c.fillRect(47,24,162,205);c.fillStyle=badge;c.fillRect(51,27,154,198);
  let g=c.createLinearGradient(0,31,0,222);g.addColorStop(0,body);g.addColorStop(1,k==='g'?'#0a1a38':'#4a1010');c.fillStyle=g;c.fillRect(54,31,148,191);
  c.fillStyle=badge;letters(c,k==='g'?'XTRA–GAME':'XTRA–VISION',128,52,20,132);c.fillRect(62,60,132,2);
  drawPoster(c,ids[0],62,70,44,66,-.10);drawPoster(c,ids[2],150,70,44,66,.10);drawPoster(c,ids[1],85,64,52,78,0);
  c.fillStyle='#fff4d3';letters(c,a,128,160,15,132);
  c.fillStyle=badge;letters(c,big,128,194,40,134);
  c.fillStyle='#f7e6b4';letters(c,'DVD · BLU-RAY · GAMES',128,214,9,130);
  // starburst price flash
  c.fillStyle=badge;c.beginPath();for(let i=0;i<20;i++){const an=i/20*PI*2,r2=i%2?19:28;c.lineTo(185+Math.cos(an)*r2,76+Math.sin(an)*r2)}c.closePath();c.fill();
  c.fillStyle=body;c.font='900 15px "Barlow Condensed",sans-serif';c.textAlign='center';c.fillText('SAVE',185,73,34);c.fillText(k==='g'?'€5':'€2',185,88,34);
  const gl=c.createLinearGradient(54,31,150,222);gl.addColorStop(0,'rgba(255,255,255,.20)');gl.addColorStop(.3,'rgba(255,255,255,0)');c.fillStyle=gl;c.fillRect(54,31,148,191);
  noise(c,w,h,6000,.10)};
 deals[k]=texture(256,256,paint);adRedo.push([deals[k],paint])
}
/* Popcorn: original movie-style buckets on the wall behind the tills + a 1940s rubber-hose popcorn mascot stand-up. */
let noHeap=false;const popHeap=(c,cx,y,w)=>{if(noHeap)return;for(let i=0;i<14;i++){const px=cx-w*.42+((i*37)%100)/100*w*.84,py=y-((i*53)%100)/100*w*.2-(i%3)*3,r=w*.1+(i%4)*1.2;c.fillStyle=i%3?'#fff0b8':'#f7d878';c.beginPath();c.arc(px,py,r,0,PI*2);c.fill();c.strokeStyle='rgba(120,80,20,.35)';c.lineWidth=1;c.stroke()}};
const bucketKinds=[
 // [name, paint(c,cx,by) — by is the shelf line, bucket stands on it, ~100 tall]
 (c,cx,by)=>{c.fillStyle='#3f9a3a';c.beginPath();c.roundRect(cx-30,by-82,60,78,10);c.fill();c.fillStyle='#4fb84a';for(let i=0;i<4;i++){c.beginPath();c.roundRect(cx-30+i*15,by-94,14,24,7);c.fill()}c.strokeStyle='#1d5a1d';c.lineWidth=2;for(let i=1;i<4;i++){c.beginPath();c.moveTo(cx-30+i*15,by-82);c.lineTo(cx-30+i*15,by-66);c.stroke()}c.fillStyle='#8a5aa8';c.fillRect(cx-30,by-18,60,14);popHeap(c,cx,by-90,50)},   // green monster fist
 (c,cx,by)=>{c.fillStyle='#c9a15a';c.beginPath();c.moveTo(cx-34,by-4);c.lineTo(cx-28,by-84);c.lineTo(cx+28,by-84);c.lineTo(cx+34,by-4);c.closePath();c.fill();c.strokeStyle='#8a6a30';c.lineWidth=2;for(let i=1;i<5;i++){c.beginPath();c.moveTo(cx-33+i*1,by-4-i*16);c.lineTo(cx+33-i*1,by-4-i*16);c.stroke()}c.fillStyle='#6a3a1a';c.beginPath();c.ellipse(cx,by-84,32,10,0,0,PI*2);c.fill();c.fillStyle='#f2ead0';for(let i=0;i<12;i++){const a=i/12*PI*2;c.beginPath();c.moveTo(cx+Math.cos(a)*30,by-84+Math.sin(a)*9);c.lineTo(cx+Math.cos(a+.2)*30,by-84+Math.sin(a+.2)*9);c.lineTo(cx+Math.cos(a+.1)*18,by-84+Math.sin(a+.1)*5);c.fill()}popHeap(c,cx,by-84,40)},   // sand-serpent
 (c,cx,by)=>{c.fillStyle='#b9c2cc';c.beginPath();c.moveTo(cx-44,by-6);c.lineTo(cx-44,by-36);c.lineTo(cx-10,by-52);c.lineTo(cx+44,by-40);c.lineTo(cx+46,by-6);c.closePath();c.fill();c.fillStyle='#8b96a2';c.fillRect(cx-44,by-24,90,4);c.fillStyle='#7ec9e8';c.beginPath();c.moveTo(cx-6,by-50);c.lineTo(cx+22,by-44);c.lineTo(cx+20,by-34);c.lineTo(cx-8,by-36);c.fill();c.strokeStyle='#e8eef4';c.lineWidth=3;c.beginPath();c.moveTo(cx-6,by-50);c.lineTo(cx-34,by-80);c.moveTo(cx+22,by-44);c.lineTo(cx+46,by-72);c.stroke();c.fillStyle='#222';for(const wx of [-26,30]){c.beginPath();c.arc(cx+wx,by-6,9,0,PI*2);c.fill();c.fillStyle='#c9ccd0';c.beginPath();c.arc(cx+wx,by-6,4,0,PI*2);c.fill();c.fillStyle='#222'}c.fillStyle='#ff7a2a';c.beginPath();c.moveTo(cx-46,by-14);c.lineTo(cx-66,by-8);c.lineTo(cx-46,by-4);c.fill();popHeap(c,cx+4,by-52,56)},   // retro time-car
 (c,cx,by)=>{c.fillStyle='#7e8c99';c.beginPath();c.moveTo(cx-36,by-4);c.quadraticCurveTo(cx-40,by-80,cx,by-86);c.quadraticCurveTo(cx+40,by-80,cx+36,by-4);c.closePath();c.fill();c.fillStyle='#e9eef0';c.beginPath();c.moveTo(cx-34,by-4);c.quadraticCurveTo(cx,by-40,cx+34,by-4);c.fill();c.fillStyle='#1c1f22';c.beginPath();c.arc(cx-14,by-62,4,0,PI*2);c.arc(cx+14,by-62,4,0,PI*2);c.fill();c.fillStyle='#fff';for(let i=0;i<7;i++){c.beginPath();c.moveTo(cx-28+i*9,by-30);c.lineTo(cx-24+i*9,by-18);c.lineTo(cx-20+i*9,by-30);c.fill()}c.fillStyle='#9b1c1c';c.fillRect(cx-28,by-32,56,3);popHeap(c,cx,by-84,50)},   // shark head
 (c,cx,by)=>{c.fillStyle='#c62828';c.beginPath();c.roundRect(cx-34,by-70,62,62,[26,26,8,8]);c.fill();c.fillStyle='#e04a4a';c.beginPath();c.roundRect(cx+20,by-56,22,30,10);c.fill();c.fillStyle='#f4efe0';c.fillRect(cx-34,by-26,62,16);c.strokeStyle='#7a1010';c.lineWidth=2;c.beginPath();c.moveTo(cx-6,by-66);c.quadraticCurveTo(cx+6,by-46,cx-2,by-30);c.stroke();popHeap(c,cx-2,by-72,46)},   // boxing glove
 (c,cx,by)=>{c.fillStyle='#d8dde2';c.beginPath();c.moveTo(cx-32,by-4);c.lineTo(cx-32,by-60);c.arc(cx,by-60,32,PI,0);c.lineTo(cx+32,by-4);c.closePath();c.fill();c.fillStyle='#2f6bd0';c.beginPath();c.arc(cx,by-62,12,0,PI*2);c.fill();c.fillStyle='#e8f0ff';c.beginPath();c.arc(cx-3,by-65,4,0,PI*2);c.fill();c.fillStyle='#2f6bd0';c.fillRect(cx-32,by-40,64,12);c.fillRect(cx-32,by-18,64,6);c.fillStyle='#c9ced4';c.fillRect(cx-3,by-98,6,8);popHeap(c,cx,by-90,40)},   // robot dome
 (c,cx,by)=>{c.fillStyle='#e9e6dd';c.beginPath();c.moveTo(cx,by-100);c.quadraticCurveTo(cx+26,by-70,cx+22,by-8);c.lineTo(cx-22,by-8);c.quadraticCurveTo(cx-26,by-70,cx,by-100);c.fill();c.fillStyle='#d83a2c';c.beginPath();c.moveTo(cx,by-100);c.quadraticCurveTo(cx+14,by-86,cx+16,by-78);c.lineTo(cx-16,by-78);c.quadraticCurveTo(cx-14,by-86,cx,by-100);c.fill();c.beginPath();c.moveTo(cx-22,by-30);c.lineTo(cx-42,by-6);c.lineTo(cx-22,by-10);c.fill();c.beginPath();c.moveTo(cx+22,by-30);c.lineTo(cx+42,by-6);c.lineTo(cx+22,by-10);c.fill();c.fillStyle='#4aa8e0';c.beginPath();c.arc(cx,by-58,9,0,PI*2);c.fill();c.strokeStyle='#888';c.lineWidth=2;c.stroke()},   // rocket
 (c,cx,by)=>{c.fillStyle='#5a9a3c';c.beginPath();c.moveTo(cx-34,by-4);c.lineTo(cx-30,by-60);c.quadraticCurveTo(cx-34,by-84,cx-6,by-84);c.lineTo(cx+36,by-70);c.lineTo(cx+40,by-46);c.lineTo(cx+30,by-4);c.closePath();c.fill();c.fillStyle='#f4efd8';for(let i=0;i<5;i++){c.beginPath();c.moveTo(cx-4+i*8,by-52);c.lineTo(cx+i*8,by-42);c.lineTo(cx+4+i*8,by-52);c.fill()}c.fillStyle='#f0c020';c.beginPath();c.arc(cx-12,by-68,5,0,PI*2);c.fill();c.fillStyle='#111';c.beginPath();c.arc(cx-12,by-68,2,0,PI*2);c.fill();c.fillStyle='#3a6a24';for(let i=0;i<3;i++){c.beginPath();c.moveTo(cx-20+i*12,by-84);c.lineTo(cx-14+i*12,by-96);c.lineTo(cx-8+i*12,by-84);c.fill()}popHeap(c,cx,by-82,44)},   // dino head
 (c,cx,by)=>{c.fillStyle='#f08a1c';c.beginPath();c.ellipse(cx,by-40,40,38,0,0,PI*2);c.fill();c.strokeStyle='#b85a08';c.lineWidth=2;for(const o of [-20,-8,8,20]){c.beginPath();c.ellipse(cx+o*.5,by-40,Math.abs(o)*.9+4,37,0,0,PI*2);c.stroke()}c.fillStyle='#2a1a10';c.beginPath();c.moveTo(cx-24,by-52);c.lineTo(cx-8,by-52);c.lineTo(cx-16,by-38);c.fill();c.beginPath();c.moveTo(cx+24,by-52);c.lineTo(cx+8,by-52);c.lineTo(cx+16,by-38);c.fill();c.beginPath();c.moveTo(cx-22,by-24);for(let i=0;i<6;i++)c.lineTo(cx-22+i*9,by-24+(i%2?-8:2));c.lineTo(cx+22,by-24);c.lineTo(cx+22,by-18);c.lineTo(cx-22,by-18);c.fill();c.fillStyle='#3a7a2a';c.fillRect(cx-4,by-84,8,12);popHeap(c,cx,by-80,40)}   // spooky pumpkin
];
function paintBucketWall(c,w,h,off){
 // one 768-wide scene, drawn onto a 256 slice (off = 0,1,2 tile)
 const W=768,sc=document.createElement('canvas');sc.width=W;sc.height=256;const s=sc.getContext('2d');
 s.drawImage(wall,0,0);s.drawImage(wall,256,0);s.drawImage(wall,512,0);
 // header sign
 s.fillStyle='#241917';s.fillRect(86,14,596,40);s.fillStyle='#f4c542';s.fillRect(90,18,588,32);
 s.fillStyle='#8f2f28';letters(s,'XTRA-VISION  COLLECTOR POPCORN BUCKETS',384,45,26,570);
 // dark back panel with rail slots: the real shelves and buckets are 3D objects standing in front of it
 s.fillStyle='#2a1d16';s.fillRect(60,62,648,190);s.fillStyle='#120d0a';s.fillRect(66,68,636,178);
 for(let x=78;x<700;x+=24){s.fillStyle='#241912';s.fillRect(x,72,3,170)}
 for(const by of [122,200]){s.fillStyle='rgba(255,230,170,.10)';s.fillRect(66,by,636,2)}
 // under-shelf light spill
 const g=s.createLinearGradient(0,68,0,246);g.addColorStop(0,'rgba(255,230,170,.16)');g.addColorStop(1,'rgba(0,0,0,.30)');s.fillStyle=g;s.fillRect(66,68,636,178);
 c.drawImage(sc,off*256,0,256,256,0,0,256,256);sc.width=0;sc.height=0;noise(c,w,h,3000,.08)   // the 768px scratch scene is released straight away
}
const bucketTex={};
for(let i=0;i<3;i++){const paint=(c,w,h)=>paintBucketWall(c,w,h,i);bucketTex[20+i]=texture(256,256,paint);adRedo.push([bucketTex[20+i],paint])}

/* 1940s rubber-hose popcorn mascot, painted flat in cel colours on a sunburst board */
function mascotImage(){
 // original rubber-hose cartoon popcorn tub: black noodle limbs, white gloves, pie-cut eyes, chunky shoes. Transparent background: the die-cut follows its outline.
 const W=340,H=460,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
 const INK='#16110d',CREAM='#fbf1d4',RED='#d52b1e',BUTTER='#f7cf46';
 const outline=(lw=6)=>{c.lineWidth=lw;c.strokeStyle=INK;c.lineJoin='round';c.lineCap='round';c.stroke()};
 const noodle=(pts,lw)=>{c.strokeStyle=INK;c.lineWidth=lw;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i+=3)c.bezierCurveTo(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],pts[i+2][0],pts[i+2][1]);c.stroke()};
 const glove=(x,y,rot,s)=>{c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);c.fillStyle='#fff';c.beginPath();c.ellipse(0,0,19,17,0,0,PI*2);c.fill();outline(5);
  for(let i=-1;i<=1;i++){c.beginPath();c.ellipse(i*11,-17,6,10,i*.28,0,PI*2);c.fillStyle='#fff';c.fill();outline(4.5)}
  c.beginPath();c.ellipse(-19,2,6,10,.9,0,PI*2);c.fill();outline(4.5);c.fillStyle='#fff';c.beginPath();c.ellipse(0,0,17,15,0,0,PI*2);c.fill();
  c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.moveTo(-7,-6);c.lineTo(-7,6);c.moveTo(6,-6);c.lineTo(6,6);c.stroke();c.restore()};
 const shoe=(x,y,d)=>{c.save();c.translate(x,y);c.scale(d,1);
  c.fillStyle='rgba(0,0,0,.28)';c.beginPath();c.ellipse(4,26,50,9,0,0,PI*2);c.fill();
  c.fillStyle='#e58a1f';c.beginPath();c.moveTo(-34,8);c.quadraticCurveTo(-40,28,-4,28);c.lineTo(46,26);c.quadraticCurveTo(56,22,54,10);c.closePath();c.fill();outline(5);
  c.fillStyle='#fff';c.beginPath();c.moveTo(-32,6);c.quadraticCurveTo(-34,-22,-6,-22);c.quadraticCurveTo(24,-24,40,-6);c.quadraticCurveTo(58,0,52,14);c.quadraticCurveTo(10,22,-32,16);c.closePath();c.fill();outline(5);
  c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.moveTo(14,-14);c.quadraticCurveTo(26,-6,20,6);c.stroke();
  c.fillStyle='#fff6d8';c.beginPath();c.ellipse(-12,-6,8,5,-.4,0,PI*2);c.fill();c.restore()};
 const cx=170;
 // legs (black noodles with white sock bands) + shoes
 for(const [lx,fx,d] of [[140,112,-1],[200,232,1]]){noodle([[lx,330],[lx,352],[fx,356],[fx,386]],11);c.fillStyle='#fff';c.fillRect(fx-8,372,16,10);c.strokeStyle=INK;c.lineWidth=3;c.strokeRect(fx-8,372,16,10);shoe(fx+d*6,398,d)}
 // arms: left waving up, right swinging out
 noodle([[84,236],[40,238],[34,196],[52,150]],10);glove(54,134,-.2,1);
 noodle([[256,240],[296,250],[304,282],[286,308]],10);glove(284,320,.5,.95);
 // tub body
 const top=176,bot=338,tl=72,tr=268,bl=96,br=244;
 c.beginPath();c.moveTo(tl,top);c.lineTo(tr,top);c.lineTo(br,bot);c.lineTo(bl,bot);c.closePath();c.fillStyle=CREAM;c.fill();
 c.save();c.clip();for(let i=0;i<9;i++){const x0=tl+i*22;c.fillStyle=RED;c.beginPath();c.moveTo(x0,top);c.lineTo(x0+11,top);c.lineTo(x0+11-(i-4)*.0+ -2+(bl-tl)*.0,bot);c.lineTo(x0-2+(bl-tl)*0+0,bot);c.closePath();if(i%2===0){c.beginPath();const f=(x)=>x+(i-4)*-1.2;c.moveTo(x0,top);c.lineTo(x0+11,top);c.lineTo(f(x0+11)+4,bot);c.lineTo(f(x0)+4,bot);c.closePath();c.fill()}}
 const sh=c.createLinearGradient(tl,0,tr,0);sh.addColorStop(0,'rgba(255,255,255,.16)');sh.addColorStop(.55,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(60,10,0,.32)');c.fillStyle=sh;c.fillRect(0,top,W,bot-top);
 c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.moveTo(tl+14,top+10);c.lineTo(tl+26,top+10);c.lineTo(bl+22,bot-12);c.lineTo(bl+12,bot-12);c.closePath();c.fill();c.restore();
 c.beginPath();c.moveTo(tl,top);c.lineTo(tr,top);c.lineTo(br,bot);c.lineTo(bl,bot);c.closePath();outline(7);
 // rim
 c.fillStyle=RED;c.beginPath();c.roundRect(tl-8,top-12,tr-tl+16,26,8);c.fill();outline(6);c.fillStyle='rgba(255,255,255,.3)';c.fillRect(tl+2,top-8,tr-tl-4,5);
 // popcorn heap
 const puffs=[[92,138,30],[130,112,34],[176,100,36],[222,112,34],[256,140,28],[118,150,30],[170,138,34],[222,150,30],[146,86,26],[204,84,26]];
 for(const [px,py,r] of puffs){c.fillStyle='#fff7d6';c.beginPath();c.arc(px,py,r,0,PI*2);c.fill();outline(5)}
 for(const [px,py,r] of puffs){c.fillStyle='#fff7d6';c.beginPath();c.arc(px,py,r-2.5,0,PI*2);c.fill()}
 c.fillStyle=BUTTER;for(const [px,py,r] of [[100,146,10],[168,96,11],[236,126,9],[132,128,9],[208,150,10],[262,150,7]]){c.beginPath();c.arc(px,py,r,0,PI*2);c.fill()}
 c.strokeStyle='rgba(150,100,20,.5)';c.lineWidth=2.5;for(const [px,py,r] of [[130,112,34],[176,100,36],[222,112,34]]){c.beginPath();c.arc(px,py,r*.55,3.4,4.9);c.stroke()}
 // face on the tub: pie-cut eyes, big grin, rosy cheeks
 for(const [ex,ey] of [[134,222],[196,222]]){c.fillStyle='#fff';c.beginPath();c.ellipse(ex,ey,21,28,0,0,PI*2);c.fill();outline(5);
  c.fillStyle=INK;c.beginPath();c.ellipse(ex+3,ey+3,12,17,0,0,PI*2);c.fill();c.fillStyle='#fff';c.beginPath();c.moveTo(ex+3,ey+3);c.arc(ex+3,ey+3,12,-.9,.25);c.closePath();c.fill();c.beginPath();c.arc(ex-1,ey-6,3.5,0,PI*2);c.fill()}
 c.strokeStyle=INK;c.lineWidth=5;c.lineCap='round';for(const [x0,x1,y0,y1] of [[112,150,190,186],[182,222,186,192]]){c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()}
 c.fillStyle='rgba(235,70,70,.6)';c.beginPath();c.ellipse(104,262,12,8,0,0,PI*2);c.ellipse(228,262,12,8,0,0,PI*2);c.fill();
 c.fillStyle='#4a0f0a';c.beginPath();c.moveTo(126,264);c.quadraticCurveTo(166,326,206,264);c.quadraticCurveTo(166,276,126,264);c.fill();outline(5);
 c.save();c.beginPath();c.moveTo(126,264);c.quadraticCurveTo(166,326,206,264);c.quadraticCurveTo(166,276,126,264);c.clip();c.fillStyle='#fff';c.fillRect(120,262,92,13);c.fillStyle='#e8596f';c.beginPath();c.ellipse(166,308,22,15,0,0,PI*2);c.fill();c.restore();
 c.strokeStyle=INK;c.lineWidth=2.5;c.beginPath();for(const x of [142,158,174,190]){c.moveTo(x,264);c.lineTo(x,275)}c.stroke();
 const lnC=document.createElement("canvas");lnC.width=W;lnC.height=H;const tc=lnC.getContext('2d');tc.translate(W*.5,H-6);tc.rotate(.14);tc.translate(-W*.5,-(H-6));tc.drawImage(cv,0,0);   // leaning back against the wall
 return Object.assign(lnC,{naturalWidth:W,naturalHeight:H})
}
const winTags=['NEW','2 FOR €6','STAFF PICK','CLASSIC','RENT €2.50','BACK IN','TOP 10','€3.50'];
const winPairs=[];for(let i=0;i<8;i++)winPairs.push([adIds[(i*2)%adIds.length],adIds[(i*2+1)%adIds.length],winTags[i],winTags[(i+3)%winTags.length]]);
const winPaintFor=(pair)=>(c,w,h)=>{
 c.clearRect(0,0,w,h);
 const slots=[[16,pair[0],pair[2]],[268,pair[1],pair[3]]],pw=228,ph=196;   // this canvas is stretched over a tile that is ~1.8x taller than it is wide, so the paper is drawn wide here to land on screen as a true 2:3 poster
 for(const [x0,id,tag] of slots){
  const im=adImgs[id],py=48;
  c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=14;c.shadowOffsetY=6;c.fillStyle='#f3ead2';c.fillRect(x0-5,py-5,pw+10,ph+10);c.restore();
  if(im)c.drawImage(im,0,0,im.naturalWidth,im.naturalHeight,x0,py,pw,ph);else{c.fillStyle='#2a3140';c.fillRect(x0,py,pw,ph)}
  const gl=c.createLinearGradient(x0,py,x0+pw,py+ph);gl.addColorStop(0,'rgba(255,255,255,.26)');gl.addColorStop(.35,'rgba(255,255,255,0)');c.fillStyle=gl;c.fillRect(x0,py,pw,ph);gloss(c,x0,py,pw,ph,hashStr(id)+x0);
  // price / tag flash: top-right corner, inset a little; canvas is stretched ~1.7x vertically so type is squashed back to read true
  {const bw=88,bh=36,bx=x0+pw-bw-10,by=py+10;
   c.save();c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=6;c.shadowOffsetY=3;c.fillStyle='#e24a2f';c.beginPath();c.roundRect(bx,by,bw,bh,6);c.fill();c.restore();
   c.strokeStyle='#fff3cf';c.lineWidth=2;c.beginPath();c.roundRect(bx+2,by+2,bw-4,bh-4,5);c.stroke();
   c.save();c.translate(bx+bw/2,by+bh/2);c.scale(1,.58);c.font='900 40px "Barlow Condensed",sans-serif';c.textAlign='center';c.textBaseline='middle';
   let fs=40;while(fs>18&&c.measureText(tag).width>bw-14){fs-=2;c.font=`900 ${fs}px "Barlow Condensed",sans-serif`}
   c.lineJoin='round';c.lineWidth=5;c.strokeStyle='#5a1408';c.strokeText(tag,0,2);c.fillStyle='#fffbe6';c.fillText(tag,0,2);c.restore()}
  c.save();c.translate(x0+10,py+10);c.scale(1,.58);window.xvDrawRating?.(c,0,0,62,window.xvRating?.({genre:[]}));c.restore();
 }
 c.fillStyle='#caa46a';c.fillRect(8,h-12,w-16,12);c.fillStyle='#8d6f49';c.fillRect(8,h-4,w-16,4)
};
const winDisplays=winPairs.map(p=>{const f=winPaintFor(p);const t=texture(512,300,f);adRedo.push([t,f]);return t});
const sticker=texture(120,80,(c,w,h)=>{
 c.clearRect(0,0,w,h);
 c.fillStyle='#f6e6bd';c.beginPath();c.arc(60,44,34,0,PI*2);c.fill();
 c.fillStyle='#8f2f28';c.beginPath();c.arc(60,44,30,0,PI*2);c.fill();
 c.fillStyle='#f7d583';c.beginPath();c.arc(60,44,25,0,PI*2);c.fill();
 c.fillStyle='#8f2f28';c.font='900 15px "Barlow Condensed",sans-serif';c.textAlign='center';c.fillText('2 FOR',60,40,44);c.fillText('€6',60,55,44);
 c.strokeStyle='#f6e6bd';c.lineWidth=2;c.beginPath();c.arc(60,44,37,0,PI*2);c.stroke();
});
const arcade=texture(256,256,(c,w,h)=>{
 c.drawImage(wall,0,0);c.fillStyle='#181723';c.fillRect(28,12,200,244);c.fillStyle='#912947';c.fillRect(32,16,192,240);
 c.fillStyle='#f9bc68';c.fillRect(35,21,186,37);c.fillStyle='#492438';letters(c,'XTRA–GRAB',128,50,37,172);
 // glass cabinet interior with visible DVD cases so you can see prizes from the shop floor
 c.fillStyle='#1a2430';c.fillRect(42,64,172,122);c.fillStyle='#2a3a48';c.fillRect(48,70,160,110);
 // glass reflection
 c.fillStyle='#9cbcbe33';c.fillRect(53,75,150,3);c.fillRect(53,75,3,100);c.fillStyle='#cdd0c355';c.fillRect(126,76,2,30);
 // claw silhouette hanging
 c.beginPath();c.moveTo(112,121);c.lineTo(118,108);c.lineTo(136,108);c.lineTo(142,121);c.strokeStyle='#ebc883';c.lineWidth=4;c.stroke();
 c.fillStyle='#cbd3dd';c.beginPath();c.arc(127,108,5,0,Math.PI*2);c.fill();
 // rows of DVD cases (front faces + thin sides for 3D)
 const caseCols=['#2b3a4d','#3d2a3a','#2a3d2e','#3a2e1a','#1a2e3d','#3d2a2a'];
 for(let row=0;row<3;row++)for(let i=0;i<5;i++){
  const x=56+i*28,y=128+row*22;
  c.fillStyle='#0a0e13';c.fillRect(x,y,22,18);
  c.fillStyle=caseCols[(i+row)%6];c.fillRect(x+2,y+1,18,15);
  c.fillStyle='#e6c47c66';c.fillRect(x+2,y+1,18,2);
  c.fillStyle='#ffffff18';c.fillRect(x+3,y+3,2,11);
  // thin side for depth
  c.fillStyle='#05080c';c.fillRect(x+20,y+1,3,16);
 }
 c.fillStyle='#f9bd6877';c.fillRect(49,174,158,4);c.fillStyle='#4a2138';c.fillRect(42,187,172,19);c.fillStyle='#80cccb';c.fillRect(69,190,17,9);c.fillStyle='#f1b54e';c.fillRect(165,190,17,9);
 c.fillStyle='#0e1421';c.fillRect(83,218,90,29);c.fillStyle='#e9b56b';letters(c,'FREE PLAY',128,239,18,85);noise(c,w,h,6100,.20)
});
const glass=texture(256,256,(c,w,h)=>{
 c.fillStyle='#3f625a19';c.fillRect(0,0,w,h);const sheen=c.createLinearGradient(0,0,w,h);sheen.addColorStop(0,'#cbf1ee25');sheen.addColorStop(.33,'#ffffff04');sheen.addColorStop(.40,'#c4ecff37');sheen.addColorStop(.49,'#d9d3b504');sheen.addColorStop(1,'#112b3c44');c.fillStyle=sheen;c.fillRect(0,0,w,h);
 /* the white glint dashes read as lines on the windows: gone */
});
const entranceSign=themedTex(256,64,(c,w,h)=>{c.fillStyle='#452d26';c.fillRect(0,0,w,h);objSign(c,'exit','EXIT',128,32,214,52)});   /* seen from inside the shop: the way out */
const through=new Map();
for(const variant of ['day','night']){const im=new Image();im.onload=invalidate;im.src=`art/street-${variant}.jpg`;through.set(variant,im)}
const wood=woodC=texture(256,256,(c,w,h)=>{
 const wi=brandImgs.W;brandUsed=true;if(wi&&wi._ok){c.save();c.translate(w,0);c.rotate(Math.PI/2);c.drawImage(wi,0,0,h,w);c.restore();return}
 grad(c,w,h,['#52362b','#794833','#604032','#332b2e']);for(let i=0;i<95;i++){c.strokeStyle=i%3?'#331e1a53':'#c782525f';const y=rng()*h;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(61,y-9,201,y+17,w,y-3);c.stroke()}noise(c,w,h,6900,.25)
});
function letters(c,str,x,y,size,w){c.font=`800 ${size}px "Barlow Condensed",sans-serif`;c.textAlign='center';c.fillText(str,x,y,w)}
/* little picture for a counter / machine sign, drawn centred on (x,y), s pixels tall, in the glossy phone-emoji style (soft gradients, a shine, no black outline): popcorn, till, slush, bucket, crisps, choc, claw */
function signIcon(c,kind,x,y,s){
 c.save();c.translate(x,y);const k=s/40;c.scale(k,k);c.lineJoin='round';c.lineCap='round';
 const lg=(x0,y0,x1,y1,st)=>{const g=c.createLinearGradient(x0,y0,x1,y1);st.forEach((v,i)=>g.addColorStop(i/(st.length-1),v));return g};
 const rg=(cx,cy,r,st)=>{const g=c.createRadialGradient(cx-r*.35,cy-r*.4,r*.1,cx,cy,r);st.forEach((v,i)=>g.addColorStop(i/(st.length-1),v));return g};
 const ball=(bx,by,r,st)=>{c.fillStyle=rg(bx,by,r,st);c.beginPath();c.arc(bx,by,r,0,PI*2);c.fill()};
 const shine=(sx,sy,rx,ry,rot,a)=>{c.fillStyle=`rgba(255,255,255,${a||.55})`;c.beginPath();c.ellipse(sx,sy,rx,ry,rot||0,0,PI*2);c.fill()};
 const shadow=on=>{c.shadowColor=on?'rgba(0,0,0,.38)':'transparent';c.shadowBlur=on?3:0;c.shadowOffsetY=on?1.6:0};
 const path=pts=>{c.beginPath();pts.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py));c.closePath()};
 const kernels=pts=>{for(const [bx,by,r] of pts)ball(bx,by,r,['#ffffff','#fff6d6','#f6d98a','#d9a441'])};
 if(kind==='popcorn'){
  shadow(1);kernels([[-9,-10,6],[0,-13,7],[9,-10,6],[-4,-6,6],[5,-6,6],[-12,-4,4.5],[12,-4,4.5]]);
  path([[-14,-3],[14,-3],[10,19],[-10,19]]);c.fillStyle='#f4f4f4';c.fill();shadow(0);
  c.save();c.clip();c.fillStyle=lg(-14,0,14,0,['#ff5a5a','#e01b2e','#b30f22']);for(let i=-3;i<3;i++){path([[i*8-1,-3],[i*8+3,-3],[i*6.5+2.5,19],[i*6.5-.5,19]]);c.fill()}
  c.fillStyle=lg(-14,0,14,0,['rgba(255,255,255,.35)','rgba(255,255,255,0)','rgba(0,0,0,.18)']);c.fillRect(-15,-4,30,24);c.restore();
  c.fillStyle=lg(0,-5,0,-1,['#ffffff','#d8d8d8']);c.fillRect(-15,-5,30,3.4);shine(-7,4,1.6,7,.15,.45)}
 else if(kind==='till'){
  shadow(1);path([[-6,-6],[-4,-18],[10,-18],[12,-6]]);c.fillStyle=lg(0,-18,0,-6,['#5d6675','#363c47']);c.fill();shadow(0);
  c.fillStyle=lg(0,-16,0,-10,['#b9ffe9','#4fd6ad']);c.fillRect(-2,-16,10,6);
  shadow(1);path([[-16,-6],[16,-6],[18,10],[-18,10]]);c.fillStyle=lg(0,-6,0,10,['#8b94a3','#5a6372']);c.fill();shadow(0);
  for(let r=0;r<2;r++)for(let i=0;i<5;i++){c.fillStyle=lg(0,-3+r*5,0,r*5,['#ffffff','#cfd4dc']);c.fillRect(-13+i*5.6,-3+r*5,4,3)}
  shadow(1);c.fillStyle=lg(0,10,0,19,['#4a505b','#23272e']);c.fillRect(-19,10,38,9);shadow(0);
  c.fillStyle=lg(-4,0,4,0,['#f7d774','#c8952b']);c.fillRect(-4,13.5,8,2);shine(-9,-4,6,1.2,0,.35)}
 else if(kind==='slush'){
  c.fillStyle='#fff';c.fillRect(2,-23,3,13);c.fillStyle='#ff3b4e';c.fillRect(2,-23,3,3);c.fillRect(2,-17,3,2);
  shadow(1);c.beginPath();c.moveTo(-12,-8);c.quadraticCurveTo(-12,-19,0,-19);c.quadraticCurveTo(12,-19,12,-8);c.closePath();c.fillStyle=rg(0,-12,13,['#ffffff','#e4f3ff','#a9cde8']);c.fill();
  path([[-13,-8],[13,-8],[9,19],[-9,19]]);c.fillStyle=lg(0,-8,0,19,['#6fd2ff','#2a86f0','#1d5fd6','#ff4d64','#d8163a','#9e0f2a']);c.fill();shadow(0);
  c.fillStyle=lg(-13,0,13,0,['rgba(255,255,255,.25)','rgba(255,255,255,0)','rgba(0,0,0,.2)']);path([[-13,-8],[13,-8],[9,19],[-9,19]]);c.fill();
  c.fillStyle=lg(0,-9.5,0,-6.5,['#ffffff','#c9d6e2']);c.fillRect(-14,-9.5,28,3);shine(-7,4,1.6,8,.12,.5);shine(-4,-15,3,1.4,-.3,.7)}
 else if(kind==='bucket'){
  c.strokeStyle=lg(-14,0,14,0,['#d9dde2','#8d939b']);c.lineWidth=2.2;c.beginPath();c.arc(0,-6,14,PI*1.05,PI*1.95);c.stroke();
  shadow(1);kernels([[-7,-9,5],[1,-11,5.5],[8,-8,4.5],[-2,-7,4]]);
  path([[-15,-6],[15,-6],[11,19],[-11,19]]);c.fillStyle=lg(-15,0,15,0,['#ffe873','#ffc20e','#e39a00']);c.fill();shadow(0);
  c.fillStyle=lg(0,1,0,9,['#ff4d4d','#c8102e']);c.fillRect(-14,1,28,8);c.fillStyle='#fff';c.font='900 7px "Barlow Condensed",sans-serif';c.textAlign='center';c.fillText('XV',0,7.5);
  c.fillStyle=lg(0,-7,0,-3,['#fff6c4','#f2b600']);c.fillRect(-16,-7,32,3);shine(-9,6,1.6,9,.12,.5)}
 else if(kind==='crisps'){
  const bag=()=>{c.beginPath();c.moveTo(-13,-17);c.lineTo(13,-17);c.quadraticCurveTo(17,0,13,17);c.lineTo(-13,17);c.quadraticCurveTo(-17,0,-13,-17);c.closePath()};
  shadow(1);bag();c.fillStyle=lg(-15,0,15,0,['#ff6a5a','#ec2430','#b3121c']);c.fill();shadow(0);
  c.fillStyle='#ffffff55';for(let i=-12;i<=12;i+=3){c.fillRect(i,-19,1.4,4);c.fillRect(i,15,1.4,4)}
  c.fillStyle=lg(-13,-19,13,-19,['#ff8a7d','#c4161f']);c.fillRect(-13,-19,26,3);c.fillRect(-13,16,26,3);
  shadow(1);c.fillStyle=rg(0,0,10,['#fff2a8','#ffd447','#e9a51f']);c.beginPath();c.ellipse(0,0,9.5,7.5,0,0,PI*2);c.fill();shadow(0);
  c.fillStyle='#d98d1e88';c.beginPath();c.ellipse(-2.5,1.5,3,1.8,-.4,0,PI*2);c.fill();c.beginPath();c.ellipse(3,-1.5,2.4,1.5,.5,0,PI*2);c.fill();
  shine(-8,-8,2,6,.25,.45)}
 else if(kind==='choc'){
  c.save();c.rotate(-.35);
  shadow(1);c.fillStyle='#4a2414';c.fillRect(-20,-8,19,16);shadow(0);
  for(let i=0;i<2;i++)for(let r=0;r<2;r++){const bx=-18.5+i*8.5,by=-6.5+r*7.6;c.fillStyle=lg(bx,by,bx+7,by+6.2,['#a0613b','#7b4026','#5c2d18']);c.fillRect(bx,by,7,6.2);c.fillStyle='rgba(255,255,255,.28)';c.fillRect(bx,by,7,1.1)}
  shadow(1);path([[-3,-9],[20,-9],[20,9],[-3,9],[0,4],[-4,0],[0,-4]]);c.fillStyle=lg(0,-9,0,9,['#ff5a3c','#d31f1f','#8f0f14']);c.fill();shadow(0);
  c.fillStyle=lg(0,-3,0,3,['#ffe9a8','#e8b43d']);c.fillRect(3,-2.5,14,5);shine(10,-6.5,7,1.2,0,.4);c.restore()}
 else if(kind==='claw'){
  c.strokeStyle=lg(-1,0,1,0,['#f2f4f6','#9aa1a9']);c.lineWidth=2;c.beginPath();c.moveTo(0,-22);c.lineTo(0,-10);c.stroke();
  shadow(1);c.fillStyle=lg(0,-11,0,-3,['#eef1f4','#8f969f']);c.fillRect(-7,-11,14,8);shadow(0);
  c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=4.2;for(const sx of [-1,0,1]){c.beginPath();c.moveTo(sx*4,-3);c.quadraticCurveTo(sx*15,6,sx*7,16);c.stroke()}
  c.strokeStyle=lg(-12,0,12,0,['#ffffff','#c5ccd3','#8c939b']);c.lineWidth=2.8;for(const sx of [-1,0,1]){c.beginPath();c.moveTo(sx*4,-3);c.quadraticCurveTo(sx*15,6,sx*7,16);c.stroke()}
  shadow(1);ball(0,13,5.8,['#ffd3ea','#ff6fb4','#d6247a']);shadow(0);shine(-2,11,1.8,1.2,-.5,.8)}
 c.restore()}
/* a counter / machine sign board styled after what it sells, centred on (cx,cy), bw x bh:
   popcorn  red-and-white carnival stripes, a bulb border, fat cartoon letters
   till     a dark till display with glowing green digits
   bucket   a yellow tub with red bands, chunky letters
   slush    an icy blue board with frost dripping off it
   snack    a crisp-packet foil with a shine across it
   exit     the green lit EXIT box with the running man */
function objSign(c,kind,text,cx,cy,bw,bh){
 c.save();const x0=cx-bw/2,y0=cy-bh/2,r=Math.min(10,bh*.28);
 const box=(x,y,w,h,rr)=>{c.beginPath();c.moveTo(x+rr,y);c.arcTo(x+w,y,x+w,y+h,rr);c.arcTo(x+w,y+h,x,y+h,rr);c.arcTo(x,y+h,x,y,rr);c.arcTo(x,y,x+w,y,rr);c.closePath()};
 const lg=(a,b,st,hz)=>{const g=hz?c.createLinearGradient(a,0,b,0):c.createLinearGradient(0,a,0,b);st.forEach((v,i)=>g.addColorStop(i/(st.length-1),v));return g};
 const say=(face,weight,fill,stroke,sw,maxW,size,glow,dy)=>{let s=size;const F=()=>`${weight} ${s}px '${face}',"Barlow Condensed",Impact,sans-serif`;c.font=F();while(s>8&&c.measureText(text).width>maxW){s--;c.font=F()}
  c.textAlign='center';c.textBaseline='middle';const ty=cy+(dy||0);c.lineJoin='round';
  if(glow){c.shadowColor=glow;c.shadowBlur=s*.5}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.strokeText(text,cx,ty)}c.fillStyle=fill;c.fillText(text,cx,ty);c.shadowBlur=0;c.shadowColor='transparent'};
 c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=6;c.shadowOffsetY=3;
 if(kind==='popcorn'){
  box(x0,y0,bw,bh,r);c.fillStyle='#ffd23f';c.fill();c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;
  box(x0+4,y0+4,bw-8,bh-8,r*.7);c.save();c.clip();const sw=Math.max(8,bh*.32);for(let x=x0-bh,i=0;x<x0+bw+bh;x+=sw,i++){c.fillStyle=i%2?'#fff6e6':'#d8242f';c.beginPath();c.moveTo(x,y0);c.lineTo(x+sw,y0);c.lineTo(x+sw-bh*.25,y0+bh);c.lineTo(x-bh*.25,y0+bh);c.fill()}
  c.fillStyle=lg(y0,y0+bh,['rgba(255,255,255,.35)','rgba(255,255,255,0)','rgba(0,0,0,.2)']);c.fillRect(x0,y0,bw,bh);c.restore();
  const n=Math.max(6,Math.round(bw/14));for(let i=0;i<n;i++){const bx=x0+6+i*(bw-12)/(n-1);for(const by of [y0+2.5,y0+bh-2.5]){c.fillStyle='#fff7c2';c.beginPath();c.arc(bx,by,1.9,0,PI*2);c.fill()}}
  say('Luckiest Guy','400','#ffe14d','#7a1212',Math.max(3,bh*.16),bw*.86,bh*.66,null,bh*.04)}
 else if(kind==='till'){
  box(x0,y0,bw,bh,r*.6);c.fillStyle=lg(y0,y0+bh,['#4a505b','#23272e']);c.fill();c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;
  box(x0+5,y0+5,bw-10,bh-10,3);c.fillStyle='#08180f';c.fill();c.save();c.clip();c.fillStyle='rgba(125,255,176,.07)';for(let y=y0+5;y<y0+bh-5;y+=3)c.fillRect(x0,y,bw,1);c.restore();
  say('Orbitron','900','#d8ffe8','#0b3d22',Math.max(2,bh*.06),bw*.78,bh*.56,'rgba(61,255,138,.55)',1)}   /* bright, outlined letters and a soft glow: readable from across the shop */
 else if(kind==='bucket'){
  c.beginPath();c.moveTo(x0,y0);c.lineTo(x0+bw,y0);c.lineTo(x0+bw-bh*.25,y0+bh);c.lineTo(x0+bh*.25,y0+bh);c.closePath();c.fillStyle=lg(x0,x0+bw,['#ffe873','#ffc20e','#e39a00'],1);c.fill();c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;
  c.fillStyle='#d8242f';c.fillRect(x0+1,y0,bw-2,bh*.16);c.fillRect(x0+bh*.22,y0+bh*.84,bw-bh*.44,bh*.16);c.fillStyle='#fff6e6';c.fillRect(x0+1,y0+bh*.16,bw-2,2);
  c.fillStyle='rgba(255,255,255,.4)';c.fillRect(x0+bh*.35,y0+bh*.2,3,bh*.6);
  say('Lilita One','400','#c8102e','#fff6e6',Math.max(3,bh*.14),bw*.78,bh*.56,null,1)}
 else if(kind==='slush'){
  box(x0,y0,bw,bh,r);c.fillStyle=lg(y0,y0+bh,['#e8fbff','#8fdcff','#2a8fe0']);c.fill();c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;
  c.fillStyle='#ffffff';box(x0,y0,bw,bh*.22,r);c.fill();for(let x=x0+6;x<x0+bw-6;x+=bh*.24){const l=bh*(.12+((x*7)%5)/20);c.beginPath();c.moveTo(x-3,y0+bh*.2);c.quadraticCurveTo(x,y0+bh*.2+l*1.3,x+3,y0+bh*.2);c.fill()}
  for(let i=0;i<10;i++){c.fillStyle='rgba(255,255,255,.7)';c.beginPath();c.arc(x0+bw*((i*37)%100)/100,y0+bh*(.5+((i*13)%40)/100),1.2,0,PI*2);c.fill()}
  say('Chewy','400','#ffffff','#0d4f9e',Math.max(3,bh*.15),bw*.8,bh*.62,'#bff3ff',bh*.06)}
 else if(kind==='snack'){
  box(x0,y0,bw,bh,r*.5);c.fillStyle=lg(x0,x0+bw,['#5b1c8c','#9b2fae','#5b1c8c'],1);c.fill();c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;
  c.save();box(x0,y0,bw,bh,r*.5);c.clip();c.fillStyle='rgba(255,255,255,.18)';c.beginPath();c.moveTo(x0+bw*.3,y0);c.lineTo(x0+bw*.42,y0);c.lineTo(x0+bw*.32,y0+bh);c.lineTo(x0+bw*.2,y0+bh);c.fill();
  c.fillStyle='rgba(0,0,0,.25)';for(let x=x0;x<x0+bw;x+=4){c.fillRect(x,y0,2,2.5);c.fillRect(x,y0+bh-2.5,2,2.5)}c.restore();
  say('Luckiest Guy','400','#ffd447','#2e0b4a',Math.max(3,bh*.15),bw*.86,bh*.62,null,bh*.05)}
 else if(kind==='exit'){
  box(x0,y0,bw,bh,4);c.fillStyle='#e9efe9';c.fill();c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;
  box(x0+4,y0+4,bw-8,bh-8,2);c.fillStyle=lg(y0,y0+bh,['#1fd36a','#08923f']);c.fill();
  const m=bh*.62,mx=x0+bh*.62,my=cy;c.fillStyle='#ffffff';c.strokeStyle='#ffffff';c.lineCap='round';c.lineWidth=m*.13;
  c.beginPath();c.arc(mx+m*.12,my-m*.38,m*.1,0,PI*2);c.fill();
  c.beginPath();c.moveTo(mx+m*.05,my-m*.2);c.lineTo(mx-m*.06,my+m*.12);c.lineTo(mx+m*.16,my+m*.4);c.moveTo(mx-m*.06,my+m*.12);c.lineTo(mx-m*.3,my+m*.42);c.moveTo(mx+m*.05,my-m*.16);c.lineTo(mx+m*.3,my-m*.02);c.moveTo(mx+m*.02,my-m*.16);c.lineTo(mx-m*.24,my-m*.06);c.stroke();
  c.beginPath();c.moveTo(x0+bw-bh*.75,cy);c.lineTo(x0+bw-bh*.3,cy);c.moveTo(x0+bw-bh*.46,cy-bh*.16);c.lineTo(x0+bw-bh*.3,cy);c.lineTo(x0+bw-bh*.46,cy+bh*.16);c.stroke();
  const ocx=cx;cx=cx+bh*.02;say('Bebas Neue','400','#ffffff',null,0,bw-bh*2.1,bh*.72,'rgba(200,255,220,.9)',bh*.04);cx=ocx}
 c.restore()}
const food=themedTex(512,512,(c,w,h)=>{
 grad(c,w,h,['#4b4437','#352824','#3d3330']);c.fillStyle='#232426';c.fillRect(8,23,240,225);
 for(let r=0;r<3;r++){const y=31+r*73;for(let j=0;j<6;j++){const x=12+j*39,shade=snackPalette[(j+2*r)%snackPalette.length];c.fillStyle='#140e16';c.fillRect(x-2,y,37,60);c.fillStyle=shade;c.fillRect(x,y+3,34,54);c.fillStyle='#fff4c94d';c.fillRect(x+2,y+5,30,3);c.fillRect(x+1,y+7,2,47);c.fillStyle='#fff3cd';letters(c,['CRISPS','FIZZ','CHOCO','GUMS','COLA','TOFFEE'][(j+r*2)%6],x+17,y+25,10,30);c.fillStyle='#e9c86a';c.beginPath();c.ellipse(x+17,y+38,10,6,.15,0,PI*2);c.fill();c.fillStyle='#180f144e';c.fillRect(x,y+50,34,7)}
 c.fillStyle='#8f6f46';c.fillRect(3,y+57,w-6,8);c.fillStyle='#ddbb65';for(let j=0;j<6;j++)c.fillRect(18+j*39,y+61,18,3)}
 c.fillStyle='#2a1838';c.fillRect(0,0,w,26);objSign(c,'snack','SWEETS / SOFT DRINKS',128,13,250,24);noise(c,w,h,5500,.25)
});
// Photographic snack wall. The painted rack above is the fallback until the photo sheet loads.
const snackPhoto=new Image();snackPhoto.onload=()=>{const c=food.getContext('2d');c.clearRect(0,0,food.width,food.height);c.drawImage(snackPhoto,0,0,food.width,food.height);invalidate()};

// Chilled drinks cabinet: red Coke header, lit glass door, rows of bottles.
const prod={};

// Procedural products (drawn, not photographed): cans, bottles, crisp bags, bars.
const DRINKS={
 water:{k:'bottle',b:'#cfe8f3',cap:'#2a6fb0',lab:'#2f7fc4',t:'WATER',tc:'#fff'},
 coke:{k:'bottle',b:'#3a1710',cap:'#c01f1a',lab:'#c8221c',t:'COLA',tc:'#fff'},
 sevenup:{k:'bottle',b:'#a9e0b0',cap:'#1b8a3c',lab:'#1d9a45',t:'7UP',tc:'#fff'},
 drpepper:{k:'can',b:'#7a1a2c',t:'DR P',tc:'#f4e9e9',st:'#c43a52'},
 monster:{k:'can',b:'#111',t:'M',tc:'#7dff2a',st:'#4fb512'},
 redbull:{k:'can',b:'#b9c3cc',t:'RB',tc:'#d7142d',st:'#1c3f95'},
 clubo:{k:'can',b:'#f08c1a',t:'CLUB',tc:'#fff',st:'#c76a00'},
 clubob:{k:'bottle',b:'#f0a33a',cap:'#e07a10',lab:'#f07f13',t:'CLUB',tc:'#fff'},
 water2:{k:'can',b:'#bfe0ee',t:'H₂O',tc:'#1f5f94',st:'#4a9bd0'}
};
function drawDrink(c,id,cx,base,h){
 const d=DRINKS[id];if(!d)return;
 if(d.k==='can'){
  const w=h*.46,x=cx-w/2,y=base-h;
  c.fillStyle='#00000040';c.fillRect(x+1,base-1,w,2);
  c.fillStyle=d.b;c.fillRect(x,y+h*.06,w,h*.88);
  c.fillStyle='#d4d9dd';c.fillRect(x+w*.08,y,w*.84,h*.07);c.fillRect(x+w*.08,y+h*.93,w*.84,h*.07);
  c.fillStyle=d.st;c.fillRect(x,y+h*.34,w,h*.16);
  c.fillStyle='#ffffff55';c.fillRect(x+w*.14,y+h*.1,w*.1,h*.8);
  c.fillStyle=d.tc;c.font=`900 ${Math.max(5,h*.2)}px "Barlow Condensed",sans-serif`;c.textAlign='center';c.fillText(d.t,cx,y+h*.5,w*.9);
 }else{
  const w=h*.36,x=cx-w/2,y=base-h;
  c.fillStyle='#00000040';c.fillRect(x,base-1,w,2);
  c.fillStyle=d.b;c.beginPath();c.moveTo(cx-w*.17,y+h*.1);c.lineTo(cx-w*.17,y+h*.2);c.quadraticCurveTo(x,y+h*.28,x,y+h*.4);c.lineTo(x,base-1);c.lineTo(x+w,base-1);c.lineTo(x+w,y+h*.4);c.quadraticCurveTo(x+w,y+h*.28,cx+w*.17,y+h*.2);c.lineTo(cx+w*.17,y+h*.1);c.closePath();c.fill();
  c.fillStyle=d.cap;c.fillRect(cx-w*.2,y,w*.4,h*.1);
  c.fillStyle=d.lab;c.fillRect(x,y+h*.46,w,h*.3);
  c.fillStyle='#ffffff55';c.fillRect(x+w*.14,y+h*.3,w*.12,h*.62);
  c.fillStyle=d.tc;c.font=`900 ${Math.max(5,h*.15)}px "Barlow Condensed",sans-serif`;c.textAlign='center';c.fillText(d.t,cx,y+h*.64,w*.92);
 }
}
const SNACKS={
 tayto:{k:'bag',b:'#f1c40f',a:'#d62918',t:'TAYTO',s:'Cheese & Onion',tc:'#d62918'},
 taytosv:{k:'bag',b:'#2c7bd0',a:'#fff',t:'TAYTO',s:'Salt & Vinegar',tc:'#fff'},
 hunky:{k:'bag',b:'#2f9a46',a:'#f3e04a',t:'HUNKY DORYS',s:'Sour Cream',tc:'#fff'},
 pringles:{k:'tube',b:'#c1272d',a:'#f6e7c4',t:'PRINGLES',s:'Original',tc:'#fff'},
 mccoys:{k:'bag',b:'#7a1a1a',a:'#f0c43c',t:'McCOY\u2019S',s:'Steak',tc:'#f0c43c'},
 dairymilk:{k:'bar',b:'#5a2a8c',a:'#e9d7ff',t:'DAIRY MILK',tc:'#fff'},
 twix:{k:'bar',b:'#d9a21b',a:'#c91e2a',t:'TWIX',tc:'#fff'},
 snickers:{k:'bar',b:'#2a4fb4',a:'#d22b2b',t:'SNICKERS',tc:'#fff'},
 kitkat:{k:'bar',b:'#d3202a',a:'#fff',t:'KIT KAT',tc:'#fff'},
 mmspack:{k:'bag',b:'#f4cf2b',a:'#6a3a1a',t:'M&M\u2019s',s:'Peanut',tc:'#6a3a1a'},
 galaxy:{k:'bar',b:'#4a2a1c',a:'#d9b36a',t:'GALAXY',tc:'#f1deb0'},
 crunchie:{k:'bar',b:'#e8b21c',a:'#7a2a14',t:'CRUNCHIE',tc:'#7a2a14'}
};
function drawSnack(c,id,cx,base,h){
 const d=SNACKS[id];if(!d)return;
 c.save();c.textAlign='center';
 if(d.k==='bag'){
  const w=h*.72,x=cx-w/2,y=base-h;
  c.fillStyle='#00000045';c.fillRect(x+1,base-1,w,3);
  c.fillStyle=d.b;c.beginPath();c.moveTo(x,y+4);for(let i=0;i<=6;i++)c.lineTo(x+w*i/6,y+(i%2?4:0));c.lineTo(x+w,base-3);for(let i=6;i>=0;i--)c.lineTo(x+w*i/6,base-(i%2?0:3));c.closePath();c.fill();
  c.fillStyle='#ffffff40';c.fillRect(x+w*.08,y+8,w*.08,h-18);
  c.fillStyle=d.a;c.beginPath();c.ellipse(cx,y+h*.55,w*.4,h*.2,0,0,7);c.fill();
  c.fillStyle=d.tc;c.font=`900 ${Math.max(5,h*.17)}px "Barlow Condensed",sans-serif`;c.fillText(d.t,cx,y+h*.28,w*.9);
  if(d.s){c.fillStyle=d.b===('#f1c40f')||d.b==='#f4cf2b'?'#222':'#fff';c.font=`700 ${Math.max(4,h*.09)}px "Barlow Condensed",sans-serif`;c.fillText(d.s,cx,y+h*.57,w*.8)}
 }else if(d.k==='tube'){
  const w=h*.42,x=cx-w/2,y=base-h;
  c.fillStyle='#00000045';c.fillRect(x,base-1,w,2);
  c.fillStyle=d.b;c.fillRect(x,y+h*.06,w,h*.94);c.fillStyle='#e8e2d0';c.fillRect(x-1,y,w+2,h*.07);
  c.fillStyle=d.a;c.beginPath();c.ellipse(cx,y+h*.45,w*.3,h*.13,0,0,7);c.fill();
  c.fillStyle='#ffffff40';c.fillRect(x+w*.1,y+h*.1,w*.1,h*.85);
  c.fillStyle=d.tc;c.font=`900 ${Math.max(4,h*.12)}px "Barlow Condensed",sans-serif`;c.fillText(d.t,cx,y+h*.25,w*.95);
 }else{
  const w=h*.95,hh=h*.42,x=cx-w/2,y=base-hh-1;
  c.fillStyle='#00000045';c.fillRect(x+1,base-1,w,2);
  c.fillStyle=d.b;c.fillRect(x,y,w,hh);
  c.fillStyle=d.a;c.fillRect(x,y+hh*.62,w,hh*.1);
  c.fillStyle='#ffffff40';c.fillRect(x,y,w,hh*.12);
  c.fillStyle=d.tc;c.font=`900 ${Math.max(5,hh*.4)}px "Barlow Condensed",sans-serif`;c.fillText(d.t,cx,y+hh*.5,w*.92);
 }
 c.restore();
}
const SHOP={};
const SHOP_KEYS=['chomp', 'club_trio', 'coke_can', 'crunchie', 'dairymilk', 'doubledecker', 'drpepper', 'fudge', 'mon_absolutely', 'mon_dragon', 'mon_khaos', 'mon_mojuice', 'mon_monster', 'mon_paradise', 'mon_ultraviolet', 'mon_zero', 'picnic', 't_barr', 't_cadet', 't_cluborange', 't_clubrock', 't_coke', 't_cokevanilla', 't_dietcoke', 't_fantalemon', 't_fantaorange', 't_football', 't_lilt', 't_lucozade', 't_pepsi', 't_pepsimax', 't_sanpell', 't_sevenup', 't_sevenupcherry', 't_sprite', 't_tanora', 't_tk', 'tay_chickatees', 'tay_chipsticks', 'tay_hunkybuff', 'tay_hunkycheese', 'tay_hunkysv', 'tay_meanies', 'tay_mighty', 'tay_onion', 'tay_rancheros', 'tay_skips', 'tay_snax', 'tay_taytobacon', 'tay_taytoco', 'tay_taytosv', 'tay_waffles', 'timeout', 'twirl', 'wispa', 'wispagold'];
function drawP(c,k,x,base,h){const im=SHOP[k];if(!im)return 0;const w=h*im.naturalWidth/im.naturalHeight;c.save();c.fillStyle='#0000003a';c.fillRect(x,base-1,w,2);c.drawImage(im,x,base-h,w,h);c.restore();return w}
function packRow(c,list,x0,x1,base,h,gap=1){let x=x0,i=0,guard=0;while(guard++<80){const k=list[i%list.length];const im=SHOP[k];if(!im){i++;if(i>list.length*2)break;continue}const w=h*im.naturalWidth/im.naturalHeight;if(x+w>x1)break;drawP(c,k,x,base,h);x+=w+gap;i++}}
function paintFridge(c,w,h){   // two-door glass-front Coca-Cola display cooler, after the real shop units
 const SCRIPT='%spx Yesteryear,"Brush Script MT","Lucida Handwriting","Snell Roundhand",cursive,serif';
 // satin black cabinet
 const cab=c.createLinearGradient(0,0,w,0);cab.addColorStop(0,'#17191d');cab.addColorStop(.5,'#0c0d10');cab.addColorStop(1,'#17191d');c.fillStyle=cab;c.fillRect(0,0,w,h);
 // illuminated header light box: glowing red perspex, white script, swoosh
 const hh=h*.155;
 const rg=c.createLinearGradient(0,0,0,hh);rg.addColorStop(0,'#ff4a3c');rg.addColorStop(.35,'#e3261d');rg.addColorStop(1,'#a80f0d');
 c.fillStyle='#050607';c.fillRect(2,2,w-4,hh+3);c.fillStyle=rg;c.fillRect(5,4,w-10,hh-3);
 const gl=c.createRadialGradient(w/2,hh*.5,2,w/2,hh*.5,w*.5);gl.addColorStop(0,'rgba(255,200,170,.55)');gl.addColorStop(1,'rgba(255,120,90,0)');c.fillStyle=gl;c.fillRect(5,4,w-10,hh-3);
 c.fillStyle='rgba(255,255,255,.22)';c.fillRect(5,5,w-10,2);   // tube-lit top edge
 c.fillStyle='rgba(0,0,0,.25)';c.fillRect(5,hh+1,w-10,2);
 {const li=SHOP.cokelogo;
  if(li){const lh=hh*.84,lw=lh*li.naturalWidth/li.naturalHeight;c.save();c.shadowColor='rgba(110,0,0,.55)';c.shadowOffsetY=1.5;c.shadowBlur=2;c.drawImage(li,w/2-lw/2,hh*.09,lw,lh);c.restore()}
  else{c.textAlign='center';c.fillStyle='#fff';c.font=SCRIPT.replace('%s',Math.round(h*.125));c.fillText('Coca-Cola',w/2,hh*.78,w*.62)}}
 for(const cx of [w*.085,w*.915]){   // tiny contour bottles at either end of the box
  c.fillStyle='#f4efe4';c.beginPath();c.moveTo(cx-2,hh*.2);c.lineTo(cx+2,hh*.2);c.lineTo(cx+2,hh*.38);c.quadraticCurveTo(cx+7,hh*.5,cx+6,hh*.85);c.lineTo(cx-6,hh*.85);c.quadraticCurveTo(cx-7,hh*.5,cx-2,hh*.38);c.closePath();c.fill()}
 // glass doors
 const dx=[w*.04,w*.515],dw=w*.445,dy=h*.185,dh=h*.69;
 const rows=[
  ['t_coke','t_cokevanilla','t_dietcoke','t_pepsi','t_pepsimax','t_fantalemon','t_fantaorange','drpepper'],
  ['mon_monster','mon_paradise','mon_ultraviolet','mon_zero','mon_absolutely','mon_mojuice','mon_khaos','mon_dragon'],
  ['t_sevenup','t_sevenupcherry','t_sprite','t_tanora','t_lilt','t_lucozade','t_sanpell','t_cluborange','t_clubrock'],
  ['club_trio','t_cadet','t_tk','t_football','t_barr','coke_can','t_cadet','t_tk','t_football']];
 dx.forEach((x0,d)=>{
  // bright white interior with a red liner showing at the edges
  const g=c.createLinearGradient(0,dy,0,dy+dh);g.addColorStop(0,'#f6fafb');g.addColorStop(.6,'#e2eaed');g.addColorStop(1,'#c3cfd4');
  c.fillStyle=g;c.fillRect(x0,dy,dw,dh);
  c.fillStyle='rgba(205,32,26,.55)';c.fillRect(x0,dy,5,dh);c.fillRect(x0+dw-5,dy,5,dh);
  const n=4,rowH=dh/n;
  for(let r=0;r<n;r++){
   const top=dy+r*rowH,base=top+rowH-9;
   packRow(c,rows[(r+d*2)%4].slice(d?3:0,d?9:6).concat(rows[(r+d*2+1)%4]),x0+7,x0+dw-7,base,rowH-14,1.5);
   // chrome wire shelf with its white price strip
   c.fillStyle='#f3f6f7';c.fillRect(x0+2,base,dw-4,2.5);c.fillStyle='rgba(60,70,76,.55)';c.fillRect(x0+2,base+2.5,dw-4,1.5);
   c.fillStyle='#fdfdfb';c.fillRect(x0+4,base+4,dw-8,4);
   c.fillStyle='#d3241d';for(let k=0;k<5;k++)c.fillRect(x0+8+k*(dw-20)/5,base+5,6,2);
   // darkening behind each tier so the shelf above shades the one below
   const sh=c.createLinearGradient(0,top,0,top+rowH*.3);sh.addColorStop(0,'rgba(20,24,28,.30)');sh.addColorStop(1,'rgba(20,24,28,0)');c.fillStyle=sh;c.fillRect(x0+5,top,dw-10,rowH*.3);
  }
  // LED light strips down the door's hinge sides
  c.fillStyle='#ffffff';c.fillRect(x0+(d?dw-8:3),dy+4,3,dh-8);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(x0+(d?dw-12:6),dy+4,4,dh-8);
  // glass: soft diagonal sheen, top glare and a little condensation at the bottom edge
  const sg=c.createLinearGradient(x0,dy,x0+dw,dy+dh);sg.addColorStop(0,'rgba(255,255,255,.22)');sg.addColorStop(.35,'rgba(255,255,255,.04)');sg.addColorStop(.6,'rgba(255,255,255,.14)');sg.addColorStop(1,'rgba(255,255,255,.02)');c.fillStyle=sg;c.fillRect(x0,dy,dw,dh);
  c.fillStyle='rgba(255,255,255,.16)';c.beginPath();c.moveTo(x0+dw*.12,dy);c.lineTo(x0+dw*.34,dy);c.lineTo(x0+dw*.14,dy+dh);c.lineTo(x0+dw*.02,dy+dh);c.closePath();c.fill();
  c.fillStyle='rgba(235,245,250,.5)';for(let i=0;i<46;i++)c.fillRect(x0+6+((i*37)%(dw-12)),dy+dh*.82+((i*53)%100)/100*dh*.16,1,1.5);
  // black door frame, bevelled
  c.strokeStyle='#040506';c.lineWidth=7;c.strokeRect(x0-1,dy-1,dw+2,dh+2);
  c.strokeStyle='rgba(255,255,255,.14)';c.lineWidth=1;c.strokeRect(x0-4,dy-4,dw+8,dh+8);
 });
 // tall black pull handles at the meeting stile, with chrome catch-light
 for(const hx of [w*.489,w*.511]){const hg=c.createLinearGradient(hx-3,0,hx+3,0);hg.addColorStop(0,'#2a2d32');hg.addColorStop(.5,'#6a6f76');hg.addColorStop(1,'#15171a');c.fillStyle=hg;c.fillRect(hx-3,h*.30,6,h*.40)}
 // vented base: black grille with slats, plus kick plate
 const by=h*.885;c.fillStyle='#08090b';c.fillRect(3,by,w-6,h-by-1);
 for(let i=0;i<9;i++){const yy=by+4+i*((h-by-10)/9);c.fillStyle='#000';c.fillRect(w*.08,yy,w*.84,2);c.fillStyle='rgba(120,128,136,.35)';c.fillRect(w*.08,yy+2,w*.84,1)}
 c.fillStyle='rgba(255,255,255,.08)';c.fillRect(3,by,w-6,1.5);
 // brand badge on the base
 c.fillStyle='#c9241d';c.fillRect(w*.04,by+3,w*.06,3);
}
function paintFridgeSide(c,w,h){   // red flank: big white script logo, dewy contour bottle, vented base
 const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#a5081b');g.addColorStop(.5,'#a5081b');g.addColorStop(.75,'#b30a1e');g.addColorStop(1,'#8c0716');c.fillStyle=g;c.fillRect(0,0,w,h);
 const vg=c.createLinearGradient(0,0,0,h);vg.addColorStop(0,'rgba(255,255,255,.12)');vg.addColorStop(.5,'rgba(255,255,255,0)');vg.addColorStop(1,'rgba(0,0,0,.2)');c.fillStyle=vg;c.fillRect(0,0,w,h);
 c.fillStyle='#0b0c0e';c.fillRect(0,0,5,h);c.fillRect(w-5,0,5,h);c.fillRect(0,0,w,4);
 // sheen
 c.fillStyle='rgba(255,255,255,.10)';c.fillRect(w*.52,4,w*.05,h*.88);c.fillStyle='rgba(255,255,255,.05)';c.fillRect(w*.60,4,w*.12,h*.88);
 // the real contour bottle photo (dewy glass, label and reflection) sitting on the same crimson
 const bi=SHOP.cokebottle;
 if(bi){const bh=h*.88,bw=bh*bi.naturalWidth/bi.naturalHeight;c.drawImage(bi,w*.30-bw/2,h*.04,bw,bh)}
 // big vertical white script logo
 {const li=SHOP.cokelogo;c.save();c.translate(w*.72,h*.47);c.rotate(-Math.PI/2);c.textAlign='center';
  if(li){const lw=h*.8,lh=lw*li.naturalHeight/li.naturalWidth;c.shadowColor='rgba(90,0,0,.45)';c.shadowOffsetY=1.5;c.shadowBlur=2;c.drawImage(li,-lw/2,-lh/2,lw,lh)}
  else{c.font=Math.round(w*.36)+'px Yesteryear,cursive,serif';c.fillStyle='#fff';c.fillText('Coca-Cola',0,0,h*.8)}
  c.restore()}
 // vented black base
 const by=h*.90;c.fillStyle='#08090b';c.fillRect(0,by,w,h-by);
 for(let i=0;i<7;i++){c.fillStyle='rgba(120,128,136,.35)';c.fillRect(w*.1,by+3+i*((h-by-6)/7),w*.8,1)}
}
function paintSnacks(c,w,h){
 c.fillStyle='#2a2420';c.fillRect(0,0,w,h);
 c.fillStyle='#8a2220';c.fillRect(0,0,w,h*.11);c.fillStyle='#f3cf7a';c.fillRect(0,h*.11-2,w,2);
 objSign(c,'snack','CRISPS · CHOCOLATE',w/2,h*.056,w*.68,h*.1);signIcon(c,'crisps',w*.12,h*.056,h*.09);signIcon(c,'choc',w*.88,h*.056,h*.09);
 c.fillStyle='#3b3730';c.fillRect(6,h*.12,w-12,h*.84);
 // upper tiers: chocolate bars lying in sloped trays, like a confectionery gondola
 const bars=['crunchie','dairymilk','wispagold','wispa','chomp','twirl','timeout','doubledecker','fudge','picnic'];
 for(let r=0;r<5;r++){
  const base=h*.135+(r+1)*h*.085;
  c.fillStyle='#d0553a';c.fillRect(8,base,w-16,2.5);c.fillStyle='#e9795a';c.fillRect(8,base,w-16,1);
  for(let k=0;k<2;k++){
   const list=bars.slice((r*2+k*3)%10).concat(bars.slice(0,(r*2+k*3)%10));
   packRow(c,list,10+k*(w-20)/2,10+(k+1)*(w-20)/2-3,base,h*.072,1)
  }
 }
 // lower bays: crisp bags in two rows
 const bags=['tay_taytoco','tay_taytosv','tay_taytobacon','tay_hunkybuff','tay_hunkysv','tay_hunkycheese','tay_skips','tay_snax','tay_chipsticks','tay_mighty','tay_meanies','tay_onion','tay_rancheros','tay_waffles','tay_chickatees'];
 for(let r=0;r<2;r++){
  const base=h*.62+(r+1)*h*.172;
  c.fillStyle='#d0553a';c.fillRect(8,base,w-16,2.5);c.fillStyle='#e9795a';c.fillRect(8,base,w-16,1);
  packRow(c,bags.slice(r*7).concat(bags.slice(0,r*7)),10,w-10,base,h*.165,1.5)
 }
 c.fillStyle='#191512';c.fillRect(0,h*.96,w,h*.04)
}
const hi=(fn,H=256)=>texture(512,Math.round(H*2),(c,w,h)=>{c.scale(2,2);fn(c,256,H);noise(c,256,H,2600,.10)});
const fridge=hi(paintFridge), fridgeSide=hi(paintFridgeSide), snackShelf=hi(paintSnacks,148);
function repaintFood(){for(const [cv,fn,H] of [[fridge,paintFridge,256],[fridgeSide,paintFridgeSide,256],[snackShelf,paintSnacks,148]]){const c=cv.getContext('2d');c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,256,H);fn(c,256,H);noise(c,256,H,2600,.10)}invalidate()}
{const im=new Image();im.onload=()=>{SHOP.cokebottle=im;repaintFood()};im.src='art/shop/cokebottle.jpg'}
{const im=new Image();im.onload=()=>{SHOP.cokelogo=im;repaintFood()};im.src='art/shop/cokelogo.png'}
if(document.fonts&&document.fonts.load){const ff=()=>document.fonts.load('40px Yesteryear').then(repaintFood).catch(()=>{});ff();addEventListener('xvfonts',ff)}
for(const k of SHOP_KEYS){const im=new Image();im.onload=()=>{SHOP[k]=im;repaintFood()};im.src='art/shop/'+k+'.png'}
for(const name of ['coke','sevenup','tayto','taytosv','monster','twix','cadbury','mmspack']){
 const im=new Image();im.onload=()=>{prod[name]=im;repaintFood()};
 im.src={coke:'art/snacks/cut/coke.png',sevenup:'art/snacks/cut/sevenup.png',tayto:'art/snacks/cut/tayto.png',taytosv:'art/snacks/cut/tayto-sv.png',monster:'art/snacks/cut/monster.png',twix:'art/snacks/cut/twix.png',cadbury:'art/snacks/cut/cadbury.png',mmspack:'art/snacks/cut/mms-pack.png'}[name];
}
// Hanging aisle banners. Each one names the two bays either side of the walkway.
// text fitted by shrinking the type size (never squashed sideways), with a dark outline so it stays crisp when the sign is small
function fitText(c,str,x,y,maxW,size,weight,fill,line,face){
 const FN=face?`'${face}',${SIGN_FONT}`:SIGN_FONT,wt=face?'400':weight;let sz=size;c.font=`${wt} ${sz}px ${FN}`;
 while(sz>10&&c.measureText(str).width>maxW){sz-=2;c.font=`${wt} ${sz}px ${FN}`}
 c.lineJoin='round';c.lineWidth=Math.max(3,sz*.14);c.strokeStyle=line||'#170f0c';c.strokeText(str,x,y);c.fillStyle=fill;c.fillText(str,x,y)
}
// category lettering that stands off the board: extruded dark layers, a soft drop shadow beneath, a bolder gradient face and a highlight edge
function popText(c,str,x,y,maxW,size,weight,fill,line,face){
 const FN=face?`'${face}',${SIGN_FONT}`:SIGN_FONT,wt=face?'400':weight;let sz=size;c.font=`${wt} ${sz}px ${FN}`;
 while(sz>10&&c.measureText(str).width>maxW){sz-=2;c.font=`${wt} ${sz}px ${FN}`}
 const st=Math.max(.9,sz*.034),ink=line||'#170f0c',lw=Math.max(3,sz*.2);
 c.save();c.lineJoin='round';c.miterLimit=2;c.strokeStyle=ink;c.lineWidth=lw;
 c.shadowColor='rgba(0,0,0,.8)';c.shadowBlur=Math.max(3,sz*.2);c.shadowOffsetX=st*2.2;c.shadowOffsetY=st*3.2;c.strokeText(str,x+st*3,y+st*3);   // soft cast shadow
 c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetX=0;c.shadowOffsetY=0;
 for(let i=3;i>=1;i--){c.fillStyle='#3b0f0a';c.strokeStyle='#3b0f0a';c.strokeText(str,x+st*i,y+st*i);c.fillText(str,x+st*i,y+st*i)}   // extruded side
 c.strokeStyle=ink;c.strokeText(str,x,y);
 const g=c.createLinearGradient(0,y-sz*.5,0,y+sz*.5);g.addColorStop(0,'#fffdf0');g.addColorStop(.45,fill);g.addColorStop(1,'#e2a94a');
 c.fillStyle=g;c.strokeStyle=fill;c.lineWidth=Math.max(1,sz*.05);c.strokeText(str,x,y);c.fillText(str,x,y);   // a little extra weight
 c.fillStyle='rgba(255,255,255,.35)';c.save();c.beginPath();c.rect(x-maxW,y-sz*.55,maxW*2,sz*.16);c.clip();c.fillText(str,x,y-1);c.restore();
 c.restore()
}
// drawn (not a font glyph) so phones can't swap in a coloured emoji arrow: dir 0 left, 1 right, 2 down
function arrowShape(c,x,y,s,dir){
 c.save();c.translate(x,y);c.rotate(dir===0?Math.PI:dir===2?Math.PI/2:0);
 c.beginPath();c.moveTo(s*.55,0);c.lineTo(s*.02,-s*.5);c.lineTo(s*.02,-s*.2);c.lineTo(-s*.55,-s*.2);c.lineTo(-s*.55,s*.2);c.lineTo(s*.02,s*.2);c.lineTo(s*.02,s*.5);c.closePath();
 c.lineJoin='round';c.lineWidth=Math.max(3,s*.12);c.strokeStyle='#170f0c';c.stroke();c.fillStyle='#ffd45c';c.fill();c.restore()
}
// one board per category: its own icon, name and an arrow towards that bay
function bayTex(name,dir,code){
 return texture(320,60,(c,w,h)=>{
  c.fillStyle='#170f0c';c.fillRect(0,0,w,h);c.fillStyle='#8f2f28';c.fillRect(4,4,w-8,h-8);
  c.fillStyle='#e7bd61';c.fillRect(4,4,w-8,3);c.fillRect(4,h-7,w-8,3);
  c.fillStyle='rgba(255,255,255,.07)';c.fillRect(4,7,w-8,h*.22);
  c.textBaseline='middle';c.textAlign='center';
  const room=w-104,cx=dir<0?w/2+26:w/2-26,y=h/2+1;
  const renamed=code in bayBrand,brand=renamed?bayBrand[code]:name==='TRAKT'?'T':name==='LETTERBOXD'?'L':null;
  if(brand||renamed)brandLine(c,name,cx,y,room,40,'900','#ffe9bb',brand,34);   /* a personal bay never shows the old genre's icon */
  else iconLine(c,name,cx,y,room,40,'900','#ffe9bb',code,34);
  arrowShape(c,dir<0?34:w-34,h/2+1,40,dir<0?0:1)
 })
}
const stremioLogo=new Image();let stremioReady=false;
stremioLogo.onload=()=>{stremioReady=true;try{paintTvSign()}catch{}};stremioLogo.src='art/stremio-logo.jpg?v=1';
let tvSignCv=null;
function paintTvSign(){
 if(!tvSignCv)return;const c=tvSignCv.getContext('2d'),w=tvSignCv.width,h=tvSignCv.height;
 c.clearRect(0,0,w,h);c.fillStyle='#170f0c';c.fillRect(0,0,w,h);c.fillStyle='#1c5fa8';c.fillRect(6,6,w-12,h-12);
 c.fillStyle='#ffd45c';c.fillRect(6,6,w-12,4);c.fillRect(6,h-10,w-12,4);
 c.textAlign='center';c.textBaseline='middle';fitText(c,'WATCH A MOVIE NOW',232,h/2+3,300,60,'900','#fff','#0b2c52');
 arrowShape(c,48,h/2+2,62,2);
 // black plaque carrying the Stremio logo on the right
 c.fillStyle='#0a0a0c';c.fillRect(398,22,164,h-44);c.fillStyle='#ffd45c';c.fillRect(398,22,164,2);c.fillRect(398,h-24,164,2);
 if(stremioReady)c.drawImage(stremioLogo,404,30,152,h-60)
}
function tvSignTex(){tvSignCv=texture(576,128,()=>{});paintTvSign();return tvSignCv}
function signTex(left,right,label){
 // 4.5 : 1 board, art fills the whole face so it can be mapped 1:1 onto a real double-sided sign
 return texture(576,128,(c,w,h)=>{
  c.fillStyle='#170f0c';c.fillRect(0,0,w,h);
  c.fillStyle='#8f2f28';c.fillRect(6,6,w-12,h-12);
  c.fillStyle='#e7bd61';c.fillRect(6,6,w-12,4);c.fillRect(6,h-10,w-12,4);
  c.fillStyle='#ffe9bb';c.font='900 44px "Barlow Condensed",sans-serif';c.textAlign='center';
  c.fillText(label,w/2,66,w-40);
  c.fillStyle='#f6d79a';c.font='700 26px "Barlow Condensed",sans-serif';
  c.textAlign='left';c.fillText('◀ '+left,20,106,w*.44);
  c.textAlign='right';c.fillText(right+' ▶',w-20,106,w*.44);
 })
}
const counterOld=themedTex(256,256,(c,w,h)=>{
 c.drawImage(wood,0,0);c.fillStyle='#252426';c.fillRect(0,0,w,19);c.fillStyle='#995136';c.fillRect(0,19,w,16);c.fillStyle='#d3985f';c.fillRect(0,17,w,3);c.fillStyle='#361f19';c.fillRect(15,49,w-30,h-73);c.fillStyle='#5b352a';c.fillRect(19,53,w-38,h-81);c.fillStyle='#9c4a36';c.fillRect(22,57,w-44,h-89);for(let x=24;x<w-24;x+=7){c.fillStyle='#bf715743';c.fillRect(x,65,2,h-103)}
 objSign(c,'popcorn','POPCORN',128,127,168,46);signIcon(c,'popcorn',128,80,40);c.fillStyle='#272326';c.fillRect(0,242,w,14);noise(c,w,h,7500,.22)
});

/* Counter: low wooden bar, per-cell faces sized to the real 3:1 proportions so nothing is stretched. */
const counterFront=themedTex(384,128,(c,w,h)=>{
 c.drawImage(wood,0,0,w,h);c.fillStyle='#2a1a14';c.fillRect(0,0,w,10);c.fillStyle='#d3985f';c.fillRect(0,9,w,3);
 c.fillStyle='#361f19';c.fillRect(14,22,w-28,h-34);c.fillStyle='#5b352a';c.fillRect(18,26,w-36,h-42);c.fillStyle='#9c4a36';c.fillRect(21,29,w-42,h-48);
 for(let x=24;x<w-24;x+=8){c.fillStyle='#bf715740';c.fillRect(x,32,2,h-54)}
 objSign(c,'popcorn','POPCORN',w/2,61,w*.48,36);signIcon(c,'popcorn',w*.26-28,61,34);signIcon(c,'popcorn',w*.74+28,61,34);
 c.fillStyle='#1f1614';c.fillRect(0,h-9,w,9);noise(c,w,h,3000,.2)
});
const counterBack=texture(384,128,(c,w,h)=>{
 c.drawImage(wood,0,0,w,h);c.fillStyle='#2a1a14';c.fillRect(0,0,w,8);c.fillStyle='#d3985f';c.fillRect(0,7,w,3);
 c.fillStyle='#1d1411';c.fillRect(14,22,w-28,h-40);c.fillStyle='#3b2a22';c.fillRect(14,h*.56,w-28,5);c.fillStyle='#5b4333';c.fillRect(14,h*.56,w-28,2);
 for(let i=0;i<9;i++){c.fillStyle=['#2b3a4d','#57302a','#4a4436'][i%3];c.fillRect(24+i*38,h*.56-26,26,26)}
 c.fillStyle='#1f1614';c.fillRect(0,h-9,w,9);noise(c,w,h,2500,.2)
});
const counterTop=texture(128,128,(c,w,h)=>{c.drawImage(wood,0,0,w,h);c.fillStyle='#d3985f55';c.fillRect(0,0,w,h);c.fillStyle='#3b241a55';for(let i=0;i<5;i++)c.fillRect(0,12+i*25,w,2);noise(c,w,h,1200,.15)});
const tillTex=texture(64,64,(c,w,h)=>{c.fillStyle='#262a30';c.fillRect(0,0,w,h);c.fillStyle='#3b4048';c.fillRect(0,0,w,12);c.fillStyle='#7fd3c6';c.fillRect(8,16,w-16,16);c.fillStyle='#14181d';for(let i=0;i<6;i++)c.fillRect(8+i*8,40,6,8);noise(c,w,h,200,.15)});
const wireTex=texture(8,8,(c,w,h)=>{c.fillStyle='#9aa0a4';c.fillRect(0,0,w,h)});
const edgeTex=texture(8,8,(c,w,h)=>{c.fillStyle='#2a1a14';c.fillRect(0,0,w,h)});
const topping=themedTex(256,256,(c,w,h)=>{
 c.fillStyle='#151b20';c.fillRect(0,0,w,h);c.fillStyle='#6c362f';c.fillRect(18,13,220,224);c.fillStyle='#b74735';c.fillRect(24,15,208,34);objSign(c,'popcorn','HOT POPCORN',128,32,150,32);signIcon(c,'popcorn',36,32,30);signIcon(c,'popcorn',220,32,30);
 c.fillStyle='#b99b6240';c.fillRect(30,51,196,139);for(let i=0;i<400;i++){const x=32+rng()*193,y=117+rng()*80;if(y<145+Math.cos(x*.03)*20+rng()*16)continue;c.fillStyle=['#e5b656','#fee498','#cf9453','#fff0be'][i%4];c.beginPath();c.ellipse(x,y,2+rng()*5,2+rng()*5,0,0,PI*2);c.fill()}
 c.fillStyle='#ffef9d40';c.fillRect(34,55,8,130);c.fillRect(205,57,4,127);c.fillStyle='#6c342c';c.fillRect(23,193,211,39);c.fillStyle='#f4d59a';letters(c,'FRESH  •  SALTED',128,218,19,190);noise(c,w,h,5000,.28)
});
const bench=texture(256,256,(c,w,h)=>{
 grad(c,w,h,['#5a403d','#80504b','#522f31','#381f28','#231c20']);for(let i=0;i<14;i++){c.strokeStyle=i%2?'#2d1e22':'#926056';c.strokeRect(i*23-9,13,21,232)}c.fillStyle='#a57564';c.fillRect(0,30,w,5);c.fillStyle='#261d24';c.fillRect(0,214,w,20);c.fillStyle='#7c664e';c.fillRect(8,234,29,22);c.fillRect(219,234,29,22);noise(c,w,h,16000,.32)
});
const coffee=texture(256,256,(c,w,h)=>{c.drawImage(wood,0,0);c.fillStyle='#b27a51';c.fillRect(0,7,w,21);c.fillStyle='#2c2024';c.fillRect(19,31,218,163);c.fillStyle='#62443b';c.fillRect(17,27,29,229);c.fillRect(210,27,28,229);noise(c,w,h,1900,.2)});
const wire=(c,w,h,scale=1)=>{
 const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#12100f');g.addColorStop(.55,'#241d18');g.addColorStop(1,'#0b0a09');
 c.fillStyle=g;c.fillRect(0,0,w,h);
 // shallow pile of sleeved DVDs lying inside the basket
 for(let i=0;i<26;i++){const x=rng()*w,y=h*.28+rng()*h*.55,a=-.35+rng()*.7,ww=w*.10+rng()*w*.05,hh=h*.10+rng()*h*.06;
  c.save();c.translate(x,y);c.rotate(a);c.fillStyle=['#2b3a4d','#57302a','#27303a','#4a4436','#1f2b33'][i%5];c.fillRect(-ww/2,-hh/2,ww,hh);
  c.fillStyle='#d9cba6';c.fillRect(-ww/2+1,-hh/2+1,ww-2,hh*.16);c.restore()}
 // galvanised wire mesh
 const step=26*scale;
 c.lineCap='round';
 for(let x=-h;x<w+h;x+=step){
  c.strokeStyle='#4c5257';c.lineWidth=2.1*scale;c.beginPath();c.moveTo(x,h);c.lineTo(x+h,0);c.stroke();
  c.strokeStyle='#8d949a';c.lineWidth=1.05*scale;c.beginPath();c.moveTo(x,h);c.lineTo(x+h,0);c.stroke();
  c.strokeStyle='#3b4145';c.lineWidth=2.1*scale;c.beginPath();c.moveTo(x,0);c.lineTo(x+h,h);c.stroke();
  c.strokeStyle='#7b8288';c.lineWidth=1.05*scale;c.beginPath();c.moveTo(x,0);c.lineTo(x+h,h);c.stroke();
 }
 // horizontal rails: the raycaster samples one texture column per screen
 // pixel, so these are what actually read as a cage at a distance.
 for(const ry of [.26,.52,.78]){
  const yy=h*ry;
  c.fillStyle='#3a4045';c.fillRect(0,yy-1,w,4*scale);
  for(let x=0;x<w;x+=18*scale){c.fillStyle='#a7aeb3';c.fillRect(x,yy,13*scale,1.6*scale);c.fillStyle='#5c6267';c.fillRect(x+13*scale,yy,3*scale,1.6*scale)}
 }
 // rim and corner posts
 c.fillStyle='#9aa1a6';c.fillRect(0,0,w,9*scale);c.fillStyle='#63696e';c.fillRect(0,9*scale,w,3*scale);
 c.fillStyle='#aeb5ba';c.fillRect(0,0,7*scale,h);c.fillRect(w-7*scale,0,7*scale,h);
 c.fillStyle='#585e63';c.fillRect(3*scale,0,2*scale,h);c.fillRect(w-5*scale,0,2*scale,h);
 c.fillStyle='#c9d0d5';c.fillRect(0,0,w,2*scale);
 // hanging price plate (sized for the real 3:1 face so text is large and undistorted)
 c.fillStyle='#8f2f28';c.fillRect(w*.10,h*.28,w*.80,h*.46);c.fillStyle='#e6bd61';c.fillRect(w*.10,h*.28,w*.80,3*scale);c.fillRect(w*.10,h*.74-3*scale,w*.80,3*scale);
 c.fillStyle='#ffedbb';c.font=`800 ${Math.round(h*.21)}px "Barlow Condensed",sans-serif`;c.textAlign='center';c.fillText('BARGAIN BASKET',w/2,h*.50,w*.74);
 c.font=`700 ${Math.round(h*.12)}px "Barlow Condensed",sans-serif`;c.fillStyle='#f7d795';c.fillText('2 FOR €5  ·  ALL DISCS',w/2,h*.67,w*.74);
}
const binFace=texture(768,250,(c,w,h)=>wire(c,w,h,1.5));
// Seen from standing height, the open top of the wire basket: a dark floor of
// wires with discs lying on it. Kept shallow so nothing towers over the rim.
const binInside=texture(512,96,(c,w,h)=>{
 c.fillStyle='#0a0e13';c.fillRect(0,0,w,h);
 c.strokeStyle='#8e97a25e';c.lineWidth=2;
 for(let x=-24;x<w+24;x+=24){c.beginPath();c.moveTo(x,0);c.lineTo(x+8,h);c.stroke()}
 for(let y=4;y<h;y+=20){c.beginPath();c.moveTo(0,y);c.lineTo(w,y+5);c.stroke()}
 const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#03050aea');g.addColorStop(1,'#0e141b1a');
 c.fillStyle=g;c.fillRect(0,0,w,h)
});
const binRim=texture(512,16,(c,w,h)=>{
 c.fillStyle='#0d1116';c.fillRect(0,0,w,h);
 c.fillStyle='#c3ccd6';c.fillRect(0,0,w,2);
 c.fillStyle='#6d7681';c.fillRect(0,2,w,4);
 c.fillStyle='#20262d';c.fillRect(0,6,w,4)
});
const binEnd=texture(128,128,(c,w,h)=>{
 wire(c,w,h,.62);
 // side view of the open basket so all sides read consistently
 c.fillStyle='#0a0e13';c.fillRect(18,38,92,48);
 c.strokeStyle='#8e97a288';c.lineWidth=1.5;
 for(let i=0;i<5;i++){c.beginPath();c.moveTo(22+i*18,40);c.lineTo(22+i*18,84);c.stroke()}
 // a couple of disc edges visible inside
 for(let i=0;i<4;i++){c.fillStyle='#1a222c';c.fillRect(28+i*20,52,14,18);c.fillStyle='#e6c47c66';c.fillRect(28+i*20,52,14,2)}
 c.fillStyle='#8f2f28';c.fillRect(10,92,108,28);c.fillStyle='#ffe9b0';c.font='800 13px "Barlow Condensed",sans-serif';c.textAlign='center';c.fillText('ALL DISCS',64,108,98);c.fillText('2 FOR €5',64,120,98)
});
const RAISE=.12;   // roof raised: the extra wall height goes to the category banner band
// One profile shared by the end caps and the dividers between bays: [distance in from the front/back edge, fraction of height]. Gentle taper that follows the layered DVD tiers.
const CAP_PROFILES={layered:Array.from({length:25},(_,k)=>{const q=k/24;return[q*.5,1-Math.pow(Math.max(0,1-Math.pow(1-q,2.1)),1/2.1)]}),steep:[[0,1],[.4,0]],straight:[[0,1],[.2,0]]};   // layered: thick, convex taper that rounds off into the top
let capProf=CAP_PROFILES.layered;window.xvSetCapProfile=n=>{if(CAP_PROFILES[n]){capProf=CAP_PROFILES[n];invalidate&&invalidate()}};
function navySide(x,ya,yb,e){   // the banner's visible end: a bevelled, thick side face (lit rim on the arch, light-to-dark depth shading, shadow where it meets the cap), shared by end caps and dividers
 const k=clamp(e/.2,0,1),hgt=yb-ya;if(hgt<=0)return;
 const bg=ctx.createLinearGradient(0,ya,0,yb);bg.addColorStop(0,`rgb(${(64-k*30)|0},${(76-k*36)|0},${(116-k*54)|0})`);bg.addColorStop(.45,`rgb(${(40-k*14)|0},${(47-k*16)|0},${(70-k*26)|0})`);bg.addColorStop(1,'rgb(12,15,24)');
 ctx.fillStyle=bg;ctx.fillRect(x,ya,1,hgt);
 const rim=Math.max(1,Math.min(3,hgt*.07));ctx.fillStyle='rgba(4,6,14,.6)';ctx.fillRect(x,Math.max(0,ya-1),1,1);ctx.fillStyle='rgba(140,160,215,.34)';ctx.fillRect(x,ya,1,rim);   // dark hairline outside the curve so it never melts into a bright ceiling light
 ctx.fillStyle='rgba(4,6,14,.45)';ctx.fillRect(x,ya+rim,1,Math.max(1,rim*.6));   // lit top rim + its shadow
 if(e<.02){ctx.fillStyle='rgba(170,190,240,.2)';ctx.fillRect(x,ya,1,hgt)}   // outer vertical bevel
 ctx.fillStyle='rgba(0,0,0,.4)';ctx.fillRect(x,Math.max(ya,yb-Math.max(2,hgt*.06)),1,Math.max(2,hgt*.06))   // contact shadow on the cap below
}
function capOuter(e){const q=e/.2;return q>=1?0:.2*(1-Math.sqrt(Math.max(0,1-(1-q)*(1-q))))}   // rounded top corners of the dark backing behind the cap
function capShape(e){let f=0;const P=capProf;if(e<=0)f=1;else if(e>=P[P.length-1][0])f=0;else for(let k=1;k<P.length;k++){const a=P[k-1],b=P[k];if(e<=b[0]){f=b[0]===a[0]?b[1]:a[1]+(b[1]-a[1])*(e-a[0])/(b[0]-a[0]);break}}
 const w=P[P.length-1][0];return{cutF:f*1.12-.12,lip:e>=w-.05&&f>.08}}
const TIERS=[[0,.152,.31],[.152,.336,.295],[.336,.520,.28],[.520,.704,.265],[.704,.888,.25],[.888,1,.25]];   // shelves step back only slightly, so every case reads the same size at any distance
const GEOP=Array.from({length:TIERS.length},()=>({f0:0,f1:0,top:0,h:0,u:0,ur:0,out:false,wx:0}));
const shelfPanel=texture(128,256,(c,w,h)=>{   // real-wood end panel: same world-space mapping from both sides
 c.drawImage(woodC,0,0,w,h);
 const vg=c.createLinearGradient(0,0,0,h);vg.addColorStop(0,'rgba(255,226,170,.10)');vg.addColorStop(.5,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(30,16,8,.22)');c.fillStyle=vg;c.fillRect(0,0,w,h);
 c.fillStyle='rgba(40,22,10,.30)';c.fillRect(0,128,w,1);c.fillStyle='#4a3220';c.fillRect(0,h-21,w,21);c.fillStyle='#7a5a38';c.fillRect(0,h-21,w,2)});
// small flat genre icons in the same gold-on-dark outline as the sign arrows (drawn, so phones can't swap in coloured emoji)
function genreIcon(c,code,x,y,sz){
 c.save();c.translate(x,y);c.scale(sz,sz);c.lineJoin='round';c.lineCap='round';
 const GOLD='#ffd45c',INK='#170f0c',RED='#c0392b',CREAM='#f4efe0';
 const fin=(col=GOLD)=>{c.lineWidth=.13;c.strokeStyle=INK;c.stroke();c.fillStyle=col;c.fill()};
 const line=(w=.1,col=INK)=>{c.lineWidth=w;c.strokeStyle=col;c.stroke()};
 const star=(n,ro,ri,rot=-Math.PI/2)=>{c.beginPath();for(let i=0;i<n*2;i++){const r=i%2?ri:ro,a=rot+i*Math.PI/n;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath()};
 const dot=(px,py,r,col=INK)=>{c.beginPath();c.arc(px,py,r,0,7);c.fillStyle=col;c.fill()};
 const heart=(cx,cy,s)=>{c.beginPath();c.moveTo(cx,cy+.42*s);c.bezierCurveTo(cx-.7*s,cy-.02*s,cx-.4*s,cy-.5*s,cx,cy-.2*s);c.bezierCurveTo(cx+.4*s,cy-.5*s,cx+.7*s,cy-.02*s,cx,cy+.42*s);c.closePath()};
 const mask=col=>{c.beginPath();c.moveTo(-.4,-.42);c.quadraticCurveTo(0,-.52,.4,-.42);c.quadraticCurveTo(.48,.2,0,.46);c.quadraticCurveTo(-.48,.2,-.4,-.42);c.closePath();fin(col)};
 switch(code){
 case 'A':c.beginPath();c.moveTo(-.48,-.2);c.lineTo(.4,-.2);c.lineTo(.4,0);c.lineTo(.14,0);c.lineTo(.1,.1);c.lineTo(.2,.44);c.lineTo(-.04,.44);c.lineTo(-.12,.1);c.lineTo(-.3,.1);c.lineTo(-.3,0);c.lineTo(-.48,0);c.closePath();fin('#9aa4ae');c.save();c.translate(.46,-.3);star(6,.15,.06);c.fillStyle=RED;c.fill();c.restore();break;
 case 'E':c.beginPath();c.moveTo(-.46,-.34);c.lineTo(-.15,-.42);c.lineTo(.15,-.34);c.lineTo(.46,-.4);c.lineTo(.4,.38);c.lineTo(.1,.44);c.lineTo(-.15,.36);c.lineTo(-.42,.42);c.closePath();fin('#f2d89a');c.setLineDash([.07,.08]);c.beginPath();c.moveTo(-.32,.26);c.quadraticCurveTo(-.05,.3,-.02,.05);c.quadraticCurveTo(0,-.12,.2,-.14);line(.06,RED);c.setLineDash([]);c.beginPath();c.moveTo(.14,-.22);c.lineTo(.28,-.06);c.moveTo(.28,-.22);c.lineTo(.14,-.06);line(.09,RED);break;
 case 'W':star(5,.52,.3);fin();dot(-.11,-.04,.06);dot(.11,-.04,.06);c.beginPath();c.arc(0,.04,.14,.2,Math.PI-.2);line(.07);break;
 case 'C':mask('#ff5a4e');c.beginPath();c.arc(-.16,-.1,.1,Math.PI+.4,-.4);line(.07);c.beginPath();c.arc(.16,-.1,.1,Math.PI+.4,-.4);line(.07);c.beginPath();c.moveTo(-.22,.08);c.quadraticCurveTo(0,.4,.22,.08);c.closePath();c.fillStyle=INK;c.fill();break;
 case 'D':mask(CREAM);c.beginPath();c.arc(-.16,-.08,.1,.4,Math.PI-.4);line(.07);c.beginPath();c.arc(.16,-.08,.1,.4,Math.PI-.4);line(.07);c.beginPath();c.arc(0,.34,.17,Math.PI+.4,-.4);line(.08);break;
 case 'X':c.beginPath();c.ellipse(0,.12,.5,.1,0,0,7);fin('#59606a');c.beginPath();c.arc(0,.1,.3,Math.PI,0);fin('#59606a');c.beginPath();c.rect(-.3,.0,.6,.08);c.fillStyle=RED;c.fill();c.beginPath();c.moveTo(-.44,.38);c.lineTo(.06,.38);line(.07,'#8a5a2b');c.beginPath();c.rect(.04,.3,.18,.16);fin('#8a5a2b');break;
 case 'G':c.beginPath();c.moveTo(-.18,.22);c.lineTo(-.34,.5);c.moveTo(.0,.22);c.lineTo(.0,.5);c.moveTo(.18,.22);c.lineTo(.34,.5);line(.08);c.beginPath();c.arc(-.16,-.3,.17,0,7);fin('#9aa4ae');c.beginPath();c.arc(.12,-.3,.17,0,7);fin('#9aa4ae');c.beginPath();c.rect(-.42,-.1,.6,.34);fin('#59606a');c.beginPath();c.moveTo(.18,-.02);c.lineTo(.46,-.12);c.lineTo(.46,.26);c.lineTo(.18,.16);c.closePath();fin();break;
 case 'F':for(const sx of [-.22,.22]){dot(sx,-.3,.14,INK);dot(sx,-.3,.09,GOLD);c.beginPath();c.moveTo(sx-.14,.0);c.quadraticCurveTo(sx,-.1,sx+.14,.0);c.lineTo(sx+.12,.42);c.lineTo(sx-.12,.42);c.closePath();fin()}dot(0,.06,.11,INK);dot(0,.06,.07,'#ff8fa0');c.beginPath();c.rect(-.08,.14,.16,.3);fin('#ff8fa0');break;
 case 'S':c.beginPath();c.ellipse(0,.32,.5,.12,0,0,7);fin('#5a66b8');c.beginPath();c.moveTo(-.4,.3);c.lineTo(-.04,-.48);c.quadraticCurveTo(.14,-.34,.2,-.1);c.lineTo(.4,.3);c.quadraticCurveTo(0,.2,-.4,.3);c.closePath();fin('#5a66b8');dot(-.04,-.02,.05,GOLD);dot(.1,.14,.04,GOLD);dot(-.16,.18,.04,GOLD);break;
 case 'B':c.beginPath();c.ellipse(0,-.28,.3,.22,0,Math.PI,0);fin(RED);c.beginPath();c.moveTo(-.38,.42);c.lineTo(-.38,.0);c.arc(0,.0,.38,Math.PI,0);c.lineTo(.38,.42);c.lineTo(.2,.42);c.lineTo(.18,.14);c.lineTo(-.18,.14);c.lineTo(-.2,.42);c.closePath();fin();c.beginPath();c.rect(-.18,-.02,.36,.1);c.fillStyle=INK;c.fill();break;
 case 'H':c.beginPath();c.arc(0,-.1,.36,0,7);fin(CREAM);c.beginPath();c.rect(-.2,.12,.4,.3);fin(CREAM);dot(-.15,-.1,.1);dot(.15,-.1,.1);c.beginPath();c.moveTo(0,.04);c.lineTo(-.05,.12);c.lineTo(.05,.12);c.closePath();c.fillStyle=INK;c.fill();c.beginPath();c.moveTo(-.07,.26);c.lineTo(-.07,.42);c.moveTo(.07,.26);c.lineTo(.07,.42);line(.05);break;
 case 'M':c.beginPath();c.ellipse(-.22,.3,.17,.12,-.4,0,7);fin();c.beginPath();c.ellipse(.2,.2,.17,.12,-.4,0,7);fin();c.beginPath();c.moveTo(-.1,.28);c.lineTo(-.1,-.34);c.lineTo(.32,-.44);c.lineTo(.32,.16);line(.09);c.beginPath();c.moveTo(-.1,-.34);c.lineTo(.32,-.44);c.lineTo(.32,-.24);c.lineTo(-.1,-.14);c.closePath();fin();break;
 case 'Y':c.beginPath();c.arc(-.08,-.08,.3,0,7);fin('#bfe3ff');c.beginPath();c.moveTo(.14,.14);c.lineTo(.42,.42);line(.2,INK);c.beginPath();c.moveTo(.14,.14);c.lineTo(.42,.42);line(.08,GOLD);c.fillStyle=INK;c.font=`900 .42px ${SIGN_FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText('?',-.08,-.06);break;
 case 'R':heart(.1,-.1,.75);fin('#ff9aaa');heart(-.08,.06,.75);fin('#ff4a5a');c.beginPath();c.moveTo(-.5,.42);c.lineTo(.46,-.42);line(.07);c.beginPath();c.moveTo(.5,-.46);c.lineTo(.3,-.4);c.lineTo(.44,-.26);c.closePath();c.fillStyle=INK;c.fill();break;
 case 'N':dot(-.38,-.34,.03,GOLD);dot(.4,.36,.03,GOLD);dot(.36,-.38,.03,GOLD);c.beginPath();c.arc(0,0,.28,0,7);fin('#e8944a');c.beginPath();c.ellipse(0,.02,.52,.14,-.4,0,7);line(.17,INK);c.beginPath();c.ellipse(0,.02,.52,.14,-.4,0,7);line(.08,GOLD);break;
 case 'K':c.beginPath();c.rect(-.45,-.12,.9,.54);fin();c.beginPath();c.moveTo(-.45,-.4);c.lineTo(.45,-.4);c.lineTo(.45,-.16);c.lineTo(-.45,-.16);c.closePath();fin(CREAM);for(const i of [-.28,0,.28]){c.beginPath();c.moveTo(i-.08,-.4);c.lineTo(i+.08,-.16);line(.1)}break;
 case 'Z':c.save();c.rotate(.75);c.beginPath();c.rect(-.07,.08,.14,.4);fin('#59606a');c.beginPath();c.moveTo(-.1,.1);c.lineTo(-.1,-.3);c.quadraticCurveTo(-.08,-.46,.1,-.56);c.lineTo(.1,.1);c.closePath();fin('#e8eef2');c.restore();dot(-.42,.34,.05,RED);dot(-.36,.46,.035,RED);break;
 case 'V':case 'P':c.beginPath();c.moveTo(-.2,-.48);c.lineTo(0,-.28);c.lineTo(.2,-.48);line(.08,GOLD);c.beginPath();c.rect(-.46,-.28,.92,.7);fin();c.beginPath();c.rect(-.36,-.18,.56,.5);c.fillStyle='#243044';c.fill();dot(.33,-.02,.05,RED);dot(.33,.16,.05,RED);break;
 case 'Q':c.beginPath();c.rect(.1,-.2,.4,.08);fin('#6b7a45');c.beginPath();c.rect(-.2,-.28,.4,.22);fin('#6b7a45');c.beginPath();c.rect(-.42,-.08,.84,.2);fin('#6b7a45');c.beginPath();c.rect(-.5,.12,1,.28);fin('#4b5830');for(const i of [-.32,-.1,.12,.34])dot(i,.26,.07,GOLD);break;
 case 'J':c.beginPath();c.moveTo(-.26,.14);c.quadraticCurveTo(-.32,-.32,-.1,-.34);c.quadraticCurveTo(0,-.2,.1,-.34);c.quadraticCurveTo(.32,-.32,.26,.14);c.closePath();fin('#c28a4a');c.beginPath();c.moveTo(-.5,.06);c.quadraticCurveTo(-.4,.36,0,.32);c.quadraticCurveTo(.4,.36,.5,.06);c.quadraticCurveTo(.3,.2,0,.18);c.quadraticCurveTo(-.3,.2,-.5,.06);c.closePath();fin('#c28a4a');c.save();c.translate(0,.02);star(5,.1,.045);c.fillStyle=CREAM;c.fill();c.restore();break;
 case 'O':c.beginPath();c.arc(0,0,.44,0,7);fin('#7ec0ff');c.beginPath();c.ellipse(0,0,.18,.44,0,0,7);line(.07);c.beginPath();c.moveTo(-.44,0);c.lineTo(.44,0);line(.07);c.beginPath();c.arc(-.2,-.1,.09,0,7);c.fillStyle='#4ca25a';c.fill();break;
 case '%':c.beginPath();c.arc(0,-.2,.2,0,7);fin();c.beginPath();c.moveTo(-.42,.46);c.quadraticCurveTo(-.42,.06,0,.06);c.quadraticCurveTo(.42,.06,.42,.46);c.closePath();fin();break;
 case 'c':star(9,.5,.31);fin(GOLD);dot(0,0,.12,RED);dot(0,0,.05,CREAM);break;   // starburst: new releases
 case 'e':c.beginPath();c.rect(-.46,-.3,.92,.6);fin('#4a4f58');c.beginPath();c.rect(-.34,-.2,.68,.26);c.fillStyle=CREAM;c.fill();dot(-.16,.1,.1,CREAM);dot(.16,.1,.1,CREAM);dot(-.16,.1,.04,INK);dot(.16,.1,.04,INK);c.beginPath();c.moveTo(-.28,-.1);c.lineTo(.28,-.1);line(.06,RED);break;   // video tape: 80s and 90s
 case 'd':c.beginPath();c.arc(0,0,.46,0,7);fin('#cfd8e2');c.beginPath();c.arc(0,0,.16,0,7);fin('#7f8a96');dot(0,0,.05,INK);c.beginPath();c.arc(0,0,.34,-2.6,-1.5);line(.05,'#ffffffcc');break;   // disc: the 2000s
 case 'f':c.beginPath();c.moveTo(-.3,-.42);c.lineTo(.3,-.42);c.lineTo(.22,-.02);c.quadraticCurveTo(0,.18,-.22,-.02);c.closePath();fin(GOLD);c.beginPath();c.moveTo(-.3,-.34);c.quadraticCurveTo(-.5,-.3,-.4,-.1);c.moveTo(.3,-.34);c.quadraticCurveTo(.5,-.3,.4,-.1);line(.08);c.beginPath();c.rect(-.06,.1,.12,.2);fin(GOLD);c.beginPath();c.rect(-.22,.3,.44,.12);fin('#8a6a2a');break;   // trophy: top rated
 case 'i':c.beginPath();c.moveTo(0,-.48);c.lineTo(.42,-.34);c.quadraticCurveTo(.42,.22,0,.48);c.quadraticCurveTo(-.42,.22,-.42,-.34);c.closePath();fin(RED);c.beginPath();c.moveTo(.08,-.34);c.lineTo(-.16,.04);c.lineTo(.02,.04);c.lineTo(-.06,.34);c.lineTo(.18,-.06);c.lineTo(.0,-.06);c.lineTo(.1,-.34);c.closePath();fin(GOLD);break;   /* shield with a lightning bolt: superheroes */
 case 'I':c.beginPath();c.arc(0,0,.44,0,7);fin('#9aa4ae');for(let k=0;k<5;k++){const an=-Math.PI/2+k*Math.PI*2/5;dot(Math.cos(an)*.24,Math.sin(an)*.24,.09)}dot(0,0,.07);break;
 case 'n':c.beginPath();c.arc(0,0,.46,0,7);fin(CREAM);c.beginPath();c.arc(0,0,.22,0,7);fin(RED);c.save();c.translate(.3,-.32);star(4,.2,.06,0);c.fillStyle=GOLD;c.fill();c.lineWidth=.05;c.strokeStyle=INK;c.stroke();c.restore();c.save();c.translate(-.32,.3);star(4,.12,.04,0);c.fillStyle=GOLD;c.fill();c.restore();break;   /* rising sun with sparkles: anime */
 case 'h':case 'l':case 'o':case 'p':case 'r':case 't':case 'y':c.beginPath();c.moveTo(-.3,-.46);c.lineTo(.3,-.46);c.lineTo(.3,.46);c.lineTo(0,.24);c.lineTo(-.3,.46);c.closePath();fin(GOLD);for(const yy of [-.24,-.08,.08])dot(0,yy,.05);break;   /* bookmark: one of your lists */
 case 'κ':c.beginPath();c.moveTo(-.2,.08);c.quadraticCurveTo(-.1,.3,0,.48);c.moveTo(.22,.0);c.quadraticCurveTo(.1,.3,0,.48);line(.05);c.beginPath();c.ellipse(-.2,-.18,.22,.27,-.2,0,7);fin(RED);c.beginPath();c.ellipse(.22,-.24,.2,.25,.2,0,7);fin('#5aa8ff');dot(-.27,-.28,.05,'#ffffffaa');dot(.16,-.34,.045,'#ffffffaa');break;   /* balloons: kids */
 case 'ν':c.beginPath();c.rect(-.46,-.36,.92,.74);fin(CREAM);c.beginPath();c.rect(-.36,-.26,.72,.16);c.fillStyle=INK;c.fill();c.beginPath();c.rect(-.36,-.02,.3,.3);c.fillStyle='#9aa4ae';c.fill();for(const yy of [0,.1,.2,.28]){c.beginPath();c.moveTo(.02,yy);c.lineTo(.36,yy);line(.05)}break;   /* newspaper: news */
 case 'ρ':c.beginPath();c.rect(-.46,-.22,.6,.44);fin('#59606a');c.beginPath();c.moveTo(.14,-.06);c.lineTo(.46,-.24);c.lineTo(.46,.24);c.lineTo(.14,.06);c.closePath();fin('#59606a');dot(-.3,-.34,.1,RED);dot(-.16,0,.1,'#bfe3ff');break;   /* camcorder recording: reality TV */
 case 'σ':heart(0,0,1.05);fin('#ff4a5a');c.beginPath();c.moveTo(.02,-.2);c.lineTo(-.08,-.02);c.lineTo(.08,.1);c.lineTo(-.02,.36);line(.07,CREAM);c.beginPath();c.moveTo(.34,.14);c.quadraticCurveTo(.4,.3,.34,.36);c.quadraticCurveTo(.28,.3,.34,.14);c.fillStyle='#7ec0ff';c.fill();break;   /* broken heart and a tear: soaps */
 case 'τ':c.beginPath();c.ellipse(-.12,-.14,.34,.24,0,0,7);fin(CREAM);c.beginPath();c.moveTo(-.3,.04);c.lineTo(-.38,.24);c.lineTo(-.14,.08);c.fillStyle=CREAM;c.fill();c.beginPath();c.ellipse(.18,.16,.28,.2,0,0,7);fin(GOLD);c.beginPath();c.moveTo(.32,.32);c.lineTo(.42,.46);c.lineTo(.2,.34);c.fillStyle=GOLD;c.fill();for(const xx of [-.24,-.12,0])dot(xx,-.14,.04);break;   /* speech bubbles: talk shows */
 default:{   /* a shelf with no hand-drawn icon (a new genre or list): its initial on a badge in the bay's own colour */
  const nm=String(sd[code]?.[0]||names[code]?.[0]||'').replace(/^(the|a)\s+/i,''),ini=(nm.match(/[A-Za-z0-9]/)||['★'])[0].toUpperCase(),col=sd[code]?.[2]||names[code]?.[1]||RED;
  c.beginPath();c.arc(0,0,.46,0,7);fin(col);c.beginPath();c.arc(0,0,.34,0,7);line(.05,'rgba(255,255,255,.55)');c.beginPath();c.ellipse(-.12,-.2,.2,.1,-.5,0,7);c.fillStyle='rgba(255,255,255,.35)';c.fill();
  c.font=`900 .56px ${SIGN_FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=.1;c.strokeStyle=INK;c.strokeText(ini,0,.04);c.fillStyle=CREAM;c.fillText(ini,0,.04)}
 }
 c.restore()
}
window.xvGenreIcon=genreIcon;
function iconLine(c,str,cx,y,maxW,size,weight,fill,code,isz,face){
 const gap=isz*.3,FN=face?`'${face}',${SIGN_FONT}`:SIGN_FONT;let sz=size;c.font=`${face?'400':weight} ${sz}px ${FN}`;
 while(sz>10&&c.measureText(str).width>maxW-isz-gap){sz-=2;c.font=`${face?'400':weight} ${sz}px ${FN}`}
 let mt=c.measureText(str);while(sz>10&&(mt.actualBoundingBoxAscent||0)+(mt.actualBoundingBoxDescent||0)>isz*.86){sz-=2;c.font=`${face?'400':weight} ${sz}px ${FN}`;mt=c.measureText(str)}   /* tall display faces (Anton, Monoton...) no longer spill out of the band */
 const tw=mt.width,start=cx-(isz+gap+tw)/2,ty=y+((mt.actualBoundingBoxAscent||0)-(mt.actualBoundingBoxDescent||0))/2;   /* centred on the letters themselves, not the font's em box */
 genreIcon(c,code,start+isz/2,y,isz);popText(c,str,start+isz+gap+tw/2,ty,1e4,sz,weight,fill,undefined,face)
}
const CAT_FONT={'κ':'Chewy','ν':'Oswald','ρ':'Bebas Neue','σ':'Playfair Display','τ':'Lilita One',n:'Chewy',N:'Orbitron',A:'Anton',E:'Pirata One',W:'Chewy',C:'Luckiest Guy',X:'Oswald',G:'Barlow Condensed',D:'Cinzel',F:'Lilita One',S:'MedievalSharp',B:'Cinzel',H:'Creepster',I:'Limelight',M:'Monoton',Y:'Special Elite',R:'Playfair Display',K:'Bebas Neue',Z:'Teko',c:'Bebas Neue',f:'Cinzel',V:'Press Start 2P',P:'Barlow Condensed',Q:'Black Ops One',J:'Rye',O:'Playfair Display','%':'Playfair Display'};
const AUTO_FONTS=['Lilita One','Bebas Neue','Chewy','Anton','Oswald','Luckiest Guy'];const catFont=code=>CAT_FONT[code]||(LAYOUT_DEF.includes(code)?undefined:AUTO_FONTS)?.[[...String(code)].reduce((a,ch)=>a+ch.codePointAt(0),0)%AUTO_FONTS.length];   /* a new shelf gets a display face of its own automatically, the same one every launch */
const shelf=(code,part)=>{const SS=window.FireTV?.5:1;return texture(256*SS,256*SS,(c,w,h)=>{if(SS!==1){c.scale(SS,SS);w/=SS;h/=SS}
 grad(c,w,h,['#5b6168','#3a4047','#6a7076','#3a4047','#454b52']);c.fillStyle='#243044';c.fillRect(9,32,238,190);
 for(let y=36;y<222;y+=6)for(let x=12;x<246;x+=6){c.fillStyle='#0d1522';c.fillRect(x,y,2,2);c.fillStyle='#3a4c68';c.fillRect(x,y+2,2,1)}
 c.fillStyle='#9aa2aa';c.fillRect(1,18,8,227);c.fillRect(247,18,8,227);c.fillStyle='#d4dade';c.fillRect(2,19,2,227);c.fillRect(248,19,2,227);c.fillStyle='#4a5058';c.fillRect(7,19,2,227);c.fillRect(253,19,2,227);
 const [name,,color]=sd[code];c.fillStyle='#18191e';c.fillRect(0,3,256,34);c.fillStyle=color;c.fillRect(3,5,250,25);c.fillStyle='#f2c55d';c.fillRect(3,30,250,2);
 c.textAlign='center';c.textBaseline='alphabetic';
 if(part===1){c.textBaseline='middle';if(code==='T'||code==='L'||sdOrig[code])brandLine(c,name.toUpperCase(),128,18,236,23,'800','#fff0c5',sdOrig[code]?bayBrand[code]:code,24);else iconLine(c,name.toUpperCase(),128,18,248,32,'800','#fff0c5',code,26,catFont(code));c.textBaseline='alphabetic'}
 for(let r=0;r<rows;r++){const y=Math.round((.331+r*.184)*256);c.fillStyle='#0a0f18';c.fillRect(8,y-3,240,4);c.fillStyle='#d8dee3';c.fillRect(6,y,244,2);c.fillStyle='#4b535b';c.fillRect(6,y+2,244,3);c.fillStyle='rgba(0,0,0,.30)';c.fillRect(6,y+2,244,3);c.fillStyle='#434a52';c.fillRect(6,y+4,244,5);c.fillStyle='rgba(255,255,255,.22)';c.fillRect(6,y+4,244,1);c.fillStyle='#3d444c';c.fillRect(6,y+9,244,1);}
 c.fillStyle='#1e262e';c.fillRect(0,235,w,21);c.fillStyle='#66645a';c.fillRect(0,235,w,2);noise(c,w,h,10000,.19)
})};
const bannerPool=new Map();   // category code -> 10 film posters, rebuilt whenever the stock changes
const FEATURED={N:'Alien',A:'Die Hard',H:'The Shining',C:'Superbad',W:'Toy Story',n:'Spirited Away',D:'The Godfather',X:'Heat',Z:'Se7en',R:'Titanic',S:'The Lord of the Rings: The Fellowship of the Ring',Q:'Apocalypse Now',J:'Unforgiven',E:'Raiders of the Lost Ark',Y:'Chinatown',M:'La La Land',I:'Casablanca'};
let bannerBud=0;const bannerPosters=(code)=>{let e=bannerPool.get(code);if(!e||(e.rev!==rev&&_fnow-e.t>20000&&bannerBud-->0)){   /* rev moves almost every frame while covers paint: rebuild a bay's pick at most every 20 s and one bay a frame (each rebuild walks every shelf in the shop: at 2 s, some bay was rebuilding nearly every frame on the stick) */
 const seen=new Set(),list=[],take=(mp,ok)=>{for(const [k,arr] of mp){if(!Array.isArray(arr))continue;for(const m of arr){if(m&&m.title&&!seen.has(m.title)&&ok(m)){seen.add(m.title);list.push(m)}if(list.length>=240)return}}};   /* films that stand in this bay, front or back of the unit (back-side bays such as Sci-Fi had no tiles of their own and fell back to any film in the shop) */const inBay=m=>m.displayShelf===code||m.alsoOn?.includes(code),ofGenre=m=>m.shelves?.includes(code)&&m.displayShelf!=='x';take(faces,inBay);if(list.length<40)take(facesBack,inBay);if(!list.length){take(faces,ofGenre);take(facesBack,ofGenre)}{const sc=m=>(m.shelf===code?1e7:0)+((m.shelves||[])[0]===code?5e6:0)+(+m.db?.votes||0);list.sort((a,b)=>sc(b)-sc(a))}   /* the banner shows what the bay is about: films whose main genre is this bay first, best known first (it used to take whichever came first, so Comedy showed Green Book) */const fw=FEATURED[code];if(fw){const fi=list.findIndex(m=>m.title.toLowerCase()===fw.toLowerCase());if(fi>0)list.unshift(...list.splice(fi,1))}{const w=list.filter(m=>m.bg||m.db?.backdrop);if(w.length&&w.length<list.length)list.splice(0,list.length,...w,...list.filter(m=>!(m.bg||m.db?.backdrop)))}if(list.length>10)list.length=10;   /* looked through 40 for ones with a wide still: personal bays often start with films that have none */if(list.length)for(let i=0;list.length<10;i++)list.push(list[i%list.length]);e={rev,list,t:_fnow};bannerPool.set(code,e)}return e.list};
let rev=0,last=null,physicalStock=[];
function invalidate(){rev++}
let textures={};const tileOff=new Map();for(const ids of shelfTiles.values())ids.forEach((id,k)=>tileOff.set(id,[1,0,2][k]));
// shelf-end signs are painted the first time a shelf is actually in view (there are 96 pictures; most are never needed at once)
const signMade={};
// Personal bays (your favourites, watching now, suggestions, your lists) take over quieter genre bays: rename in place
// (other code holds these arrays) and repaint the signs; resetBays() puts every original name back.
const sdOrig={};
function renameBay(code,name,sub,brand){const e=sd[code];if(!e)return;if(!sdOrig[code])sdOrig[code]=e.slice();e[0]=name;if(sub!=null)e[1]=sub;bayBrand[code]=brand||null;signMade[code]=null;bannerPool.delete(code);queueSigns([code]);invalidate()}
function resetBays(){const was=Object.keys(sdOrig);for(const code of was){const e=sd[code];if(e){e[0]=sdOrig[code][0];e[1]=sdOrig[code][1]}signMade[code]=null;delete sdOrig[code];delete bayBrand[code]}if(was.length)queueSigns(was);invalidate()}
function signs(){for(const code of Object.keys(names)){const had=signMade[code];signMade[code]=null;Object.defineProperty(textures,code,{configurable:true,enumerable:true,get(){return signMade[code]||(signMade[code]=[0,1,2].map(k=>shelf(code,k)))}});if(had)void textures[code]}invalidate()}signs();const signFonts=()=>{if(!document.fonts)return;document.fonts.ready.then(signs);for(const f of new Set([...Object.values(CAT_FONT),'Luckiest Guy','Orbitron','Lilita One','Chewy','Bebas Neue']))document.fonts.load(`24px '${f}'`,'ABC').then(()=>{clearTimeout(signs.t);signs.t=setTimeout(()=>{signs();signTexRedo()},150)}).catch(()=>{})};signFonts();addEventListener('xvfonts',signFonts)   /* again once the font stylesheet arrives (it loads in the background) */
const floorPx=new Uint32Array(floor.getContext('2d').getImageData(0,0,128,128).data.buffer);
// shoe-wiping mat: dark ribbed rubber with the shop logo printed in, low contrast so it sits in the black
const matPx=new Uint32Array(256*128);
var matRevN=0;
function bakeMat(){matRevN++;
 const cv=document.createElement('canvas');cv.width=256;cv.height=128;const c=cv.getContext('2d');
 c.fillStyle='#141518';c.fillRect(0,0,256,128);for(let y=0;y<128;y+=8){c.fillStyle='#202125';c.fillRect(0,y,256,4)}
 if(logoImg.complete&&logoImg.naturalWidth){const lw=186,lh=lw*logoImg.naturalHeight/logoImg.naturalWidth;c.save();c.globalAlpha=.3;c.drawImage(logoImg,(256-lw)/2,(128-lh)/2,lw,lh);c.restore();c.globalCompositeOperation='source-atop';c.fillStyle='rgba(8,8,10,.25)';c.fillRect(0,0,256,128);c.globalCompositeOperation='source-over'}
 const d=c.getImageData(0,0,256,128).data;for(let k=0;k<256*128;k++)matPx[k]=0xff000000|(d[k*4+2]<<16)|(d[k*4+1]<<8)|d[k*4]
}
bakeMat();logoImg.addEventListener('load',bakeMat);
// light carpet runners: a spine down the middle aisle, a runner into each category aisle (a touch narrower than the gap between shelves) and one across the front to the tills
const LANES=new Float32Array([10.35,12.65,2,22.4+BACK, -2.85,25.85,7.15,8.85, -2.85,25.85,10.15,11.85, -2.85,25.85,13.2,15.8, -2.85,25.85,17.2,19.8, ...(EXT?[-2.85,25.85,21.2,23.8]:[-2.85,25.85,21.15,22.85]),
 ...LEVELS.slice(5,nLevels).flatMap((lv,i)=>i===nLevels-6?[-2.85,25.85,lv+1.15,lv+2.85]:[-2.85,25.85,lv+1.2,lv+3.8]),   /* runners for the aisles added at the back */
 -3,26,3.9,8.85, -2.9,-2.1,5.9,22.4+BACK, 1.1,1.9,5.9,22.4+BACK, 5.1,5.9,5.9,22.4+BACK, 17.1,17.9,5.9,22.4+BACK, 21.1,21.9,5.9,22.4+BACK, 25.1,25.9,5.9,22.4+BACK]);
function laneW(x,y){   // 0..1 coverage of the light runners, feathered over ~.2 of a tile so edges read as worn carpet, not stencilled blocks
 let w=0;
 for(let k=0;k<LANES.length;k+=4){const d=Math.min(x-LANES[k],LANES[k+1]-x,y-LANES[k+2],LANES[k+3]-y);if(d>.11)return 1;if(d>-.11){const t=d*4.5+.5;if(t>w)w=t}}
 return w
}
// the runner coverage never changes, so bake it once on a 1/32-tile grid and look it up per floor pixel
const LG={x0:-4,y0:0,n:32,w:31*32,h:depth*32,d:null};
LG.d=new Uint8Array(LG.w*LG.h);
for(let j=0;j<LG.h;j++)for(let i=0;i<LG.w;i++)LG.d[j*LG.w+i]=Math.round(laneW(LG.x0+(i+.5)/32,LG.y0+(j+.5)/32)*255);
function laneF(x,y){const i=((x-LG.x0)*32)|0,j=((y-LG.y0)*32)|0;if(i<0||j<0||i>=LG.w||j>=LG.h)return laneW(x,y);return LG.d[j*LG.w+i]/255}
const lanePx=(()=>{const a=new Uint32Array(floorPx);for(let k=0;k<a.length;k++){const v=a[k],r=Math.min(255,(v&255)*1.55+26),g=Math.min(255,(v>>>8&255)*1.5+26),b=Math.min(255,(v>>>16&255)*1.38+22),px=k%128;a[k]=0xff000000|(b<<16)|(g<<8)|r}return a})();
const ceilPx=[false,true].map(v=>new Uint32Array(ceiling(v).getContext('2d').getImageData(0,0,128,128).data.buffer));
const imgs=new Map();
// Box art is loaded two at a time (six elsewhere) and shrunk to a small copy as soon as it arrives: the shop never needs a full 500px poster per case,
// and 600 full-size pictures is more than a Fire Stick can hold.
const imgQ=[],IMG_MAX=window.FireTV?128:256,IMG_PAR=window.FireTV?4:6;let imgBusy=0;   /* TV: 4 at a time (decoding is off the main thread now; 2 left a long queue and covers timing out) */
function imgDone(im){imgFlying.delete(im);if(im.__held){im.__held=0;imgBusy--}imgPump();trimCovers()}
// memory guard: at most ~260 shrunk covers are kept; the ones seen longest ago are let go (painted cases keep their
// picture, and a dropped cover simply loads again if you go back to that shelf)
let trimAt=0;
function trimCovers(){const now=performance.now();if(now<trimAt||imgs.size<300)return;trimAt=now+3000;
 const arr=[];for(const [s,i] of imgs)if(i.__cv&&!i.__held)arr.push([s,i]);if(arr.length<=260)return;
 arr.sort((a,b)=>(a[1].__seen||0)-(b[1].__seen||0));for(const [s,i] of arr.slice(0,arr.length-260))imgs.delete(s)}   /* not zeroed: a case may still draw it; it is freed once nothing holds it */
// Box art loads nearest first: each waiting cover carries the distance of the shelf that last asked for it (and when),
// and the queue always starts the closest one that is still in view, instead of first come, first served.
let _artD=50;
// watchdog: a cover still in flight after 5 s gives its slot back, so one stuck download can never stall the queue
const imgFlying=new Set();
// covers that could not be fetched (an error, or the watchdog gave up) wait at the back and are tried again,
// up to three times, once everything else in the queue has loaded
const imgRetry=[];let imgRetryAt=0;
function imgFailed(im){im.__fails=(im.__fails||0)+1;if(im.__fails<6&&/^(https?|blob):/.test(im.__src||'')&&!imgRetry.includes(im))imgRetry.push(im)}   // a bundled picture that is missing will not turn up later: only downloads are retried
function imgPump(){const now=performance.now();for(const im of imgFlying)if(now-im.__t>15000){   /* 15 s: a cover still coming over a slow connection is not a failure */imgFlying.delete(im);if(im.__held){im.__held=0;imgBusy--}imgFailed(im)}
 if(!imgQ.length&&!imgBusy&&imgRetry.length&&now>imgRetryAt){imgRetryAt=now+4000;   // a short pause between retry rounds
  for(const im of imgRetry.splice(0)){if(im.__cv||(im.complete&&im.naturalWidth))continue;const s=im.__src,again=/^https?:/.test(s)?s+(s.includes('?')?'&':'?')+'retry='+im.__fails:s;im.__pri=60;im.__seen=shellClock;im.onerror=()=>{imgFailed(im);imgDone(im)};im.onload=()=>imgLoaded(im);try{im.removeAttribute('src')}catch(e){}im.__queued=true;imgQ.push([im,again])}}
 // only what you are near or looking at: a request not seen for ~90 frames (unless right beside you) leaves the queue
 // and joins again as soon as its shelf is back in view
 for(let i=imgQ.length-1;i>=0;i--){const q=imgQ[i][0];if(shellClock-(q.__seen||0)>90&&(q.__pri??50)>3.5){q.__queued=false;imgQ.splice(i,1)}}
 while(imgBusy<IMG_PAR&&imgQ.length){let bi=0,bs=1e9;for(let i=0;i<imgQ.length;i++){const q=imgQ[i][0],s=(q.__pri??50)+(shellClock-(q.__seen||0))*.08;if(s<bs){bs=s;bi=i}}const [im,src]=imgQ.splice(bi,1)[0];im.__queued=false;im.__held=1;im.__t=now;imgFlying.add(im);imgBusy++;im.src=src}}
setInterval(()=>{if(imgQ.length||imgFlying.size||imgRetry.length)imgPump()},1000);
// Stock around the player starts loading as soon as the shelves are filled: the side you are facing first, then nearest outward
// (a shelf behind you counts as about three times as far away, one to the side twice)
function preloadNear(R){try{if(window.xvNoArt)return;const list=[],fx=Math.cos(p.a),fy=Math.sin(p.a);for(const [k,arr] of faces){if(!Array.isArray(arr))continue;const ty=Math.floor(k/KS),tx=k%KS-OX,vx=tx+.5-p.x,vy=ty+.5-p.y,d0=Math.hypot(vx,vy);if(d0>=R)continue;const away=d0>.01?(1-(vx*fx+vy*fy)/d0)/2:0,dd=d0*(1+2*away)+away*2;for(const m of arr)if(m)list.push([dd,m])}
 list.sort((a,b)=>a[0]-b[0]);for(const [dd,m] of list){_artD=dd;image(m)}}catch(e){}finally{_artD=50}}
function imgLoaded(im){
 const w=im.naturalWidth,h=im.naturalHeight,mx=im.__max||IMG_MAX;
 // shrink big covers with the browser's background resizer and keep the small copy on a canvas: re-encoding each
 // cover as a JPEG on the main thread stalled the walk every time one arrived (a visible hitch on a Fire Stick)
 if(window.createImageBitmap&&!im.__small&&Math.max(w,h)>mx){
  const k=mx/Math.max(w,h),cw=Math.max(1,Math.round(w*k)),ch=Math.max(1,Math.round(h*k));im.__small=1;
  let settled=false;const keepFull=()=>{if(settled)return;settled=true;imgDone(im);invalidate()};   // no resize in time: keep the full picture
  setTimeout(keepFull,2500);
  createImageBitmap(im,{resizeWidth:cw,resizeHeight:ch,resizeQuality:'medium'}).then(bm=>{if(settled){try{bm.close()}catch(e){}return}settled=true;
   /* the decoded, resized bitmap itself is kept: it draws and uploads as it is (copying it to a canvas and reading the pixels back cost the stick several ms per cover) */
   const cv=bm;
   im.__cv=cv;im.onload=im.onerror=null;imgDone(im);invalidate();try{im.removeAttribute('src')}catch(e){}   // the full-size copy is let go
  }).catch(keepFull);
  return
 }
 if(!im.__small&&Math.max(w,h)>mx){
  try{const k=mx/Math.max(w,h),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(w*k));cv.height=Math.max(1,Math.round(h*k));cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);const u=cv.toDataURL('image/jpeg',.86);cv.width=cv.height=0;im.__small=1;im.src=u;return}catch(e){}   // a picture that cannot be re-encoded is simply kept as it is
 }
 imgDone(im);invalidate()
}
const _lgt=new Map(),lighter=u=>{if(!window.FireTV||!u)return u;let v=_lgt.get(u);if(v===undefined){v=u.replace('/t/p/w500/','/t/p/w342/').replace('/t/p/w780/','/t/p/w500/');if(_lgt.size>4000)_lgt.clear();_lgt.set(u,v)}return v};   // half the memory per picture on a Fire Stick
function image(m,wide){
 if(window.xvNoArt)return null;   // lean start after a crash: no box-art pictures, only the drawn sleeves
 const primary=lighter(wide?(m.bg||m.poster):m.poster),backup=lighter(wide?m.poster:m.localPoster);
 for(const src of new Set([primary,backup])){
  if(!src)continue;
  if(!imgs.has(src)){const im=new Image();im.__max=wide?(window.FireTV?320:640):IMG_MAX;im.__pri=_artD;im.__seen=shellClock;im.__src=src;im.onerror=()=>{imgFailed(im);imgDone(im)};im.onload=()=>imgLoaded(im);imgs.set(src,im);im.__queued=true;imgQ.push([im,src]);imgPump()}
  // still waiting: keep its place in line up to date (and rejoin the line if it was dropped while out of view)
  const im=imgs.get(src);if(im.__cv)return im.__cv;if(!im.__held&&!im.src){im.__pri=_artD;im.__seen=shellClock;if(!im.__queued){im.__queued=true;imgQ.push([im,src]);imgPump()}}if(im.complete&&im.naturalWidth&&im.__ok!==0)return im;
  if(src===primary&&!im.__fails)return null;   /* the backup copy is only fetched once the main cover has failed: asking for both doubled the downloads (and most bundled backups do not exist) */
 }return null
}
const fallback=new Map();
// Stand-in box art, drawn from the film's own title, year and genre so every case on the shelf looks like its own film while the real cover loads (or if there is none).
const PH_PAL=[['#6b1d1d','#2a1020','#0d0a12','#f0c75c'],['#16405a','#102235','#070d16','#7fe0ff'],['#5a3a12','#2b1c10','#0e0a07','#ffd27a'],['#2d1b4e','#161033','#08061a','#d9a3ff'],['#1e4a36','#102a22','#06120e','#9cf0a8'],['#5a1f3c','#2b1030','#0d0714','#ff9fc4'],['#3b3f47','#1d2128','#0a0c10','#e9cc79'],['#7a3b10','#331a0c','#100805','#ffb04a']];
const PH_GENRE=[[/horror|thriller|mystery/i,0],[/sci|fantasy|space/i,3],[/animation|family|kids|adventure/i,4],[/comedy|music/i,7],[/romance|drama/i,5],[/crime|war|western|history/i,2],[/action/i,1],[/documentary|biograph/i,6]];
function phHash(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function phArtDraw(c,m){   // drawn on an 88 x 132 sheet
 const title=String(m.title||'Untitled'),gen=(Array.isArray(m.genre)?m.genre.join(' '):String(m.genre||'')),seed=phHash(title+(m.year||''));
 let r=seed;const rnd=()=>{r=(r+0x6D2B79F5)|0;let t=Math.imul(r^r>>>15,1|r);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 let pi=seed%PH_PAL.length;for(const [re,i] of PH_GENRE)if(re.test(gen)){pi=i;break}
 const [c0,c1,c2,ac]=PH_PAL[pi],W=88,H=132;
 let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,c0);g.addColorStop(.55,c1);g.addColorStop(1,c2);c.fillStyle=g;c.fillRect(0,0,W,H);
 const motif=(seed>>>5)%6;c.save();c.beginPath();c.rect(0,9,W,72);c.clip();
 if(motif===0){c.translate(44,62);for(let i=0;i<16;i++){c.rotate(Math.PI/8);c.fillStyle=i%2?'rgba(255,255,255,.10)':'rgba(255,255,255,.03)';c.beginPath();c.moveTo(0,0);c.lineTo(90,-10);c.lineTo(90,10);c.fill()}c.fillStyle=ac;c.globalAlpha=.9;c.beginPath();c.arc(0,0,9,0,7);c.fill()}
 else if(motif===1){c.fillStyle='rgba(255,255,255,.85)';c.beginPath();c.arc(20+rnd()*48,24,8,0,7);c.fill();let x=-2;while(x<W){const bw=7+rnd()*9|0,bh=16+rnd()*40|0;c.fillStyle='rgba(6,8,14,.92)';c.fillRect(x,81-bh,bw,bh);c.fillStyle=ac;c.globalAlpha=.7;for(let wy=81-bh+3;wy<78;wy+=5)for(let wx=x+2;wx<x+bw-2;wx+=3)if(rnd()>.55)c.fillRect(wx,wy,1,2);c.globalAlpha=1;x+=bw+1}}
 else if(motif===2){c.fillStyle=ac;c.globalAlpha=.85;c.beginPath();c.arc(30+rnd()*30,34,10,0,7);c.fill();c.globalAlpha=1;for(let L=0;L<3;L++){c.fillStyle=`rgba(${8+L*10},${10+L*8},${20+L*12},${.55+L*.2})`;c.beginPath();c.moveTo(0,81);let x=0;while(x<W){c.lineTo(x,50+L*9-rnd()*22);x+=10+rnd()*12}c.lineTo(W,81);c.fill()}}
 else if(motif===3){c.translate(44,46);c.strokeStyle=ac;c.globalAlpha=.8;c.lineWidth=3;c.beginPath();c.arc(0,0,27,0,7);c.stroke();c.fillStyle='rgba(0,0,0,.5)';for(let i=0;i<5;i++){c.beginPath();c.arc(Math.cos(i*1.2566)*15,Math.sin(i*1.2566)*15,5,0,7);c.fill()}c.fillStyle=ac;c.beginPath();c.arc(0,0,4,0,7);c.fill();c.globalAlpha=.5;c.fillStyle='#000';c.fillRect(-44,-40,88,5);c.fillRect(-44,35,88,5)}
 else if(motif===4){c.fillStyle='rgba(255,255,255,.07)';for(let i=-4;i<12;i++){c.save();c.translate(i*14,0);c.transform(1,0,-.6,1,0,0);c.fillRect(0,0,6,90);c.restore()}c.fillStyle=ac;c.globalAlpha=.8;c.beginPath();c.arc(44,48,22,0,7);c.fill();c.fillStyle=c1;c.globalAlpha=.85;c.beginPath();c.arc(52,43,19,0,7);c.fill()}
 else{c.fillStyle='#fff';for(let i=0;i<46;i++){c.globalAlpha=.2+rnd()*.7;c.fillRect(rnd()*W,10+rnd()*70,1,1)}c.globalAlpha=1;c.fillStyle=ac;c.beginPath();c.arc(48,44,13,0,7);c.fill();c.strokeStyle=ac;c.lineWidth=1.5;c.beginPath();c.ellipse(48,44,24,6,-.35,0,7);c.stroke()}
 c.restore();c.globalAlpha=1;
 g=c.createLinearGradient(0,66,0,84);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.74)');c.fillStyle=g;c.fillRect(0,66,W,18);
 c.fillStyle='rgba(0,0,0,.74)';c.fillRect(0,84,W,48);
 c.fillStyle=ac;c.fillRect(0,0,W,8);c.fillStyle='rgba(0,0,0,.75)';c.font='bold 5px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('★ XTRA-VISION VIDEO CLUB ★',44,4.3);
 // title: as large as fits on up to three lines
 const words=title.toUpperCase().split(/\s+/).filter(Boolean);let size=14,lines=[];
 for(;size>=7;size-=1){c.font=`bold ${size}px "Barlow Condensed",Impact,sans-serif`;lines=[];let cur='';for(const w of words){const t=cur?cur+' '+w:w;if(c.measureText(t).width<=78||!cur)cur=t;else{lines.push(cur);cur=w}}lines.push(cur);if(lines.length<=3&&lines.length*size*1.02<=31&&lines.every(l=>c.measureText(l).width<=80))break}
 lines=lines.slice(0,3);const lh=size*1.02,y0=85+(33-lines.length*lh)/2+lh/2;c.textBaseline='middle';c.lineJoin='round';
 lines.forEach((l,i)=>{c.lineWidth=2.4;c.strokeStyle='rgba(0,0,0,.9)';c.strokeText(l,44,y0+i*lh,80);c.fillStyle='#fff6df';c.fillText(l,44,y0+i*lh,80)});
 c.font='bold 5.6px sans-serif';c.fillStyle=ac;c.textBaseline='alphabetic';c.textAlign='left';const sub=[m.year,(Array.isArray(m.genre)?m.genre[0]:m.genre)].filter(Boolean).join(' · ').toUpperCase().replace(/^(\d+ · \S+).*/,'$1');if(sub)c.fillText(sub.slice(0,18),7,125,52);c.textAlign='center';
 // billing block + barcode
 c.fillStyle='rgba(255,255,255,.22)';c.fillRect(7,127.2,44,1.2);c.fillRect(13,129.4,32,1);
 c.fillStyle='#f4f1e6';c.fillRect(62,122,20,8);c.fillStyle='#111';let bx=63.5;while(bx<80.5){const bw=rnd()>.6?1.4:.7;c.fillRect(bx,123,bw,6);bx+=bw+.7}
 c.strokeStyle=ac;c.globalAlpha=.55;c.lineWidth=1;c.strokeRect(1.5,1.5,W-3,H-3);c.globalAlpha=1
}
/* how long each film on view has stood as a stand-in sleeve: after a minute the app looks for its cover again (stalePlaceholders) */
const phSeen=new Map(),phKey=m=>m.title+'|'+(m.year||'');
/* D-pad along a shelf: go to the next slot in that row that holds a film (empty slots and uprights are passed), aim at its
   real position, and slide along the shelf when it would leave the screen. Exact, so no film is ever skipped. */
function slotStep(dir){const h=p.hit;if(!h||h.kind!=='shelf'||h.col==null||h.row<0)return false;
 const dx=Math.cos(p.a),dy=Math.sin(p.a);if(Math.abs(dy)<.5)return false;
 const back=h.back,mp=back?facesBack:faces,Yf=back?h.gy:h.gy+1,U=col=>.033+(col+.5)*.934/cols,X=(tx,col)=>tx+(back?1-U(col):U(col));
 const X0=X(h.gx,h.col),s=dir*(dy>0?-1:1);let best=null,bx=0;
 for(let tx=h.gx-4;tx<=h.gx+4;tx++){const it=mp.get(tkey(h.gy,tx));if(!Array.isArray(it))continue;
  for(let col=0;col<cols;col++){const m=it[h.row*cols+col];if(!m)continue;const x=X(tx,col),ahead=(x-X0)*s;if(ahead>.01&&(!best||ahead<(bx-X0)*s)){best=m;bx=x}}}
 if(!best)return false;
 const f=Math.max(.58,Math.min(1.30,W/H*.49)),aimOf=()=>{const vx=bx-p.x,vy=Yf-p.y,depth=vx*dx+vy*dy,lat=-vx*dy+vy*dx;return depth>.05?(lat/(depth*f)+1)/2:-1};
 let ax=aimOf();if(ax<.15||ax>.85){p.x=bx+(Yf-p.y)*dx/dy;ax=aimOf()}
 p.aimX=clamp(ax,.05,.95);return true}
function stalePlaceholders(ms){const now=performance.now(),out=[];for(const [k,e] of phSeen){if(now-e.last>12000){phSeen.delete(k);continue}if(now-e.t0>=ms)out.push(e.m)}return out}   /* only films still near you (seen by the last scans) */
function retryArt(m){const k=phKey(m),e=phSeen.get(k);if(e)e.t0=performance.now();   /* another full minute before the next try */
 for(const s of [lighter(m.poster),lighter(m.localPoster)]){if(!s)continue;const im=imgs.get(s);if(!im||im.__cv||(im.complete&&im.naturalWidth))continue;imgs.delete(s);const i=imgRetry.indexOf(im);if(i>=0)imgRetry.splice(i,1);imgFlying.delete(im);if(im.__held){im.__held=0;imgBusy--}}   /* a failed or stuck picture is forgotten, so it downloads fresh */
 invalidate()}
/* every 5 s the shelves within about 7 tiles of you are checked: a film whose cover has not loaded is timed (the GPU keeps painted cases, so drawing alone can't tell) */
/* a stand-in really on show: no cover address at all, or its picture was asked for (the case was drawn) and has not arrived. Covers on shelves you never looked at were never requested and don't count */
const wanted=m=>{const a=lighter(m.poster),b=lighter(m.localPoster);if(!a&&!b)return true;return [a,b].some(s=>s&&imgs.has(s))};
const coverFailed=m=>{const a=lighter(m.poster),b=lighter(m.localPoster);if(!a&&!b)return true;return [a,b].every(s=>!s||(imgs.get(s)?.__fails||0)>0)};
const hasCover=m=>{for(const s of [lighter(m.poster),lighter(m.localPoster)]){if(!s)continue;const im=imgs.get(s);if(im&&(im.__cv||(im.complete&&im.naturalWidth)))return true}return false};
setInterval(()=>{try{if(document.hidden||window.xvNoArt)return;const now=performance.now();for(const map of [faces,facesBack])for(const [k,arr] of map){if(!Array.isArray(arr))continue;const ty=Math.floor(k/KS),tx=k%KS-OX;if(Math.hypot(tx+.5-p.x,ty+.5-p.y)>7)continue;for(const m of arr){if(!m||!m.title)continue;const key=phKey(m);if(hasCover(m)||!wanted(m)){phSeen.delete(key);continue}const e=phSeen.get(key);if(e){e.last=now;e.m=m}else phSeen.set(key,{t0:now,last:now,m})}}}catch(e){}},5000);
function art(m){const im=image(m);if(im)return im;
 if(!fallback.has(m.title)){const K=window.FireTV?1:1.5;fallback.set(m.title,texture(Math.round(88*K),Math.round(132*K),(c)=>{c.scale(K,K);phArtDraw(c,m)}));if(fallback.size>(window.FireTV?160:260)){const k=fallback.keys().next().value,o=fallback.get(k);fallback.delete(k);try{o.width=0;o.height=0}catch(e){}}}return fallback.get(m.title)}
window.xvPlaceholderArt=m=>art({...m,title:m.title||'x'});

// Printed one-sheet posters: the artwork, then the shop's own print furniture —
// frame, tagline ribbon, starburst price flash and a late-night sticker.
const posterCards=new WeakMap();
function posterCard(m){
 const a=art(m), cached=posterCards.get(m);if(cached?.a===a)return cached.img;
 const img=texture(200,300,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#1a212b');g.addColorStop(1,'#0d1117');c.fillStyle=g;c.fillRect(0,0,w,h);
  c.drawImage(a,0,0,a.naturalWidth||a.width,a.naturalHeight||a.height,10,10,w-20,h*.62);
  // film-strip sprockets down both edges
  c.fillStyle='#0a0d12';c.fillRect(0,0,10,h);c.fillRect(w-10,0,10,h);
  c.fillStyle='#2c333c';for(let y=8;y<h-8;y+=16){c.fillRect(2,y,6,8);c.fillRect(w-8,y,6,8)}
  // title band
  c.fillStyle='#11161d';c.fillRect(10,h*.62,w-20,h*.20);
  c.fillStyle='#edd9a6';c.font='900 19px "Barlow Condensed",sans-serif';c.textAlign='center';
  const words=String(m.title||'FEATURE').toUpperCase().split(' ');
  words.slice(0,3).forEach((t,i)=>c.fillText(t,w/2,h*.62+22+i*20,w-24));
  window.xvDrawRating?.(c,w-48,16,32,window.xvRating?.(m));
  // tagline ribbon
  c.fillStyle='#8f2f28';c.fillRect(10,h*.82,w-20,15);
  c.fillStyle='#ffe9bb';c.font='700 10px "Barlow Condensed",sans-serif';
  c.fillText(['NOW SHOWING','BACK IN STOCK','STAFF PICK','LATE NIGHT'][(String(m.title||'').length)%4],w/2,h*.82+11,w-26);
  // starburst price flash
  const cx=w-30,cy=h-22,r=17;   // sits in the empty strip under the ribbon, so it never covers poster art or lettering
  c.fillStyle='#f4ce68';c.beginPath();
  for(let i=0;i<16;i++){const ang=i/16*PI*2, rr=i%2?r*.62:r;c.lineTo(cx+Math.cos(ang)*rr,cy+Math.sin(ang)*rr)}
  c.closePath();c.fill();
  c.fillStyle='#8f2f28';c.font='900 12px "Barlow Condensed",sans-serif';c.font='900 9px "Barlow Condensed",sans-serif';c.fillText('2 FOR',cx,cy-1,26);c.fillText('€6',cx,cy+9,26);
  c.strokeStyle='#e7bd61';c.lineWidth=2;c.strokeRect(4,4,w-8,h-8);
  gloss(c,4,4,w-8,h-8,hashStr(m.title||m.id));
  noise(c,w,h,4200,.14)
 });
 posterCards.set(m,{a,img});return img
}
const cases=new WeakMap();
const LAZYD=4.2;   // lazy box art: a cover only starts loading once it is this close and in view; further away the generic sleeve stands in

let _phShell=null;
// DVD case pictures: 1.5x on the TV (117x165, ~44% less memory each, never shown bigger there), 2x elsewhere
const SHK=window.FireTV?1.5:2;
function placeholderShell(){return _phShell??=texture(78*SHK,110*SHK,(c,w,h)=>{c.scale(SHK,SHK);w/=SHK;h/=SHK;grad(c,w,h,['#49515a','#151921','#090c11','#313b49']);c.fillStyle='#15171d';c.fillRect(6,3,w-10,h-7);
  const g=c.createLinearGradient(0,6,0,100);g.addColorStop(0,'#2a3140');g.addColorStop(1,'#1a1f2a');c.fillStyle=g;c.fillRect(9,6,64,94);
  c.fillStyle='#e8b454';c.font='800 22px "Barlow Condensed",sans-serif';c.textAlign='center';c.fillText('XV',41,50);c.fillStyle='#8f9aa8';c.font='700 7px "Barlow Condensed",sans-serif';c.fillText('SIGN IN TO STOCK',41,62);
  c.fillStyle='#090c11';c.fillRect(8,99,66,7);c.fillStyle='#ddd8bf';letters(c,'DVD',58,105,7,24);
  c.fillStyle='#0b0e14';c.fillRect(0,2,3,h-5);c.fillStyle='#8f9aa855';c.fillRect(w-4,3,3,h-7)})}
// On-screen position of TV pictures, gathered column by column while drawing: key -> {x0,x1,t0,b0,t1,b1} in buffer pixels.
// Trailers and the reviews screen are then shown right on the set instead of full screen (see screenQuad).
let _scr={},_scrNext={};
function scrSpan(k,x,t,b){const s=_scrNext[k];if(!s)_scrNext[k]={x0:x,x1:x,t0:t,b0:b,t1:t,b1:b};else{if(x<s.x0){s.x0=x;s.t0=t;s.b0=b}if(x>=s.x1){s.x1=x;s.t1=t;s.b1=b}}}
let _sqR=null,_sqT=0;function screenQuad(k){const s=_scr[k];if(!s||s.x1-s.x0<2)return null;const _n=performance.now();if(!_sqR||_n-_sqT>500){_sqR=cv.getBoundingClientRect();_sqT=_n}const r=_sqR,   /* the canvas box is read twice a second, not every frame (each read can force a page layout) */kx=r.width/W,ky=r.height/H;
 return {left:r.left+s.x0*kx,right:r.left+(s.x1+1)*kx,tl:r.top+s.t0*ky,bl:r.top+s.b0*ky,tr:r.top+s.t1*ky,br:r.top+s.b1*ky,full:s.x0>0&&s.x1<W-1}}
// _fnow: performance.now() read once per frame (column code used to call it hundreds of times a frame)
let shellClock=0,shellSpent=0,_fnow=0;const shellLRU=[],SHELLCAP=window.FireTV?230:360;   /* TV: smaller case pictures, so more of them stay painted (a full view no longer repaints over and over) */
function shellKeep(m,img){shellLRU.push([m,img]);if(shellLRU.length>SHELLCAP+60){shellLRU.sort((a,b)=>(cases.get(a[0])?.u||0)-(cases.get(b[0])?.u||0));const out=shellLRU.splice(0,shellLRU.length-SHELLCAP);for(const [mm,im] of out){const c=cases.get(mm);if(c&&c.img===im)cases.delete(mm);if(shellPool.length<48&&im.width)shellPool.push(im);else try{im.width=0;im.height=0}catch(e){}}}}
const shellPool=[];   // handed-back case canvases are painted over again: making a new canvas cost ~1.4 ms on the stick
function shellReuse(cv,f){const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);f(c,cv.width,cv.height);return cv}   // oldest cases are handed back; they are repainted if you walk back to them
function shell(m){if(window.xvShelfLive&&window.xvShelfLive()===false)return placeholderShell();
 const _c=cases.get(m);if(window.FireTV&&shellSpent>(window.xvStill?5:2.5)){rev++;return _c?_c.img:fillerSleeves[phHash(String(m.title||''))%12]}   // new cases are painted a few at a time: the rest keep their old picture (or a plain sleeve) for one more frame instead of freezing the walk
 const _t=performance.now(),a=art(m),rr=window.xvRating?.(m),cached=_c;window.__shellN=(window.__shellN||0);if(cached?.a===a&&cached.r===rr?.code){cached.u=shellClock;return cached.img}
 const _pf=(c,w,h)=>{c.scale(SHK,SHK);w/=SHK;h/=SHK;c.imageSmoothingQuality=window.FireTV?'low':'high';if(window.FireTV){c.fillStyle='#262c35';c.fillRect(0,0,w,h)}else grad(c,w,h,['#49515a','#151921','#090c11','#313b49']);   /* TV: plain backing (the art covers all but a 2 px rim) and bilinear art: the 'high' resample alone cost ~4 ms a case on the stick */c.fillStyle='#15171d';c.fillRect(0,2,w,h-5);c.drawImage(a,0,0,a.naturalWidth||a.width,a.naturalHeight||a.height,0,3,w,97);
  {const gl=c.createLinearGradient(0,3,w,100);gl.addColorStop(0,'rgba(255,255,255,.26)');gl.addColorStop(.35,'rgba(255,255,255,.05)');gl.addColorStop(.7,'rgba(0,0,0,0)');gl.addColorStop(1,'rgba(0,0,0,.22)');c.fillStyle=gl;c.fillRect(0,3,w,97)}c.fillStyle='#ffffff30';c.fillRect(0,3,w,1);c.fillStyle='#090c11';c.fillRect(5,100,71,7);c.fillStyle='#ddd8bf';letters(c,'DVD',58,106,6,24);
  c.fillStyle='#e5ac58';c.fillRect(54,78,19,9);c.fillStyle='#723b2d';c.fillRect(57,81,13,2);
  window.xvDrawRating?.(c,10,84,14,rr);
  /* case edges: dark spine band with gold stripe on the left, plastic edge catching light on the right, top lip */
  c.fillStyle='#ffffff26';c.fillRect(0,2,w,1);
 };const img=shellPool.length?shellReuse(shellPool.pop(),_pf):texture(78*SHK,110*SHK,_pf);cases.set(m,{a,img,r:rr?.code,u:shellClock});shellKeep(m,img);shellSpent+=performance.now()-_t;window.__shellN++;window.__shellMs=(window.__shellMs||0)+performance.now()-_t;return img}
// Generic sleeves that sit in the unsold slots so a half-built bay still reads
// as a stocked video shop. Only real titles are ever interactive.
const fillerSleeves=[];
for(let i=0;i<12;i++)fillerSleeves.push(texture(78,110,(c,w,h)=>{
 const base=['#3d5a7c','#8a4a3c','#36506a','#7a6a48','#2f5a66','#5e4a78','#3f6a52','#7a4558'][i%8];
 c.fillStyle='#0a0d12';c.fillRect(0,0,w,h);
 c.fillStyle=base;c.fillRect(0,2,w,h-4);
 const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#ffffff24');g.addColorStop(.5,'#ffffff05');g.addColorStop(1,'#00000055');c.fillStyle=g;c.fillRect(3,3,w-6,h-6);
 c.fillStyle='#e7d9ae';c.fillRect(7,8,w-14,3);
 c.fillStyle='#cbb27a77';c.fillRect(9,16,w-18,1);c.fillRect(9,21,w-24,1);c.fillRect(9,26,w-30,1);
 c.fillStyle='#151a20';c.fillRect(7,h-24,w-14,14);
 c.fillStyle='#e2dcc2';c.font='700 9px "Barlow Condensed",sans-serif';c.textAlign='center';c.fillText('DVD',w/2,h-14,w-18);
 c.fillStyle='#ffffff16';c.fillRect(3,3,2,h-6);
}));
const fillerSleeve=(a,b,d)=>fillerSleeves[(a*5+b*7+d*3)%fillerSleeves.length];
let bargainStock=[];const facesBack=new Map();
function setStock(catalog){
 invalidate();
 const by={};physicalStock=[];faces.clear();facesBack.clear();
 for(const m of catalog){(by[m.displayShelf||m.shelf]??=[]).push(m);if(m.alsoOn)for(const c of m.alsoOn)(by[c]??=[]).push(m)}   /* list shelves carry copies of films that also stand on their genre shelf */
 bargainStock=by.b||[];
 for(const m of bargainStock)physicalStock.push(['b',m.id||m.title]);
 for(const [code,tiles] of shelfTiles){
  /* each film stands on one shelf only: no second copies from other bays (the same film showed up in three or four aisles);
     a bay with fewer films than slots shows plain sleeves in the gaps, and the TMDB stocking job keeps the quiet bays filled */
  const list=(by[code]||[]).slice(), panels=tiles.map(()=>Array(rows*cols));
  // Pack each level right across the bay, one tile after another, so stocked
  // titles read as a continuous run of cases instead of scattered singles.
  const positions=[];
  for(const tier of [0,1,2,3])for(let col=0;col<cols;col++)for(let pi=0;pi<3;pi++)positions.push([pi,tier*cols+col]);
  for(let k=0;k<Math.min(list.length,positions.length);k++){const [i,j]=positions[k];panels[i][j]=list[k];physicalStock.push([code,list[k].id||list[k].title])}
  for(const [i,tile] of tiles.entries())faces.set(tile,panels[i]);
  const back=tiles.map(()=>Array(rows*cols));
  for(let k=positions.length;k<Math.min(list.length,positions.length*2);k++){const [i,j]=positions[k-positions.length];back[i][j]=list[k];physicalStock.push([code,list[k].id||list[k].title])}
  for(const [i,tile] of tiles.entries())facesBack.set(tile,back[i]);
 }
 const poster=[...catalog.filter(x=>x.s==='N'),...catalog.filter(x=>x.s==='I')];let pn=0;
 for(let y=0;y<depth;y++)for(let x=-OX;x<width;x++)if(grid[y][x]==='*'&&poster.length)faces.set(tkey(y,x),poster[pn++%poster.length]);
 setTimeout(()=>preloadNear(3.5),400);   // covers on the shelves around the player start loading straight away
}
/* ---- software rasteriser: the shop draws into one Uint32Array and uploads it once per frame.
   It implements only the small slice of Canvas 2D that the shop uses (fillRect, vertical gradients, drawImage strips, clip rects,
   globalAlpha). Textures are read back once and cached; a texture canvas is re-read only after something draws on it. */
const SOFT=new URLSearchParams(location.search).get('soft')!=='0';
const sctx=(()=>{
 const TX=new WeakMap(),COL=new Map(),NAMES=['fillRect','drawImage','clearRect','fill','stroke','fillText','strokeText','putImageData','strokeRect'];
 let scratch=null,sg=null,tick=0,cacheBytes=0;const REG=[],CAP=(window.FireTV?44:160)*1048576,IMGMAX=window.FireTV?160:512;
 function evict(){if(cacheBytes<=CAP)return;REG.sort((a,b)=>a.e.u-b.e.u);let i=0;while(i<REG.length&&cacheBytes>CAP*.75&&REG[i].e.u<tick-1){const r=REG[i++];if(TX.get(r.src)===r.e){TX.delete(r.src);cacheBytes-=r.e.bytes}r.e.d=null}REG.splice(0,i)}
 const BAD={w:1,h:1,d:new Uint32Array([0xff58544a])};
 function watch(src){if(!src.__tx){src.__tx=1;src.__d=0;const g=src.getContext('2d');if(g){for(const n of NAMES){const o=g[n];if(typeof o==='function'&&!Object.prototype.hasOwnProperty.call(g,'__w'+n)){g[n]=function(){src.__d=1;return o.apply(this,arguments)};}}}}}
 function tex(src){
  if(!src)return null;
  let e=TX.get(src);
  const isC=typeof src.getContext==='function';
  if(e){
   if(isC){if(e.w===src.width&&e.h===src.height&&(!src.__d||performance.now()-(e.ts||0)<120)){e.u=tick;return e}}
   else{e.u=tick;return e}
  }
  try{
   let w,h;
   if(isC){
    w=src.width;h=src.height;if(!w||!h)return null;
    watch(src);
    src.__d=0;
    const id=src.getContext('2d').getImageData(0,0,w,h);
    if(e&&e.bytes)cacheBytes-=e.bytes;
    e={w,h,cw:w,ch:h,k:1,d:new Uint32Array(id.data.buffer),ts:performance.now(),u:tick,bytes:w*h*4};cacheBytes+=e.bytes;REG.push({src,e});
   }else{
    if(!(src.complete&&src.naturalWidth))return null;
    w=src.naturalWidth;h=src.naturalHeight;
    if(!scratch){scratch=document.createElement('canvas');sg=scratch.getContext('2d',{willReadFrequently:true})}
    const k=Math.min(1,IMGMAX/Math.max(w,h)),cw=Math.max(1,Math.round(w*k)),ch=Math.max(1,Math.round(h*k));   // big pictures are kept at a smaller size: a stick has little memory
    scratch.width=cw;scratch.height=ch;sg.clearRect(0,0,cw,ch);sg.drawImage(src,0,0,cw,ch);
    const id=sg.getImageData(0,0,cw,ch);e={w,h,cw,ch,k:cw/w,d:new Uint32Array(id.data.buffer),u:tick,bytes:cw*ch*4};cacheBytes+=e.bytes;REG.push({src,e});
   }
  }catch(err){e=BAD}
  TX.set(src,e);return e;
 }
 function parse(s){
  let c=COL.get(s);if(c)return c;
  let r=0,g=0,b=0,a=1;const L=s.length;
  if(s.charCodeAt(0)===35){
   if(L===4||L===5){r=parseInt(s[1]+s[1],16);g=parseInt(s[2]+s[2],16);b=parseInt(s[3]+s[3],16);if(L===5)a=parseInt(s[4]+s[4],16)/255}
   else{r=parseInt(s.slice(1,3),16);g=parseInt(s.slice(3,5),16);b=parseInt(s.slice(5,7),16);if(L>=9)a=parseInt(s.slice(7,9),16)/255}
  }else{
   const v=[0,0,0,1];let k=0,i=s.indexOf('(')+1;
   while(i<L&&k<4){while(i<L){const ch=s.charCodeAt(i);if(ch===45||ch===46||(ch>=48&&ch<=57))break;i++}
    if(i>=L)break;let neg=0,n=0,fr=0,sc=1,dot=0;if(s.charCodeAt(i)===45){neg=1;i++}
    for(;i<L;i++){const ch=s.charCodeAt(i);if(ch>=48&&ch<=57){if(dot){sc/=10;fr+=(ch-48)*sc}else n=n*10+(ch-48)}else if(ch===46)dot=1;else break}
    v[k++]=(neg?-1:1)*(n+fr)}
   r=v[0];g=v[1];b=v[2];a=k>3?v[3]:1;
  }
  r=r<0?0:r>255?255:r|0;g=g<0?0:g>255?255:g|0;b=b<0?0:b>255?255:b|0;a=a<0?0:a>1?1:a;
  c={r,g,b,a};if(COL.size>6000)COL.clear();COL.set(s,c);return c;
 }
 let fs='#000',fsc=null,ga=1,smooth=false,gr=null,cx0=0,cy0=0,cx1=1e9,cy1=1e9,pr=null;const stack=[];
 function rowFill(y,x0,x1,r,g,b,a){   // a: 0..256
  const P=pixels,o=y*W;
  if(a>=256){const v=(0xff000000|(b<<16)|(g<<8)|r)>>>0;for(let x=x0;x<x1;x++)P[o+x]=v;return}
  const inv=256-a,crb=((b<<16)|r)>>>0,cg=g<<8,ca=a;
  for(let x=x0;x<x1;x++){const d=P[o+x];P[o+x]=(0xff000000|((((d&0xff00ff)*inv+(crb&0xff00ff)*ca)>>>8)&0xff00ff)|((((d&0xff00)*inv+cg*ca)>>>8)&0xff00))>>>0}
 }
 const api={
  get canvas(){return cv},
  set fillStyle(v){fs=v;fsc=null},get fillStyle(){return fs},
  set globalAlpha(v){ga=v},get globalAlpha(){return ga},
  set imageSmoothingEnabled(v){smooth=!!v},get imageSmoothingEnabled(){return smooth},
  createLinearGradient(x0,y0,x1,y1){const g={y0,y1,st:[],addColorStop(o,c){this.st.push([o,parse(c)]);this.st.sort((a,b)=>a[0]-b[0])},__g:1};return g},
  save(){stack.push([cx0,cy0,cx1,cy1,ga,smooth])},
  restore(){const s=stack.pop();if(s){cx0=s[0];cy0=s[1];cx1=s[2];cy1=s[3];ga=s[4];smooth=s[5]}},
  beginPath(){pr=null},rect(x,y,w,h){pr=[x,y,w,h]},
  clip(){if(pr){cx0=Math.max(cx0,Math.round(pr[0]));cy0=Math.max(cy0,Math.round(pr[1]));cx1=Math.min(cx1,Math.round(pr[0]+pr[2]));cy1=Math.min(cy1,Math.round(pr[1]+pr[3]))}},
  fillRect(x,y,w,h){
   let x0=Math.round(x),x1=Math.round(x+w),y0=Math.round(y),y1=Math.round(y+h);
   if(x0<cx0)x0=cx0;if(y0<cy0)y0=cy0;if(x1>cx1)x1=cx1;if(y1>cy1)y1=cy1;if(x0<0)x0=0;if(y0<0)y0=0;if(x1>W)x1=W;if(y1>H)y1=H;
   if(x1<=x0||y1<=y0)return;
   if(typeof fs==='object'&&fs&&fs.__g){
    const st=fs.st;if(!st.length)return;const gy0=fs.y0,span=(fs.y1-fs.y0)||1;
    for(let yy=y0;yy<y1;yy++){let t=(yy+.5-gy0)/span;t=t<0?0:t>1?1:t;let k=0;while(k<st.length-1&&st[k+1][0]<t)k++;
     let c;const A=st[k],B=st[Math.min(k+1,st.length-1)];
     if(t<=A[0]||A===B)c=A[1];else if(t>=B[0])c=B[1];else{const q=(t-A[0])/((B[0]-A[0])||1),a=A[1],b=B[1];c={r:a.r+(b.r-a.r)*q|0,g:a.g+(b.g-a.g)*q|0,b:a.b+(b.b-a.b)*q|0,a:a.a+(b.a-a.a)*q}}
     rowFill(yy,x0,x1,c.r,c.g,c.b,Math.round(c.a*ga*256))}
    return;
   }
   if(!fsc)fsc=parse(String(fs));
   const a=Math.round(fsc.a*ga*256);if(a<=0)return;
   for(let yy=y0;yy<y1;yy++)rowFill(yy,x0,x1,fsc.r,fsc.g,fsc.b,a);
  },
  drawImage(src,a,b,c,d,e,f,g,h){
   let sx,sy,sw,sh,dx,dy,dw,dh;
   const T=tex(src);if(!T)return;
   if(e===undefined){sx=0;sy=0;sw=T.w;sh=T.h;dx=a;dy=b;dw=c===undefined?T.w:c;dh=d===undefined?T.h:d}
   else{sx=a;sy=b;sw=c;sh=d;dx=e;dy=f;dw=g;dh=h}
   if(!(dw>0)||!(dh>0)||!(sw>0)||!(sh>0))return;
   if(T.k!==1){const q=T.k;sx*=q;sy*=q;sw*=q;sh*=q}
   let x0=Math.round(dx),x1=Math.round(dx+dw),y0=Math.round(dy),y1=Math.round(dy+dh);
   if(x1<=x0)x1=x0+1;
   if(x0<cx0)x0=cx0;if(y0<cy0)y0=cy0;if(x1>cx1)x1=cx1;if(y1>cy1)y1=cy1;if(x0<0)x0=0;if(y0<0)y0=0;if(x1>W)x1=W;if(y1>H)y1=H;
   if(x1<=x0||y1<=y0)return;
   const D=T.d,tw=T.cw,th=T.ch,P=pixels,kx=sw/dw,ky=sh/dh,gA=ga;
   const mx=tw-1,my=th-1,sm=smooth&&ky>.0001;
   for(let x=x0;x<x1;x++){
    let ix=(sx+(x+.5-dx)*kx)|0;ix=ix<0?0:ix>mx?mx:ix;
    for(let y=y0;y<y1;y++){
     const v=sy+(y+.5-dy)*ky;let px,pa;
     if(sm&&ky>1.35){   // minify: average three taps across the source span
      const s3=ky/3;let i0=(v-s3)|0,i1=v|0,i2=(v+s3)|0;
      i0=i0<0?0:i0>my?my:i0;i1=i1<0?0:i1>my?my:i1;i2=i2<0?0:i2>my?my:i2;
      const p0=D[i0*tw+ix],p1=D[i1*tw+ix],p2=D[i2*tw+ix];
      pa=((p0>>>24)+(p1>>>24)+(p2>>>24))/3;
      px=((((p0&255)+(p1&255)+(p2&255))/3)|0)|(((((p0>>>8)&255)+((p1>>>8)&255)+((p2>>>8)&255))/3|0)<<8)|(((((p0>>>16)&255)+((p1>>>16)&255)+((p2>>>16)&255))/3|0)<<16);
     }else if(sm){   // magnify: bilinear between two rows
      let vv=v-.5;let i0=Math.floor(vv),fr=vv-i0,i1=i0+1;i0=i0<0?0:i0>my?my:i0;i1=i1<0?0:i1>my?my:i1;
      const p0=D[i0*tw+ix],p1=D[i1*tw+ix];
      if(p0===p1||fr<.02){px=p0&0xffffff;pa=p0>>>24}
      else{const q=(fr*256)|0,iq=256-q;pa=((p0>>>24)*iq+(p1>>>24)*q)>>8;
       px=(((((p0&0xff00ff)*iq+(p1&0xff00ff)*q)>>>8)&0xff00ff)|((((p0&0xff00)*iq+(p1&0xff00)*q)>>>8)&0xff00))>>>0}
     }else{let i1=v|0;i1=i1<0?0:i1>my?my:i1;const p1=D[i1*tw+ix];px=p1&0xffffff;pa=p1>>>24}
     const o=y*W+x;
     if(gA>=.999&&pa>=254){P[o]=(0xff000000|px)>>>0}
     else{let a=Math.round(pa*gA);if(a<=0)continue;a+=a>>7;const inv=256-a,d=P[o];
      P[o]=(0xff000000|((((d&0xff00ff)*inv+(px&0xff00ff)*a)>>>8)&0xff00ff)|((((d&0xff00)*inv+(px&0xff00)*a)>>>8)&0xff00))>>>0}
    }
   }
  },
  reset(){tick++;if((tick&15)===0)evict();cx0=0;cy0=0;cx1=1e9;cy1=1e9;ga=1;smooth=false;stack.length=0;pr=null;fs='#000';fsc=null}
 };
 window.__xvCache=()=>[Math.round(cacheBytes/1048576),REG.length];window.__xvCacheTop=()=>REG.map(r=>[r.e.cw+'x'+r.e.ch,r.e.bytes,r.src.id||r.src.tagName||'']).sort((a,b)=>b[1]-a[1]).slice(0,14).map(x=>x.join(' '));
 api.watch=watch;api.parse=parse;return api;
})();
/* sign boards (themedTex) carry smoothed half-size copies: a 720-wide sign squeezed into ~150 screen columns sampled one texel column
   in five, so the lettering broke up into gibberish. The copy nearest the size on screen is sampled instead */
function mipFor(t,h){const z=t.height,lv=Math.min(4,Math.floor(Math.log2(z/h)));if(lv<1)return t;const M=t._mip||(t._mip=[t]);
 for(let i=1;i<=lv;i++)if(!M[i]){const s=M[i-1],c=document.createElement('canvas');c.width=Math.max(1,s.width>>1);c.height=Math.max(1,s.height>>1);const x=c.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(s,0,0,c.width,c.height);M[i]=c}
 return M[lv]}
function strip(t,u,dx,top,h,wd=1){if(!t||h<=0)return;if(t._mipOK&&h<t.height*.7)t=mipFor(t,h);let w=t.naturalWidth||t.width,z=t.naturalHeight||t.height;ctx.drawImage(t,clamp(u*w|0,0,w-1),0,1,z,dx,top,wd,h)}
let G=null,glFailed=false;let glPref='auto',glCrashed=false;try{if(!window.FireTV&&localStorage.getItem('xvGfx')==='soft'&&!localStorage.getItem('xvGfxUser'))localStorage.removeItem('xvGfx');   // phones/computers: an old automatic fallback to software must not stick (it made the iPhone crawl)
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);// Fire TV now starts on the GPU: with one upload per frame and the texture atlas it is about twice as fast as software drawing there.
// One-time move for sticks where an automatic fallback (not the user's own choice) had stored 'soft'.
if(window.FireTV&&!localStorage.getItem('xvGfxV2')){localStorage.setItem('xvGfxV2','1');localStorage.removeItem('xvGlSlow');if(localStorage.getItem('xvGfx')==='soft'&&!localStorage.getItem('xvGfxUser'))localStorage.removeItem('xvGfx')}
window.xvGfxDefault=(IOS||localStorage.getItem('xvGlSlow'))?'soft':'auto';   // iPhones spent ~250 ms per frame waiting on the GPU path (measured on a real phone), so they start on software drawing
glPref=localStorage.getItem('xvGfx')||window.xvGfxDefault;if(localStorage.getItem('xvGlTry')){localStorage.removeItem('xvGlTry');
 // the app died early with the GPU on. A Fire Stick also closes apps for memory now and then, so only two early deaths in a row switch to software.
 const n=(+localStorage.getItem('xvGlTryN')||0)+1;localStorage.setItem('xvGlTryN',String(n));if(window.FireTV&&n>=2){localStorage.setItem('xvGfx','soft');localStorage.removeItem('xvGlTryN');glPref='soft';glCrashed=true}}}catch{}let glFrames=0;const GLON=new URLSearchParams(location.search).get('gl')!=='0'&&glPref!=='soft';let glChk=0,glLast=0,glSlow=0;
function failGL(){if(G&&G.canvas)G.canvas.hidden=true;G=null;glFailed=true;needSize=true}
// The GPU frame is shown by putting the WebGL canvas itself on screen, exactly over #view.
// Copying it into the small 2D canvas every frame forced a GPU read-back on the Fire Stick.
// Idle screen: one small snapshot of the shop, scaled up (which softens it like the old blur) and darkened.
// The old CSS blur on the live full-screen canvases was redone by the compositor every frame while the logo bounced:
// almost two of the stick's four cores busy with nothing moving.
window.xvIdleSnap=function(){try{const st=cv.parentElement;let s=document.getElementById('xvIdleSnap');if(!s){s=document.createElement('canvas');s.id='xvIdleSnap';s.setAttribute('aria-hidden','true');st.insertBefore(s,cv)}
 const sw=Math.max(32,W>>2),sh=Math.max(16,H>>2),a=document.createElement('canvas');a.width=sw;a.height=sh;const ac=a.getContext('2d');ac.imageSmoothingEnabled=true;
 draw();ac.drawImage(G?G.canvas:cv,0,0,sw,sh);   // read straight after drawing: a WebGL canvas is cleared once it has been shown
 s.width=sw*2;s.height=sh*2;const c=s.getContext('2d');c.imageSmoothingEnabled=true;c.drawImage(a,0,0,s.width,s.height);c.fillStyle='rgba(0,0,0,.2)';c.fillRect(0,0,s.width,s.height);s.hidden=false;return true}catch(e){return false}};
window.xvIdleSnapOff=()=>{const s=document.getElementById('xvIdleSnap');if(s)s.hidden=true};
function glShow(){const c=G.canvas;if(!c.isConnected){c.className='xvGlView';c.setAttribute('aria-hidden','true');c.style.cssText='position:absolute;left:0;top:0;pointer-events:none';cv.after(c)}
 const k=cv.style.width+'|'+cv.style.height+'|'+cv.style.transform;if(c.__k!==k){c.__k=k;c.style.width=cv.style.width;c.style.height=cv.style.height;c.style.transformOrigin='0 0';c.style.transform=cv.style.transform}if(c.hidden)c.hidden=false}
function initGL(){try{if(!window.xvGL){glFailed=true;return}G=window.xvGL.create({parse:sctx.parse,watch:sctx.watch,floorPx,lanePx,ceilPx,matPx,LG,matRev:()=>matRevN,canvas:()=>cv,onLost:failGL});if(!G)glFailed=true}catch(e){console.warn('gl',e);G=null;glFailed=true}}
let W=1,H=1,buf,pixels,quality=window.xvSafe?'lite':'auto',streetMode=window.xvSafe?'simple':'auto',exposure=1;
// adaptive resolution: if frames get slow on a weak phone or TV, drop the internal render size a notch (and win it back when there's headroom)
/* View distance. Real films within NEARD tiles; past that each shelf is a stand-in picture of itself (one quad or one strip instead
   of ~70 cases); past FARD tiles the shop ends in a hazy painted backdrop, so the whole floor is never drawn at once. */
const NEARD=5.6,FARD=14;
let tvLite=!!window.FireTV||/[?&](tv|remote)=1/.test(location.search),resScale=tvLite?(window.xvProfile&&window.xvProfile.scale)||.62:1,perfEma=0,perfSlow=0,perfN=0,perfPrev=0,perfCool=performance.now()+(tvLite?2500:5000),needSize=false;
const forcedScale=parseFloat(new URLSearchParams(location.search).get('scale'))||0;if(forcedScale)resScale=forcedScale;
let boostOn=false;const BOOST_W=640;
function perfNote(ms,gap){if(boostOn||forcedScale||quality!=='auto'||params.get('output'))return;
 // gap = time since the previous frame while moving: on a slow TV box canvas work finishes later than draw() returns, so the gap shows the real frame rate
 perfEma=perfEma?perfEma*.6+ms*.4:ms;if(gap>0&&gap<2500)perfSlow=perfSlow?perfSlow*.6+gap*.4:gap;
 const severe=tvLite&&(perfEma>70||perfSlow>150);   // 7 fps or worse: don't wait around, jump straight down
 if(++perfN<(tvLite?(severe?2:5):40))return;const now=performance.now();if(now<perfCool)return;
 const LK=(window.xvLockFps&&window.xvLockFps())||60,T=1000/LK,hd=LK===30?.62:.9,down=tvLite?(perfEma>T*hd||perfSlow>T*1.45):perfEma>17,up=tvLite?(perfEma<T*hd*.6&&perfSlow<T*1.12):perfEma<6.5,lo=tvLite?.42:.6;   // TV aims for 60 fps: the picture gets a little smaller rather than the walk getting choppy
 if(down&&resScale>lo){resScale=Math.max(lo,resScale*(tvLite?(severe?.5:.82):.85))}else if(up&&resScale<(tvLite?.62:1)){resScale=Math.min(tvLite?.62:1,resScale/.88)}   /* TV: never above 62% (about 450 px across): left free it crept up to full size and every frame took ~75 ms */else return;
 perfCool=now+(tvLite?(severe?350:700):3000);perfN=0;perfEma=0;perfSlow=0;needSize=true;rev++}
const params=new URLSearchParams(location.search),isTV=!!window.FireTV||params.get('remote')==='1'||params.get('tv')==='1';
function size(){const r=(cv.parentElement||cv).getBoundingClientRect();if(!r.height||!r.width)return; // measure the stage box, never the canvas we size ourselves
 // TV floor of 360 px across: below that the stretched picture was too soft to make anything out (the GPU path keeps up at this size)
 const px=Number(params.get('output'))||r.width*(devicePixelRatio||1),target=Math.max(isTV?360:0,(quality==='detail'?(isTV?960:690):quality==='lite'?405:isTV?(px>=2750?840:720):618)*resScale), aspect=r.width/r.height;
 const portrait=r.width<r.height;
 H=Math.max(resScale<.6?36:68,Math.round(Math.min(target/aspect,r.height*.78,(portrait?420:(quality==='detail'&&isTV?540:isTV?(target>500?480:400):304))*resScale)));
 if(isTV)H=Math.max(H,Math.round(360/aspect));
 if(isTV&&boostOn)H=Math.max(H,Math.round(BOOST_W/aspect));   /* close-up covers readable: about 640 px across while you browse a shelf */
 // small TV pictures are scaled up with crisp pixel edges: smoothing a 360 px picture to 1080p smeared everything
 document.body.classList.toggle('xvCrisp',false);   /* smooth upscaling on the TV too: the hard-pixel look turned far box art into a few big blocks you could not recognise (Dec 2026) */
 W=Math.max(resScale<.6?48:64,Math.round(H*aspect));
 const presented=window.__xvPresented||(window.__xvPresented={w:0,h:0});
 const present=()=>{presented.w=r.width;presented.h=r.height;cv.style.width=W+'px';cv.style.height=H+'px';cv.style.transformOrigin='0 0';cv.style.transform='scale('+(r.width/W)+','+(r.height/H)+')'};
 // Same backing size (eg. a 1px URL-bar shift): only the presentation transform needs updating.
 if(W===cv.width&&H===cv.height){present();return}
 cv.width=W;cv.height=H;rctx.imageSmoothingEnabled=false;buf=rctx.createImageData(W,H);pixels=new Uint32Array(buf.data.buffer);if(SOFT&&GLON&&!G&&!glFailed)initGL();if(G)G.resize(W,H);ctx=G?G.api:SOFT?sctx:rctx;invalidate();
 present();
 rev++;last=null; // a resize clears the bitmap, so make sure the loop repaints at once
}
addEventListener('resize',size);size();
// Phones fire resize before layout settles and sometimes not at all on rotation,
// so watch the stage box and the visual viewport too.
const stageBox=cv.closest('#stage')||document.getElementById('stage')||cv.parentElement||cv;
if('ResizeObserver' in window){
  let pending=0;
  new ResizeObserver(()=>{cancelAnimationFrame(pending);pending=requestAnimationFrame(()=>{size();draw()})}).observe(stageBox);
}
// Some webviews (Fire TV Silk, iOS standalone) resize the stage without firing any
// resize event, so poll the stage box at a lazy cadence as a safety net.
setInterval(()=>{const b=stageBox.getBoundingClientRect(),p=window.__xvPresented||{w:0,h:0};if(Math.abs(b.width-p.w)>1||Math.abs(b.height-p.h)>1){size();}},400);
addEventListener('orientationchange',()=>{setTimeout(()=>{size();draw()},180)});
if(window.visualViewport)visualViewport.addEventListener('resize',()=>{size();draw()});
const p={};
let door=false, doorSlide=0;
function restart(){Object.assign(p,{x:11.50,y:2.48,a:PI/2,zone:'@',hit:null});door=false;doorSlide=0}
restart();
const signTile=c=>(c>='1'&&c<='8')||c==='0';   /* aisle boards: 1-5 and 7, 8, 0 for the sixth to eighth aisles ('6' the TV sign); 7/8/0 used to fall through and draw as brick pillars */
const openTile=c=>c==='.'||c==='s'||c==='§'||c==='\u00a4'||(c==='@'&&door)||signTile(c);   // 's' = cardboard stand-up: you can walk straight through it
// Props that are smaller than their tile block only their own box, so there are no invisible walls round them:
// the concession counter (slush machine, popcorn) is half a tile deep and the centre TV stand is a small box in the middle aisle.
const inBox=(px,py,b,m)=>px>b[0]-m&&px<b[2]+m&&py>b[1]-m&&py<b[3]+m;
function free(x,y){const r=.15;return [-r,r].every(i=>[-r,r].every(j=>{const px=x+i,py=y+j,gx=Math.floor(px),c=grid[Math.floor(py)]?.[gx];
 return c==='j'?px<gx+.72:c==='a'?!(px>gBinBox[0]+.05&&px<gBinBox[2]-.05&&py>gBinBox[1]+.05&&py<gBinBox[3]-.03):c==='z'?!inBox(px,py,CB,.02):c==='~'?!inBox(px,py,AVBOX,.08):c==='?'?!inBox(px,py,clawBox,.02):c==='b'?!inBox(px,py,binBox,.02):c==='¶'?!inBox(px,py,mapBoard,.03):openTile(c)}))}   // the 3D-glasses bin is a box in its tile: walk right round it   // the snack shelf is only a quarter of a tile deep, so you can walk right up to it
function teleport(code){if(!sd[code])return;BRW.on=false;[p.x,p.y,p.a]=sd[code].slice(3);p.zone=code}
function update(dt,mv,turn,strafe){
 if(!free(p.x,p.y)){   // never stay wedged: if a saved or teleported position lands inside something solid, step out to the nearest open floor
  let best=null,bd=1e9;for(let r=.1;r<=3&&!best;r+=.1)for(let k=0;k<24;k++){const an=k/24*PI*2,nx=p.x+Math.cos(an)*r,ny=p.y+Math.sin(an)*r;if(free(nx,ny)){const d=r;if(d<bd){bd=d;best=[nx,ny]}}}
  if(best){p.x=best[0];p.y=best[1]}
 }
 door=Math.abs(p.x-11.5)<1.55&&p.y<4.65;
 /* turning eases in and out (about a tenth of a second) instead of jumping straight to full speed and stopping dead: the D-pad is
    all-or-nothing, and with the shelves close up that jump read as a jerk. Touch and mouse look set p.a directly and are untouched. */
 turnV+=(turn-turnV)*Math.min(1,dt*(Math.abs(turn)>Math.abs(turnV)?11:16));if(Math.abs(turnV)<.004&&!turn)turnV=0;
 p.a=(p.a+turnV*dt*1.95)%(PI*2);const x=(Math.cos(p.a)*mv-Math.sin(p.a)*strafe)*dt*2.45,y=(Math.sin(p.a)*mv+Math.cos(p.a)*strafe)*dt*2.45;const ox0=p.x,oy0=p.y;if(free(p.x+x,p.y))p.x+=x;if(free(p.x,p.y+y))p.y+=y;stride+=Math.hypot(p.x-ox0,p.y-oy0);if(stride>.7){stride=0;try{window.xvStep&&window.xvStep()}catch{}}}
let stride=0,turnV=0;
function clock(dt=0){
 doorSlide=clamp(doorSlide+dt*(door?1.25:-0.95),0,1);   // slower, eased bi-parting doors (see pane)
 const now=new Date(),localMinute=now.getHours()*60+now.getMinutes()+now.getSeconds()/60+now.getMilliseconds()/60000;
 const t=streetMode==='day'?14*60:streetMode==='night'?22*60:localMinute;
 let daylight=Math.min((t-5*60)/102,(21*60-t)/125);
 if(window.xvStreet&&streetMode==='auto')daylight=window.xvStreet.light(localMinute);
 const cloud=window.xvStreet?window.xvStreet.state.cloud:50;
 exposure=clamp(daylight,0,1);exposure=exposure*exposure*(3-2*exposure);
 exposure*=1-(cloud/100)*.28;
 return {mode:streetMode,minute:localMinute,daylight:exposure,period:exposure>.72?'Daytime':exposure>.07?'Twilight':'Night'}
}
let streetX=-9,outsideMode='auto';try{outsideMode=window.xvSafe?'simple':(localStorage.getItem('xvOutside')||'auto')}catch{}
function setOutside(v){if(window.xvSafe)v='simple';outsideMode=v;try{localStorage.setItem('xvOutside',v)}catch{}invalidate()}
function street(x,y,h,rx,ry){
 // simple outside view: the real Dundalk photo (Long Walk, day and night, cross-faded by the time of day) instead of the
 // live street scene. Still only two picture strips a column, so it stays as cheap as the old flat sky and pavement.
 const simpleOut=outsideMode==='simple'||(outsideMode==='auto'&&isTV&&resScale<.85);
 if(window.xvStreet&&!simpleOut){
  // the distant street is soft anyway: paint it two columns at a time
  const pair=(quality!=='detail'||isTV)&&W>=96;   /* a Fire Stick always pairs: the street was a third of a window view's cost */
  if(pair&&(x&1)&&streetX===x-1){streetX=-9;return}
  const cw=pair&&!(x&1)&&x+1<W?2:1;streetX=x;
  window.xvStreet.drawWindow(ctx,x,y,h,rx,ry,p.x,p.y,cw);
  const k=window.xvStreet.state.kind;
  if(k==='rain'||k==='drizzle'||k==='storm')window.xvStreet.drawGlass(ctx,x,y,h,.9);
  return;
 }
 const d=(p.y+2.8)/Math.max(.065,-ry), tile=.5+(p.x+rx*d-11.5)/8.60, u=1-Math.abs((tile%2+2)%2-1);
 const size=H*3.68/d, start=H*.50-size*.49, end=start+size;
 function slice(t){
  if(!t.complete||!t.naturalWidth)return;
  const tw=t.naturalWidth,th=t.naturalHeight,s=clamp(u*tw|0,0,tw-1),lo=Math.max(y,start),hi=Math.min(y+h,end);
  if(y<start)ctx.drawImage(t,s,0,1,1,x,y,1,Math.min(h,start-y));
  if(hi>lo)ctx.drawImage(t,s,(lo-start)*th/size,1,(hi-lo)*th/size,x,lo,1,hi-lo);
  if(y+h>end){const from=Math.max(end,y);ctx.drawImage(t,s,th-1,1,1,x,from,1,y+h-from)}
 }
 const day=through.get('day'),night=through.get('night');
 ctx.fillStyle=exposure>.6?'#7897a1':'#152839';ctx.fillRect(x,y,1,h);
 if(exposure>.002||!night.naturalWidth)slice(day);
 if(exposure<.998){ctx.globalAlpha=1-exposure;slice(night);ctx.globalAlpha=1}
}
function pane(c,u,x,top,h,rx,ry,open=false,gx=0){
 const entrance=c==='@', outside=c==='^', a=entrance?.13:.10,b=entrance?.98:.975, y=top+h*a, hh=h*(b-a);
 if(outside){street(x,top,h,rx,ry);return}
 if(!open){   /* on a column the paired street paint already covered, keep the wall off the glass: it showed as a line down every other column */
  if((x&1)&&streetX===x-1){ctx.save();ctx.beginPath();ctx.rect(x,top,1,y-top);ctx.rect(x,y+hh,1,top+h-y-hh);ctx.clip();strip(wall,u,x,top,h);ctx.restore()}else strip(wall,u,x,top,h);
  street(x,y,hh,rx,ry);
 }
 const frame=(y,height,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,1,height)};
 const edge=u<.02||u>.98;
 const eo=open&&entrance?doorSlide*doorSlide*(3-2*doorSlide):0, g0=.5-.42*eo, g1=.5+.42*eo;   // two glass leaves slide apart toward the side posts
 if(entrance)strip(entranceSign,u,x,top+h*.028,h*.096);
 if(edge)frame(y,hh,entrance?'#a27a2a':'#3e6082');
 if(!edge&&(!open||!entrance||u<g0||u>g1)){
  strip(glass,u,x,y,hh);
  // posters are taped to the INSIDE of the glass: drawn on top of the pane, then a faint reflection and the mullions over them
  if(!open&&gx%2===0&&u>.04&&u<.96){const t=(u-.04)/.92;ctx.imageSmoothingEnabled=true;strip(winDisplays[(((gx>>1)%winDisplays.length)+winDisplays.length)%winDisplays.length],t,x,y+hh*.22,hh*.74);ctx.imageSmoothingEnabled=false;ctx.fillStyle='rgba(20,30,40,.18)';ctx.fillRect(x,y+hh*.22,1,hh*.74)}   // dark backing shadow so the paper sits against the glass
  /* sheen stripes and the top glint line read as lines across the glass: gone */

  if(entrance)frame(y+hh*.56,h*.010,'#c29a3e');
  if(entrance){const mid=Math.abs(u-.5)<.007&&!open;const inner=open&&(Math.abs(u-g0)<.012||Math.abs(u-g1)<.012);if(mid||inner){ctx.fillStyle='#d9ae49';ctx.fillRect(x,y,1,hh)}
   const hl=open?g0-.07:.43,hr=open?g1+.04:.54;if((u>hl&&u<hl+.03)||(u>hr&&u<hr+.03))frame(top+h*.555,h*.025,'#e2b967')}
  // window stickers, applied to the inside of the glass
  if(((gx%5)+5)%5===2&&u>.63&&u<.76){const t=(u-.63)/.13;ctx.globalAlpha=.92;strip(sticker,t,x,y+hh*.60,hh*.16);ctx.globalAlpha=1}
  if(((gx%7)+7)%7===4&&u>.05&&u<.14){const t=(u-.05)/.09;ctx.globalAlpha=.85;strip(sticker,t,x,y+hh*.12,hh*.095);ctx.globalAlpha=1}
 }
 frame(y,h*.013,entrance?'#d9ae49':'#6686a5');frame(y+hh-h*.016,h*.022,entrance?'#a6803b':'#365c82');
 if(!open&&!entrance){ctx.fillStyle='rgba(255,255,255,.12)';ctx.fillRect(x,y+h*.013,1,Math.max(1,h*.006));ctx.fillStyle='#c9ccd0';ctx.fillRect(x,y+hh-h*.040,1,h*.024);ctx.fillStyle='#8b8f96';ctx.fillRect(x,y+hh-h*.020,1,Math.max(1,h*.004));ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(x,y+hh+h*.002,1,Math.max(1,h*.012))}   // white sill under the glass and a soft shadow beneath it
}
let _ovEl=null;const panelUp=()=>{const o=_ovEl||(_ovEl=document.getElementById('overlay'));return !!o&&!o.hidden&&!o.classList.contains('sky')};   /* a solid panel covers the shop: no timed redraws behind it */
function wantsFrame(){if(last&&last.rev===rev&&last.x===p.x&&last.y===p.y&&last.a===p.a&&panelUp())return false;return !last||last.rev!==rev||(((G&&G.limHit&&G.limHit())||smBudget<=0||phBud<=0)&&performance.now()-(last.ts||0)>90)||   /* a frame ran out of its cover budget: draw again soon so the rest turn up while you stand still */(selKey&&performance.now()-(last.ts||0)>45)||   /* a selected case keeps its shine moving */last.x!==p.x||last.y!==p.y||last.a!==p.a||last.doorSlide!==doorSlide||Math.abs(last.exposure-exposure)>.011||((Math.hypot(p.x-17.5,p.y-2.4)<9||Math.hypot(p.x-21.5,p.y-3)<9)&&performance.now()-(last.ts||0)>55)||(!!window.xvStreet&&(p.y<6||Math.sin(p.a)<-.3)&&performance.now()-(last.ts||0)>70)}   // keep redrawing while the street is in view so cars and people move at real speed even when you stand still

/* ---- real 3D boxes for the bargain bin and popcorn machines ----
   Ray vs axis-aligned box in plan view, then perspective-projected side faces and a visible top face. */
function rayBox(rx,ry,x0,y0,x1,y1){
 let tn=-Infinity,tf=Infinity,side=0;
 if(Math.abs(rx)<1e-9){if(p.x<x0||p.x>x1)return null}else{let a=(x0-p.x)/rx,b=(x1-p.x)/rx;if(a>b){const t=a;a=b;b=t}if(a>tn){tn=a;side=0}if(b<tf)tf=b}
 if(Math.abs(ry)<1e-9){if(p.y<y0||p.y>y1)return null}else{let a=(y0-p.y)/ry,b=(y1-p.y)/ry;if(a>b){const t=a;a=b;b=t}if(a>tn){tn=a;side=1}if(b<tf)tf=b}
 if(tn>=tf||tn<.06)return null;
 return [tn,tf,side]
}
const _avg=new Map();
function avgTop(tex){const cv=typeof tex==='function'?tex(1,1,1):tex;if(!cv)return '#6a6e74';let v=_avg.get(cv);if(v)return v;
 try{const q=document.createElement('canvas');q.width=q.height=1;const g=q.getContext('2d');g.drawImage(cv,0,0,cv.width||cv.naturalWidth,cv.height||cv.naturalHeight,0,0,1,1);const d=g.getImageData(0,0,1,1).data;v=`rgb(${Math.min(255,d[0]*1.25+18)|0},${Math.min(255,d[1]*1.25+18)|0},${Math.min(255,d[2]*1.25+18)|0})`}catch(e){v='#6a6e74'}
 _avg.set(cv,v);return v}
let _bfTex=null;const _bfTop=(xx,yfar,ynear)=>{ctx.fillStyle=avgTop(_bfTex);ctx.fillRect(xx,yfar,1,ynear-yfar)};   // shared default top face (was a new closure for every box in every column)
// 3D path: boxes met in the column loop are listed once per frame and drawn afterwards as real boxes (box3);
// the column loop keeps only what callers need (where the box is on screen) and any custom top painter.
let BX3=null;
const _avg3=new Map();function avgTop3(t){let v=_avg3.get(t);if(!v){const m=/(\d+)\D+(\d+)\D+(\d+)/.exec(avgTop(t))||[0,106,110,116];v=[m[1]/255,m[2]/255,m[3]/255,1];_avg3.set(t,v)}return v}
function box3(e){const b=e.bx,x0=b[0],y0=b[1],x1=b[2],y1=b[3],T=e.tex,fn=typeof T==='function';
 _xs[0]=x0;_ys[0]=y0;_xs[1]=x1;_ys[1]=y0;_xs[2]=x1;_ys[2]=y1;_xs[3]=x0;_ys[3]=y1;if(!vis3(4))return;
 const face=(ax,ay,bx_,by_,side,sy,sx,fb)=>{const t=fn?T(side,sy,sx):T;if(!t)return;const n=side===1&&e.rep>1?e.rep:1;
  for(let k=0;k<n;k++){const a0=k/n,a1=(k+1)/n;vq(t,ax+(bx_-ax)*a0,ay+(by_-ay)*a0,ax+(bx_-ax)*a1,ay+(by_-ay)*a1,e.h0,e.h1,0,0,1,1,fb,0)}};
 if(C3y<y0)face(x1,y0,x0,y0,1,1,0,.02);
 if(C3y>y1)face(x0,y1,x1,y1,1,-1,0,.02);
 if(C3x<x0)face(x0,y0,x0,y1,0,0,1,.17);
 if(C3x>x1)face(x1,y1,x1,y0,0,0,-1,.17);
 if(!e.top&&e.h1<.52){quad4(x0,y0,e.h1,x1,y0,e.h1,x1,y1,e.h1,x0,y1,e.h1);emit(null,0,0,1,1,.05,0,avgTop3(T))}
 else if(e.top&&e.top.t3&&e.h1<.52){const t3=e.top.t3,s=e.top.s3||1,z=e.h1;   /* textured top, tiled every 1/s along x like the column version */
  for(let a=Math.floor(x0*s)/s;a<x1;a+=1/s){const xa=Math.max(x0,a),xb=Math.min(x1,a+1/s);quad4(xa,y0,z,xb,y0,z,xb,y1,z,xa,y1,z);emit(t3,(xa-a)*s,0,(xb-a)*s,1,.03,1)}}}
function boxFace(x,rx,ry,bx,tex,h0,h1,top,rep=1,fog=1){
 const r=rayBox(rx,ry,bx[0],bx[1],bx[2],bx[3]);if(!r)return null;
 if(BX3){const k=((bx[0]*131.7+bx[1])*137.3+bx[2])*139.1+bx[3]+h0*.0173+h1*.00291;if(!BX3.has(k))BX3.set(k,{bx,tex,h0,h1,top:top||null,rep,fog});   /* listed once a frame under a number made from the box (building a text key every column was a big cost) */
  const [tn,tf,side]=r,ph=H/Math.max(.08,tn),st=(H-ph)/2,ytop=st+ph*(1-h1),ybot=st+ph*(1-h0),ZA=G.api;
  if(top&&!top.t3&&h1<.52){const pf=H/Math.max(.08,tf),yfar=(H-pf)/2+pf*(1-h1);if(ytop>yfar){ZA.zd(tn);top(x,yfar,ytop,tn,tf,bx)}}
  let u=side?(p.x+tn*rx-bx[0])/(bx[2]-bx[0]):(p.y+tn*ry-bx[1])/(bx[3]-bx[1]);u=Math.min(.999,Math.max(0,u));if(side?ry>0:rx<0)u=1-u;if(rep>1&&side===1)u=(u*rep)%1;
  ZA.zd(tn*.995);   // the caller's rims and shadows for this box sit at its distance
  return {tn,ytop,ybot,ph,u,side}}
 if(!top){_bfTex=tex;top=_bfTop}   // every prop gets a top face, never see-through
 const [tn,tf,side]=r, ph=H/Math.max(.08,tn), st=(H-ph)/2, ytop=st+ph*(1-h1), ybot=st+ph*(1-h0);
 if(top&&h1<.52){const pf=H/Math.max(.08,tf),yfar=(H-pf)/2+pf*(1-h1);if(ytop>yfar)top(x,yfar,ytop,tn,tf,bx)}
 const hx=p.x+tn*rx, hy=p.y+tn*ry;
 let u=side?(hx-bx[0])/(bx[2]-bx[0]):(hy-bx[1])/(bx[3]-bx[1]);
 u=Math.min(.999,Math.max(0,u));
 if(side?ry>0:rx<0)u=1-u;
 if(rep>1&&side===1)u=(u*rep)%1;
 ctx.fillStyle='#1c1816';ctx.fillRect(x,ytop,1,Math.max(1,ybot-ytop));   // solid backing: nothing behind a prop may show through gaps in its texture
 strip(typeof tex==='function'?tex(side,ry,rx):tex,u,x,ytop,ybot-ytop);
 // distance fog as a fixed colour + globalAlpha: same blend, but no new colour string to build and parse for every box in every column
 {const ga=ctx.globalAlpha;ctx.fillStyle='#0d0d13';ctx.globalAlpha=ga*clamp((tn*.058+(side?.02:.17))*fog,.05,.77);ctx.fillRect(x,ytop,1,Math.max(1,ybot-ytop));ctx.globalAlpha=ga}
 return {tn,ytop,ybot,ph,u,side}
}
const binBox=[7.04,2.06,7.96,2.94], popBoxes=[20,21,22].map(c=>[c+.20,3.24,c+.80,3.78]);
let binSig='',_ry=0;
const binTopTex=texture(384,384,()=>{});
function paintBinTop(){
 const c=binTopTex.getContext('2d'),W=384,Hh=384;c.setTransform(1,0,0,1,0,0);
 let g=c.createLinearGradient(0,0,0,Hh);g.addColorStop(0,'#10131a');g.addColorStop(1,'#07080c');c.fillStyle=g;c.fillRect(0,0,W,Hh);
 let sd=41;const rr=()=>(sd=(sd*16807)%2147483647)/2147483647;
 /* every film shows its cover once; the rest of the pile is cases lying face down (no film appears twice) */
 const n=bargainStock.length,TOT=26,backs=Math.max(0,TOT-n);
 for(let i=0;i<TOT;i++){
  const m2=i>=backs?bargainStock[i-backs]:null;
  const cw=104,ch=146,x=24+rr()*(W-48),y=24+rr()*(Hh-48),rot=(rr()-.5)*2.6;
  c.save();c.translate(x,y);c.rotate(rot);c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=8;c.shadowOffsetY=3;
  if(m2){try{c.drawImage(shell(m2),-cw/2,-ch/2,cw,ch)}catch(e){c.fillStyle='#262c38';c.fillRect(-cw/2,-ch/2,cw,ch)}}
  else{const tone=['#1b2a4a','#3a1d22','#1f3a2c','#2c2c34','#40311a'][i%5];c.fillStyle=tone;c.fillRect(-cw/2,-ch/2,cw,ch);c.shadowColor='transparent';
   c.fillStyle='rgba(255,255,255,.16)';for(let k=0;k<6;k++)c.fillRect(-cw/2+10,-ch/2+16+k*9,cw-20-(k%3)*14,4);   /* blurb */
   c.fillStyle='rgba(255,255,255,.22)';c.fillRect(-cw/2+10,ch/2-60,cw*.42,30);   /* stills */
   c.fillStyle='#eee';c.fillRect(cw/2-40,ch/2-26,30,16);c.fillStyle='#111';for(let k=0;k<12;k++)c.fillRect(cw/2-38+k*2.3,ch/2-24,1+(k%3===0),12);   /* barcode */
   c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=2;c.strokeRect(-cw/2+1,-ch/2+1,cw-2,ch-2)}
  c.restore()
 }
}
function refreshBinTop(){
 const sig=bargainStock.map(m2=>{try{const a=art(m2);return (a&&(a.naturalWidth||a.width))||0}catch(e){return 0}}).join(',');
 if(sig!==binSig){binSig=sig;paintBinTop()}
}
function binTop(x,yfar,ynear,tn,tf,bx){
 const y0=Math.max(0,Math.floor(yfar)),y1=Math.min(H-1,Math.ceil(ynear)),T=binTopTex.width;
 for(let y=y0;y<=y1;y++){
  const dy=y+.5-H/2;if(dy<.5)continue;
  const t=H*(.5-.30)/dy;if(t<tn-.03||t>tf+.03)continue;
  const wx=p.x+t*_rx,wy=p.y+t*_ry;
  let u=(wx-bx[0])/(bx[2]-bx[0]),v=(wy-bx[1])/(bx[3]-bx[1]);u=u<0?0:u>.999?.999:u;v=v<0?0:v>.999?.999:v;
  ctx.drawImage(binTopTex,(u*T)|0,(v*T)|0,1,1,x,y,1,1)
 }
}
let _rx=0;
function drawBin(x,rx,ry,center){
 _rx=rx;_ry=ry;
 const f=boxFace(x,rx,ry,binBox,binFace,0,.30,binTop);if(!f)return;
 strip(binRim,f.u,x,f.ytop,Math.max(2,f.ph*.012));
 ctx.fillStyle='rgba(0,0,0,.30)';ctx.fillRect(x,f.ybot-Math.max(1,f.ph*.015),1,Math.max(1,f.ph*.015));
 if(center&&f.tn<3.6){p.hit={kind:'shelf',code:'b',aim:clamp((f.ytop+f.ph*.02)/H,.42,.78)};return 'b'}
}

/* Bin by the tills, brimming with used cardboard 3D glasses */
function glassesAt(c,x,y,rot,s){c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);
 c.fillStyle='#f1efe8';c.strokeStyle='#8a867a';c.lineWidth=1.4;c.beginPath();c.moveTo(-34,-12);c.lineTo(34,-12);c.lineTo(34,14);c.lineTo(12,14);c.lineTo(8,4);c.lineTo(-8,4);c.lineTo(-12,14);c.lineTo(-34,14);c.closePath();c.fill();c.stroke();
 c.fillStyle='#19b5e8';c.fillRect(-29,-7,20,15);c.fillStyle='#e0261e';c.fillRect(9,-7,20,15);
 c.fillStyle='#f1efe8';c.strokeStyle='#8a867a';c.beginPath();c.moveTo(-34,-12);c.lineTo(-62,-18);c.lineTo(-62,-8);c.lineTo(-34,-4);c.fill();c.stroke();c.beginPath();c.moveTo(34,-12);c.lineTo(62,-18);c.lineTo(62,-8);c.lineTo(34,-4);c.fill();c.stroke();c.restore()}
const glassTopTex=texture(384,384,(c,w,h)=>{
 c.fillStyle='#8a867c';c.fillRect(0,0,w,h);
 for(let i=0;i<90;i++){glassesAt(c,20+rng()*(w-40),20+rng()*(h-40),(rng()-.5)*6.2,.9+rng()*.5)}
 const v=c.createRadialGradient(w/2,h/2,w*.2,w/2,h/2,w*.62);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.55)');c.fillStyle=v;c.fillRect(0,0,w,h)});
const glassSide=texture(256,128,(c,w,h)=>{
 grad(c,w,h,['#3a3f46','#2b2f35','#22262b']);for(let x=10;x<w;x+=32){c.fillStyle='rgba(0,0,0,.28)';c.fillRect(x,0,3,h);c.fillStyle='rgba(255,255,255,.07)';c.fillRect(x+3,0,1,h)}
 c.fillStyle='#16181c';c.fillRect(0,0,w,9);c.fillStyle='#f4efe0';c.fillRect(40,34,176,66);c.fillStyle='#1b1410';c.fillRect(42,36,172,62);
 glassesAt(c,86,60,0,.5);c.fillStyle='#f4efe0';c.font='800 15px "Barlow Condensed",sans-serif';c.textAlign='left';c.fillText('3D GLASSES',118,56,92);c.fillStyle='#f6c516';c.fillText('PLEASE RETURN',118,76,92);
 noise(c,w,h,500,.2)});
const gBinBox=[23.28,2.07,23.72,2.5];
function glassTop(x,yfar,ynear,tn,tf,bx){
 const y0=Math.max(0,Math.floor(yfar)),y1=Math.min(H-1,Math.ceil(ynear)),T=glassTopTex.width;
 for(let y=y0;y<=y1;y++){const dy=y+.5-H/2;if(dy<.5)continue;const t=H*(.5-.20)/dy;if(t<tn-.03||t>tf+.03)continue;
  const wx=p.x+t*_rx,wy=p.y+t*_ry;let u=(wx-bx[0])/(bx[2]-bx[0]),v=(wy-bx[1])/(bx[3]-bx[1]);u=u<0?0:u>.999?.999:u;v=v<0?0:v>.999?.999:v;
  ctx.drawImage(glassTopTex,(u*T)|0,(v*T)|0,1,1,x,y,1,1)}}
const glassRot=[0,1,2,3,4,5,6,7].map(k=>{const cv=document.createElement('canvas');cv.width=cv.height=96;const c=cv.getContext('2d');glassesAt(c,48,48,k*Math.PI/4+((k*37)%11)*.04,.74);return cv});
const glassTopFor=(tex,z)=>(x,yfar,ynear,tn,tf,bx)=>{const y0=Math.max(0,Math.floor(yfar)),y1=Math.min(H-1,Math.ceil(ynear)),T=tex.width;
 for(let y=y0;y<=y1;y++){const dy=y+.5-H/2;if(dy<.5)continue;const t=H*(.5-z)/dy;if(t<tn-.03||t>tf+.03)continue;
  const wx=p.x+t*_rx,wy=p.y+t*_ry;let u=(wx-bx[0])/(bx[2]-bx[0]),v=(wy-bx[1])/(bx[3]-bx[1]);u=u<0?0:u>.999?.999:u;v=v<0?0:v>.999?.999:v;ctx.drawImage(tex,(u*T)|0,(v*T)|0,1,1,x,y,1,1)}};
const glassCard=texture(8,8,c=>{c.fillStyle='#9d998c';c.fillRect(0,0,8,8)});
const glassSlabs=[];for(let j=0;j<16;j++){const u=((j*37)%100)/100,v=((j*53)%100)/100,cx=23.33+u*.34,cy=2.13+v*.34,z0=.2+(j%4)*.007+Math.max(0,1-Math.hypot(cx-23.5,cy-2.285)/.2)*.02,hw=.075;
 glassSlabs.push({z0,z1:z0+.006,b:[cx-hw,cy-hw,cx+hw,cy+hw],top:glassTopFor(glassRot[j%8],z0+.006)})}
glassSlabs.sort((a,b)=>a.z0-b.z0);
function drawGlassBin(x,rx,ry){_rx=rx;_ry=ry;
 const f=boxFace(x,rx,ry,gBinBox,glassSide,0,.20,glassTop);
 if(f){ctx.fillStyle='#6b7078';ctx.fillRect(x,f.ytop,1,Math.max(1,f.ph*.014));ctx.fillStyle='rgba(0,0,0,.30)';ctx.fillRect(x,f.ybot-Math.max(1,f.ph*.015),1,Math.max(1,f.ph*.015))}
 for(const g of glassSlabs){const r=rayBox(rx,ry,g.b[0],g.b[1],g.b[2],g.b[3]);if(r)boxFace(x,rx,ry,g.b,glassCard,g.z0,g.z1,g.top)}}


/* Concessions display counter in front of the window: stepped bucket display, a spinning slush machine, cups and straws. Round things are real cylinders (ray vs circle). */
function rayCirc(rx,ry,cx,cy,r){const ox=p.x-cx,oy=p.y-cy,a=rx*rx+ry*ry,b=2*(ox*rx+oy*ry),c=ox*ox+oy*oy-r*r,d=b*b-4*a*c;if(d<0)return null;const t=(-b-Math.sqrt(d))/(2*a);if(t<.04)return null;return {t,nx:(ox+t*rx)/r,ny:(oy+t*ry)/r}}
function cylCol(x,h,h0,h1,tex,u,shade,v0=0,v1=1){const ph=H/Math.max(.08,h.t),st=(H-ph)/2,yt=st+ph*(1-h1),yb=st+ph*(1-h0),hh=Math.max(1,yb-yt),tw=tex.width,sx=clamp((u*tw)|0,0,tw-1);
 ctx.drawImage(tex,sx,v0*tex.height,1,Math.max(1,(v1-v0)*tex.height),x,yt,1,hh);if(shade>0){ctx.fillStyle=`rgba(8,8,14,${shade})`;ctx.fillRect(x,yt,1,hh)}}
const concWood=themedTex(720,136,(c,w,h)=>{
 c.drawImage(wood,0,0,w,h);c.fillStyle='#2a1a14';c.fillRect(0,0,w,9);c.fillStyle='#d3985f';c.fillRect(0,8,w,3);
 const panel=(x0,x1,base,mid)=>{c.fillStyle='#361f19';c.fillRect(x0,22,x1-x0,h-34);c.fillStyle=base;c.fillRect(x0+3,25,x1-x0-6,h-40);c.fillStyle=mid;c.fillRect(x0+6,28,x1-x0-12,h-46)};
 panel(14,w*.58-8,'#5b352a','#9c4a36');panel(w*.58+8,w-14,'#27506b','#3f86a8');
 objSign(c,'bucket','COLLECTOR BUCKETS',w*.29,67,244,44);signIcon(c,'bucket',w*.29-152,67,46);signIcon(c,'bucket',w*.29+152,67,46);
 objSign(c,'slush','SLUSH',w*.79,67,140,46);signIcon(c,'slush',w*.79-102,67,46);signIcon(c,'slush',w*.79+102,67,46);
 c.fillStyle='#1f1614';c.fillRect(0,h-8,w,8);noise(c,w,h,5000,.2)});
const bucketTints=[];
const bucketFront=bucketKinds.map((fn,k)=>texture(320,160,(c,w,h)=>{
 // paint the toy-bucket art once, crop it to its own outline, then wrap it round a cylinder: bright front, shaded side bands, mirrored darker back
 const sp=document.createElement('canvas');sp.width=104;sp.height=136;const s2=sp.getContext('2d');noHeap=true;try{bucketKinds[k](s2,52,126)}finally{noHeap=false}
 const id=s2.getImageData(0,0,104,136).data;let x0=104,x1=0,y0=136,y1=0;for(let y=0;y<136;y++)for(let x=0;x<104;x++)if(id[(y*104+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 if(x1<=x0||y1<=y0){x0=0;x1=103;y0=0;y1=135}
 const sw=x1-x0+1,sh=y1-y0+1,band=(dx,dw,mirror,dark)=>{c.save();c.beginPath();c.rect(dx,0,dw,h);c.clip();if(mirror){c.translate(dx+dw,0);c.scale(-1,1);c.drawImage(sp,x0,y0,sw,sh,0,0,dw,h)}else c.drawImage(sp,x0,y0,sw,sh,dx,0,dw,h);
  if(dark){c.globalCompositeOperation='source-atop';c.fillStyle=`rgba(5,4,10,${dark})`;c.fillRect(dx,0,dw,h)}c.restore()};
 const mid=x0+sw*.46;
 const sideBand=(dx,dw,dark)=>{c.save();c.beginPath();c.rect(dx,0,dw,h);c.clip();c.drawImage(sp,mid,y0,Math.max(2,sw*.08),sh,dx,0,dw,h);c.globalCompositeOperation='source-atop';c.fillStyle=`rgba(5,4,10,${dark})`;c.fillRect(dx,0,dw,h);c.restore()};
 band(102,116,false,0);sideBand(64,38,.28);sideBand(218,38,.28);
 const back=document.createElement('canvas');back.width=128;back.height=h;const bc=back.getContext('2d');bc.save();bc.translate(128,0);bc.scale(-1,1);bc.drawImage(sp,x0,y0,sw,sh,0,0,128,h);bc.globalCompositeOperation='source-atop';bc.fillStyle='rgba(5,4,10,.5)';bc.fillRect(0,0,128,h);bc.restore();
 c.drawImage(back,0,0,64,h,256,0,64,h);c.drawImage(back,64,0,64,h,0,0,64,h)}));
const puffTex=[0,1,2].map(v=>texture(48,48,(c,w,h)=>{
 c.fillStyle='#e9c46a';c.fillRect(0,0,w,h);
 for(let i=0;i<34;i++){const px=rng()*w,py=rng()*h,r=5+rng()*6;c.fillStyle=['#fff3c4','#fbe49a','#f6d276','#fffbe6'][(i+v)%4];c.beginPath();c.arc(px,py,r,0,PI*2);c.fill();c.strokeStyle='rgba(150,95,20,.35)';c.lineWidth=1.2;c.stroke()}
 for(let i=0;i<7;i++){c.fillStyle=i%2?'#c98a2c':'#e9a93c';c.beginPath();c.arc(rng()*w,rng()*h,2+rng()*2,0,PI*2);c.fill()}
 const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(90,50,10,.28)');c.fillStyle=g;c.fillRect(0,0,w,h)}));
const CB=[15.05,2.08,18.95,2.56],CRISER=[15.3,2.1,17.12,2.3],BR=.1,BHT=.24;
const rimTex=texture(8,8,c=>{c.fillStyle='#d9d4c4';c.fillRect(0,0,8,8);c.fillStyle='#fff';c.fillRect(0,0,8,2)});
// every bucket has its own body outline (radius as a function of height 0..1), so they stop reading as identical tubes
const concBuckets=[];{[0,1,2,3,4].forEach((k,i)=>concBuckets.push([k,15.32+i*.38,2.4,.34,BR]));[5,6,7,8].forEach((k,i)=>concBuckets.push([k,15.52+i*.4,2.18,.41,.09]))}
const concPuffs=[];concBuckets.forEach(([k,cx,cy,z0,r0],bi)=>{const rim=z0+BHT,r=r0;for(let j=0;j<11;j++){const a=j*2.4+bi*1.3,rr=Math.sqrt((j+.6)/11)*(r*.72),pr=.036+((j*5+bi)%3)*.007;concPuffs.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,rim+.012+(1-rr/(r*.72))*.06+((j*7+bi)%3)*.006,pr,(j+bi)%3])}});

/* ---- low-poly (PS2-era) collector buckets: each is a small 3D mesh (lathed body + horns/fins/ears + a heap of popcorn balls) rasterised from 16 turntable angles, then shown as a camera-facing sprite so it is solid from any side ---- */
// Fire TV: bucket sprites at half resolution (same size in the world; they are small on screen) and fewer angle steps
const _bk=window.FireTV?.5:1,BSPR_W=128*_bk,BSPR_H=176*_bk,BSPR_S=320*_bk,BANG=16,BGROUND=13*_bk,PITCH=.17;
function mLathe(prof,sides0,col0,o){const sides=sides0*2,col=(i,j)=>col0(i>>1,j);o=o||[0,0,0];const f=[],ctr=[o[0],o[1],o[2]+prof.reduce((m,p)=>Math.max(m,p[1]),0)/2];
 for(let i=0;i<sides;i++){const a0=i/sides*Math.PI*2,a1=(i+1)/sides*Math.PI*2;
  for(let j=0;j<prof.length-1;j++){const [r0,z0]=prof[j],[r1,z1]=prof[j+1],P=(r,z,a)=>[o[0]+Math.cos(a)*r,o[1]+Math.sin(a)*r,o[2]+z];
   f.push({p:[P(r0,z0,a0),P(r0,z0,a1),P(r1,z1,a1),P(r1,z1,a0)],c:col(i,j),ctr})}}
 return f}
function mBox(cx,cy,cz,sx,sy,sz,c){const f=[],x0=cx-sx/2,x1=cx+sx/2,y0=cy-sy/2,y1=cy+sy/2,z0=cz,z1=cz+sz,ctr=[cx,cy,cz+sz/2];
 const q=(a,b,c2,d)=>f.push({p:[a,b,c2,d],c,ctr});
 q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]);q([x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]);q([x1,y1,z0],[x0,y1,z0],[x0,y1,z1],[x1,y1,z1]);q([x0,y1,z0],[x0,y0,z0],[x0,y0,z1],[x0,y1,z1]);q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);q([x0,y1,z0],[x1,y1,z0],[x1,y0,z0],[x0,y0,z0]);
 return f}
function mCone(cx,cy,z0,r,h,sides,c){return mLathe([[r,z0],[0,z0+h]],sides,()=>c,[cx,cy,0])}
function mBall(cx,cy,cz,r,c,sx=1,sy=1,sz=1){const pr=[[0,-r],[r*.5,-r*.87],[r*.87,-r*.5],[r,0],[r*.87,r*.5],[r*.5,r*.87],[0,r]];return mLathe(pr,6,()=>c,[cx,cy,cz]).map(f=>({...f,p:f.p.map(([x,y,z])=>[cx+(x-cx)*sx,cy+(y-cy)*sy,cz+(z-cz)*sz]),ctr:[cx,cy,cz]}))}
const rgb=(h)=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const alt=(a,b)=>{const A=rgb(a),B=rgb(b);return (i)=>i%2?A:B};
function mKernel(cx,cy,cz,r,c,k){ // puffed kernel: a lumpy little lathe, squashed differently each time so no two look alike
 const pr=[[0,-r*.8],[r*.8,-r*.55],[r,.1*r],[r*.7,r*.75],[0,r*.95]];
 return mLathe(pr,4,()=>c,[cx,cy,cz]).map(f=>({...f,br:1.32,p:f.p.map(([x,y,z])=>{const dx=x-cx,dy=y-cy,a=Math.atan2(dy,dx),m=1+.24*Math.sin(a*3+k*1.9);return [cx+dx*m,cy+dy*m,cz+(z-cz)*(.8+.2*Math.sin(k*1.3))]}),ctr:[cx,cy,cz]}))}
/* a heap of popcorn: mostly fluffy white-cream kernels, a few buttery golden ones, piled into a dome that spills over the rim */
function mHeap(rim,r,seed){const f=[],C=['#fffdf4','#fff7e0','#fffaea','#fff1cc','#ffe9b0','#f6d37a'].map(rgb),n=50;
 f.push(...mLathe([[r*.98,rim-.004],[0,rim-.004]],10,()=>rgb('#f1d58c')));
 for(let j=0;j<n;j++){const t=(j+.5)/n,a=j*2.39996+seed*1.7,rr=Math.sqrt(t)*r*.96,dome=Math.sqrt(Math.max(0,1-Math.pow(rr/(r*1.06),2))),pr=.026+((j*5+seed*3)%4)*.0045;
  f.push(...mKernel(Math.cos(a)*rr,Math.sin(a)*rr,rim+dome*r*.62+pr*.3,pr,C[(j*7+seed)%11<9?(j*7+seed)%5:5],j+seed))}
 return f}
const SM=20,CREAM=rgb('#f6f1e2'),WHT=rgb('#ffffff'),YEL=rgb('#f4c430');
const mDisc=(cx,cy,cz,r,c,t=.2)=>mBall(cx,cy,cz,r,c,1,t,1);
const BUCKET_MODELS=[
 // 0 dark space villain: glossy black helmet flaring at the base, silver brow and cheek plates, triangle grille
 ()=>{const f=mLathe([[.122,0],[.118,.03],[.1,.08],[.104,.2],[.098,.25]],SM,(i)=>alt('#1b1d22','#272a30')(i)),S=rgb('#9aa1aa');
  f.push(...mLathe([[.098,.236],[.112,.236],[.112,.252],[.1,.256]],SM,()=>rgb('#121317')));
  f.push(...mBall(-.042,.094,.165,.03,rgb('#08090b'),1,.45,.75),...mBall(.042,.094,.165,.03,rgb('#08090b'),1,.45,.75),...mDisc(-.036,.11,.172,.007,rgb('#5a6068'),.4),...mDisc(.048,.11,.172,.007,rgb('#5a6068'),.4),
   ...mBox(0,.106,.196,.11,.01,.012,S),...mBox(-.056,.1,.1,.024,.012,.04,S),...mBox(.056,.1,.1,.024,.012,.04,S),...mBox(0,.108,.13,.012,.012,.03,S));
  for(let k=-2;k<=2;k++)f.push(...mBox(k*.012,.112,.062,.006,.008,.05-Math.abs(k)*.008,rgb('#3c4048')));
  f.push(...mHeap(.256,.09,1));return f},
 // 1 little green sage: wrinkled green head, huge sideways ears, wise eyes, a brown robe collar
 ()=>{const G=rgb('#8db35a'),f=mLathe([[.07,0],[.1,.04],[.112,.15],[.1,.25]],SM,(i)=>alt('#8db35a','#7c9e4c')(i));
  f.push(...mLathe([[.102,0],[.116,0],[.118,.06],[.106,.064]],SM,()=>rgb('#8a6a44')));
  for(const s of [-1,1]){f.push({p:[[s*.1,.0,.17],[s*.1,.02,.215],[s*.25,-.02,.25],[s*.24,-.03,.21]],c:G,ctr:[s*.15,0,.2],dbl:1},{p:[[s*.12,.012,.185],[s*.12,.022,.205],[s*.22,-.008,.23],[s*.215,-.012,.215]],c:rgb('#c98a7a'),ctr:[s*.16,.01,.2],dbl:1})}
  f.push(...mDisc(-.042,.1,.165,.026,rgb('#f2ead0'),.5),...mDisc(.042,.1,.165,.026,rgb('#f2ead0'),.5),...mDisc(-.042,.112,.165,.013,rgb('#3a5a2a'),.5),...mDisc(.042,.112,.165,.013,rgb('#3a5a2a'),.5),...mDisc(-.038,.118,.17,.004,WHT,.4),...mDisc(.046,.118,.17,.004,WHT,.4));
  for(const dz of [.2,.214,.226])f.push(...mBox(0,.104,dz,.07,.006,.004,rgb('#6c8a40')));
  f.push(...mBall(0,.112,.13,.014,rgb('#7c9e4c'),1,.6,1),...mBox(0,.108,.095,.04,.008,.005,rgb('#4d6a2c')),...mHeap(.25,.09,2));return f},
 // 2 golden droid: polished gold head, round glowing eyes, slot mouth, ear discs
 ()=>{const f=mLathe([[.08,0],[.1,.03],[.106,.2],[.096,.25]],SM,(i)=>alt('#e6b940','#c99a2a')(i));
  f.push(...mLathe([[.1,.04],[.108,.04],[.108,.052],[.1,.052]],SM,()=>rgb('#a87a1c')),...mLathe([[.103,.226],[.11,.226],[.11,.238],[.103,.238]],SM,()=>rgb('#a87a1c')));
  f.push(...mDisc(-.045,.1,.17,.028,rgb('#3a2a10'),.5),...mDisc(.045,.1,.17,.028,rgb('#3a2a10'),.5),...mDisc(-.045,.112,.17,.017,rgb('#ffe680'),.5),...mDisc(.045,.112,.17,.017,rgb('#ffe680'),.5),...mDisc(-.05,.118,.176,.005,WHT,.4),...mDisc(.04,.118,.176,.005,WHT,.4),
   ...mBox(0,.108,.1,.05,.01,.01,rgb('#5a4010')),...mBox(0,.104,.135,.012,.012,.03,rgb('#d4a535')));
  for(const s of [-1,1])f.push(...mLathe([[.032,0],[.032,.014]],10,()=>rgb('#c99a2a'),[s*.11,0,.15]).map(q=>({...q,p:q.p.map(([x,y,z])=>[s*.11+(z-.15)*s,y,.15+(x-s*.11)])})),...mBall(s*.125,0,.15,.014,rgb('#f2d070')));
  f.push(...mHeap(.25,.09,3));return f},
 // 3 shark: pale belly, dorsal + side fins, gills, a ring of teeth round the mouth
 ()=>{const f=mLathe([[.08,0],[.1,.03],[.112,.09],[.108,.16],[.095,.236]],SM,(i,j)=>j<2?rgb('#d9e1e8'):rgb(i%2?'#7e8c99':'#6f7c89'));
  f.push({p:[[-.01,-.098,.1],[.01,-.098,.1],[.014,-.17,.26],[-.014,-.12,.3]],c:rgb('#5d6a76'),ctr:[0,-.1,.2],dbl:1},{p:[[-.01,-.1,.04],[.01,-.1,.04],[.012,-.16,.12],[-.012,-.12,.17]],c:rgb('#6a7784'),ctr:[0,-.1,.1],dbl:1},
   {p:[[-.108,.0,.09],[-.108,.02,.14],[-.2,-.03,.04],[-.18,-.03,.03]],c:rgb('#6a7784'),ctr:[-.12,0,.08],dbl:1},{p:[[.108,.0,.09],[.108,.02,.14],[.2,-.03,.04],[.18,-.03,.03]],c:rgb('#6a7784'),ctr:[.12,0,.08],dbl:1},
   ...mDisc(-.05,.095,.185,.022,WHT,.5),...mDisc(.05,.095,.185,.022,WHT,.5),...mDisc(-.05,.108,.185,.01,rgb('#0c0f12'),.5),...mDisc(.05,.108,.185,.01,rgb('#0c0f12'),.5));
  for(let k=-2;k<=2;k++)f.push(...mBox(k*.022,.108,.1,.004,.004,.04,rgb('#5b6773')));
  for(let k=-5;k<=5;k++){const a=Math.PI/2+k*.25;f.push(...mCone(Math.cos(a)*.092,Math.sin(a)*.092,.226,.013,.036,4,WHT))}
  f.push(...mHeap(.248,.085,4));return f},
 // 4 pumpkin: ribbed, curly stem, leaf and a jagged lantern grin
 ()=>{const f=mLathe([[.055,0],[.1,.03],[.138,.09],[.135,.15],[.112,.215],[.092,.24]],SM,(i)=>alt('#f08a1c','#dc700d')(i)),K=rgb('#2a1608');
  f.push(...mCone(-.05,.1,.15,.022,.04,3,K),...mBall(-.05,.123,.15,.026,K,1,.3,1),...mBall(.05,.123,.15,.026,K,1,.3,1),...mCone(.05,.1,.15,.022,.04,3,K));
  for(let k=-3;k<=3;k++)f.push(...mBox(k*.021,.131,.082+(k%2?.0:.012),.016,.012,.02,K));
  f.push(...mBox(0,-.07,.24,.032,.032,.06,rgb('#3f7a2a')),...mBox(.02,-.07,.295,.03,.02,.022,rgb('#3f7a2a')),...mBall(-.06,-.1,.22,.03,rgb('#4a9a30'),1,.3,1.3),...mHeap(.24,.09,5));return f},
 // 5 sheet ghost: a white sheet with a wavy hem, black eyes, an "oooh" mouth and floppy arms
 ()=>{const f=mLathe([[.126,0],[.118,.012],[.104,.1],[.106,.2],[.098,.25]],SM,(i,j)=>j===0&&i%2?rgb('#dfe3ea'):alt('#ffffff','#eef1f6')(i));
  f.push(...mBall(-.04,.094,.17,.022,rgb('#14161a'),1,.45,1.5),...mBall(.04,.094,.17,.022,rgb('#14161a'),1,.45,1.5),...mBall(0,.1,.11,.02,rgb('#14161a'),1,.45,1.4),...mDisc(-.046,.106,.182,.005,WHT,.4),...mDisc(.034,.106,.182,.005,WHT,.4));
  for(const s of [-1,1])f.push({p:[[s*.105,.0,.15],[s*.105,.02,.11],[s*.19,.04,.07],[s*.2,.02,.1]],c:rgb('#f4f6fa'),ctr:[s*.15,.01,.11],dbl:1});
  f.push(...mHeap(.25,.09,6));return f},
 // 6 T-rex: scaly green head, a long snout of teeth, yellow slit eyes, ridges down the back
 ()=>{const f=mLathe([[.08,0],[.104,.03],[.11,.16],[.1,.25]],SM,(i)=>alt('#5f7d3a','#506b30')(i)),T=rgb('#5f7d3a');
  f.push(...mBox(0,.135,.12,.12,.07,.06,T),...mBox(0,.135,.095,.11,.066,.018,rgb('#d9cfa8')),...mBox(0,.172,.12,.11,.004,.06,rgb('#506b30')));
  for(let k=-2;k<=2;k++)f.push(...mCone(k*.024,.168,.12,.007,-.022,4,WHT),...mCone(k*.024+.012,.168,.098,.006,.018,4,WHT));
  f.push(...mDisc(-.055,.1,.2,.016,rgb('#f2c230'),.5),...mDisc(.055,.1,.2,.016,rgb('#f2c230'),.5),...mBox(-.055,.11,.2,.004,.006,.024,rgb('#111')),...mBox(.055,.11,.2,.004,.006,.024,rgb('#111')),
   ...mBox(-.06,.1,.218,.04,.012,.01,rgb('#3e5226')),...mBox(.06,.1,.218,.04,.012,.01,rgb('#3e5226')),...mDisc(-.02,.172,.15,.006,rgb('#2a3a1a'),.4),...mDisc(.02,.172,.15,.006,rgb('#2a3a1a'),.4));
  for(let k=0;k<5;k++)f.push(...mCone(0,-.1,.04+k*.045,.016,.04,4,rgb('#3e5226')));
  f.push(...mHeap(.25,.09,7));return f},
 // 7 hockey-mask slasher: an off-white mask with breathing holes, dark eye holes and red chevrons
 ()=>{const f=mLathe([[.08,0],[.1,.03],[.108,.16],[.098,.25]],SM,(i)=>alt('#ecebe2','#e0ded2')(i)),K=rgb('#1c1a18'),R=rgb('#c8202a');
  f.push(...mBall(-.042,.096,.165,.024,K,1,.45,.75),...mBall(.042,.096,.165,.024,K,1,.45,.75));
  for(const [x,z] of [[-.05,.1],[-.03,.085],[-.01,.1],[.01,.085],[.03,.1],[.05,.085],[-.02,.065],[0,.05],[.02,.065],[-.04,.07],[.04,.07]])f.push(...mDisc(x,.104,z,.005,K,.4));
  for(const s of [-1,1])f.push(...mBox(s*.028,.106,.212,.03,.008,.008,R),...mBox(s*.06,.104,.2,.024,.008,.008,R),...mBox(s*.075,.098,.125,.022,.008,.008,R),...mBox(s*.072,.098,.11,.022,.008,.008,R));
  f.push(...mBox(0,.106,.23,.01,.008,.014,R),...mHeap(.25,.09,8));return f},
 // 8 big-eared furry pet: brown and cream fur, huge ears, big shiny eyes, a tiny pink nose
 ()=>{const f=mLathe([[.08,0],[.108,.03],[.115,.15],[.104,.25]],SM,(i,j)=>j<1?rgb('#efe2c8'):alt('#8a5a34','#7a4e2c')(i)),P=rgb('#e8a0a8');
  f.push(...mDisc(0,.096,.15,.06,rgb('#efe2c8'),.5));
  for(const s of [-1,1])f.push({p:[[s*.098,.0,.16],[s*.098,.02,.23],[s*.26,-.03,.25],[s*.25,-.04,.17]],c:rgb('#8a5a34'),ctr:[s*.17,0,.2],dbl:1},{p:[[s*.115,.012,.175],[s*.115,.022,.22],[s*.23,-.016,.23],[s*.225,-.024,.185]],c:P,ctr:[s*.17,.01,.2],dbl:1});
  f.push(...mDisc(-.034,.112,.17,.024,rgb('#1a120c'),.5),...mDisc(.034,.112,.17,.024,rgb('#1a120c'),.5),...mDisc(-.042,.124,.18,.007,WHT,.4),...mDisc(.026,.124,.18,.007,WHT,.4),
   ...mBall(0,.124,.135,.01,P,1,.6,1),...mBox(0,.122,.115,.024,.006,.004,rgb('#6a3e22')));
  f.push(...mHeap(.25,.09,9));return f}];
const bucketSprites=BUCKET_MODELS.map(()=>null);
function mRender(faces,phi){const cv=document.createElement('canvas');cv.width=BSPR_W;cv.height=BSPR_H;const c=cv.getContext('2d'),cp=Math.cos(PITCH),sp=Math.sin(PITCH),co=Math.cos(phi),si=Math.sin(phi),L=[-.45,.5,.74];
 const tr=([x,y,z])=>{const xr=x*co-y*si,yr=x*si+y*co;return [xr,yr,z]};
 const out=[];for(const f of faces){const P=f.p.map(tr),a=P[0],b=P[1],d=P[P.length-1];const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
  let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const nl=Math.hypot(...n)||1;n=n.map(q=>q/nl);
  const cc=tr(f.ctr),mid=[0,1,2].map(i=>P.reduce((s,q)=>s+q[i],0)/P.length);if(!f.dbl&&((mid[0]-cc[0])*n[0]+(mid[1]-cc[1])*n[1]+(mid[2]-cc[2])*n[2])<0)n=n.map(q=>-q);
  const facing=n[1]*cp+n[2]*sp;if(!f.dbl&&facing<=0)continue;if(f.dbl&&facing<0)n=n.map(q=>-q);
  const lit=.42+.58*Math.max(0,n[0]*L[0]+n[1]*L[1]+n[2]*L[2]),dep=mid[1]*cp+mid[2]*sp;out.push({P,lit:lit*(f.br||1),dep,c:f.c})}
 out.sort((a,b)=>a.dep-b.dep);c.lineJoin='round';
 for(const o of out){c.beginPath();o.P.forEach(([x,y,z],i)=>{const X=BSPR_W/2+x*BSPR_S,Y=BSPR_H-BGROUND-z*cp*BSPR_S+y*sp*BSPR_S;i?c.lineTo(X,Y):c.moveTo(X,Y)});c.closePath();
  const l=o.lit;c.fillStyle=`rgb(${o.c[0]*l|0},${o.c[1]*l|0},${o.c[2]*l|0})`;c.fill();c.strokeStyle=c.fillStyle;c.lineWidth=.6;c.stroke()}
 return cv}
const BNF=window.FireTV?13:25,BMAX=.84;   // the buckets only ever need showing from the shop side: +-48 degrees in ~4 degree steps, and they swivel at half the rate you walk past, so they stay put instead of tracking you
function bucketSprite(k){let e=bucketSprites[k];if(!e){e=bucketSprites[k]={faces:BUCKET_MODELS[k](),f:new Array(BNF)}}return e}
function bucketFrame(k,ai){const e=bucketSprite(k);return e.f[ai]||(e.f[ai]=mRender(e.faces,-BMAX+ai*2*BMAX/(BNF-1)))}
// Bake every bucket sprite a few at a time in the background (only while you stand still), so walking up to the
// concession counter never stalls: rendering them on first sight froze the walk for up to a second.
// Not in the first 25 s (start-up is busy enough), only when you are within ~9 tiles of the counter, one sprite per 400 ms.
{let bk=0,bf=0;const tick=()=>{if(bk>=BUCKET_MODELS.length)return;if(window.xvStill===false||Math.hypot(p.x-17,p.y-2.5)>9){setTimeout(tick,1000);return}
 try{bucketFrame(bk,bf)}catch(e){}if(++bf>=BNF){bf=0;bk++}setTimeout(tick,400)};setTimeout(tick,25000)}
function sphCol(x,rx,ry,cx,cy,zc,r,tex,shade){const hh=rayCirc(rx,ry,cx,cy,r);if(!hh)return null;const rl=Math.hypot(rx,ry)||1,perp=Math.abs((p.x-cx)*ry-(p.y-cy)*rx)/rl,sn=Math.min(.999,perp/r),hv=r*Math.sqrt(1-sn*sn);hh.hv=hv;hh.zc=zc;hh.draw=()=>cylCol(x,hh,zc-hv,zc+hv,tex,.5+hh.nx*.5,shade+Math.min(.25,hh.t*.03));return hh}
// slush machine: two hoppers (blue + red) with an auger that spins
const slushTex=(col,col2)=>texture(256,96,(c,w,h)=>{
 c.fillStyle='rgba(225,238,248,.30)';c.fillRect(0,0,w,h);                      // clear plastic hopper
 const top=h*.16;c.fillStyle=col;c.fillRect(0,top,w,h-top);
 for(let i=0;i<10;i++){c.fillStyle=col2;c.globalAlpha=.55;c.beginPath();c.ellipse(i*28+10,top+4,16,8,0,0,7);c.fill();c.globalAlpha=1}
 for(let i=0;i<420;i++){c.fillStyle=rng()<.5?'rgba(255,255,255,.5)':'rgba(0,0,0,.14)';c.fillRect(rng()*w,top+rng()*(h-top),2,2)}
 for(let i=0;i<7;i++){c.fillStyle=col2;c.globalAlpha=.4;c.beginPath();c.moveTo(i*40,top);c.lineTo(i*40+14,top);c.lineTo(i*40-10,h);c.lineTo(i*40-24,h);c.closePath();c.fill();c.globalAlpha=1}
 const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,.2)');g.addColorStop(1,'rgba(0,0,0,.18)');c.fillStyle=g;c.fillRect(0,0,w,h)});
const slushBlue=slushTex('#1e86d8','#6ec3ff'),slushRed=slushTex('#c8243a','#ff7a8a');
const lidTex=texture(64,16,(c,w,h)=>{c.fillStyle='#17181c';c.fillRect(0,0,w,h);c.fillStyle='rgba(255,255,255,.12)';c.fillRect(0,0,w,3)});
const steelTex=texture(128,64,(c,w,h)=>{grad(c,w,h,['#d6dade','#b2b8bf','#8f959d']);for(let y=6;y<h-4;y+=5){c.fillStyle='rgba(0,0,0,.18)';c.fillRect(w*.58,y,w*.36,2)}c.fillStyle='#20242a';c.fillRect(w*.1,h*.25,w*.3,h*.3);c.fillStyle='#e03030';c.fillRect(w*.14,h*.32,5,5);c.fillRect(w*.22,h*.32,5,5);c.fillStyle='#3cd36a';c.fillRect(w*.3,h*.32,5,5);noise(c,w,h,200,.1)});
const cupClear=texture(16,32,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(230,240,250,.7)');g.addColorStop(.5,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(150,165,185,.7)');c.fillStyle=g;c.fillRect(0,0,w,h);for(let y=3;y<h;y+=4){c.fillStyle='rgba(120,135,155,.5)';c.fillRect(0,y,w,1)}});
const cupSl=col=>texture(32,40,(c,w,h)=>{c.fillStyle='rgba(235,243,252,.85)';c.fillRect(0,0,w,h);c.fillStyle=col;c.fillRect(0,7,w,h-7);for(let i=0;i<60;i++){c.fillStyle='rgba(255,255,255,.35)';c.fillRect(Math.random()*w,8+Math.random()*(h-9),1.5,1.5)}for(let y=10;y<h;y+=6){c.fillStyle='rgba(0,0,0,.14)';c.fillRect(0,y,w,1)}c.fillStyle='rgba(255,255,255,.55)';c.fillRect(w*.18,2,3,h-4);c.fillStyle='rgba(255,255,255,.9)';c.fillRect(0,0,w,2)});
const cupRed=cupSl('#d42a42'),cupGreen=cupSl('#2fc255');
const domeTex=texture(16,16,(c,w,h)=>{c.fillStyle='rgba(235,245,255,.55)';c.fillRect(0,0,w,h);c.fillStyle='rgba(255,255,255,.7)';c.fillRect(3,0,3,h)});
const strawA=texture(8,16,(c,w,h)=>{for(let y=0;y<h;y+=4){c.fillStyle=y%8?'#fff':'#e23a3a';c.fillRect(0,y,w,4)}});
const strawB=texture(8,16,(c,w,h)=>{for(let y=0;y<h;y+=4){c.fillStyle=y%8?'#fff':'#2a9ae0';c.fillRect(0,y,w,4)}});
const strawC=texture(8,16,(c,w,h)=>{c.fillStyle='#3fd05a';c.fillRect(0,0,w,h)});
const strawD=texture(8,16,(c,w,h)=>{c.fillStyle='#f6c516';c.fillRect(0,0,w,h)});
const jarTex=texture(16,32,(c,w,h)=>{c.fillStyle='rgba(200,215,230,.55)';c.fillRect(0,0,w,h);c.fillStyle='rgba(255,255,255,.5)';c.fillRect(2,0,3,h)});
const machFront=texture(256,128,(c,w,h)=>{
 c.fillStyle='#2f66bf';c.fillRect(0,0,w,h);c.fillStyle='#8fb4ec';c.beginPath();c.moveTo(0,h);c.lineTo(w,0);c.lineTo(w,h);c.closePath();c.fill();     // two-tone diagonal panel
 for(let i=0;i<26;i++){const px=(i*47)%w,py=(i*31)%h;c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.arc(px,py+6,3.2,0,7);c.arc(px-5,py,1.7,0,7);c.arc(px,py-3,1.7,0,7);c.arc(px+5,py,1.7,0,7);c.fill()}   // paw prints
 c.fillStyle='#fff';c.font='900 40px "Barlow Condensed",Impact,sans-serif';c.textAlign='center';c.lineWidth=7;c.strokeStyle='#fff';c.strokeText('SLUSH',128,60);c.strokeText('ZONE',128,98);c.fillStyle='#c4202e';c.fillText('SLUSH',128,60,170);c.fillText('ZONE',128,98,170);
 c.strokeStyle='#fff';c.lineWidth=3;for(let a=0;a<6;a++){c.beginPath();c.moveTo(34,76);c.lineTo(34+Math.cos(a*1.047)*18,76+Math.sin(a*1.047)*18);c.stroke()}
 c.fillStyle='#14161a';c.fillRect(0,0,w,5);c.fillRect(0,h-6,w,6);noise(c,w,h,300,.08)});
const machVent=texture(64,128,(c,w,h)=>{c.fillStyle='#17191d';c.fillRect(0,0,w,h);for(let y=8;y<h-6;y+=5){c.fillStyle='#2b2f36';c.fillRect(6,y,w-12,3)}c.fillStyle='#0c0d10';c.fillRect(0,0,4,h);c.fillRect(w-4,0,4,h)});
const machDark=texture(8,8,c=>{c.fillStyle='#15171b';c.fillRect(0,0,8,8)});
const machTop=(xx,yfar,ynear)=>{ctx.fillStyle='#1d1f24';ctx.fillRect(xx,yfar,1,ynear-yfar)};
const SL=[17.28,2.2,17.9,2.5],SLCAP=[17.3,2.2,17.88,2.46],SLTR1=[17.32,2.5,17.58,2.56],SLTR2=[17.6,2.5,17.86,2.56];
const SLCYL=[[17.46,2.35,.125,slushBlue,0],[17.74,2.35,.125,slushRed,1.7]],SLTAPS=[17.46,17.74];
const CUPS=[[18.12,2.2,.036,.054,.34,.62,cupClear,0],[18.27,2.4,.034,.05,.34,.52,cupRed,1],[18.44,2.28,.034,.05,.34,.52,cupGreen,1],[18.6,2.42,.034,.05,.34,.52,cupRed,1]];
const STRAWS=[[18.78,2.2,.04,jarTex,.34,.46,2]];
let _concF=-1,_concX=-1,_concBlocks=null,_concTopBox=null;const _concHits=[],_ctrSort0=(a,b)=>b[0]-a[0],_concFront=(side,r)=>side&&r<0?concWood:counterWideBack;
let _concList=[],_straw3=null,_strawSet=null;const _half={},HALF2=!!window.FireTV;
function drawConcCounter(x,rx,ry){
 // a ray along the counter passes through up to four of its tiles: draw the whole counter once per column, not once per tile
 if(_concF===shellClock&&_concX===x)return;_concF=shellClock;_concX=x;
 _rx=rx;_ry=ry;const spin=_fnow/1000;
 // the counter and its fixed blocks are painted first; everything standing on them is then depth-sorted on top, so nothing ever sinks into a tabletop
 // (the block list is built once; each column only ray-tests it into a reused array)
 const BL=_concBlocks||(_concBlocks=[[CRISER,counterEnd,.34,.41,null],[SL,(side,r)=>side?(r<0?machFront:machDark):machVent,.34,.54,machTop],[SLCAP,machDark,.88,.95,machTop],[SLTR1,machDark,.34,.37,machTop],[SLTR2,machDark,.34,.37,machTop]]);
 const blocks=_concHits;blocks.length=0;for(let i=0;i<BL.length;i++){const b=BL[i][0],r=rayBox(rx,ry,b[0],b[1],b[2],b[3]);if(r)blocks.push([r[0],BL[i]])}blocks.sort(_ctrSort0);
 boxFace(x,rx,ry,CB,_concFront,0,.31,null);
 boxFace(x,rx,ry,_concTopBox||(_concTopBox=[CB[0]-.03,CB[1]-.03,CB[2]+.03,CB[3]+.04]),counterEnd,.31,.34,counterTopFill);
 for(let i=0;i<blocks.length;i++){const e=blocks[i][1];boxFace(x,rx,ry,e[0],e[1],e[2],e[3],e[4]||null)}
 if(BX3){_conc3F=shellClock;return}   /* 3D on: the round props are drawn once by conc3draw */
 const list=_concList;list.length=0;const rl0=Math.hypot(rx,ry)||1,nr=(cx,cy,r)=>Math.abs((cx-p.x)*-ry+(cy-p.y)*rx)/rl0<=r;   /* nr: can this ray pass within r of (cx,cy)? cheap test before the exact ray-circle maths */
 for(const [k,cx,cy,z0] of concBuckets){   // camera-facing 3D sprite: closest approach of the ray to the bucket's centre line decides which column of the sprite is hit
  const dx=cx-p.x,dy=cy-p.y,rl=Math.hypot(rx,ry)||1,lat=(dx*-ry+dy*rx)/rl,tt=(dx*rx+dy*ry)/(rl*rl);if(tt<.06||Math.abs(lat)>=.2)continue;
  const az=Math.atan2(p.x-cx,p.y-cy),ai=Math.round((clamp(az*.5,-BMAX,BMAX)+BMAX)/(2*BMAX)*(BNF-1));
  list.push([tt,()=>{const sp=bucketFrame(k,ai),u=.5-lat/.4;cylCol(x,{t:tt},z0-BGROUND/BSPR_S,z0-BGROUND/BSPR_S+BSPR_H/BSPR_S,sp,u,.0)}])}
 for(const [cx,cy,r,tex,ph0] of SLCYL){const h=rayCirc(rx,ry,cx,cy,r);if(h)list.push([h.t,()=>{
  const ang=Math.atan2(h.ny,h.nx);const u=((ang/(Math.PI*2)+spin*.35+ph0)%1+1)%1;cylCol(x,h,.54,.88,tex,u,.05+(h.nx>0?h.nx*.25:0)+Math.min(.25,h.t*.03))}])}
 for(const tx of SLTAPS){if(!nr(tx-.015,2.49,.05))continue;const hn=rayCirc(rx,ry,tx,2.49,.02);if(hn)list.push([hn.t,()=>cylCol(x,hn,.46,.60,cupClear,.5+hn.nx*.5,.05)]);const hh2=rayCirc(rx,ry,tx-.03,2.49,.014);if(hh2)list.push([hh2.t-.0005,()=>cylCol(x,hh2,.58,.70,lidTex,.5,0)])}
 for(const [cx,cy,r0,r1,z0,z1,tex,lid] of CUPS){if(!nr(cx,cy,Math.max(r0,r1)+.01))continue;const N=window.FireTV?3:6;   // TV: three rings per cup is plenty at this size
  for(let i=0;i<N;i++){const ra=r0+(r1-r0)*(i+1)/N,za=z0+(z1-z0)*i/N,zb=z0+(z1-z0)*(i+1)/N;const h=rayCirc(rx,ry,cx,cy,ra);if(h)list.push([h.t+i*.0004,()=>cylCol(x,h,za,zb,tex,.5+h.nx*.5,.06+Math.abs(h.nx)*.2+Math.min(.2,h.t*.025),1-(i+1)/N,1-i/N)])}
  if(lid){const hd=rayCirc(rx,ry,cx,cy,r1+.005);if(hd)list.push([hd.t-.0005,()=>cylCol(x,hd,z1,z1+.028,domeTex,.5+hd.nx*.5,.04)]);const hc=rayCirc(rx,ry,cx,cy,r1*.55);if(hc)list.push([hc.t-.0004,()=>cylCol(x,hc,z1+.028,z1+.04,domeTex,.5,.06)])}}
 for(const [cx,cy,tex,top] of _straw3||(_straw3=[[18.27,2.4,strawA,.66],[18.44,2.28,strawB,.66],[18.6,2.42,strawA,.66]])){if(!nr(cx+.012,cy,.01))continue;const h=rayCirc(rx,ry,cx+.012,cy,.007);if(h)list.push([h.t,()=>cylCol(x,h,.5,top,tex,.5,0)])}
 for(const [cx,cy,r,tex,h0,h1] of STRAWS){if(!nr(cx,cy,Math.max(r,.035)))continue;const h=rayCirc(rx,ry,cx,cy,r);if(h)list.push([h.t,()=>cylCol(x,h,h0,h1,tex,.5+h.nx*.5,.1)]);
  (_strawSet||(_strawSet=[[-.02,-.01,strawA,.6],[0,.012,strawB,.64],[.018,-.006,strawC,.58],[-.008,.02,strawD,.62],[.01,.0,strawA,.66]])).forEach(([dx,dy,t2,top])=>{const hs=rayCirc(rx,ry,cx+dx,cy+dy,.006);if(hs)list.push([hs.t,()=>cylCol(x,hs,.46,top,t2,.5,0)])})}
 list.sort((a,b)=>b[0]-a[0]);for(const [,f] of list)f()
}
/* 3D pass for the concession counter's round things (slush tanks, taps, cups, lids, straws, popcorn buckets) and the tills' logo decal.
   The column pass only flags that the counter was seen (_conc3F/_ctr3F); these are then drawn once as real 3D pieces instead of per screen column. */
let _conc3F=-1,_ctr3F=-1;const _c3items=[],_c3sort=(a,b)=>b[0]-a[0],_c3c=[1,1,1,1],_c3l=[1,1,1,.999];
function c3shade(k,late){const c=late?_c3l:_c3c;c[0]=c[1]=c[2]=k;return c}
function cyl3(cx,cy,r0,r1,z0,z1,tex,v0,v1,shade,spinU,late){   /* camera-facing half of a (possibly tapered) cylinder; spinU<0 means a fixed picture (u=.5+.5cos) */
 const base=Math.atan2(C3y-cy,C3x-cx),M=window.FireTV?6:10;
 for(let i=0;i<M;i++){const a=base-Math.PI/2+Math.PI*i/M,b=base-Math.PI/2+Math.PI*(i+1)/M,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  const mid=(a+b)/2,face=Math.cos(mid-base),k=clamp(1-shade-(1-face)*.35,.25,1),col=c3shade(k,late);
  let ua,ub;if(spinU>=0){ua=((a/(Math.PI*2)+spinU)%1+1)%1;ub=ua+1/(2*M);if(ub>1)ub=1}else{ua=.5+.5*ca;ub=.5+.5*cb}
  quad4(cx+ca*r1,cy+sa*r1,z1,cx+cb*r1,cy+sb*r1,z1,cx+cb*r0,cy+sb*r0,z0,cx+ca*r0,cy+sa*r0,z0);emit(tex,ua,v0,ub,v1,.03,1,col,col)}}
function stick3(cx,cy,r,z0,z1,tex){const dx=cx-C3x,dy=cy-C3y,d=Math.hypot(dx,dy)||1,qx=-dy/d*r,qy=dx/d*r;vq(tex,cx-qx,cy-qy,cx+qx,cy+qy,z0,z1,0,0,1,1,.03,0)}
function conc3draw(){
 const conc=_conc3F===shellClock,ctr=_ctr3F===shellClock;if(!conc&&!ctr)return;
 if(ctr){quad4(spotBox[0],spotBox[1],.3402,spotBox[2],spotBox[1],.3402,spotBox[2],spotBox[3],.3402,spotBox[0],spotBox[3],.3402);emit(spotTex,0,0,1,1,.03,1,_c3l,_c3l)}
 if(!conc)return;
 const spin=_fnow/1000,L=_c3items,d2=(x,y)=>(x-C3x)*(x-C3x)+(y-C3y)*(y-C3y);
 for(const [cx,cy,r,tex,ph0] of SLCYL)L.push([d2(cx,cy),()=>cyl3(cx,cy,r,r,.54,.88,tex,0,1,.05,spin*.35+ph0,false)]);
 for(const tx of SLTAPS){L.push([d2(tx,2.49),()=>cyl3(tx,2.49,.02,.02,.46,.60,cupClear,0,1,.05,-1,true)]);L.push([d2(tx-.03,2.49)-.001,()=>cyl3(tx-.03,2.49,.014,.014,.58,.70,lidTex,0,1,0,-1,false)])}
 for(const [cx,cy,r0,r1,z0,z1,tex,lid] of CUPS){L.push([d2(cx,cy),()=>{
  cyl3(cx,cy,r0,r1,z0,z1,tex,0,1,.06,-1,true);
  if(lid){cyl3(cx,cy,r1+.005,r1+.005,z1,z1+.028,domeTex,0,1,.04,-1,true);cyl3(cx,cy,r1*.55,r1*.55,z1+.028,z1+.04,domeTex,0,1,.06,-1,true)}}])}
 for(const [cx,cy,tex,top] of _straw3||(_straw3=[[18.27,2.4,strawA,.66],[18.44,2.28,strawB,.66],[18.6,2.42,strawA,.66]]))L.push([d2(cx+.012,cy)+.002,()=>stick3(cx+.012,cy,.007,.5,top,tex)]);
 for(const [cx,cy,r,tex,h0,h1] of STRAWS){
  for(const [dx,dy,t2,top] of _strawSet||(_strawSet=[[-.02,-.01,strawA,.6],[0,.012,strawB,.64],[.018,-.006,strawC,.58],[-.008,.02,strawD,.62],[.01,.0,strawA,.66]]))L.push([d2(cx+dx,cy+dy)+.003,()=>stick3(cx+dx,cy+dy,.006,.46,top,t2)]);
  L.push([d2(cx,cy),()=>cyl3(cx,cy,r,r,h0,h1,tex,0,1,.1,-1,true)])}
 for(const [k,cx,cy,z0] of concBuckets){const dx=cx-C3x,dy=cy-C3y,d=Math.hypot(dx,dy);if(d<.08)continue;
  L.push([d*d,()=>{const az=Math.atan2(C3x-cx,C3y-cy),ai=Math.round((clamp(az*.5,-BMAX,BMAX)+BMAX)/(2*BMAX)*(BNF-1)),sp=bucketFrame(k,ai),qx=-dy/d*.2,qy=dx/d*.2,zb=z0-BGROUND/BSPR_S;
   vq(sp,cx-qx,cy-qy,cx+qx,cy+qy,zb,zb+BSPR_H/BSPR_S,0,0,1,1,0,1,_c3l,_c3l)}])}
 L.sort(_c3sort);for(const [,f] of L)f();L.length=0
}
/* Snack price screen hung over the tills: three panels that fade through different combos. */
const scrM=document.createElement('canvas');scrM.width=768;scrM.height=192;const scrC=scrM.getContext('2d');
const scrSl=[0,1,2].map(()=>{const c=document.createElement('canvas');c.width=256;c.height=192;return c});
const scrDark=texture(8,8,c=>{c.fillStyle='#9aa0a9';c.fillRect(0,0,8,8);c.fillStyle='#6d727b';c.fillRect(0,0,8,2)});
const COMBOS=[
 [['THE SHARER','£12.50',['bucket','cup','cup','dog']],['DATE NIGHT','£9.00',['bucket','cup','cup']],['SOLO CLASSIC','£6.50',['bucket','cup']]],
 [['XL BUCKET','£7.50',['bucket']],['NACHO NIGHT','£8.50',['nacho','cup','cup']],['HOT DOG DEAL','£5.50',['dog','cup']]],
 [['SLUSH DUO','£5.00',['slush','slush']],['SWEET TOOTH','£6.00',['bucket','sweets','cup']],['FAMILY PACK','£16.00',['bucket','bucket','cup','cup','cup']]]];
function scrIcon(c,kind,x,y,s){c.save();c.translate(x,y);c.scale(s,s);
 if(kind==='bucket'){c.fillStyle='#f4efe0';c.beginPath();c.moveTo(-14,0);c.lineTo(-17,-40);c.lineTo(17,-40);c.lineTo(14,0);c.closePath();c.fill();c.fillStyle='#d4332a';for(const sx of [-12,-4,4]){c.fillRect(sx,-40,6,40)}for(let i=0;i<8;i++){c.fillStyle=i%2?'#fff3c4':'#f6d276';c.beginPath();c.arc(-14+i*4,-44-(i%3)*3,6,0,Math.PI*2);c.fill()}}
 else if(kind==='cup'||kind==='slush'){c.fillStyle=kind==='slush'?'#2f86d8':'#c8243a';c.beginPath();c.moveTo(-10,-34);c.lineTo(10,-34);c.lineTo(7,0);c.lineTo(-7,0);c.closePath();c.fill();c.fillStyle='#fff';c.fillRect(-11,-37,22,4);c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.moveTo(2,-37);c.lineTo(8,-52);c.stroke()}
 else if(kind==='dog'){c.fillStyle='#e2b26b';c.beginPath();c.roundRect(-20,-18,40,16,8);c.fill();c.fillStyle='#b8442f';c.beginPath();c.roundRect(-22,-26,44,9,4.5);c.fill();c.strokeStyle='#f6c516';c.lineWidth=2;c.beginPath();c.moveTo(-18,-22);c.lineTo(-9,-26);c.lineTo(0,-22);c.lineTo(9,-26);c.lineTo(18,-22);c.stroke()}
 else if(kind==='nacho'){c.fillStyle='#2a3a52';c.beginPath();c.moveTo(-22,-22);c.lineTo(22,-22);c.lineTo(16,0);c.lineTo(-16,0);c.closePath();c.fill();c.fillStyle='#f2b134';for(let i=0;i<6;i++){c.beginPath();c.moveTo(-18+i*7,-22);c.lineTo(-12+i*7,-36-(i%2)*6);c.lineTo(-6+i*7,-22);c.closePath();c.fill()}c.fillStyle='#e8d34a';c.fillRect(-14,-26,28,5)}
 else{c.fillStyle='#e23a6a';c.beginPath();c.arc(-9,-8,8,0,Math.PI*2);c.fill();c.fillStyle='#3cc27a';c.beginPath();c.arc(9,-8,8,0,Math.PI*2);c.fill();c.fillStyle='#f6c516';c.beginPath();c.arc(0,-20,8,0,Math.PI*2);c.fill()}
 c.restore()}
function scrBurst(c,cx,cy,r,col,n=14){c.fillStyle=col;c.beginPath();for(let i=0;i<n*2;i++){const an=i/(n*2)*Math.PI*2,rr=i%2?r*.78:r;c.lineTo(cx+Math.cos(an)*rr,cy+Math.sin(an)*rr)}c.closePath();c.fill()}
function scrPaint(c,k,alpha){const set=COMBOS[k%COMBOS.length];c.globalAlpha=alpha;
 const BG=[['#12356b','#0a1630'],['#4a1a6b','#1a0b30'],['#0f5a5e','#06222a']],TAG=['BEST VALUE','NEW','POPULAR','HOT DEAL','SAVE','FAMILY'];
 for(let i=0;i<3;i++){const [name,price,items]=set[i],x=i*256,pal=BG[(i+k)%3];
  c.save();c.beginPath();c.rect(x,0,256,192);c.clip();
  const g=c.createLinearGradient(x,0,x+256,192);g.addColorStop(0,pal[0]);g.addColorStop(1,pal[1]);c.fillStyle=g;c.fillRect(x,0,256,192);
  c.fillStyle='rgba(255,255,255,.06)';for(let r=0;r<12;r++){c.beginPath();c.moveTo(x+128,120);const a0=r/12*Math.PI*2,a1=(r+.5)/12*Math.PI*2;c.lineTo(x+128+Math.cos(a0)*300,120+Math.sin(a0)*300);c.lineTo(x+128+Math.cos(a1)*300,120+Math.sin(a1)*300);c.closePath();c.fill()}
  c.fillStyle='#fff';c.textAlign='center';c.font='900 25px "Barlow Condensed",Impact,sans-serif';c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=3;c.shadowOffsetY=2;c.fillText(name,x+128,28,230);c.shadowColor='transparent';
  const n=items.length,gap=Math.min(52,196/n),sc=n>4?1.05:n>2?1.35:1.7;
  items.forEach((it,j)=>{const ix=x+128+(j-(n-1)/2)*gap,iy=130;c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(ix,iy+3,16*sc*.6,4,0,0,Math.PI*2);c.fill();scrIcon(c,it,ix,iy,sc)});
  scrBurst(c,x+206,60,34,'#f6c516');scrBurst(c,x+206,60,28,'#e8271f',12);c.fillStyle='#fff';c.font='900 21px "Barlow Condensed",Impact,sans-serif';c.fillText(price,x+206,67,52);
  c.fillStyle='#f6c516';c.font='800 11px "Barlow Condensed",sans-serif';c.fillText(['BEST VALUE','NEW','POPULAR','HOT DEAL','SAVE','FAMILY'][(i*2+k)%6],x+44,50,72);
  c.fillStyle='rgba(0,0,0,.55)';c.fillRect(x,168,256,24);c.fillStyle='#fff';c.font='700 12px "Barlow Condensed",sans-serif';c.fillText('ADD AN XL POPCORN BUCKET · COLLECT THEM ALL',x+128,184,240);
  for(let q=0;q<5;q++){c.fillStyle='rgba(255,255,255,.55)';const sx2=x+20+((q*53+k*17)%210),sy2=40+((q*37)%90);c.fillRect(sx2,sy2,2,2);c.fillRect(sx2-2,sy2+.5,6,1)}
  c.restore();c.fillStyle='rgba(255,255,255,.12)';c.fillRect(x+254,6,2,180)}
 c.globalAlpha=1}
let scrKey='';
function scrUpdate(){const t=(_fnow||performance.now())/1000/5,k=Math.floor(t),f=t-k,fade=f>.88?(f-.88)/.12:0,key=k+':'+Math.round(fade*10);if(key===scrKey)return;scrKey=key;
 scrC.fillStyle='#000';scrC.fillRect(0,0,768,192);scrPaint(scrC,k,1);if(fade>0)scrPaint(scrC,k+1,fade);
 scrC.fillStyle='rgba(255,255,255,.04)';for(let y=0;y<192;y+=3)scrC.fillRect(0,y,768,1);
 scrSl.forEach((cv,i)=>{const c=cv.getContext('2d');c.drawImage(scrM,i*256,0,256,192,0,0,256,192);c.strokeStyle='#0b0c10';c.lineWidth=12;c.strokeRect(0,0,256,192);c.strokeStyle='#4a4f5a';c.lineWidth=2;c.strokeRect(7,7,242,178)})}
const scrCase=texture(8,8,c=>{c.fillStyle='#c4c9d1';c.fillRect(0,0,8,8);c.fillStyle='#8f949d';c.fillRect(0,0,8,2)});
function drawSnackScreen(x,rx,ry,gx){
 _rx=rx;_ry=ry;scrUpdate();const i=gx-20,list=[];
 const add=(b,h0,h1,tex,top)=>{const r=rayBox(rx,ry,b[0],b[1],b[2],b[3]);if(r)list.push([r[0],()=>boxFace(x,rx,ry,b,tex,h0,h1,top||scrDarkTop)])};
 add([gx+.05,2.11,gx+.95,2.17],.64,.93,(side)=>side?scrSl[i]:scrCase);                   // the display: screen on both faces, metal edge
 add([gx+.14,2.04,gx+.86,2.11],.68,.89,scrCase);                                           // rear housing steps in, so the side view is a real profile
 add([gx+.2,2.12,gx+.23,2.15],.93,1,scrCase);add([gx+.77,2.12,gx+.8,2.15],.93,1,scrCase);   // ceiling hangers
 list.sort((a,b)=>b[0]-a[0]);for(const [,f] of list)f()}
const scrDarkTop=(xx,yfar,ynear)=>{ctx.fillStyle='#868b94';ctx.fillRect(xx,yfar,1,ynear-yfar)};

/* Double-sided red neon OPEN LATE sign hanging in the window: tubes on a dark board, flickers and buzzes (app.js reads neonState for the hum). */
const neonMk=(on,mirror)=>texture(640,130,(c,w,h)=>{
 c.fillStyle='#0b0708';c.fillRect(0,0,w,h);c.fillStyle='#1a1212';c.fillRect(0,0,w,5);c.fillRect(0,h-5,w,5);
 if(mirror){c.translate(w,0);c.scale(-1,1)}
 const lit=on?1:.22,tube=(txt,sz)=>{
  c.textAlign='center';c.textBaseline='middle';c.font=`400 ${sz}px "Pirata One","Barlow Condensed",Impact,sans-serif`;c.lineJoin='round';
  c.shadowColor=`rgba(255,40,40,${.95*lit})`;c.shadowBlur=on?30:4;c.strokeStyle=`rgba(255,${50+lit*30|0},${50+lit*30|0},${.5+.5*lit})`;c.lineWidth=11;c.strokeText(txt,w/2,h/2+3);
  c.shadowBlur=on?12:0;c.lineWidth=7;c.strokeStyle=on?'#ff3b3b':'#5a1c1c';c.strokeText(txt,w/2,h/2+3);
  c.shadowBlur=0;c.lineWidth=2.4;c.strokeStyle=on?'#ffe1dc':'#7a3535';c.strokeText(txt,w/2,h/2+3)};
 tube('OPEN LATE',96);
 // outer tube border
 c.shadowColor=`rgba(255,40,40,${.9*lit})`;c.shadowBlur=on?18:0;c.lineWidth=6;c.strokeStyle=on?'#ff3b3b':'#5a1c1c';c.beginPath();c.roundRect?c.roundRect(14,12,w-28,h-24,24):c.rect(14,12,w-28,h-24);c.stroke();
 c.shadowBlur=0;c.lineWidth=1.8;c.strokeStyle=on?'#ffe1dc':'#7a3535';c.stroke()
});
const neonTex=[[neonMk(0,0),neonMk(1,0)],[neonMk(0,1),neonMk(1,1)]],neonEdge=texture(8,8,c=>{c.fillStyle='#161012';c.fillRect(0,0,8,8)});
function neonState(){
 const t=(_fnow||performance.now())/1000,ph=t%6.1,k=Math.floor(t*24);
 const rnd=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
 let on=1;
 if(ph<.45)on=(Math.floor(t*34)%3)?(rnd(k)>.45?1:0):0;      // a stuttering burst every few seconds
 else if(rnd(k)>.985)on=0;                                    // the odd single blink
 return {on,hum:.55+.45*Math.sin(t*37)}
}
function drawNeon(x,rx,ry,gx){
 const st=neonState(),list=[],add=(b,h0,h1,tex)=>{const r=rayBox(rx,ry,b[0],b[1],b[2],b[3]);if(r)list.push([r[0],()=>boxFace(x,rx,ry,b,tex,h0,h1,null,1,.6)])};
 add([gx+.03,2.05,gx+.97,2.11],.50,.74,(side,r)=>side?neonTex[r<0?0:1][st.on]:neonEdge);
 add([gx+.14,2.07,gx+.16,2.09],.74,1,neonEdge);add([gx+.84,2.07,gx+.86,2.09],.74,1,neonEdge);
 list.sort((a,b)=>b[0]-a[0]);
 for(const [,f] of list){const fc=f();if(fc&&st.on&&fc.ph>0&&fc.ybot-fc.ytop>6&&fc.tn<9){ctx.fillStyle='rgba(255,50,40,'+(.10*st.hum).toFixed(3)+')';const g=Math.max(2,fc.ph*.05);ctx.fillRect(x,fc.ytop-g,1,g);ctx.fillRect(x,fc.ybot,1,g)}}
}
function drawMachines(x,rx,ry){
 const list=popBoxes.map(b=>[b,rayBox(rx,ry,b[0],b[1],b[2],b[3])]).filter(e=>e[1]).sort((a,b)=>b[1][0]-a[1][0]);
 for(const [b] of list){
  const f=boxFace(x,rx,ry,b,topping,.40,.84,null);if(!f)continue;
  // cap + base trim so each side reads as a solid cabinet, brighter on x-facing flanks
  ctx.fillStyle='#2a1612';ctx.fillRect(x,f.ytop,1,Math.max(1,f.ph*.018));
  ctx.fillStyle='rgba(0,0,0,.32)';ctx.fillRect(x,f.ybot-Math.max(1,f.ph*.02),1,Math.max(1,f.ph*.02));
  if(f.side===0){ctx.fillStyle='rgba(0,0,0,.20)';ctx.fillRect(x,f.ytop,1,f.ybot-f.ytop)}
 }
}


/* ---- Xtra-Grab claw machine: full cabinet drawn as a lit glass cabinet with prizes, gantry, claw, joystick and chute ---- */
let _s=7;const rn=()=>(_s=(_s*16807)%2147483647)/2147483647;
const paintClawFace=(c,w,h,stick)=>{
 let g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#4a0f29');g.addColorStop(.18,'#a02348');g.addColorStop(.5,'#cf3a63');g.addColorStop(.82,'#a02348');g.addColorStop(1,'#4a0f29');c.fillStyle=g;c.fillRect(0,0,w,h);
 // marquee
 g=c.createLinearGradient(0,6,0,52);g.addColorStop(0,'#fff0b5');g.addColorStop(.5,'#ffc85a');g.addColorStop(1,'#e8902c');c.fillStyle=g;c.fillRect(8,6,w-16,46);
 c.fillStyle='#4c1531';c.font='900 36px "Barlow Condensed",Impact,sans-serif';c.textAlign='center';c.fillText('XTRA-GRAB',w/2,43,w-104);signIcon(c,'claw',34,29,40);signIcon(c,'claw',w-34,29,40);
 for(let i=0;i<15;i++){c.fillStyle=i%2?'#fffbe0':'#ffd45a';c.beginPath();c.arc(12+i*(w-24)/14,58,3.2,0,PI*2);c.fill()}
 // glass window
 const gx=14,gy=66,gw=w-28,gh=148;
 c.fillStyle='#0c0e14';c.fillRect(gx-4,gy-4,gw+8,gh+8);
 g=c.createLinearGradient(0,gy,0,gy+gh);g.addColorStop(0,'#5d6a8e');g.addColorStop(.55,'#35416a');g.addColorStop(1,'#1d2342');c.fillStyle=g;c.fillRect(gx,gy,gw,gh);
 // back wall light pools
 for(const lx of [gx+36,gx+gw/2,gx+gw-36]){const rg=c.createRadialGradient(lx,gy+8,2,lx,gy+8,70);rg.addColorStop(0,'rgba(255,240,200,.55)');rg.addColorStop(1,'rgba(255,240,200,0)');c.fillStyle=rg;c.fillRect(gx,gy,gw,gh)}
 // gantry rail + trolley
 c.fillStyle='#8f98a3';c.fillRect(gx,gy+7,gw,6);c.fillStyle='#e1e6ea';c.fillRect(gx,gy+7,gw,1.5);
 c.fillStyle='#2b3039';c.fillRect(gx+gw*.5-16,gy+5,32,13);c.fillStyle='#c8cfd6';c.fillRect(gx+gw*.5-16,gy+5,32,2);
 // cable + claw
 const cxm=gx+gw*.5;c.strokeStyle='#c7ccd2';c.lineWidth=2;c.beginPath();c.moveTo(cxm,gy+18);c.lineTo(cxm,gy+58);c.stroke();
 c.fillStyle='#b6bcc4';c.fillRect(cxm-7,gy+58,14,10);c.fillStyle='#e8ecef';c.fillRect(cxm-7,gy+58,14,2);
 c.strokeStyle='#d7dce1';c.lineWidth=3;c.lineCap='round';
 for(const s of [-1,1]){c.beginPath();c.moveTo(cxm+s*6,gy+66);c.quadraticCurveTo(cxm+s*19,gy+74,cxm+s*13,gy+90);c.stroke();c.beginPath();c.moveTo(cxm+s*13,gy+90);c.lineTo(cxm+s*7,gy+92);c.stroke()}
 // prize floor + pile: plush toys, balls and boxed DVDs
 g=c.createLinearGradient(0,gy+gh-30,0,gy+gh);g.addColorStop(0,'#3d2f4a');g.addColorStop(1,'#241b2e');c.fillStyle=g;c.fillRect(gx,gy+gh-26,gw,26);
 // prize pile: a heap of DVD cases (black keep-case, printed cover, title band, spine), tilted every which way, back rows first
 const dcols=[['#c8302c','#ffd45a'],['#1f4f9a','#9fd4ff'],['#e8b454','#4c1531'],['#2e7d4f','#d7f5c8'],['#6a3a9a','#f1d0ff'],['#d9d4c4','#222'],['#e2662a','#fff1c0'],['#12171f','#ff6a55']];
 c.save();c.beginPath();c.rect(gx,gy,gw,gh);c.clip();
 for(let row=0;row<4;row++){
  const n=row===3?9:8,by=gy+gh-12-(3-row)*9;
  for(let k=0;k<n;k++){
   const px=gx+20+clamp((k+(row%2?.4:0)+(rn()-.5)*.3)/(n-.6),0,1)*(gw-40),py=by+(rn()-.5)*5,rot=(rn()-.5)*(row<2?1.5:1.0),cw=19,ch=27,[cv,ink]=dcols[(k*3+row*5)%dcols.length];
   c.save();c.translate(px,py);c.rotate(rot);
   c.fillStyle='rgba(0,0,0,.35)';c.fillRect(-cw/2+2,-ch/2+3,cw,ch);
   c.fillStyle='#0b0d12';c.fillRect(-cw/2,-ch/2,cw,ch);
   c.fillStyle=cv;c.fillRect(-cw/2+3,-ch/2+1.5,cw-4.5,ch-3);
   c.fillStyle=ink;c.fillRect(-cw/2+4.5,-ch/2+ch*.58,cw-7.5,3.2);c.fillRect(-cw/2+6,-ch/2+ch*.58+5,cw-10.5,1.6);
   c.fillStyle='rgba(255,255,255,.28)';c.beginPath();c.arc(.5,-ch*.2,4.4,0,PI*2);c.fill();
   c.fillStyle='#f4f1e6';c.fillRect(-cw/2+.5,-ch/2+1.5,2.2,ch-3);
   c.fillStyle='rgba(255,255,255,.22)';c.fillRect(-cw/2+3,-ch/2+1.5,2,ch-3);
   c.restore()
  }
 }
 c.restore();
 // glass glare
 c.fillStyle='rgba(255,255,255,.16)';c.beginPath();c.moveTo(gx+10,gy);c.lineTo(gx+70,gy);c.lineTo(gx+22,gy+gh);c.lineTo(gx,gy+gh);c.closePath();c.fill();
 c.fillStyle='rgba(255,255,255,.07)';c.beginPath();c.moveTo(gx+90,gy);c.lineTo(gx+110,gy);c.lineTo(gx+62,gy+gh);c.lineTo(gx+44,gy+gh);c.closePath();c.fill();
 // control deck
 g=c.createLinearGradient(0,218,0,262);g.addColorStop(0,'#2a2531');g.addColorStop(1,'#14121a');c.fillStyle=g;c.fillRect(8,218,w-16,44);c.fillStyle='#ffffff22';c.fillRect(8,218,w-16,2);
 let bg;
 if(stick){
 // joystick
 c.fillStyle='#09090c';c.beginPath();c.arc(62,243,13,0,PI*2);c.fill();c.strokeStyle='#cfd4da';c.lineWidth=4;c.beginPath();c.moveTo(62,243);c.lineTo(56,227);c.stroke();
 bg=c.createRadialGradient(53,222,1,56,226,10);bg.addColorStop(0,'#ffb0a8');bg.addColorStop(.35,'#ec2b2b');bg.addColorStop(1,'#7a0f10');c.fillStyle=bg;c.beginPath();c.arc(56,226,10,0,PI*2);c.fill();
 }
 if(stick){
 // big drop button
 bg=c.createRadialGradient(118,236,1,120,240,14);bg.addColorStop(0,'#fff4a8');bg.addColorStop(.4,'#ffd02b');bg.addColorStop(1,'#a56f00');c.fillStyle='#09090c';c.beginPath();c.arc(120,242,17,0,PI*2);c.fill();c.fillStyle=bg;c.beginPath();c.arc(120,240,13,0,PI*2);c.fill();
 // coin slot + play LED
 c.fillStyle='#d9a441';c.fillRect(164,226,56,30);c.fillStyle='#1b1308';c.fillRect(184,232,16,4);c.fillStyle='#0e0b07';c.fillRect(170,243,44,10);c.fillStyle='#ff9d2e';c.font='800 9px "Barlow Condensed",sans-serif';c.textAlign='center';c.fillText('FREE PLAY',192,251,40);
 // prize chute
 c.fillStyle='#0a0a0e';c.fillRect(46,266,w-92,20);c.fillStyle='#30323a';c.fillRect(50,269,w-100,14);c.fillStyle='#ffffff22';c.fillRect(50,269,w-100,2);c.fillStyle='#cfd4da';c.font='800 9px "Barlow Condensed",sans-serif';c.fillText('PRIZE',w/2,279);
 }else{
  // vinyl die-cut sticker: original clawed wolverine mascot (side panels only)
  c.save();c.translate(w/2,252);c.rotate(-.07);
  const stk=(fill,grow)=>{c.fillStyle=fill;c.beginPath();c.ellipse(0,0,50+grow,38+grow,0,0,PI*2);c.fill()};
  c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(2,3,52,40,0,0,PI*2);c.fill();
  stk('#f4f1e6',3);stk('#2a1b3a',0);
  // slash marks
  c.strokeStyle='#ffd45a';c.lineWidth=4;c.lineCap='round';
  for(const k of [-1,0,1]){c.beginPath();c.moveTo(-34+k*9,-30);c.lineTo(-10+k*9,30);c.stroke()}
  // head
  c.fillStyle='#5a3a24';c.beginPath();c.moveTo(-16,-18);c.lineTo(-10,-30);c.lineTo(-2,-18);c.lineTo(8,-18);c.lineTo(14,-30);c.lineTo(20,-16);c.quadraticCurveTo(26,6,12,20);c.quadraticCurveTo(2,28,-8,20);c.quadraticCurveTo(-22,6,-16,-18);c.fill();
  c.fillStyle='#d9b27a';c.beginPath();c.moveTo(-14,-6);c.quadraticCurveTo(2,-14,18,-6);c.quadraticCurveTo(14,18,2,20);c.quadraticCurveTo(-10,18,-14,-6);c.fill();
  c.fillStyle='#14090c';c.beginPath();c.ellipse(2,12,5,3.5,0,0,PI*2);c.fill();
  c.fillStyle='#fff';c.beginPath();c.moveTo(-5,-3);c.lineTo(0,2);c.lineTo(-8,1);c.fill();c.beginPath();c.moveTo(11,-4);c.lineTo(5,1);c.lineTo(14,1);c.fill();
  c.fillStyle='#ffd45a';c.beginPath();c.arc(-3,-1,1.6,0,PI*2);c.arc(9,-1.5,1.6,0,PI*2);c.fill();
  // claws
  c.strokeStyle='#e8ecef';c.lineWidth=2.6;
  for(const k of [-1,0,1]){c.beginPath();c.moveTo(24+k*5,16);c.lineTo(33+k*6,30);c.stroke()}
  c.fillStyle='#f4f1e6';c.font='900 11px "Barlow Condensed",Impact,sans-serif';c.textAlign='center';c.fillText('CLAW CLUB',0,-34+6,60);
  // vinyl sheen
  c.fillStyle='rgba(255,255,255,.18)';c.beginPath();c.ellipse(-18,-16,22,9,-.5,0,PI*2);c.fill();
  c.restore()
 }
 noise(c,w,h,3200,.10)
};
const clawFront=texture(256,290,(c,w,h)=>paintClawFace(c,w,h,true));
const clawSide=texture(256,290,(c,w,h)=>paintClawFace(c,w,h,false));
const clawBox=[5.08,2.04,5.92,2.96];
function drawClaw(x,rx,ry,center){
 const f=boxFace(x,rx,ry,clawBox,(side,r)=>side&&r<0?clawFront:clawSide,0,.86,null,1,.55);if(!f)return false;
 // bright marquee glow on the front face only
 if(f.side===1&&ry<0){ctx.fillStyle='rgba(255,230,150,.10)';ctx.fillRect(x,f.ytop,1,(f.ybot-f.ytop)*.2)}
 if(center&&f.tn<3.2){p.hit={kind:'claw',aim:clamp((f.ytop+(f.ybot-f.ytop)*.35)/H,.30,.70)};return true}
 return false
}
/* map emblems: each section's own shelf icon, plus landmark marks (doors, tills, claw, bargain bin, big TV, reviews) and
   the Letterboxd / Trakt marks, all drawn in the same gold-and-ink style so they read on the parchment */
function mapIcon(c,code,x,y,sz){
 const INK='#2e1a0b',GOLD='#e0b04a',CREAM='#f4e6c0',RED='#a8321f';
 if(!'@$?b~qLT'.includes(code)||!code){genreIcon(c,code,x,y,sz);return}
 c.save();c.translate(x,y);c.scale(sz,sz);c.lineJoin='round';c.lineCap='round';c.lineWidth=.08;c.strokeStyle=INK;
 const fs=col=>{c.fillStyle=col;c.fill();c.stroke()};
 switch(code){
 case '@':c.beginPath();c.rect(-.4,-.44,.8,.88);fs(GOLD);c.beginPath();c.moveTo(0,-.44);c.lineTo(0,.44);c.stroke();c.beginPath();c.rect(-.32,-.34,.24,.4);c.rect(.08,-.34,.24,.4);fs('#bcd3dc');c.beginPath();c.arc(-.07,.14,.04,0,7);c.arc(.07,.14,.04,0,7);c.fillStyle=INK;c.fill();break;   /* double doors */
 case '$':c.beginPath();c.moveTo(-.44,.42);c.lineTo(-.36,-.04);c.lineTo(.36,-.04);c.lineTo(.44,.42);c.closePath();fs(GOLD);c.beginPath();c.rect(-.2,-.38,.44,.26);fs('#9fc79a');c.beginPath();c.moveTo(-.12,-.12);c.lineTo(-.12,-.04);c.stroke();
  for(const [px,py] of [[-.2,.1],[0,.1],[.2,.1],[-.2,.26],[0,.26],[.2,.26]]){c.beginPath();c.arc(px,py,.05,0,7);c.fillStyle=INK;c.fill()}break;   /* till */
 case '?':c.beginPath();c.moveTo(0,-.48);c.lineTo(0,-.1);c.stroke();c.beginPath();c.rect(-.16,-.14,.32,.12);fs(GOLD);
  for(const s of [-1,1]){c.beginPath();c.moveTo(s*.1,-.02);c.quadraticCurveTo(s*.42,.12,s*.14,.44);c.lineWidth=.1;c.stroke()}c.beginPath();c.moveTo(0,-.02);c.lineTo(0,.36);c.stroke();c.lineWidth=.08;break;   /* claw */
 case 'b':c.beginPath();c.moveTo(-.46,-.06);c.lineTo(-.1,-.42);c.lineTo(.42,-.42);c.lineTo(.42,.1);c.lineTo(.06,.46);c.closePath();fs(GOLD);c.beginPath();c.arc(.24,-.24,.07,0,7);fs(CREAM);
  c.fillStyle=RED;c.font=`900 .46px Georgia,serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('€',-.02,.04);break;   /* price tag */
 case '~':c.beginPath();c.moveTo(-.2,-.46);c.lineTo(0,-.28);c.lineTo(.2,-.46);c.stroke();c.beginPath();c.rect(-.48,-.28,.96,.62);fs(GOLD);c.beginPath();c.rect(-.38,-.2,.76,.46);fs('#6fa0b8');c.beginPath();c.moveTo(-.2,.34);c.lineTo(-.26,.46);c.moveTo(.2,.34);c.lineTo(.26,.46);c.stroke();break;   /* television */
 case 'q':c.beginPath();c.moveTo(-.44,-.36);c.lineTo(.44,-.36);c.lineTo(.44,.2);c.lineTo(-.04,.2);c.lineTo(-.24,.44);c.lineTo(-.2,.2);c.lineTo(-.44,.2);c.closePath();fs(CREAM);
  c.beginPath();for(let i=0;i<10;i++){const r=i%2?.09:.2,a=-Math.PI/2+i*Math.PI/5;c.lineTo(Math.cos(a)*r,-.08+Math.sin(a)*r)}c.closePath();c.fillStyle=GOLD;c.fill();c.lineWidth=.05;c.stroke();break;   /* review bubble */
 case 'L':for(const [px,col] of [[-.3,'#ff8000'],[0,'#00e054'],[.3,'#40bcf4']]){c.beginPath();c.arc(px,0,.17,0,7);fs(col)}break;   /* three dots */
 case 'T':c.beginPath();c.arc(0,0,.44,0,7);fs('#c8302f');c.beginPath();c.moveTo(-.2,0);c.lineTo(-.04,.16);c.lineTo(.24,-.16);c.strokeStyle=CREAM;c.lineWidth=.1;c.stroke();break;   /* tick in a red disc */
 }
 c.restore()}
const iconCache=new Map();
function iconURL(code,px){const k=code+'|'+px;let u=iconCache.get(k);if(u)return u;try{const cv=document.createElement('canvas');cv.width=cv.height=px;mapIcon(cv.getContext('2d'),code,px/2,px/2,px*.9);u=cv.toDataURL('image/png');cv.width=cv.height=0}catch(e){u=''}iconCache.set(k,u);return u}
/* ---- the shop map: a double-sided board on a post (a sign stood on a block), halfway between the front doors and the big TV.
   Each face is drawn the way round you see it from that side, so the left of the map is your left and the far end of the
   shop is at the top. Aim at it and press OK for the full map with fast travel. ---- */
const MAPY=7.5,mapBoard=[10.15,MAPY-.04,12.85,MAPY+.04],mapPost=[11.45,MAPY-.05,11.55,MAPY+.05],MAPW=1280,MAPH=470;
var mapFront,mapBack;
const MAP_SHORT={'@':'Doors','$':'Tills','~':'Big TV','?':'Claw','b':'Bargain','q':'Reviews'};   /* snacks, drinks, popcorn and the wall TVs are left off the map */
function shopMapBlocks(){   /* every bay and feature as a run of tiles: [code,label,colour,x0,x1,y] */
 const out=[],seen=new Set();
 for(let y=1;y<depth;y++){let x=1-OX;while(x<width-1){const c=grid[y]?.[x];let x1=x;while(x1+1<width-1&&grid[y]?.[x1+1]===c)x1++;
  const bay=!!names[c]&&c!=='&'&&c!=='%',lab=bay?(sd[c]?.[0]||names[c][0]):MAP_SHORT[c];
  if(c&&lab&&(bay||!seen.has(c))){seen.add(c);let a=x,b=x1+1;if(!bay&&b-a<2){a-=.6;b+=.6}out.push([c,lab,sd[c]?.[2]||(names[c]&&names[c][1])||'#556',a,b,y])}   /* one-tile features (claw, big TV) are drawn wider so their name fits */x=x1+1}}
 return out}
/* an old parchment field map: aged paper, sepia ink outlines and serif lettering, a compass rose and a marker for you */
const MAP_SERIF='"Palatino Linotype","Book Antiqua",Palatino,Georgia,"Noto Serif",serif';
function parchment(c,W,HH,seed){
 let s=seed|0||7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
 const g=c.createRadialGradient(W/2,HH/2,HH*.2,W/2,HH/2,W*.62);g.addColorStop(0,'#ecdcb0');g.addColorStop(.7,'#dcc28c');g.addColorStop(1,'#b48c55');
 c.fillStyle=g;c.fillRect(0,0,W,HH);
 for(let i=0;i<26;i++){const x=rnd()*W,y=rnd()*HH,r=20+rnd()*90;const sg=c.createRadialGradient(x,y,0,x,y,r);sg.addColorStop(0,'rgba(120,80,35,.10)');sg.addColorStop(1,'rgba(120,80,35,0)');c.fillStyle=sg;c.fillRect(x-r,y-r,r*2,r*2)}   /* stains */
 for(let i=0;i<2600;i++){c.fillStyle=rnd()<.5?'rgba(90,60,25,.10)':'rgba(255,245,215,.12)';c.fillRect(rnd()*W,rnd()*HH,1.4,1.4)}   /* paper grain */
 return rnd}
function inkBox(c,l,t,r,b,rnd){const j=()=>(rnd()-.5)*2.2;c.beginPath();c.moveTo(l+j(),t+j());c.lineTo(r+j(),t+j());c.lineTo(r+j(),b+j());c.lineTo(l+j(),b+j());c.closePath()}
function compassRose(c,x,y,R,up){
 c.save();c.translate(x,y);if(!up)c.rotate(Math.PI);c.strokeStyle='#3b2412';c.lineWidth=1.4;
 c.beginPath();c.arc(0,0,R*.62,0,7);c.stroke();c.beginPath();c.arc(0,0,R*.5,0,7);c.stroke();
 for(let k=0;k<8;k++){const L=k%2?R*.55:R,w=k%2?R*.1:R*.17;c.save();c.rotate(k*Math.PI/4);
  c.beginPath();c.moveTo(0,-L);c.lineTo(w,0);c.lineTo(0,0);c.closePath();c.fillStyle='#3b2412';c.fill();
  c.beginPath();c.moveTo(0,-L);c.lineTo(-w,0);c.lineTo(0,0);c.closePath();c.fillStyle='#e9d6a6';c.fill();c.stroke();c.restore()}
 c.rotate(up?0:Math.PI);c.fillStyle='#3b2412';c.font=`700 ${Math.round(R*.42)}px ${MAP_SERIF}`;c.textAlign='center';c.textBaseline='middle';c.fillText('N',0,(up?-1:1)*(R+R*.32));
 c.restore()}
function paintShopMap(cv,fromDoor){
 const c=cv.getContext('2d'),W=MAPW,HH=MAPH,HEAD=58,PAD=16;c.setTransform(1,0,0,1,0,0);
 c.fillStyle='#2a1a0e';c.fillRect(0,0,W,HH);c.fillStyle='#5a3a1e';c.fillRect(4,4,W-8,HH-8);   /* wooden frame */
 c.save();c.translate(10,10);const rnd=parchment(c,W-20,HH-20,fromDoor?11:29);c.restore();
 /* double ink border with corner knots */
 c.strokeStyle='#3b2412';c.lineWidth=3;c.strokeRect(18,18,W-36,HH-36);c.lineWidth=1.2;c.strokeRect(24,24,W-48,HH-48);
 for(const [x,y] of [[21,21],[W-21,21],[21,HH-21],[W-21,HH-21]]){c.fillStyle='#3b2412';c.beginPath();c.arc(x,y,6,0,7);c.fill();c.fillStyle='#e2cb96';c.beginPath();c.arc(x,y,2.6,0,7);c.fill()}
 /* title in the middle of a ruled band */
 c.textBaseline='middle';c.textAlign='center';c.fillStyle='#3b2412';c.font=`italic 700 34px ${MAP_SERIF}`;const ty=24+HEAD/2;
 c.fillText('The Shop Floor',W/2,ty);const tw=c.measureText('The Shop Floor').width;
 c.lineWidth=1.5;c.beginPath();c.moveTo(W/2-tw/2-150,ty);c.lineTo(W/2-tw/2-18,ty);c.moveTo(W/2+tw/2+18,ty);c.lineTo(W/2+tw/2+150,ty);c.stroke();
 for(const sx of [-1,1]){const dx=W/2+sx*(tw/2+12);c.beginPath();c.moveTo(dx,ty-5);c.lineTo(dx+sx*5,ty);c.lineTo(dx,ty+5);c.lineTo(dx-sx*5,ty);c.closePath();c.fill()}
 c.font=`italic 19px ${MAP_SERIF}`;c.textAlign='right';c.fillStyle='#5a3a1e';c.fillText('Press OK to fast travel',W-46,ty);
 compassRose(c,62,ty+2,22,true);
 const {rows:RW,tot}=mapRows();
 const top0=24+HEAD,mh=HH-24-PAD-top0,left0=24+PAD,mw=W-48-PAD*2,cw=mw/(width+OX),uy=mh/tot;
 const yr=y=>{const r=RW[y];return r?[top0+r[0]*uy,top0+(r[0]+r[1])*uy]:[top0,top0]};
 const place=(x0,x1,y)=>{let [a,b]=yr(y),l=left0+(x0+OX)*cw,r=left0+(x1+OX)*cw;
  if(fromDoor){[l,r]=[W-r,W-l];[a,b]=[top0+mh-(b-top0),top0+mh-(a-top0)]}return [l,a,r,b]};
 c.setLineDash([7,5]);c.lineWidth=1.6;c.strokeStyle='#5a3a1e';c.strokeRect(left0,top0,mw,mh);c.setLineDash([]);   /* the shop walls, drawn as a dashed survey line */
 for(const [code,lab,col,x0,x1,y] of shopMapBlocks()){
  const [l,t,r,b]=place(x0,x1,y),w=r-l-6,h=b-t-5;if(w<8||h<6)continue;
  inkBox(c,l+3,t+2.5,l+3+w,t+2.5+h,rnd);c.globalAlpha=.28;c.fillStyle=col;c.fill();c.globalAlpha=.10;c.fillStyle='#5a3a1e';c.fill();c.globalAlpha=1;   /* a watercolour wash of the section's colour */
  c.strokeStyle='#3b2412';c.lineWidth=2;c.stroke();
  {const R=Math.max(9,Math.min(15,h*.36)),bx=l+3+R*.55,by=t+2.5+R*.55;c.beginPath();c.arc(bx,by,R,0,7);c.fillStyle='#efe0b6';c.fill();c.strokeStyle='#3b2412';c.lineWidth=1.6;c.stroke();mapIcon(c,code,bx,by,R*1.45);var IW=R*1.15}   /* the section's emblem */
  let fs=Math.min(28,h*.6);const L=lab.toUpperCase();c.font=`700 ${fs}px ${MAP_SERIF}`;while(fs>11&&c.measureText(L).width>w-10-IW){fs-=1;c.font=`700 ${fs}px ${MAP_SERIF}`}
  c.textAlign='center';c.fillStyle='#2e1a0b';c.fillText(L,l+3+IW+(w-IW)/2,t+2.5+h/2+1,w-8-IW)}
 /* you are here: a gold arrowhead */
 {const [l,t,r,b]=place(11.5-.001,11.5+.001,7),cx=(l+r)/2,cy=(t+b)/2;c.save();c.translate(cx,cy);   /* points the way you face when reading this side */
  c.beginPath();c.moveTo(0,-15);c.lineTo(10,11);c.lineTo(0,5);c.lineTo(-10,11);c.closePath();c.fillStyle='#d9a63a';c.fill();c.strokeStyle='#2e1a0b';c.lineWidth=2.4;c.stroke();c.restore();
  c.font=`italic 700 20px ${MAP_SERIF}`;c.fillStyle='#6e1c10';c.textAlign='left';c.fillText('You are here',cx+18,cy)}
}/* the same plan for the full-screen map: blocks, plus each row's share of the height (shelf rows tall, aisles thin) */
function mapRows(){const rows={};let tot=0;for(let y=1;y<depth;y++){let k=0;for(let x=1-OX;x<width-1;x++){const ch=grid[y]?.[x];if(names[ch]&&ch!=='&'&&ch!=='%'){k=2;break}if(MAP_SHORT[ch])k=1}const w=k===2?3:k===1?1.7:.3;rows[y]=[tot,w];tot+=w}return {rows,tot}}   /* shelf rows tall, rows with the tills, claw or doors a bit less, bare aisles thin */
function shopMapLayout(){const {rows,tot}=mapRows();
 return {blocks:shopMapBlocks(),rows,tot,x0:-OX,cols:width+OX,player:{x:p.x,y:p.y,a:p.a},sign:{x:11.5,y:MAPY}}}
function paintShopMaps(){if(!mapFront)return;try{paintShopMap(mapFront,true);paintShopMap(mapBack,false)}catch(e){console.warn('shop map',e)}}
/* no board in the shop any more, so its two pictures are not painted (mapFront stays empty) */
const mapWood=texture(64,64,(c,w,h)=>{c.fillStyle='#6b4524';c.fillRect(0,0,w,h);c.fillStyle='#ffffff14';for(let i=0;i<h;i+=7)c.fillRect(0,i,w,2);c.fillStyle='#0002';for(let i=3;i<h;i+=11)c.fillRect(0,i,w,1)});
paintShopMaps();
function drawShopMap(x,rx,ry,center){
 boxFace(x,rx,ry,mapPost,mapWood,0,.27,null,1,.6);
 const f=boxFace(x,rx,ry,mapBoard,(side,sy)=>side===1?(sy>0?mapFront:mapBack):mapWood,.26,.95,null,1,.35);if(!f)return false;
 if(center&&f.tn<4.2){p.hit={kind:'map',aim:clamp((f.ytop+(f.ybot-f.ytop)*.5)/H,.25,.70)};return true}
 return false
}
const standBase=themedTex(264,150,(c,w,h)=>{
 c.drawImage(wood,0,0,w,h);c.fillStyle='#2a1a14';c.fillRect(0,0,w,9);c.fillStyle='#d3985f';c.fillRect(0,8,w,3);
 c.fillStyle='#361f19';c.fillRect(12,22,w-24,h-36);c.fillStyle='#5b352a';c.fillRect(15,25,w-30,h-42);c.fillStyle='#9c4a36';c.fillRect(18,28,w-36,h-48);
 for(let x=22;x<w-22;x+=8){c.fillStyle='#bf715740';c.fillRect(x,31,2,h-54)}
 objSign(c,'popcorn','POPCORN',w/2,70,w*.6,42);signIcon(c,'popcorn',w*.2-18,70,30);signIcon(c,'popcorn',w*.8+18,70,30);
 c.fillStyle='#1f1614';c.fillRect(0,h-8,w,8);noise(c,w,h,2600,.2)
});
const counterWide=themedTex(720,136,(c,w,h)=>{
 c.drawImage(wood,0,0,w,h);c.fillStyle='#2a1a14';c.fillRect(0,0,w,9);c.fillStyle='#d3985f';c.fillRect(0,8,w,3);
 const panel=(x0,x1,base,mid,hi)=>{c.fillStyle='#361f19';c.fillRect(x0,22,x1-x0,h-34);c.fillStyle=base;c.fillRect(x0+3,25,x1-x0-6,h-40);c.fillStyle=mid;c.fillRect(x0+6,28,x1-x0-12,h-46)};
 panel(14,w*.5-8,'#5b352a','#9c4a36');panel(w*.5+8,w-14,'#3a4666','#5d6a8e');
 for(let x=24;x<w*.5-16;x+=8){c.fillStyle='#bf715740';c.fillRect(x,31,2,h-54)}
 objSign(c,'popcorn','POPCORN',w*.25,67,164,44);signIcon(c,'popcorn',w*.25-122,67,44);signIcon(c,'popcorn',w*.25+122,67,44);
 objSign(c,'till','TILLS',w*.75,67,164,44);signIcon(c,'till',w*.75-122,67,44);signIcon(c,'till',w*.75+122,67,44);
 c.fillStyle='#1f1614';c.fillRect(0,h-8,w,8);noise(c,w,h,5000,.2)
});
const counterWideBack=texture(720,136,(c,w,h)=>{
 c.drawImage(wood,0,0,w,h);c.fillStyle='#2a1a14';c.fillRect(0,0,w,8);c.fillStyle='#d3985f';c.fillRect(0,7,w,3);
 c.fillStyle='#1d1411';c.fillRect(14,22,w-28,h-40);c.fillStyle='#5b4333';c.fillRect(14,h*.56,w-28,3);
 for(let i=0;i<16;i++){c.fillStyle=['#2b3a4d','#57302a','#4a4436'][i%3];c.fillRect(26+i*44,h*.56-30,32,30)}
 c.fillStyle='#1f1614';c.fillRect(0,h-8,w,8);noise(c,w,h,3500,.2)
});
const counterEnd=texture(256,136,(c,w,h)=>{c.drawImage(wood,0,0,w,h);c.fillStyle='#2a1a14';c.fillRect(0,0,w,9);c.fillStyle='#d3985f';c.fillRect(0,8,w,3);c.fillStyle='#1f1614';c.fillRect(0,h-8,w,8);noise(c,w,h,1800,.2)});
// EPOS till (after the reference photos): touchscreen on a steel stand, cash drawer base, barcode scanner, receipt printer
let tillItems=[];
const fitTxt=(c,t,w)=>{t=String(t);while(t.length>3&&c.measureText(t).width>w)t=t.slice(0,-2);return t};
const paintPos=(c,w,h)=>{   // clerk's POS screen (faces the window): the basket as till lines
 c.fillStyle='#111418';c.fillRect(0,0,w,h);c.fillStyle='#1f242b';c.fillRect(0,0,w,5);
 c.fillStyle='#0b0e12';c.fillRect(10,10,w-20,h-30);
 c.fillStyle='#2d3946';for(let i=0;i<8;i++)c.fillRect(14,14+i*16,22,13);
 c.fillStyle='#141b22';c.fillRect(42,14,128,146);c.fillStyle='#86f03a';c.font='700 9px sans-serif';c.textAlign='left';c.font='800 12px sans-serif';c.fillText('RENTAL x'+tillItems.length,46,26);
 c.font='800 14px sans-serif';
 tillItems.slice(0,7).forEach((t,i)=>{c.fillStyle=i%2?'#ffe94a':'#ffffff';c.fillText(fitTxt(c,t,122),46,46+i*18)});
 if(tillItems.length>7){c.fillStyle='#9fb0bd';c.fillText('+'+(tillItems.length-7)+' more',46,46+7*18)}
 if(!tillItems.length){c.fillStyle='#9fb0bd';c.fillText('NO SALE',46,66)}
 c.fillStyle='#8a929c';c.fillRect(176,14,64,50);c.fillStyle='#c7ccd2';c.fillRect(178,16,60,38);c.fillStyle='#134238';c.font='800 11px sans-serif';c.textAlign='center';c.fillText('TOTAL',208,32);c.font='800 18px sans-serif';c.fillText(String(tillItems.length),208,50);
 for(let r=0;r<4;r++)for(let q=0;q<3;q++){c.fillStyle=r===0&&q<2?'#e9322e':'#3a4350';c.fillRect(176+q*21,72+r*17,19,14);c.fillStyle='#e8ecf0';c.font='700 11px sans-serif';c.textAlign='center';c.fillText(String((3-r)*3-2+q),176+q*21+9.5,83+r*17)}
 c.fillStyle='#3a86e0';c.fillRect(176,140,64,22);c.fillStyle='#fff';c.font='700 12px sans-serif';c.fillText('PAYMENT',208,155);
 noise(c,w,h,200,.08)
};const paintPosHi=(c)=>{c.scale(2,2);c.fillStyle='#111418';c.fillRect(0,0,256,192);c.translate(10,24);c.scale(.92,.84);paintPos(c,256,192)};   // inset so nothing is clipped by the monitor bezel
const tillFront=texture(512,384,paintPosHi);
const paintCust=(c,w,h)=>{   // customer-facing display: your basket
 c.fillStyle='#0d1014';c.fillRect(0,0,w,h);c.fillStyle='#1f242b';c.fillRect(0,0,w,4);
 c.fillStyle='#0b1620';c.fillRect(8,8,w-16,h-16);c.fillStyle='#7fffd8';c.font='800 15px sans-serif';c.textAlign='left';c.fillText('YOUR BASKET',14,34);
 c.fillStyle='#3a8a78';c.fillRect(14,40,w-28,2);c.font='800 15px sans-serif';
 tillItems.slice(0,4).forEach((t,i)=>{c.fillStyle='#ffffff';c.fillText(fitTxt(c,t,w-28),14,62+i*17)});
 if(tillItems.length>4){c.fillStyle='#9fe6d4';c.fillText('+'+(tillItems.length-4)+' more',14,62+4*17)}
 if(!tillItems.length){c.fillStyle='#9fe6d4';c.fillText('Basket is empty',14,66)}
 noise(c,w,h,150,.08)
};const paintCustHi=(c)=>{c.scale(2,2);paintCust(c,192,132)};const tillCust=texture(384,264,paintCustHi);
function paintTill(){for(const [cv,f] of [[tillFront,paintPosHi],[tillCust,paintCustHi]]){const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);f(c)}}
const tillDrawer=texture(256,48,(c,w,h)=>{
 c.fillStyle='#1a1d22';c.fillRect(0,0,w,h);c.fillStyle='#2b3038';c.fillRect(0,0,w,5);
 c.fillStyle='#0d0f12';c.fillRect(14,14,w-28,24);c.fillStyle='#262b32';c.fillRect(22,24,w*.36,2);c.fillRect(w*.58,24,w*.32,2);
 c.fillStyle='#c9ccd2';c.beginPath();c.arc(w/2,26,5,0,7);c.fill();c.fillStyle='#3a3f47';c.fillRect(w/2-1,23,2,6);
 noise(c,w,h,200,.12)
});
const tillScan=texture(96,64,(c,w,h)=>{
 c.fillStyle='#14171b';c.fillRect(0,0,w,h);c.fillStyle='#262a30';c.fillRect(0,0,w,6);
 c.fillStyle='#7a1e1a';c.fillRect(14,12,w-28,34);c.fillStyle='#d33a30';c.fillRect(18,16,w-36,26);c.fillStyle='rgba(255,255,255,.25)';c.fillRect(20,18,22,5);
 noise(c,w,h,100,.1)
});
const tillPrint=texture(96,64,(c,w,h)=>{
 c.fillStyle='#2a2e34';c.fillRect(0,0,w,h);c.fillStyle='#3d434c';c.fillRect(0,0,w,8);
 c.fillStyle='#101317';c.fillRect(12,22,w-24,8);c.fillStyle='#f1f1ec';c.fillRect(16,18,w-32,6);
 c.fillStyle='#4a90d9';c.fillRect(w-24,44,12,8);noise(c,w,h,100,.1)
});
const tillSteel=texture(32,32,(c,w,h)=>{c.fillStyle='#b9bec5';c.fillRect(0,0,w,h);c.fillStyle='#8f959d';c.fillRect(0,0,w,4);noise(c,w,h,60,.1)});
const tillSide=texture(64,96,(c,w,h)=>{c.fillStyle='#2b2f37';c.fillRect(0,0,w,h);c.fillStyle='#3e444e';c.fillRect(0,0,w,10);noise(c,w,h,120,.12)});
const comboBox=[20.12,3.18,22.92,3.82], machineBox=[20.32,3.30,20.74,3.70], regBox=[21.30,3.31,21.68,3.69];

// Windows 97 style PC on the extended counter (opens the settings).
const termBox=[22.16,3.26,22.80,3.74];
const termFront=texture(320,256,(c,w0,h0)=>{c.scale(2,2);const w=160,h=128;
 c.fillStyle='#e3dcc0';c.fillRect(0,0,w,h);c.fillStyle='#fff7';c.fillRect(0,0,w,3);c.fillStyle='#c4bb9c';c.fillRect(0,h-22,w,22);c.fillStyle='#8a826a';for(let i=0;i<4;i++){c.beginPath();c.arc(96+i*10,h-11,2,0,7);c.fill()}c.fillStyle='#3d9b48';c.fillRect(w-20,h-13,4,3);
 c.fillStyle='#b9b093';c.fillRect(5,4,w-10,h-30);c.fillStyle='#3a3a3a';c.fillRect(8,7,w-16,h-35);                    // bezel
 c.fillStyle='#008080';c.fillRect(12,11,w-24,h-43);                  // teal desktop
 // desktop icons
 for(const [ix,iy,col,t] of [[17,16,'#fff','My PC'],[17,40,'#ffd24a','Bin'],[17,64,'#7ac','Files']]){c.fillStyle=col;c.fillRect(ix,iy,10,9);c.fillStyle='#fff';c.font='6px sans-serif';c.textAlign='left';c.fillText(t,ix-2,iy+16)}
 // a window
 c.fillStyle='#c0c0c0';c.fillRect(46,18,86,50);c.fillStyle='#000080';c.fillRect(47,19,84,7);c.fillStyle='#fff';c.font='700 6px sans-serif';c.fillText('Settings',50,25);
 c.fillStyle='#808080';c.fillRect(52,32,70,3);c.fillRect(52,40,54,3);c.fillRect(52,48,62,3);c.fillStyle='#c0c0c0';c.fillRect(100,55,26,8);c.fillStyle='#000';c.fillRect(100,55,26,1);
 // taskbar
 c.fillStyle='#c0c0c0';c.fillRect(12,h-39,w-24,11);c.fillStyle='#fff';c.fillRect(12,h-39,w-24,1);
 c.fillStyle='#c0c0c0';c.fillRect(14,h-37,24,8);c.fillStyle='#000';c.font='700 6px sans-serif';c.fillText('Start',17,h-31);c.fillStyle='#808080';c.fillRect(w-36,h-36,20,6);
 c.fillStyle='rgba(0,0,0,.12)';for(let y=11;y<h-32;y+=2)c.fillRect(12,y,w-24,1);
 // yellow sticky note stuck to the corner of the monitor
 c.save();c.translate(113,10);c.rotate(.06);c.fillStyle='rgba(0,0,0,.28)';c.fillRect(1.5,2,34,26);c.fillStyle='#ffe45c';c.fillRect(0,0,34,26);c.fillStyle='#f3d03e';c.fillRect(0,0,34,4);
 c.fillStyle='#1d1d4a';c.textAlign='center';c.textBaseline='middle';c.font='900 7.5px "Arial Black",Impact,sans-serif';c.fillText('SETTINGS',17,16);c.restore();
 c.fillStyle='#e6dfc4';c.fillRect(18,h-17,w-36,8);c.fillStyle='#7d745c';for(let i=0;i<14;i++)c.fillRect(22+i*9,h-15,6,4);c.fillStyle='#4c4';c.fillRect(w-24,h-15,4,3);
 noise(c,w,h,200,.10)
});
const termBack=texture(320,256,(c,w0,h0)=>{c.scale(2,2);const w=160,h=128;
 let g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#cfc7a8');g.addColorStop(.5,'#e4ddc2');g.addColorStop(1,'#c6bd9d');c.fillStyle=g;c.fillRect(0,0,w,h);
 c.fillStyle='#ffffff55';c.fillRect(0,0,w,3);
 for(let i=0;i<12;i++){c.fillStyle='#6f684f';c.fillRect(20,22+i*3,52,1);c.fillStyle='#ffffff55';c.fillRect(20,23+i*3,52,1)}
 c.strokeStyle='#b3aa8c';c.lineWidth=1;c.strokeRect(86,24,56,40);
 // the same yellow sticky note, on the side customers actually see (big and bold so it reads at distance)
 c.save();c.translate(40,8);c.rotate(-.04);c.fillStyle='rgba(0,0,0,.28)';c.fillRect(2,3,84,52);c.fillStyle='#ffe45c';c.fillRect(0,0,84,52);c.fillStyle='#f3d03e';c.fillRect(0,0,84,6);c.fillStyle='#fff7';c.fillRect(0,6,84,1);
 c.fillStyle='#1d1d4a';c.textAlign='center';c.textBaseline='middle';c.font='900 14.5px "Arial Black",Impact,sans-serif';c.fillText('SETTINGS',42,31,76);c.restore();
 c.fillStyle='#b0a789';c.fillRect(0,h-22,w,22);c.fillStyle='#1b1b1b';c.fillRect(14,h-17,16,11);c.fillStyle='#555';for(let i=0;i<5;i++)c.fillRect(38+i*9,h-16,6,6);c.fillStyle='#222';c.fillRect(100,h-16,40,9);c.fillStyle='#d9c24a';c.beginPath();c.arc(150,h-11,2,0,7);c.fill();
 noise(c,w,h,160,.12)
});
const termSide=texture(64,96,(c,w,h)=>{c.fillStyle='#d6cfb2';c.fillRect(0,0,w,h);c.fillStyle='#b9b093';c.fillRect(0,0,w,8);for(let y=14;y<h-6;y+=4){c.fillStyle='#00000026';c.fillRect(8,y,w-16,1)}noise(c,w,h,120,.12)});

// Original-style white MP3 player in a dock by the tills (controls the shop music / Spotify).
const ipodBox=[21.86,3.51,21.98,3.58];
const ipodFront=texture(96,160,(c,w,h)=>{
 c.fillStyle='#d9dadd';c.fillRect(0,0,w,h);const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#ffffff80');g.addColorStop(.5,'#ffffff00');g.addColorStop(1,'#00000030');c.fillStyle=g;c.fillRect(0,0,w,h);
 c.fillStyle='#8d9aa3';c.fillRect(10,10,w-20,52);c.fillStyle='#b9d3c9';c.fillRect(13,13,w-26,46);c.fillStyle='#223';c.font='700 9px sans-serif';c.textAlign='center';c.fillText('Now Playing',w/2,26);c.fillText('♪ Xtra-Vision FM',w/2,42);c.fillRect(18,50,w-36,3);c.fillStyle='#4a8';c.fillRect(18,50,(w-36)*.4,3);
 c.fillStyle='#f4f4f6';c.beginPath();c.arc(w/2,112,31,0,7);c.fill();c.strokeStyle='#b4b6ba';c.lineWidth=1.5;c.stroke();
 c.fillStyle='#d7d8dc';c.beginPath();c.arc(w/2,112,11,0,7);c.fill();c.stroke();
 c.fillStyle='#777';c.font='700 8px sans-serif';c.fillText('MENU',w/2,90);c.fillStyle='#777';for(const [tx,d] of [[w/2-26,0],[w/2-18,0],[w/2+18,1],[w/2+26,1]]){c.beginPath();if(d){c.moveTo(tx-4,110);c.lineTo(tx+3,115);c.lineTo(tx-4,120)}else{c.moveTo(tx+4,110);c.lineTo(tx-3,115);c.lineTo(tx+4,120)}c.fill()}
 c.beginPath();c.moveTo(w/2-9,135);c.lineTo(w/2-2,140);c.lineTo(w/2-9,145);c.fill();c.fillRect(w/2+3,135,2.5,10);c.fillRect(w/2+7,135,2.5,10);
 noise(c,w,h,120,.08)
});
/* its little screen is live: song title sliding by, bars and a moving progress line (repainted a few times a second, only when you are near) */
let ipodKey='';function ipodLive(title,on,t){if(Math.hypot(p.x-21.9,p.y-3.5)>4.5)return;const step=Math.floor(t*4),key=title+on+(on?step:0);if(key===ipodKey)return;ipodKey=key;
 const c=ipodFront.getContext('2d');c.save();c.beginPath();c.rect(13,13,70,46);c.clip();c.fillStyle='#b9d3c9';c.fillRect(13,13,70,46);c.fillStyle='#223';c.textAlign='left';c.font='700 11px sans-serif';const tw=c.measureText(title).width,x=tw>64?16-((step*5)%(tw+24)):48-tw/2;c.fillText(title,x,27);if(tw>64)c.fillText(title,x+tw+24,27);
 for(let i=0;i<9;i++){const h=on?3+Math.abs(Math.sin(step*1.7+i*2.1))*13:2;c.fillRect(20+i*6.4,48-h,4,h)}c.fillStyle='#7d978c';c.fillRect(18,52,60,3);c.fillStyle='#1d62b8';c.fillRect(18,52,60*((t/40)%1),3);c.restore();ipodFront._mip=null;invalidate()}
const ipodSide=texture(48,96,(c,w,h)=>{c.fillStyle='#c9cacd';c.fillRect(0,0,w,h);noise(c,w,h,80,.1)});
const ipodDock=[21.83,3.49,22.01,3.60];
// little round Spotify-green sticker card propped in front of the iPod (own artwork: plain wordmark + note, no logo)
const spotBox=[21.83,3.285,22.01,3.425];
// flat Spotify logo decal lying on the counter in front of the iPod: logo only, no card, no height
const spotTex=texture(180,140,(c,w,h)=>{c.translate(w,h);c.rotate(Math.PI);
 brandUsed=true;const im=brandImgs.S;if(im&&im._ok){const a=(im.naturalWidth||1)/(im.naturalHeight||1),s=Math.min(w,h)*.92,dw=a>=1?s:s*a,dh=a>=1?s/a:s;c.drawImage(im,(w-dw)/2,(h-dh)/2,dw,dh)}});
const counterBox=[20,3.02,23,3.98];
function counterTopFill(x,yfar,ynear,tn,tf,bx){
 const mid=(tn+tf)/2,wx=p.x+mid*_rx;
 strip(counterTop,(wx*1.3)%1<0?0:(wx*1.3)%1,x,yfar,ynear-yfar);
 ctx.fillStyle='rgba(255,226,170,.10)';ctx.fillRect(x,yfar,1,ynear-yfar)
}
counterTopFill.t3=counterTop;counterTopFill.s3=1.3;
const topFill=(a,b)=>function(x,yfar,ynear){const g=ctx.createLinearGradient(0,yfar,0,ynear);g.addColorStop(0,a);g.addColorStop(1,b);ctx.fillStyle=g;ctx.fillRect(x,yfar,1,ynear-yfar)};
const tvTop=topFill('#8d9196','#b9bcc1'),pcTop=topFill('#b3aa8d','#d6ccae');
/* A CRT is not a cube: slim bezel at the front, then a tube that steps in toward the back.
   Returns pieces as [box, texture-picker, h0, h1, tag] (screen faces -y, rear faces +y). */
function crtPieces(x0,x1,y0,d,hBase,hTop,front,back,side,tag,stand=true,topFn=null){
 const wd=x1-x0,seg=[[0,.26,0,0,0],[.26,.54,.06,.03,.02],[.54,.80,.15,.07,.05],[.80,1,.24,.12,.08]],out=[];
 seg.forEach(([a,b,inset,drop,lift],i)=>{
  const bx=[x0+wd*inset,y0+d*a,x1-wd*inset,y0+d*b],last=i===seg.length-1;
  out.push([bx,(sd,r)=>sd?(i===0&&r>0?front:last&&r<0?back:side):side,hBase+(stand?.07:0)+lift,hTop-drop,tag,topFn])
 });
 if(stand){out.push([[x0+wd*.14,y0+d*.10,x1-wd*.14,y0+d*.88],(sd,r)=>side,hBase,hBase+.03,tag,topFn]);out.push([[x0+wd*.30,y0+d*.22,x1-wd*.30,y0+d*.78],(sd,r)=>side,hBase+.03,hBase+.07,tag,topFn])}
 return out
}
const machineBoxes=[20,21].map(c=>[c+.33,3.33,c+.67,3.67]), tillBox=[22.28,3.30,22.74,3.70];
const ctvLow=texture(256,256,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#c9ccd0');g.addColorStop(.5,'#b4b8bd');g.addColorStop(1,'#95999f');c.fillStyle=g;c.fillRect(0,0,w,h);
 c.fillStyle='#ffffff40';c.fillRect(0,0,w,6);
 for(let x=14;x<w-14;x+=4){c.fillStyle='#00000030';c.fillRect(x,30,2,h-60)}
 c.fillStyle='#00000030';c.fillRect(0,h-22,w,22);noise(c,w,h,400,.08)
});
const ctvLowBack=texture(256,256,(c,w,h)=>{c.fillStyle='#8f9399';c.fillRect(0,0,w,h);for(let y=20;y<h-20;y+=6){c.fillStyle='#00000030';c.fillRect(24,y,w-48,2)}c.fillStyle='#00000035';c.fillRect(0,h-20,w,20);noise(c,w,h,300,.08)});
const ctvPlinth=texture(64,32,(c,w,h)=>{c.fillStyle='#55585d';c.fillRect(0,0,w,h);c.fillStyle='#ffffff22';c.fillRect(0,0,w,3)});

/* ---- PS2 on the centre TV: boot towers, Browser / System Configuration menu, disc screen, looping idle ---- */
const ps2Scr=document.createElement('canvas');ps2Scr.width=208;ps2Scr.height=126;let ps2T=0;
function ps2Draw(){
 const c=ps2Scr.getContext('2d'),W2=208,H2=126,T=ps2T%42;
 if(T>=34){ // end of the cycle: the Stremio logo fades in and out on black
  c.fillStyle='#0c0c0c';c.fillRect(0,0,W2,H2);
  if(stremioReady){const a=Math.max(0,Math.min(1,Math.min(T-34,42-T)/1.2));c.globalAlpha=a;const lw=W2*.82,lh=lw*(180/600);c.drawImage(stremioLogo,(W2-lw)/2,(H2-lh)/2,lw,lh);c.globalAlpha=1}
  return}
 const g=c.createLinearGradient(0,0,0,H2);g.addColorStop(0,'#01030a');g.addColorStop(1,'#0a1638');c.fillStyle=g;c.fillRect(0,0,W2,H2);
 const boot=T<5,disc=T>=24,grow=boot?Math.min(1,T/3.6):1;
 // drifting translucent towers with bright caps
 for(let i=0;i<15;i++){const bx=(i*14.7+8)%W2,ph=i*1.7,hh=(12+30*Math.abs(Math.sin(ps2T*.35+ph)))*grow+(i%4)*7*grow,wd=6+(i%3)*3;
  const tg=c.createLinearGradient(0,H2-hh,0,H2);tg.addColorStop(0,'rgba(90,130,255,.55)');tg.addColorStop(1,'rgba(20,40,120,.05)');c.fillStyle=tg;c.fillRect(bx-wd/2,H2-hh-20,wd,hh+20);
  c.fillStyle='rgba(220,235,255,.85)';c.fillRect(bx-1,H2-hh-21-Math.sin(ps2T+ph)*2,2,2)}
 for(let i=0;i<26;i++){const px=(i*37+ps2T*6*(1+i%3*.3))%W2,py=H2*.9-((i*29+ps2T*9)%(H2*.8));c.fillStyle=`rgba(255,255,255,${.25+(i%4)*.12})`;c.fillRect(px,py,1,1)}
 c.textAlign='center';
 if(boot){
  const a=Math.max(0,Math.min(1,(T-1.6)/1.6));c.fillStyle=`rgba(235,240,255,${a})`;c.font='800 20px "Barlow Condensed",sans-serif';c.fillText('PlayStation',W2/2-6,62);c.font='800 30px "Barlow Condensed",sans-serif';c.fillText('2',W2/2+55,66);
  c.fillStyle=`rgba(160,175,215,${a*.8})`;c.font='700 8px "Barlow Condensed",sans-serif';c.fillText('SONY COMPUTER ENTERTAINMENT',W2/2,84)
 }else if(!disc){
  // ring of dots circling the highlighted entry
  const sel=T<14.5?0:1,cx=34,cy=64;
  for(let i=0;i<9;i++){const a=ps2T*.9+i*.55,rx=Math.cos(a)*24,ry=Math.sin(a)*24;c.fillStyle=`rgba(210,225,255,${.35+.65*(i/8)})`;c.beginPath();c.arc(cx+rx,cy+ry,1.2+i*.12,0,7);c.fill()}
  c.fillStyle='rgba(40,70,170,.35)';c.beginPath();c.ellipse(cx,cy,17,17,0,0,7);c.fill();
  c.textAlign='left';c.font='800 12px "Barlow",sans-serif';
  c.fillStyle=sel===0?'#7fb4ff':'#b9c4e6';c.fillText('Browser',cx+32,60);
  c.fillStyle=sel===1?'#7fb4ff':'#b9c4e6';c.fillText('System Configuration',cx+32,78);
  c.textAlign='center';c.font='700 9px "Barlow",sans-serif';c.fillStyle='#c9d4f2';c.fillText('✕ Enter',50,H2-10);c.fillText('△ Version',W2-46,H2-10)
 }else{
  c.fillStyle='rgba(175,185,225,.9)';c.fillRect(8,6,W2-16,H2-26);c.fillStyle='rgba(60,70,130,.35)';c.fillRect(8,6,W2-16,H2-26);
  c.textAlign='left';c.fillStyle='#f4e36b';c.font='800 11px "Barlow Condensed",sans-serif';c.fillText('PS2',12,19);c.textAlign='right';c.fillText('PlayStation®2 DISC',W2-12,19);
  c.fillStyle='#14161c';c.fillRect(60,48,22,28);c.fillStyle='#2a2d36';c.fillRect(63,66,16,7);
  const gl=.7+.3*Math.sin(ps2T*3);c.fillStyle=`rgba(255,235,150,${gl})`;c.beginPath();c.ellipse(130,62,19,13,0,0,7);c.fill();c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.ellipse(127,59,9,6,0,0,7);c.fill();
  c.textAlign='center';c.font='700 9px "Barlow",sans-serif';c.fillStyle='#e8ecff';c.fillText('✕ Enter',70,H2-10);c.fillText('○ Back',W2/2+30,H2-10)
 }
}
function ps2Compose(){
 ps2Draw();const c=ctvTex.getContext('2d');c.drawImage(ctvBase,0,0);c.save();c.beginPath();c.rect(24,20,208,126);c.clip();
 c.drawImage(ps2Scr,24,20,208,126);c.fillStyle='#dae8ef0e';for(let y=21;y<146;y+=3)c.fillRect(24,y,208,1);
 const g=c.createLinearGradient(24,20,232,146);g.addColorStop(0,'#ffffff30');g.addColorStop(.4,'#ffffff00');c.fillStyle=g;c.fillRect(24,20,208,126);c.restore();invalidate()
}
const ps2Seen=()=>{const dx=11.5-p.x,dy=12.2-p.y,d=Math.hypot(dx,dy);if(d>16)return false;if(d<2.5)return true;let da=Math.atan2(dy,dx)-p.a;da=Math.atan2(Math.sin(da),Math.cos(da));return Math.abs(da)<1.05};
// the TV screen is only repainted (and the world only re-rendered for it) while it can actually be seen
const ps2Ms=isTV?260:160;setInterval(()=>{if(document.hidden)return;ps2T+=ps2Ms/1000;if(ps2Seen())ps2Compose()},ps2Ms);ps2Compose();
const ps2Front=texture(384,64,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#3a3e47');g.addColorStop(.16,'#22252c');g.addColorStop(1,'#0e0f13');c.fillStyle=g;c.fillRect(0,0,w,h);
 // stacked ribs down the front, like the real console's layered edge
 for(let y=9;y<h-3;y+=10){c.fillStyle='#050608';c.fillRect(0,y,w,2);c.fillStyle='#343841';c.fillRect(0,y+2,w,1)}
 c.fillStyle='#4a4f59';c.fillRect(0,0,w,1);
 // memory card slots
 c.fillStyle='#030304';c.fillRect(26,12,74,5);c.fillRect(108,12,74,5);c.fillStyle='#5a606b';c.fillRect(26,11,74,1);c.fillRect(108,11,74,1);
 c.fillStyle='#8d939e';c.font='700 4px sans-serif';c.fillText('MEMORY CARD 1',32,10);c.fillText('MEMORY CARD 2',114,10);
 // controller ports
 c.fillStyle='#030304';c.fillRect(26,23,70,6);c.fillRect(108,23,70,6);c.fillStyle='#14161b';for(let i=0;i<7;i++){c.fillRect(30+i*9,25,6,2);c.fillRect(112+i*9,25,6,2)}
 c.fillStyle='#8d939e';c.fillText('1',22,29);c.fillText('2',102,29);
 // blue-lit USB / i.Link block at the left end
 // disc tray door (closed) with the coloured logo
 c.fillStyle='#050608';c.fillRect(196,32,150,3);c.fillStyle='#4c515b';c.fillRect(196,35,150,1);c.fillStyle='#16181d';c.fillRect(196,36,150,12);
 for(const [i,col] of [[0,'#e0392e'],[1,'#f2c230'],[2,'#2f9a4f'],[3,'#2f66ff']])c.fillStyle=col,c.fillRect(260+(i%2)*4,41+((i/2)|0)*4,3,3);
 c.fillStyle='#9ca2ad';c.font='700 4px sans-serif';c.fillText('DVD',300,45);
 // power / reset
 c.fillStyle='#050608';c.fillRect(352,12,18,6);c.fillRect(352,22,18,6);c.fillStyle='#3a3e47';c.fillRect(353,13,16,4);c.fillRect(353,23,16,4);
 c.fillStyle='#3cdc6a';c.fillRect(358,31,5,2);c.fillStyle='#2f66ff';c.fillRect(366,31,4,2);
 // SONY running down the right end
 c.save();c.translate(379,8);c.rotate(Math.PI/2);c.fillStyle='#c8ccd4';c.font='800 9px serif';c.fillText('SONY',0,0);c.restore();
 noise(c,w,h,500,.12)});
const ps2Base=texture(384,36,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#101216');g.addColorStop(1,'#1b1e24');c.fillStyle=g;c.fillRect(0,0,w,h);
 // blue USB / i.Link block at the left end of the lower section
 c.fillStyle='#0a1a52';c.fillRect(4,5,52,26);c.fillStyle='#2f66ff';c.fillRect(8,9,18,8);c.fillRect(8,20,18,7);c.fillRect(32,12,9,13);c.fillStyle='#9fc0ff';c.fillRect(8,9,18,1);c.fillStyle='#050608';c.fillRect(11,12,12,3);c.fillRect(11,22,12,3);
 // grille of vent slots
 for(let y=6;y<h-4;y+=3){c.fillStyle='#030304';c.fillRect(100,y,250,1.6);c.fillStyle='#2b2f37';c.fillRect(100,y+1.6,250,.8)}
 c.fillStyle='#050608';c.fillRect(0,0,w,1);noise(c,w,h,260,.1)});
const ps2Lid=texture(384,18,(c,w,h)=>{let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#4b505b');g.addColorStop(.12,'#2a2d35');g.addColorStop(1,'#16181d');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#ffffff38';c.fillRect(0,0,w,1);c.fillStyle='#8f96a3';c.font='700 5px sans-serif';c.fillText('DVD  VIDEO   CD   DVD',200,12);noise(c,w,h,160,.1)});
const ps2Side=texture(64,64,(c,w,h)=>{c.fillStyle='#17191f';c.fillRect(0,0,w,h);for(let y=9;y<h-3;y+=10){c.fillStyle='#050608';c.fillRect(0,y,w,2);c.fillStyle='#2f333b';c.fillRect(0,y+2,w,1)}c.fillStyle='#3d414a';c.fillRect(0,0,w,1);noise(c,w,h,200,.1)});
// matte, speckled top with the rotated blue-teal logo; drawn flipped because the first row of the map is the front edge
const ps2TopTex=texture(128,96,(c,w0,h0)=>{
 const w=256,h=192;c.translate(0,h0);c.scale(.5,-.5);
 let g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#323843');g.addColorStop(.55,'#272b34');g.addColorStop(1,'#1b1e25');c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let i=0;i<2600;i++){c.fillStyle=Math.random()<.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.18)';c.fillRect(Math.random()*w|0,Math.random()*h|0,1,1)}
 c.save();c.translate(158,96);c.rotate(Math.PI/2);c.textAlign='center';c.textBaseline='middle';
 const lg=c.createLinearGradient(-60,0,60,0);lg.addColorStop(0,'#3c5cff');lg.addColorStop(.5,'#5aa0ff');lg.addColorStop(1,'#6fe4e0');
 c.strokeStyle=lg;c.lineWidth=6;c.font='800 74px "Barlow Condensed",Impact,sans-serif';c.strokeText('PS2',0,0);c.restore();
 c.save();c.translate(104,98);c.rotate(Math.PI/2);c.textAlign='center';c.fillStyle='#78809a';c.font='italic 700 15px serif';c.fillText('PlayStation 2',0,0);c.restore();
 c.save();c.translate(208,160);c.fillStyle='#6a7184';c.font='700 6px sans-serif';c.fillText('DVD  CD',0,0);c.restore()});
const texTop=(tex,hh)=>function(x,yfar,ynear,tn,tf,bx){
 const y0=Math.max(0,Math.floor(yfar)),y1=Math.min(H-1,Math.ceil(ynear)),TW=tex.width,TH=tex.height;
 for(let y=y0;y<=y1;y++){
  const dy=y+.5-H/2;if(dy<.5)continue;
  const t=H*(.5-hh)/dy;if(t<tn-.03||t>tf+.03)continue;
  let u=(p.x+t*_rx-bx[0])/(bx[2]-bx[0]),v=(p.y+t*_ry-bx[1])/(bx[3]-bx[1]);u=u<0?0:u>.999?.999:u;v=v<0?0:v>.999?.999:v;
  ctx.drawImage(tex,(u*TW)|0,(v*TH)|0,1,1,x,y,1,1)}};
const ps2Top=function(x,yfar,ynear,tn,tf,bx){const g=ctx.createLinearGradient(0,yfar,0,ynear);g.addColorStop(0,'#242831');g.addColorStop(1,'#15171d');ctx.fillStyle=g;ctx.fillRect(x,yfar,1,ynear-yfar)};
const ps2LidTop=texTop(ps2TopTex,.088);
const spotTop=texTop(spotTex,.3402);
const solid=col=>texture(8,8,c=>{c.fillStyle=col;c.fillRect(0,0,8,8)});
const cabY=solid('#ffd61e'),cabW=solid('#ececec'),cabR=solid('#e02a22'),plug=solid('#222');
// --- AV leads and DualShock 2 are painted as real silhouettes (alpha artwork on the floor / TV front), not boxes ---
const padSide=solid('#15171c'),plugGrey=solid('#2f333a'),padPlug=solid('#101114');
const avPanel=texture(96,24,(c,w,h)=>{c.fillStyle='#14171b';c.fillRect(0,0,w,h);c.fillStyle='#2a2e35';c.fillRect(1,1,w-2,2);
 for(const [i,col] of [[0,'#ffd61e'],[1,'#ececec'],[2,'#e02a22']]){const x=w*(.25+i*.25);c.fillStyle='#050607';c.beginPath();c.arc(x,13,6.5,0,7);c.fill();c.strokeStyle=col;c.lineWidth=1.6;c.beginPath();c.arc(x,13,6,0,7);c.stroke();c.fillStyle='#8f959d';c.beginPath();c.arc(x,13,2.2,0,7);c.fill()}
 c.fillStyle='#8f959d';c.font='700 5px sans-serif';c.textAlign='center';c.fillText('AV IN',w/2,22)});
const cable=(c,pts,w,col='#16171b')=>{c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++){const q=pts[i];q.length===4?c.quadraticCurveTo(q[0],q[1],q[2],q[3]):c.lineTo(q[0],q[1])}c.translate(w*.35,w*.55);c.strokeStyle='rgba(0,0,0,.28)';c.lineWidth=w+4;c.stroke();c.translate(-w*.35,-w*.55);c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=w+2;c.stroke();c.strokeStyle=col;c.lineWidth=w;c.stroke();c.strokeStyle='rgba(0,0,0,.28)';c.lineWidth=Math.max(1,w*.3);c.translate(w*.22,w*.22);c.stroke();c.translate(-w*.22,-w*.22);c.strokeStyle='rgba(150,158,172,.32)';c.lineWidth=Math.max(1,w*.28);c.translate(-w*.2,-w*.2);c.stroke();c.translate(w*.2,w*.2)};
// floor sheet: the three leads from the console's AV plug to the TV (x 11.34..11.70, y 12.27..12.47)
const AVBOX=[11.34,12.27,11.86,12.47];
const avFloor=texture(416,160,(c0,w,h)=>{c0.translate(w,h);c0.rotate(Math.PI);const c=c0;
 const fx=wx=>(11.86-wx)/.52*w,fy=wy=>(12.47-wy)/.20*h;
 for(const [xp,xj,col] of [[11.385,11.67,'#ffd61e'],[11.405,11.72,'#ececec'],[11.425,11.77,'#e02a22']]){
  cable(c,[[fx(xp),fy(12.322)],[fx(xp),fy(12.40),fx((xp+xj)/2),fy(12.40)],[fx(xj),fy(12.40),fx(xj),fy(12.47)]],6)}
 c.fillStyle='#2f333a';c.beginPath();c.roundRect(fx(11.45),fy(12.33),fx(11.34)-fx(11.45),fy(12.285)-fy(12.33),5);c.fill();c.fillStyle='#4a4f58';c.fillRect(fx(11.44),fy(12.327),fx(11.35)-fx(11.44),2)});
// vertical sheet on the TV front: cables rise to the three jacks and end in moulded RCA boots (seen from behind)
const AVV=[11.50,11.86,0,.13];
const avRise=texture(256,104,(c,w,h)=>{
 const fx=wx=>(11.86-wx)*711;
 for(const [xj,col,dark] of [[11.67,'#ffd61e','#a8890f'],[11.72,'#ececec','#a9adb3'],[11.77,'#e02a22','#8d1a14']]){
  const x=fx(xj),y=34;cable(c,[[x,h],[x,y+12]],7);
  c.save();c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=6;c.fillStyle=dark;c.beginPath();c.arc(x,y,14,0,7);c.fill();c.restore();
  c.fillStyle=col;c.beginPath();c.arc(x,y,12.5,0,7);c.fill();
  c.strokeStyle=dark;c.lineWidth=1.3;for(const r of [10,7.5,5.4]){c.beginPath();c.arc(x,y,r,0,7);c.stroke()}
  c.fillStyle='#16171b';c.beginPath();c.arc(x,y,3.3,0,7);c.fill();c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.arc(x-4.4,y-5,3,0,7);c.fill()}});
// DualShock 2: a true 3D heightfield model (150 x 105 mm, ~35 mm body, domed sticks, raised d-pad and buttons, moulded grips, lead to the console),
// ray-marched column by column so every curve, wall and highlight is real geometry, not a sticker.
const PGR={W:225,Hh:175,mm:.00126,vz:.00113,x0:11.855,y0:12.0};
const PADB=[PGR.x0-PGR.W*PGR.mm,PGR.y0,PGR.x0,PGR.y0+PGR.Hh*PGR.mm];
let PAD=null;
function buildPad(){
 const {W,Hh}=PGR,hf=new Float32Array(W*Hh),base=new Uint8Array(W*Hh*3);
 const rrS=(px,py,x0,y0,x1,y1,r)=>{const qx=Math.abs(px-(x0+x1)/2)-((x1-x0)/2-r),qy=Math.abs(py-(y0+y1)/2)-((y1-y0)/2-r);return -(Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-r)};
 const seg=(px,py,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(px-ax-t*dx,py-ay-t*dy)};
 const ph=(s,hc)=>s<=0?0:hc*Math.sqrt(Math.min(1,s/11));
 const cab=[[75,149],[75,160],[100,168],[150,168],[188,160],[190,100],[190,42]];
 for(let ly=0;ly<Hh;ly++)for(let lx=0;lx<W;lx++){
  const px=lx,py=ly-44,i=ly*W+lx;let h=0,r=24,g=26,b=31;
  if(px<150&&py>-2&&py<110){
   h=Math.max(ph(rrS(px,py,22,20,128,92,18),31),ph(34-Math.hypot(px-34,py-66),31),ph(34-Math.hypot(px-116,py-66),31),
    ph(17-seg(px,py,30,48,17,8),30),ph(17-seg(px,py,120,48,133,8),30),ph(rrS(px,py,10,88,50,105,6),34),ph(rrS(px,py,100,88,140,105,6),34));
   if(h>0){
    const dd=Math.hypot(px-34,py-66);
    if((Math.abs(px-34)<=5.5&&Math.abs(py-66)<=18)||(Math.abs(py-66)<=5.5&&Math.abs(px-34)<=18)){h=Math.max(h,31)+3;r=g=b=44;
     if(Math.abs(px-34)<2&&Math.abs(py-66)<2){h-=1.2;r=g=b=30}}
    else if(dd<24&&dd>21){h-=1.3;r=10;g=11;b=13}
    for(const [bx,by,k,cr,cg,cb] of [[116,80,0,58,201,165],[130,66,1,224,88,75],[116,52,2,90,136,232],[102,66,3,224,138,192]]){
     const d=Math.hypot(px-bx,py-by);
     if(d<=8.6){h=31+3.8*Math.sqrt(Math.max(0,1-(d/8.6)**2));r=14;g=15;b=18;const x=px-bx,y=py-by;let on=false;
      if(k===0)on=Math.abs(Math.abs(x)*1.7-(3.5-y))<1.1&&y>-3.5&&y<3.5||(Math.abs(y-3.5)<1&&Math.abs(x)<3.8);
      else if(k===1)on=Math.abs(d-3.6)<1.05;
      else if(k===2)on=Math.abs(Math.abs(x)-Math.abs(y))<1.1&&d<5;
      else on=Math.max(Math.abs(x),Math.abs(y))<4&&Math.max(Math.abs(x),Math.abs(y))>2.7;
      if(on){r=cr;g=cg;b=cb}}
    }
    for(const sx of [50,100]){const d=Math.hypot(px-sx,py-38);
     if(d<=14){const c=Math.min(1,d/12);h=Math.max(h,31+(d<=12?9*Math.sqrt(1-c*c):0));r=d>12?10:d>9?20:34;g=d>12?11:d>9?21:35;b=d>12?13:d>9?24:40;if(d<12&&d>9&&Math.abs((Math.atan2(py-38,px-sx)*8)%3.14)<.5){r=g=b=14}}}
    if(rrS(px,py,60,60,69,64,1.2)>0||rrS(px,py,81,60,90,64,1.2)>0){h=Math.max(h,31)+1.6;r=g=b=40}
    if(rrS(px,py,70,47,80,51,1.2)>0){h=Math.max(h,31)+1.4;r=g=b=38}
    if(Math.hypot(px-75,py-58)<2.2){h=Math.max(h,31)+1;r=200;g=34;b=28}
   }
  }
  let ch=0;for(let k=1;k<cab.length;k++){const d=seg(lx,ly,cab[k-1][0],cab[k-1][1],cab[k][0],cab[k][1]);if(d<2.5){ch=Math.max(ch,2.3*Math.sqrt(1-(d/2.5)**2)+.4)}}
  if(ch>h){h=ch;r=g=b=20}
  hf[i]=h;base[i*3]=r;base[i*3+1]=g;base[i*3+2]=b}
 // light from upper-left, near the viewer: soft diffuse + a tight specular so the moulded plastic catches a sheen
 const top=new Uint8Array(W*Hh*3),wall=new Uint8Array(W*Hh*3),Lx=-.38,Ly=-.34,Lz=.86,Hx=Lx*.5,Hy=Ly*.5-.0,Hz=(Lz+1)*.5,hl=Math.hypot(Hx,Hy,Hz);
 for(let ly=1;ly<Hh-1;ly++)for(let lx=1;lx<W-1;lx++){const i=ly*W+lx;if(hf[i]<=0)continue;
  const hx=(hf[i+1]-hf[i-1])/2,hy=(hf[i+W]-hf[i-W])/2,nl=Math.hypot(hx,hy,1),nx=-hx/nl,ny=-hy/nl,nz=1/nl;
  const dif=Math.max(0,nx*Lx+ny*Ly+nz*Lz),sp=Math.pow(Math.max(0,(nx*Hx+ny*Hy+nz*Hz)/hl),26)*.85,k=.55+.9*dif;
  for(let c=0;c<3;c++){const v=base[i*3+c];top[i*3+c]=Math.min(255,v*k+sp*150);wall[i*3+c]=v*.45}}
 PAD={hf,top,wall}
}
const PC={r:0,g:0,b:0,a:1,__c:1},PC2={r:0,g:0,b:0,a:1,__c:1};   /* reused colours for the GPU path */
const padDec=function(x,rx,ry){
 const rd=rayBox(rx,ry,PADB[0],PADB[1],PADB[2],PADB[3]);if(!rd)return;if(!PAD)buildPad();
 const {W,Hh,mm,vz,x0,y0}=PGR,{hf,top,wall}=PAD,sp=Math.hypot(rx,ry),dt=.0012/sp,tn=Math.max(.06,rd[0]);
 for(let t=rd[1],st=dt;t>=tn;t-=st){
  st=Math.max(dt,t*t*1.4/H);   /* about one screen row per step: finer steps only redrew the same pixels (hundreds of fills per column) */
  const lx=((x0-(p.x+t*rx))/mm)|0,ly=((p.y+t*ry-y0)/mm)|0;if(lx<0||ly<0||lx>=W||ly>=Hh)continue;
  const i=ly*W+lx,h=hf[i];if(h<=.05)continue;
  const z=h*vz,yt=H/2+H*(.5-z)/t,yg=H/2+H*.5/t,yf=H/2+H*(.5-z)/(t+st*1.2),f=clamp(t*.05+.1,.1,.62),k=1-f;
  const m=(a,j)=>(a[i*3+j]*k+(j<2?13:19)*f)|0;
  if(ctx.numColor){PC.r=m(wall,0);PC.g=m(wall,1);PC.b=m(wall,2);ctx.fillStyle=PC;ctx.fillRect(x,yt,1,Math.max(1,yg-yt));PC2.r=m(top,0);PC2.g=m(top,1);PC2.b=m(top,2);ctx.fillStyle=PC2;ctx.fillRect(x,yf,1,Math.max(1,yt-yf+1));continue}
  ctx.fillStyle=`rgb(${m(wall,0)},${m(wall,1)},${m(wall,2)})`;ctx.fillRect(x,yt,1,Math.max(1,yg-yt));
  ctx.fillStyle=`rgb(${m(top,0)},${m(top,1)},${m(top,2)})`;ctx.fillRect(x,yf,1,Math.max(1,yt-yf+1))}
};
padDec.dec=true;padDec.box=PADB;
const PX=-.11,PY=-.06,sh=(b)=>[b[0]+PX,b[1]+PY,b[2]+PX,b[3]+PY];
const ps2Parts=[ // [box,tex,h0,h1,top]
 [sh([11.285,12.145,11.665,12.33]),(s,r)=>s?(r>0?ps2Base:ps2Side):ps2Side,0,.03,ps2Top],
 [sh([11.26,12.10,11.74,12.36]),(s,r)=>s?(r>0?ps2Front:ps2Side):ps2Side,.03,.078,ps2Top],
 [sh([11.268,12.099,11.732,12.352]),(s,r)=>s?(r>0?ps2Lid:ps2Side):ps2Side,.078,.088,ps2LidTop],
 [[11.575,12.012,11.66,12.052],padPlug,.004,.04,null],                       // controller plug seated in the console front port
 [[11.62,12.47,11.82,12.50],(s,r)=>s?(r>0?avPanel:plugGrey):plugGrey,.06,.115,null]   // AV IN panel on the TV
];
// alpha-artwork sheets (floor decals and the vertical lead sheet) are drawn in depth order with the boxes
const CONSOLE_FOOT=[11.15,12.04,11.63,12.30];
const floorSheet=(tex,bx,hh,skipFoot)=>{const dec=function(x,rx,ry){
  const r=rayBox(rx,ry,bx[0],bx[1],bx[2],bx[3]);if(!r)return;const [tn,tf]=r,TW=tex.width,TH=tex.height;
  const y0=Math.max(0,Math.floor(H/2+H*(.5-hh)/tf)),y1=Math.min(H-1,Math.ceil(H/2+H*(.5-hh)/tn));
  for(let y=y0;y<=y1;y++){const dy=y+.5-H/2;if(dy<.5)continue;const t=H*(.5-hh)/dy;if(t<tn||t>tf)continue;
   const wx=p.x+t*rx,wy=p.y+t*ry;if(skipFoot&&wx>CONSOLE_FOOT[0]&&wx<CONSOLE_FOOT[2]&&wy>CONSOLE_FOOT[1]&&wy<CONSOLE_FOOT[3])continue;
   let u=(wx-bx[0])/(bx[2]-bx[0]),v=(wy-bx[1])/(bx[3]-bx[1]);u=u<0?0:u>.999?.999:u;v=v<0?0:v>.999?.999:v;
   ctx.drawImage(tex,(u*TW)|0,(v*TH)|0,1,1,x,y,1,1)}};
 dec.dec=true;dec.box=bx;return dec};
const frontSheet=(tex,bx,Y0)=>{const dec=function(x,rx,ry){
  if(ry<=1e-6)return;const t=(Y0-p.y)/ry;if(t<.06)return;const wx=p.x+t*rx;if(wx<bx[0]||wx>bx[1])return;
  const u=(bx[1]-wx)/(bx[1]-bx[0]),top=H/2+H*(.5-bx[3])/t,bot=H/2+H*(.5-bx[2])/t;
  ctx.drawImage(tex,Math.min(tex.width-1,(u*tex.width)|0),0,1,tex.height,x,top,1,Math.max(1,bot-top))};
 dec.dec=true;dec.box=[bx[0],Y0-.002,bx[1],Y0+.002];return dec};
const ps2Tower=function(x,rx,ry){for(const e of ps2Parts.slice(0,3)){const g=boxFace(x,rx,ry,e[0],e[1],e[2],e[3],e[4]);if(g){ctx.fillStyle='#4a505a';ctx.fillRect(x,g.ytop,1,1)}}};   // console shell drawn bottom-to-top so the lid (and its logo) is never overpainted by the body below it
ps2Tower.dec=true;ps2Tower.box=[11.15,12.04,11.63,12.30];
const tvDecals=[padDec,ps2Tower,floorSheet(avFloor,AVBOX,.011,false),frontSheet(avRise,AVV,12.468)];
let tvParts=null;
function drawTv(x,rx,ry,center){
 _rx=rx;_ry=ry;
 tvParts??=[...crtPieces(11.02,11.98,12.50,.48,.02,.50,ctvTex,ctvBack,ctvSide,9,false,tvTop),...ps2Parts.slice(3).map(e=>[e[0],e[1],e[2],e[3],9,e[4]])];
 const items=[...tvParts.map(e=>[e,rayBox(rx,ry,e[0][0],e[0][1],e[0][2],e[0][3])]),...tvDecals.map(d=>[d,rayBox(rx,ry,d.box[0],d.box[1],d.box[2],d.box[3])])].filter(e=>e[1]).sort((a,b)=>b[1][0]-a[1][0]);
 for(const [e] of items){
  if(e.dec){e(x,rx,ry);continue}
  const [b,t,h0,h1,,tp]=e;
  const g=boxFace(x,rx,ry,b,t,h0,h1,tp||null);if(!g)continue;
  const isPanel=b[1]>12.465&&b[3]>12.49;ctx.fillStyle=isPanel?'#c9ccd0':'#4a505a';ctx.fillRect(x,g.ytop,1,isPanel?Math.max(1,g.ph*.012):1);
  if(center&&g.tn<3.4)p.hit={kind:'centreTV',aim:clamp((g.ytop+(g.ybot-g.ytop)*.4)/H,.30,.70)}
 }
 drawSign(x,rx,ry,'6',11,12)
}
let _term=false,selKey='',newKey='',_redo=false;
let _ctrList=null;const _ctrHits=[],_ctrSort=(a,b)=>b[1][0]-a[1][0];
let _ctrF=-1,_ctrX=-1;
function drawCounter(x,rx,ry,center){
 if(_ctrF===shellClock&&_ctrX===x)return;_ctrF=shellClock;_ctrX=x;   // once per column, however many counter tiles the ray crosses
 _rx=rx;_ry=ry;
 boxFace(x,rx,ry,[comboBox[0]+.025,comboBox[1]+.025,comboBox[2]-.025,comboBox[3]-.025],(side,r)=>side?(r<0?counterWide:counterWideBack):counterEnd,0,.31,null);
 const f=boxFace(x,rx,ry,[comboBox[0]-.03,comboBox[1]-.04,comboBox[2]+.03,comboBox[3]+.04],counterEnd,.31,.34,counterTopFill);
 if(f){ctx.fillStyle='rgba(255,226,170,.30)';ctx.fillRect(x,f.ytop,1,Math.max(1,f.ph*.012))}
 // the counter's props never change: build the list once, then each column only ray-tests it into a reused array
 // (it used to be rebuilt with fresh arrays and closures for every column, ~400 times a frame)
 const L=_ctrList||(_ctrList=[[machineBox,topping,.34,.76,1],[[21.28,3.30,21.70,3.70],(side,r)=>side&&r<0?tillDrawer:tillSide,.34,.375,0],[[21.46,3.50,21.54,3.57],()=>tillSteel,.375,.43,0],[[21.30,3.50,21.68,3.54],(side,r)=>side&&r>0?tillFront:tillSide,.42,.56,0],[[21.58,3.63,21.62,3.68],()=>tillSteel,.375,.43,0],[[21.50,3.64,21.68,3.67],(side,r)=>side&&r<0?tillCust:tillSide,.43,.53,0],[[21.31,3.33,21.41,3.43],(side,r)=>side&&r<0?tillScan:tillSide,.375,.43,0],[[21.31,3.58,21.43,3.69],(side,r)=>side&&r<0?tillPrint:tillSide,.375,.43,0],...crtPieces(22.14,22.82,3.24,.50,.34,.74,termFront,termBack,termSide,2,true,pcTop),[ipodDock,(side,r)=>termSide,.34,.355,0],[ipodBox,(side,r)=>side&&r>0?ipodFront:ipodSide,.355,.47,3]]);
 const items=_ctrHits;items.length=0;for(let i=0;i<L.length;i++){const e=L[i],b=e[0],r=rayBox(rx,ry,b[0],b[1],b[2],b[3]);if(r)items.push([e,r])}
 items.sort(_ctrSort);
  const sr0=rayBox(rx,ry,spotBox[0],spotBox[1],spotBox[2],spotBox[3]),sT=sr0?sr0[0]:1e9,nearer=[];
 const drawItem=([[b,t,h0,h1,mach,tp]])=>{
  const g=boxFace(x,rx,ry,b,t,h0,h1,tp||null);if(!g)return;
  if(mach!==3){ctx.fillStyle=mach===2?'#cfc5a6':mach?'#2a1612':'#555c68';ctx.fillRect(x,g.ytop,1,Math.max(1,g.ph*.014))}
  if(mach===2&&center&&g.tn<3.4){p.hit={kind:'terminal',aim:clamp((g.ytop+(g.ybot-g.ytop)*.4)/H,.30,.70)};_term=true}
  if(mach===3&&center&&g.tn<3.4){p.hit={kind:'ipod',aim:clamp((g.ytop+(g.ybot-g.ytop)*.4)/H,.30,.70)}}
  if(mach&&g.side===0){ctx.fillStyle='rgba(0,0,0,.20)';ctx.fillRect(x,g.ytop,1,g.ybot-g.ytop)}
 };
 if(BX3){_ctr3F=shellClock;for(const it of items)drawItem(it)}else{
 for(const it of items){if(it[1][0]<sT+.02)nearer.push(it);else drawItem(it)}
 {const r=rayBox(rx,ry,spotBox[0],spotBox[1],spotBox[2],spotBox[3]);if(r){const [tn,tf]=r,pf=H/Math.max(.08,tf),pn=H/Math.max(.08,tn),yfar=(H-pf)/2+pf*(1-.3402),ynear=(H-pn)/2+pn*(1-.3402);if(ynear>yfar)spotTop(x,yfar,ynear,tn,tf,spotBox)}}   // flat logo decal on the counter: top face only
 for(const it of nearer)drawItem(it)}
 if(center&&!p.hit){const r=rayBox(rx,ry,21.62,3.30,22.14,3.74);if(r&&r[0]<3.6)p.hit={kind:'ipod',aim:.5}}   // generous hit zone around the small iPod
}

/* ---- cardboard stand-ups of films from the Letterboxd likes list ----
   Each poster is die-cut automatically (diecut.js): the background is found and removed, the artwork is
   cut into a clean outline with a cardboard rim, and the stand-up is drawn with real transparency so
   the shelves show through the gaps. Slots fill with liked films that have a loadable poster. */
const cutBack=texture(160,260,(c,w,h)=>{c.fillStyle='#9b7444';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=5){c.fillStyle=y%10?'#00000014':'#ffffff0f';c.fillRect(0,y,w,2)}c.fillStyle='#6d4d29';c.font='800 15px "Barlow Condensed",sans-serif';c.textAlign='center';c.fillText('XTRA-VISION CUT-OUT',w/2,h*.45);c.fillText('DO NOT REMOVE',w/2,h*.45+20);noise(c,w,h,1200,.1)});
const cutProp=0.82;               // stand-up height in wall units
const cutSlots=Array(Object.keys(cutoutDefs).length).fill(null);
const cutGap=.16;                 // extra clearance between each stand-up (and its easel leg) and the shelf behind it
// boards are at most .68 wide so there is always clearance to the shelving either side; wide ones come out shorter
function cutDims(d){const w=Math.min(cutProp*d.aspect,.68);return {hw:w/2,h:w/d.aspect}}
function cutBoxes(def,gx,gy,d){
 const hw=cutDims(d).hw,cx=.5,g=cutGap;
 switch(def.face){
  case '+y':if(def.lean)return {panel:[gx+cx-hw,gy+.07,gx+cx+hw,gy+.11],back:null};return {panel:[gx+cx-hw,gy+.22+g,gx+cx+hw,gy+.27+g],back:[gx+cx-.10,gy+.04+g,gx+cx+.10,gy+.22+g]};
  case '-y':return {panel:[gx+cx-hw,gy+.73-g,gx+cx+hw,gy+.78-g],back:[gx+cx-.10,gy+.78-g,gx+cx+.10,gy+.96-g]};
  case '+x':return {panel:[gx+.22+g,gy+cx-hw,gx+.27+g,gy+cx+hw],back:[gx+.04+g,gy+cx-.10,gx+.22+g,gy+cx+.10]};
  default:  return {panel:[gx+.73-g,gy+cx-hw,gx+.78-g,gy+cx+hw],back:[gx+.78-g,gy+cx-.10,gx+.96-g,gy+cx+.10]};
 }
}
/* Distance haze is baked into a few pre-darkened copies of each board (made once, on first use), so a
   column is a single drawImage straight from the right copy. Walking up to a stand-up used to cost a
   scratch-canvas composite per column, which is what dropped the frame rate. */
const cutFogA=[.05,.17,.29,.41,.55,.70];
function cutLevel(d,which,fog){
 const i=Math.max(0,Math.min(cutFogA.length-1,Math.round((fog-.05)/.13))),key=which+i;
 d.fogged??=Object.create(null);
 if(!d.fogged[key]){
  const src=which==='f'?d.canvas:d.back,c=document.createElement('canvas');c.width=src.width;c.height=src.height;
  const g=c.getContext('2d');g.drawImage(src,0,0);g.globalCompositeOperation='source-atop';g.fillStyle=`rgba(13,13,19,${cutFogA[i]})`;g.fillRect(0,0,c.width,c.height);
  d.fogged[key]=c
 }
 return d.fogged[key]
}
function cutCol(tex,u,x,ytop,hgt){
 if(!(hgt>0))return;
 const y0=Math.max(0,ytop),y1=Math.min(H,ytop+hgt);if(y1<=y0)return;
 const sx=Math.min(tex.width-1,Math.max(0,u*tex.width|0)),sy=(y0-ytop)/hgt*tex.height,sh=Math.max(.01,(y1-y0)/hgt*tex.height);
 ctx.drawImage(tex,sx,sy,1,sh,x,y0,1,y1-y0)
}
function drawCutPanel(x,rx,ry,bx,def,d,r){
 const [tn,,side]=r,ph=H/Math.max(.08,tn),st=(H-ph)/2,ch=cutDims(d).h,ytop=st+ph*(1-ch),ybot=st+ph;
 const fog=clamp((tn*.058+(side?.02:.17))*.8,.05,.77);
 const alongY=def.face[1]==='y',large=side===(alongY?1:0);
 const hx=p.x+tn*rx,hy=p.y+tn*ry;
 if(large){
  let u=alongY?(hx-bx[0])/(bx[2]-bx[0]):(hy-bx[1])/(bx[3]-bx[1]);u=Math.min(.999,Math.max(0,u));
  if(side?ry>0:rx<0)u=1-u;
  const front=(def.face==='+y'&&ry<0)||(def.face==='-y'&&ry>0)||(def.face==='+x'&&rx<0)||(def.face==='-x'&&rx>0);
  cutCol(cutLevel(d,front?'f':'b',fog),u,x,ytop,ybot-ytop)
 }else{
  // the board's cut edge: only as tall as the artwork at that end of the stand-up
  const t=alongY?(hx-bx[0])/(bx[2]-bx[0]):(hy-bx[1])/(bx[3]-bx[1]),te=t<.5?0:1;
  const uf=(def.face==='+y'||def.face==='-x')?te:1-te,col=Math.min(d.width-3,Math.max(2,Math.round(uf*(d.width-1))));
  const a=d.top[col],b=d.bot[col];if(b<=a)return;
  const e0=st+ph*(1-ch*(1-a)),e1=st+ph*(1-ch*(1-b));
  ctx.fillStyle='#b99d6a';ctx.fillRect(x,e0,1,Math.max(1,e1-e0));
  ctx.fillStyle=`rgba(13,13,19,${fog})`;ctx.fillRect(x,e0,1,Math.max(1,e1-e0))
 }
}
function drawCutout(x,rx,ry,gx,gy){
 const def=cutoutDefs[gx+','+gy];if(!def)return;
 const d=cutSlots[def.i];if(!d)return;
 const b=cutBoxes(def,gx,gy,d);
 ctx.imageSmoothingEnabled=true;
 const parts=[['back',b.back],['panel',b.panel]].filter(e=>e[1]).map(e=>[e,rayBox(rx,ry,e[1][0],e[1][1],e[1][2],e[1][3])]).filter(e=>e[1]).sort((a,c)=>c[1][0]-a[1][0]);
 for(const [[kind,bx],r] of parts){
  if(kind==='back')boxFace(x,rx,ry,bx,cutBack,0,.52,null,1,.8);
  else drawCutPanel(x,rx,ry,bx,def,d,r)
 }
 ctx.imageSmoothingEnabled=false
}
/* Choosing and loading the films. app.js calls setCutouts() with the liked films; if it never does, the
   original eight favourites are used. Posters that cannot be read cross-origin are skipped (they would
   taint the canvas), and the next liked film takes the slot. */
const cutDefaults=[['tt0068646','The Godfather','1972'],['tt0081505','The Shining','1980'],['tt0083658','Blade Runner','1982'],['tt0078748','Alien','1979'],['tt0086250','Scarface','1983'],['tt0084787','The Thing','1982'],['tt0078788','Apocalypse Now','1979'],['tt0071562','The Godfather Part II','1974']].map(([id,title,year])=>({id,title,year,poster:'art/'+id+'.jpg'}));
let cutRun=0,cutSet=false;
function dailyShuffle(list){
 const a=list.slice(),d=new Date();let s=(d.getFullYear()*372+d.getMonth()*31+d.getDate())>>>0||1;
 const r=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
 for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function setCutouts(films){
 cutSet=true;const run=++cutRun,seen=new Set(),pool=[];
 for(const m of [...dailyShuffle((films||[]).filter(m=>m&&(m.poster||m.localPoster))),...cutDefaults]){
  const key=(m.id||m.title)+'|'+(m.year||'');if(seen.has(key))continue;seen.add(key);pool.push(m)
 }
 // local artwork is always readable, so try it first; remote posters follow if they allow CORS
 pool.sort((a,b)=>(/^art\//.test(b.poster||'')?1:0)-(/^art\//.test(a.poster||'')?1:0));
 const need=8;let filled=0,next=0,active=0;
 const nextSlot=()=>cutSlots.findIndex((v,i)=>i<8&&(!v||v.run!==run));
 const pump=()=>{
  while(run===cutRun&&active<4&&next<pool.length&&filled<need){
   const m=pool[next++];active++;
   const srcs=[...new Set([m.poster,m.localPoster].filter(s=>s&&(/^art\//.test(s)||/^https:/.test(s))))];
   const tryNext=()=>{
    if(run!==cutRun)return;
    const src=srcs.shift();if(!src){active--;pump();return}
    const im=new Image();im.crossOrigin='anonymous';
    im.onload=()=>{
     if(run!==cutRun)return;
     setTimeout(()=>{
      if(run!==cutRun)return;
      try{
       const slot=nextSlot();
       if(slot>=0&&im.naturalWidth>40&&window.xvDieCut){
        const d=window.xvDieCut.make(im,{width:window.FireTV?200:300,title:m.title});
        if(!d.tainted){d.run=run;d.title=m.title;cutSlots[slot]=d;filled++;invalidate()}else{tryNext();return}
       }
      }catch(e){console.warn('Cut-out failed for',m.title,e)}
      active--;pump()
     },0)
    };
    im.onerror=tryNext;
    im.src=src
   };
   tryNext()
  }
 };
 pump()
}
setTimeout(()=>{if(!cutSet)setCutouts([])},2500);
cutSlots[8]=null;
function makeMascot(){try{if(!window.xvDieCut)return setTimeout(makeMascot,400);const d=window.xvDieCut.make(mascotImage(),{width:300,title:'Popcorn',alpha:true});d.run=-1;d.title='Popcorn';cutSlots[8]=d;invalidate()}catch(e){console.warn('mascot',e)}}
makeMascot();if(document.fonts){document.fonts.ready.then(()=>setTimeout(makeMascot,50));addEventListener('xvfonts',()=>document.fonts.ready.then(()=>setTimeout(makeMascot,50)))}

const signW=[10.6,12.4];signA['6']=signB['6']=tvSignTex();signY['6']=12.5;
function drawSign(x,rx,ry,ch,gx,gy){
 if(ch==='6'){
  const yc=signY[ch],board=[signW[0],yc-.03,signW[1],yc+.03];
  for(const wx of [signW[0]+.12,signW[1]-.12])boxFace(x,rx,ry,[wx-.012,yc-.012,wx+.012,yc+.012],wireTex,.95,1,null,1,.4);
  boxFace(x,rx,ry,board,(side,r)=>side?(r>0?signB[ch]:signA[ch]):edgeTex,.86,.99,null,1,.45);return
 }
 const k=ch+gx,yc=gy+.5;if(!signA[k])return;
 const n=signA[k].length,BH=.1,BG=.01,TOP=.92,low=TOP-n*BH-(n-1)*BG;
 for(const wx of [gx+.14,gx+.86])boxFace(x,rx,ry,[wx-.012,yc-.012,wx+.012,yc+.012],wireTex,low,1,null,1,.4);
 for(let i=0;i<n;i++){const z1=TOP-i*(BH+BG);boxFace(x,rx,ry,[gx+.08,yc-.03,gx+.92,yc+.03],(side,r)=>side?(r>0?signB[k][i]:signA[k][i]):edgeTex,z1-BH,z1,null,1,.45)}
}

/* Wide flat screen on the back wall: browse Trakt / Letterboxd reviews and lists */
let browseNet='ok';
const browseTex=texture(1280,188,()=>{});
function paintBrowse(){
 const c=browseTex.getContext('2d'),w=1280,h=188,bad=browseNet==='off',shut=browseNet==='blocked';
 let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#14202c');g.addColorStop(1,'#080d14');c.fillStyle=g;c.fillRect(0,0,w,h);
 c.textAlign='left';c.fillStyle='#e9f1f7';c.font='800 62px "Barlow Condensed",Impact,sans-serif';c.fillText('REVIEWS & LISTS',44,92,450);
 c.fillStyle='#8ea4b5';c.font='600 26px sans-serif';c.fillText('Browse what people are saying',48,134,440);
 // Trakt + Letterboxd logos, no card backgrounds (the screen is stretched ~1.85x vertically, so logos are drawn pre-widened to look round)
 const tim=brandImgs.T,lim=brandImgs.L,ST=1.85;
 /* logo + name pairs laid out from their measured widths and centred between the title and the wifi mark (they used to touch) */
 {c.fillStyle='#fff';c.textAlign='left';const F='800 44px "Barlow Condensed",sans-serif';c.font=F;
  const tw=66*ST,lh=36,lw=lim&&lim._ok?lh*lim.width/lim.height*ST:0,g1=14,G2=48,t1=c.measureText('Trakt').width,t2=c.measureText('Letterboxd').width;
  const total=tw+g1+t1+G2+lw+(lw?g1:0)+t2,L0=520,R0=1150,sc=Math.min(1,(R0-L0)/total);let x=L0+((R0-L0)-total*sc)/2;
  c.save();c.translate(x,0);c.scale(sc,1);x=0;
  if(tim&&tim._ok)c.drawImage(tim,x,94-33,tw,66);x+=tw+g1;c.fillText('Trakt',x,110);x+=t1+G2;
  if(lw){c.drawImage(lim,x,94-lh/2,lw,lh);x+=lw+g1}c.fillText('Letterboxd',x,108);c.restore()}
 // wifi status
 const col=bad?'#ff6a5a':shut?'#f0c75c':'#69d489';
 c.textAlign='center';c.font='700 28px sans-serif';c.fillStyle=col;c.fillText(bad?'NO WI-FI':shut?'NOT LIVE HERE':'ONLINE',shut?1180:1204,150,170);
 c.strokeStyle=col;c.lineWidth=6;for(let i=1;i<=3;i++){c.beginPath();c.arc(1204,102,i*19,-2.35,-.8);c.stroke()}
 c.fillStyle=col;c.beginPath();c.arc(1204,102,5,0,7);c.fill();
 if(bad){c.strokeStyle=col;c.lineWidth=6;c.beginPath();c.moveTo(1166,52);c.lineTo(1242,116);c.stroke()}
 c.fillStyle='rgba(255,255,255,.04)';for(let y=0;y<h;y+=4)c.fillRect(0,y,w,1);
}
paintBrowse();window.__pb=paintBrowse;
const FOG1=[],FOG2=[];for(let i=0;i<=48;i++){FOG1.push('rgba(9,14,24,'+(i/48).toFixed(3)+')');FOG2.push('rgba(13,13,19,'+(i/48).toFixed(3)+')')}   // fog shades come from a fixed table: no new colour string (and no colour parse) per column
/* ---- 3D pass (GPU): walls, shelf bays and every DVD case are real geometry, drawn once per frame with a depth buffer.
   The column loop below still runs (it finds props, the case under the reticle, what you are facing, where TV pictures are)
   but it only draws props, doors, windows and a few special walls, each strip tagged with its distance so the depth
   buffer puts it in front of or behind the 3D scene. Painting the shop one pixel column at a time cost ~40 draw calls
   per column (~30,000 a frame); the 3D pass is ~1,500 quads. ?r3=0 or xv3d(false) puts the old renderer back. */
let R3=(()=>{try{return new URLSearchParams(location.search).get('r3')!=='0'&&localStorage.getItem('xv3d')!=='0'}catch{return true}})();
window.__xvG=()=>G;window.xv3d=v=>{if(v!==undefined){R3=!!v;try{localStorage.setItem('xv3d',v?'1':'0')}catch{}rev++;last=null}return R3&&!!(G&&G.d3)};
const PASS3=new Set(['.','~','$','=','+','b','k','j','?','s','a','z','§','¤','@','¶']),SPEC3=new Set(['|','@','^','q','*','≈']);
const pass3=c=>c!=null&&(PASS3.has(c)||signTile(c));

/* every shelf unit, and which one a tile belongs to */
const BAYS=[],bayAt=new Map();for(const [code,ids] of shelfTiles){let x0=1e9,gy=0;for(const id of ids){const xx=id%KS-OX;gy=Math.floor(id/KS);if(xx<x0)x0=xx}const B={code,x0,gy,keys:[0,1,2].map(i=>tkey(gy,x0+i))};BAYS.push(B);for(const k of B.keys)bayAt.set(k,B)}
let capHit=null;const BRW={on:false,out:false,path:null,cool:0,dist(){return this.B?Math.abs(this.Y-p.y):9}};
/* ---- stand-in pictures of far shelves: the whole front of a unit (banner, uprights, rows of cases) as one small picture. Cases use the
   cover's own tiny copy when that cover has been loaded, and a plain coloured sleeve when not, so a far shelf never starts a download. */
const fakes=new Map(),FT=isTV?44:80,FHH=Math.round(FT*1.12);let fakeBud=1,fakeClock=-1;
function fakeBay(B,back){if(fakeClock!==shellClock){fakeClock=shellClock;fakeBud=2}
 const key=B.code+(back?'b':'f'),mp=back?facesBack:faces,E=fakes.get(key),nm=bayTitle(B.code);
 const fresh=E&&E.nm===nm&&E.a===mp.get(B.keys[0])&&E.c===mp.get(B.keys[2]);if(fresh&&_fnow-E.t<2500)return E.cv;if(fakeBud<=0)return E?E.cv:null;
 let n=0;for(const k of B.keys){const it=mp.get(k);if(Array.isArray(it))for(const m of it)if(m&&cover3(m))n++}
 if(fresh&&n===E.n){E.t=_fnow;return E.cv}fakeBud--;
 const w=FT*3,h=FHH,cv=E?E.cv:document.createElement('canvas');if(!E){cv.width=w;cv.height=h}const c=cv.getContext('2d',{willReadFrequently:true}),Y=f=>(f+RAISE)/(1+RAISE)*h;c.setTransform(1,0,0,1,0,0);
 c.fillStyle='#1b2638';c.fillRect(0,0,w,h);
 for(let i=0;i<3;i++){const it=mp.get(B.keys[back?2-i:i]),x0=i*FT;
  for(let r=0;r<rows;r++){const a=Y(.152+r*.184),b=Y(.152+r*.184+.17);
   for(let cl=0;cl<cols;cl++){const m=it?.[r*cols+cl];if(!m)continue;const x=x0+FT*(.06+cl*.88/cols),cw=FT*.88/cols;c.fillStyle='#0b0e14';c.fillRect(x,a,cw,b-a);let im=cover3(m);
    try{if(im)c.drawImage(im,x+.5,a+.5,cw-1,b-a-2);else{const q=phHash(phKey(m));c.fillStyle=`hsl(${q%360},${28+q%22}%,${26+(q>>4)%18}%)`;c.fillRect(x+.5,a+.5,cw-1,b-a-2);c.fillStyle='rgba(255,240,200,.35)';c.fillRect(x+1,a+(b-a)*.2,cw-2,1)}}catch(e){}}
   c.fillStyle='#aab2ba';c.fillRect(x0,b,FT,Math.max(1,h*.014));c.fillStyle='#3a4149';c.fillRect(x0,b+Math.max(1,h*.014),FT,Math.max(1,h*.012))}
  c.fillStyle='#8a5a34';c.fillRect(x0,0,FT*.055,h);c.fillRect(x0+FT*.945,0,FT*.055,h)}
 const bh=Y(.142);c.fillStyle='#18191e';c.fillRect(0,0,w,bh);c.fillStyle=sd[B.code]?.[2]||'#555';c.fillRect(0,h*.02,w,bh-h*.05);c.fillStyle='#f2c55d';c.fillRect(0,bh-h*.03,w,Math.max(1,h*.014));
 for(let i=1;i<3;i++){c.fillStyle='#8a5a34';c.fillRect(i*FT-FT*.05,0,FT*.1,h)}
 c.fillStyle='#fff0c5';c.textAlign='center';c.textBaseline='middle';let fs=bh*.72;c.font=`800 ${fs}px ${SIGN_FONT}`;while(fs>5&&c.measureText(nm).width>FT*.9){fs-=1;c.font=`800 ${fs}px ${SIGN_FONT}`}c.fillText(nm,w/2,bh*.48);
 c.fillStyle='#1e262e';c.fillRect(0,h*.945,w,h*.055);
 if(isTV)try{cv.__id=c.getImageData(0,0,w,h)}catch(e){}
 cv.__d=1;fakes.set(key,{cv,nm,a:mp.get(B.keys[0]),c:mp.get(B.keys[2]),n,t:_fnow});return cv}
const bayTitle=code=>String(sd[code]?.[0]||names[code]?.[0]||'').toUpperCase();
/* the far end of the view: a soft, hazy painted picture of more aisles */
let _bd=null;function backdrop(){if(_bd)return _bd;
 return _bd=texture(512,96,(c,w,h)=>{const q=document.createElement('canvas');q.width=w;q.height=h;const g=q.getContext('2d');
  g.fillStyle='#2b3040';g.fillRect(0,0,w,h);let x=0,i=0;const cs=BAYS.map(b=>sd[b.code]?.[2]||'#665544');
  while(x<w){const bw=[92,86,78][i%3];g.fillStyle='#232c40';g.fillRect(x,h*.1,bw,h*.86);g.fillStyle=cs[(i*7+3)%cs.length]||'#865';g.fillRect(x+2,h*.1,bw-4,h*.14);
   for(let r=0;r<4;r++){for(let k=0;k<bw-6;k+=5){const v=(i*37+r*53+k*7)%360;g.fillStyle=`hsl(${v},26%,${30+(v%17)}%)`;g.fillRect(x+3+k,h*(.29+r*.165),4,h*.12)}g.fillStyle='#8b949e';g.fillRect(x,h*(.415+r*.165),bw,1.5)}
   g.fillStyle='#7a5232';g.beginPath();g.moveTo(x+bw,h);g.lineTo(x+bw,h*.3);g.quadraticCurveTo(x+bw+7,h*.02,x+bw+14,h*.3);g.lineTo(x+bw+14,h);g.closePath();g.fill();x+=bw+14;i++}
  /* softened by drawing it small and stretching it back, then washed with the shop's haze */
  const s=document.createElement('canvas');s.width=w/4;s.height=h/3;const sc=s.getContext('2d');sc.imageSmoothingEnabled=true;sc.imageSmoothingQuality='high';sc.drawImage(q,0,0,s.width,s.height);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(s,0,0,w,h);
  c.fillStyle='rgba(38,46,64,.60)';c.fillRect(0,0,w,h);const v=c.createLinearGradient(0,0,0,h);v.addColorStop(0,'rgba(120,122,120,.35)');v.addColorStop(.18,'rgba(60,66,80,0)');v.addColorStop(.85,'rgba(20,34,58,0)');v.addColorStop(1,'rgba(18,36,66,.75)');c.fillStyle=v;c.fillRect(0,0,w,h)})}
let walls3=null,bays3=null,win3=null,WIN3=false,C3x=0,C3y=0,C3dx=1,C3dy=0,C3f=1,C3far=40;
const _xs=new Float64Array(4),_ys=new Float64Array(4),P12=new Float32Array(12),UV8=new Float32Array(8);
const BK3=.1,CT3=.06,W13=[1,1,1,1],TW3=[.86,.86,.86,1],TD3=[.6,.6,.6,1],DK3=[.063,.075,.11,1],LIPT=[.83,.86,.87,1],LIPB=[.4,.43,.46,1],UNDER3=[.12,.09,.07,1],
 GOLD1=[.914,.749,.384,1],GOLD2=[.969,.902,.706,1],CYAN3=[.37,.95,1,1],SHINE3=[.32,.32,.32,.32],CAPTOP=[.66,.46,.27,1],NAVYB=[.047,.059,.094,1];
function build3Static(){walls3=[];bays3=[];win3=[];
 for(let y=0;y<depth;y++)for(let x=-OX;x<width;x++){const c=grid[y][x];
  const nb=(yy,xx)=>pass3(grid[yy]?.[xx]);
  if(c==='|'||c==='^'){   // shop windows and the open street gaps: same faces as walls, drawn by win3draw
   if(nb(y-1,x))win3.push({c,gx:x,gy:y,ax:x+1,ay:y,bx:x,by:y,fb:.025});
   if(nb(y+1,x))win3.push({c,gx:x,gy:y,ax:x,ay:y+1,bx:x+1,by:y+1,fb:.025});
   if(nb(y,x-1))win3.push({c,gx:x,gy:y,ax:x,ay:y,bx:x,by:y+1,fb:.13});
   if(nb(y,x+1))win3.push({c,gx:x,gy:y,ax:x+1,ay:y+1,bx:x+1,by:y,fb:.13});
   continue}
  if(pass3(c)||SPEC3.has(c))continue;if(tileOff.has(tkey(y,x))&&(c in textures))continue;
  // u runs left to right as seen from the open side (same as the column renderer's u)
  if(nb(y-1,x))walls3.push({c,gx:x,gy:y,ax:x+1,ay:y,bx:x,by:y,fb:.025});
  if(nb(y+1,x))walls3.push({c,gx:x,gy:y,ax:x,ay:y+1,bx:x+1,by:y+1,fb:.025});
  if(nb(y,x-1))walls3.push({c,gx:x,gy:y,ax:x,ay:y,bx:x,by:y+1,fb:.13});
  if(nb(y,x+1))walls3.push({c,gx:x,gy:y,ax:x+1,ay:y+1,bx:x+1,by:y,fb:.13});
 }
 for(const [code,ids] of shelfTiles){let x0=1e9,gy=0;for(const id of ids){const xx=id%KS-OX;gy=Math.floor(id/KS);if(xx<x0)x0=xx}bays3.push({code,x0,gy,keys:[0,1,2].map(i=>tkey(gy,x0+i))})}
}
// is any part of this convex outline (n corners on the floor plan) inside the view? (a whole wall or bay at once)
function vis3(n){let behind=0,right=0,left=0,far=0;for(let i=0;i<n;i++){const rx=_xs[i]-C3x,ry=_ys[i]-C3y,d=rx*C3dx+ry*C3dy,l=ry*C3dx-rx*C3dy,m=(d>0?d:0)*C3f*1.08+.35;if(d<.05)behind++;if(d>C3far)far++;if(l>m)right++;else if(l<-m)left++}return behind<n&&right<n&&left<n&&far<n}
function emit(src,u0,v0,u1,v1,fb,sm,ct,cb){UV8[0]=u0;UV8[1]=v0;UV8[2]=u1;UV8[3]=v0;UV8[4]=u1;UV8[5]=v1;UV8[6]=u0;UV8[7]=v1;return G.d3q(src,P12,UV8,ct||W13,cb||ct||W13,fb,sm)}
function quad4(ax,ay,az,bx,by,bz,cx,cy,cz,dx,dy,dz){P12[0]=ax;P12[1]=ay;P12[2]=az;P12[3]=bx;P12[4]=by;P12[5]=bz;P12[6]=cx;P12[7]=cy;P12[8]=cz;P12[9]=dx;P12[10]=dy;P12[11]=dz}
// upright quad from floor-plan point a (left) to b (right), between heights zb and zt
function vq(src,ax,ay,bx,by,zb,zt,u0,v0,u1,v1,fb,sm,ct,cb){quad4(ax,ay,zt,bx,by,zt,bx,by,zb,ax,ay,zb);emit(src,u0,v0,u1,v1,fb,sm,ct,cb)}
const thick3=m=>m.__thick??=!!(m.boxset||m.type==='series'||/collection|trilogy|box ?set|season|complete|series/i.test(m.title||'')||(m.year&&m.year<1992));
/* A DVD case on a shelf, without painting a picture per case: a shared case frame, the cover itself on top, and for
   nearby cases the plastic shine and the age-rating badge (one small picture per rating). Painting one picture per case
   (~4 ms) and uploading it (~4 ms) was what made walking into a new aisle stutter on the stick. */
let _cf3,_cg3;   /* GPU-only case frame and gloss: built the first time the GPU path draws a case, so the 2D renderer (the stick) never holds them */
const caseFrame3=()=>_cf3||=texture(78*SHK,110*SHK,(c,w,h)=>{c.scale(SHK,SHK);w/=SHK;h/=SHK;grad(c,w,h,['#49515a','#151921','#090c11','#313b49']);c.fillStyle='#15171d';c.fillRect(0,2,w,h-5);c.fillStyle='#090c11';c.fillRect(5,100,71,7);c.fillStyle='#ddd8bf';letters(c,'DVD',58,106,6,24);c.fillStyle='#ffffff26';c.fillRect(0,2,w,1)});
const caseGloss3=()=>_cg3||=texture(32,64,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'rgba(255,255,255,.26)');g.addColorStop(.35,'rgba(255,255,255,.05)');g.addColorStop(.7,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.22)');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='rgba(255,255,255,.3)';c.fillRect(0,0,w,1)});
const rate3=new Map(),GL3=[1,1,1,.999];
function rateTex3(rr){const k=rr?.code||'NR';let t=rate3.get(k);if(!t){t=texture(16*SHK,16*SHK,c=>{c.scale(SHK,SHK);window.xvDrawRating?.(c,1,1,14,rr)});rate3.set(k,t)}return t}
// a cover that has already arrived (far cases never start a download; they show a plain sleeve until you come closer)
// far cases use a 30x42 copy of the cover (a few made per frame): full covers for a whole aisle overflowed the GPU atlas and it re-uploaded everything
/* small copies are made by the browser's background resizer (createImageBitmap): drawing them here decoded the cover on the main thread and hitched the turn. Until one is ready the case shows its plain sleeve. */
function smallAsync(a,key,sx,sy,sw,sh,W,H,flag){if(!window.createImageBitmap)return false;const p=a[key];if(p)return true;a[key]={width:0};
 createImageBitmap(a,sx,sy,sw,sh,{resizeWidth:W,resizeHeight:H,resizeQuality:'medium'}).then(b=>{if(flag)b.__bsm=1;a[key]=b;invalidate()}).catch(()=>{a[key]=null;a[key+'X']=1});return true}
/* near cases in the 3D pass: the drawn stand-in cover (title lettering, ~5-10 ms each on a stick) is made at most 2 a frame; the plain sleeve shows meanwhile */
let phBud=0;function art3(m){const im=image(m);if(im)return im;const f=fallback.get(m.title);if(f)return f;if(phBud<=0)return null;phBud--;return art(m)}
let smBudget=0;function coverSmall(a){let s=a.__sm;if(s&&s.width)return s;if(s||smBudget<=0)return null;smBudget--;
 if(!a.__smX){const w=a.naturalWidth||a.width,h=a.naturalHeight||a.height;if(w&&h&&smallAsync(a,'__sm',0,0,w,h,30,42))return null}
 s=document.createElement('canvas');s.width=30;s.height=42;const c=s.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=true;try{c.drawImage(a,0,0,30,42);s.__id=c.getImageData(0,0,30,42)}catch(e){return null}a.__sm=s;return s}   /* __id: raw pixels, uploaded straight to the GPU (uploading a canvas stalled the stick about 6 ms each) */
function coverTiny(s){let t=s.__tn;if(t)return t;if(smBudget<=0)return null;smBudget--;t=document.createElement('canvas');t.width=15;t.height=21;const c=t.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';try{c.drawImage(s,0,0,15,21);t.__id=c.getImageData(0,0,15,21)}catch(e){return null}s.__tn=t;return t}   /* far cases are only 8-12 px tall: half the 30x42 copy, averaged, so the cover reads as a soft picture instead of glittering noise */
function bannerSmall(a){let s=a.__bs;if(s&&s.width)return s;if(s||smBudget<=0)return null;smBudget--;const w=a.naturalWidth||a.width,h=a.naturalHeight||a.height;
 if(!a.__bsX&&w&&h&&smallAsync(a,'__bs',0,Math.round(h*.2),w,Math.max(1,Math.round(h*.42)),96,34,1))return null;
 s=document.createElement('canvas');s.width=96;s.height=34;s.__bsm=1;const c=s.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=true;try{c.drawImage(a,0,h*.2,w,h*.42,0,0,96,34);s.__id=c.getImageData(0,0,96,34)}catch(e){return null}a.__bs=s;return s}
let c3Clock=0;function cover3(m){if(window.xvNoArt)return null;let im=m.__c3;if(im&&imgs.get(im.__src)!==im)im=m.__c3=null;   /* found once, kept on the film (dropped if the picture was evicted); a miss is looked up again only every 20 frames */
 if(!im){if(m.__c3t>c3Clock)return null;m.__c3t=c3Clock+20;im=imgs.get(lighter(m.poster));if(!im)return null;m.__c3=im}
 return im.__cv||(im.complete&&im.naturalWidth&&im.__ok!==0?im:null)}
function case3(t,isArt,m,xa,xb,yT,yB,zT,zB,sg,dc,fb,fill){
 const sq=(s0,s1,q0,q1,off)=>{const xa0=xa+(xb-xa)*s0,xb0=xa+(xb-xa)*s1,o=-sg*off,ya=yT+(yB-yT)*q0+o,yc=yT+(yB-yT)*q1+o,za=zT+(zB-zT)*q0,zc=zT+(zB-zT)*q1;quad4(xa0,ya,za,xb0,ya,za,xb0,yc,zc,xa0,yc,zc)};
 if(!isArt){sq(0,1,0,1,0);if(!emit(t,0,0,1,1,fb,1)&&t!==fill)emit(fill,0,0,1,1,fb,1);return}
 sq(0,1,3/110,100/110,.003);G.d3lim(1);const ok=emit(t,0,0,1,1,fb,1);G.d3lim(0);if(!ok){sq(0,1,0,1,0);emit(fill,0,0,1,1,fb,1);return}   // covers: at most 4 new uploads a frame
 sq(0,1,0,1,0);emit(caseFrame3(),0,0,1,1,fb,1);
 if(dc<3){sq(0,1,3/110,100/110,.005);emit(caseGloss3(),0,0,1,1,fb,1,GL3);
  if(window.xvRating){sq(9/78,25/78,83/110,99/110,.007);emit(rateTex3(window.xvRating(m)),0,0,1,1,fb,1,GL3)}}
}
/* Far rows of cases as one picture. Each case is two or more quads (cover, case frame...) and from the doorway the 3D pass built
   thousands a frame: about 40 ms of a 52 ms frame on the stick (Dec 2026). Past IMPD a full row of six is a few pixels tall, so it is
   drawn as one quad from a small picture of the row (tiny covers in dark case edges), remade (a few a frame) when a cover arrives. */
const IMP=new Map(),IMPD=5.2,IMPW=16,IMPH=24,_impR=[];let impBud=0;
function impRow(key,r,it){const k=key*4+r,E=IMP.get(k),R=_impR;let any=0,same=!!E&&E.it===it;
 for(let cl=0;cl<cols;cl++){const m=it?.[r*cols+cl];let a=0;if(m){any=1;a=cover3(m);if(a){a=coverSmall(a);if(a)a=coverTiny(a)||a}a=a||null}R[cl]=a;if(same&&E.R[cl]!==a)same=false}if(!any)return null;   /* one scratch array: a new one per row per frame kept the garbage collector busy */
 if(same)return E.cv;

 if(impBud<=0)return E&&E.it===it?E.cv:null;impBud--;
 const cv=document.createElement('canvas');cv.width=cols*IMPW;cv.height=IMPH;const c=cv.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=true;
 const y0=Math.round(IMPH*3/110),y1=Math.round(IMPH*100/110);
 for(let cl=0;cl<cols;cl++){const x=cl*IMPW,a=R[cl];c.fillStyle='#15171d';c.fillRect(x,0,IMPW,IMPH);
  if(a===0)continue;try{if(a&&(a.width||a.naturalWidth))c.drawImage(a,x+1,y0,IMPW-2,y1-y0);else c.drawImage(fillerSleeve(key,r,cl),x,0,IMPW,IMPH)}catch(e){}
  c.fillStyle='rgba(255,255,255,.14)';c.fillRect(x,0,IMPW,1);c.fillStyle='#090c11';c.fillRect(x+IMPW-1,0,1,IMPH)}
 try{cv.__id=c.getImageData(0,0,cv.width,cv.height)}catch(e){}   // raw pixels go straight to the GPU, like the small cover copies
 IMP.delete(k);IMP.set(k,{R:R.slice(0,cols),it,cv});if(IMP.size>2400)IMP.delete(IMP.keys().next().value);return cv}
function bay3(B){const code=B.code,x0=B.x0,gy=B.gy;
 _xs[0]=x0;_ys[0]=gy;_xs[1]=x0+3;_ys[1]=gy;_xs[2]=x0+3;_ys[2]=gy+1;_xs[3]=x0;_ys[3]=gy+1;if(!vis3(4))return;
 const tx=textures[code];if(!tx)return;const ST=.06,SW=(1-2*ST)/cols,south=C3y>gy+.5;
 // only the face toward you: south face (y = gy+1) holds `faces`, the north face holds `facesBack` (u mirrored)
 const Y=south?gy+1:gy,sg=south?-1:1,mp=south?faces:facesBack,WY=ins=>Y+sg*ins;
 for(let i=0;i<3;i++){const gx=x0+i,key=B.keys[i],tex=tx[i],it=mp.get(key),WX=uu=>south?gx+uu:gx+1-uu;
  _xs[0]=gx;_ys[0]=Y;_xs[1]=gx+1;_ys[1]=Y;_xs[2]=gx+1;_ys[2]=Y+sg*.45;_xs[3]=gx;_ys[3]=Y+sg*.45;if(!vis3(4))continue;
  const X0=WX(ST),X1=WX(1-ST),loOut=south?i===0:i===2,hiOut=south?i===2:i===0,XA=WX(0),XB=WX(1),td=Math.hypot(gx+.5-C3x,Y-C3y),near=td<8;   /* near: small parts that are a pixel or two wide further away */
  if(td>NEARD+.6){const F=fakeBay(B,!south);if(F){const j=south?i:2-i;vq(F,XA,Y,XB,Y,0,1+RAISE,j/3,0,(j+1)/3,1,.025,1);continue}}   /* a far shelf: its stand-in picture */
  // tiers: each shelf level a little further back than the one below; the case rows' back panels sit behind the cases
  for(let k=0;k<6;k++){const T=TIERS[k],f0=T[0],f1=T[1],ins=T[2],zt=k?1-f0:1+RAISE,zb=1-f1,bk=k>=1&&k<=4?ins+BK3:ins,yb=WY(bk),yf=WY(ins);
   vq(tex,X0,yb,X1,yb,zb,zt,.033,f0,.967,f1,.025,0);
   if(!loOut){vq(woodC,XA,yf,X0,yf,zb,zt,0,f0,.06,f1,.025,0,TW3);if(near&&bk>ins)vq(woodC,X0,yf,X0,yb,zb,zt,.1,f0,.2,f1,.025,0,TD3)}
   if(!hiOut){vq(woodC,X1,yf,XB,yf,zb,zt,.9,f0,.96,f1,.025,0,TW3);if(near&&bk>ins)vq(woodC,X1,yb,X1,yf,zb,zt,.1,f0,.2,f1,.025,0,TD3)}
  }
  if(near){const z=1-TIERS[0][1],ya=WY(TIERS[0][2]),yb=WY(TIERS[1][2]+BK3);quad4(XA,ya,z,XB,ya,z,XB,yb,z,XA,yb,z);emit(null,0,0,1,1,.025,0,UNDER3)}   // underside of the banner
  for(let k=1;k<=4;k++){const z=1-TIERS[k][1],fr=TIERS[k+1][2],ya=WY(fr),yb=WY(TIERS[k][2]+BK3),v=(60+(k-1)*30)/256;
   quad4(XA,yb,z,XB,yb,z,XB,ya,z,XA,ya,z);emit(woodC,0,v,1,v+26/256,.025,0,TW3);   // the shelf board the row above stands on
   if(near){const yl=WY(fr-.004);vq(null,XA,yl,XB,yl,z-.028,z+.004,0,0,1,1,.025,0,LIPT,LIPB)}}   // its metal front lip
  // banner stills on the two side tiles (the middle one carries the category name in its texture)
  if(i!==1){const pk=bannerPosters(code);if(pk.length){const m=pk[i===0?0:2];if(m){_artD=td;const bd=Math.hypot(gx+.5-C3x,Y-C3y);let im=image(m,true)||art(m);const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height;if(bd>3.5&&iw&&ih<=iw*1.1)im=bannerSmall(im)||im;   /* far banners: a 96x34 copy */const
   zA=1+RAISE-(5/256/.152)*(.152+RAISE),zB=1+RAISE-(30/256/.152)*(.152+RAISE),yy=WY(TIERS[0][2]-.004);
   if(iw&&ih<=iw*1.1){if(im.__bsm)vq(im,X0,yy,X1,yy,zB,zA,0,0,1,1,.025,1);else vq(im,X0,yy,X1,yy,zB,zA,0,.2,1,.62,.025,1)}else if(iw&&ih)vq(im,X0,yy,X1,yy,zB,zA,0,.3,1,.46,.025,1);else vq(null,X0,yy,X1,yy,zB,zA,0,0,1,1,.025,0,DK3)   /* a film with only a tall poster shows a strip of it rather than a blank panel */}}}
  // the DVD cases: four rows of six, each leaning back slightly against its tier
  const farRow=td>IMPD&&!window.xvNoImp&&!(selKey&&selKey.startsWith(key+':'));
  for(let r=0;r<rows;r++){const ins=TIERS[r+1][2],fT=.152+r*.184,zb=1-(fT+.178),zt=1-fT,yB=WY(ins+.004),yT=WY(ins+.07);
   if(farRow){const im=impRow(key,r,it);if(im){let ok=true;   // a far row: one quad per run of cases, cut from the row picture, instead of two or more quads per case (gaps stay bare shelf)
     for(let s=0;s<cols&&ok;){if(!it[r*cols+s]){s++;continue}let e=s+1;while(e<cols&&it[r*cols+e])e++;const xa=WX(ST+s*SW),xb=WX(ST+e*SW);quad4(xa,yT,zt,xb,yT,zt,xb,yB,zb,xa,yB,zb);ok=emit(im,s/cols,0,e/cols,1,.025,1);s=e}
     if(ok)continue}}
   for(let cl=0;cl<cols;cl++){const a=ST+cl*SW,b=a+SW,xa=WX(a),xb=WX(b),m=it?.[r*cols+cl];
    /* off-screen cases are skipped: painting covers for cases nobody can see filled the case cache and made it repaint over and over */
    const crx=(xa+xb)*.5-C3x,cry=yB-C3y,cd=crx*C3dx+cry*C3dy,cl2=cry*C3dx-crx*C3dy;if(cd<.02||Math.abs(cl2)>cd*C3f*1.04+.12)continue;
    if(!m)continue;   /* an empty slot is bare shelf: no plain sleeve standing in for a film that isn't there */
    const fill=fillerSleeve(key,r,cl),dc=Math.hypot(crx,cry);let t=fill,isArt=false;
    if(m){_artD=dc;let a=dc<LAZYD?art3(m):cover3(m);if(a&&dc>2.2){a=coverSmall(a);if(a&&dc>3.2)a=coverTiny(a)||a}   /* full cover only where a case is taller on screen than the 42 px copy */_artD=50;if(a){t=a;isArt=true}}
    if(selKey&&selKey.startsWith(key+':'+cl+':'+r+':')){   // the case under the reticle: pulled forward, a little bigger, cyan frame and a sweeping shine
     const ea=SW*.07,ez=(zt-zb)*.07,A=WX(a-ea),Bx=WX(b+ea),zT=zt+ez,zB=zb-ez*.3,y1=WY(ins-.06),y0=WY(ins),ec=SW*.05,A2=WX(a-ea-ec),B2=WX(b+ea+ec),q1=WY(ins-.055),q0=WY(ins+.005);
     quad4(A2,q0,zT+.025,B2,q0,zT+.025,B2,q1,zB-.025,A2,q1,zB-.025);emit(null,0,0,1,1,-1,0,CYAN3);
     case3(t,isArt,m,A,Bx,y0,y1,zT,zB,sg,dc,0,fill);
     const sh=((_fnow/850)%1.7)-.35;if(sh>-.09&&sh<1.09){const s0=Math.max(0,sh-.09),s1=Math.min(1,sh+.09),w=b-a+2*ea,S0=WX(a-ea+w*s0),S1=WX(a-ea+w*s1),p1=WY(ins-.069),p0=WY(ins-.009);
      quad4(S0,p0,zT,S1,p0,zT,S1,p1,zB,S0,p1,zB);emit(null,0,0,1,1,-1,0,SHINE3)}
    }else{case3(t,isArt,m,xa,xb,yT,yB,zt,zb,sg,dc,.025,fill);
     if(near&&m&&thick3(m))for(const [q0,q1,col] of [[.16,.178,GOLD1],[.80,.814,GOLD2]]){const za=zt-q0*(zt-zb),zc=zt-q1*(zt-zb),ya=WY(ins+.064-q0*.066),yc=WY(ins+.064-q1*.066);quad4(xa,ya,za,xb,ya,za,xb,yc,zc,xa,yc,zc);emit(null,0,0,1,1,.025,0,col)}}
   }}
 }
 // end caps: a wooden slab with the stepped arch profile, the navy banner end above it
 for(let s=0;s<2;s++){const X=s?x0+3+.11:x0-.11,Xi=s?x0+3-CT3:x0+CT3;   /* .17 thick like the old caps, mostly outside the bay so it never covers the first column of cases */
  // only the faces that can be seen from here, and fewer slices further away
  const outer=s?C3x>X:C3x<X,inner=!outer&&(s?C3x<Xi:C3x>Xi),dist=Math.hypot(X-C3x,gy+.5-C3y),NS=dist<4?16:dist<9?8:4;let pzw=0,pzn=0;
  for(let j=0;j<=NS;j++){const t=j/NS,e=Math.min(t,1-t),cs=capShape(e),zw=clamp(1-cs.cutF,0,1+RAISE),zn=cs.cutF>-.119?Math.max(zw,1-capOuter(e)):zw;
   if(j){const ya=gy+(j-1)/NS,yb=gy+t,u0=(j-1)/NS*.9,u1=t*.9,va=(1.12-pzw)/1.12,vb=(1.12-zw)/1.12;
    if(outer||inner){const XX=outer?X:Xi,col=outer?W13:TD3;quad4(XX,ya,pzw,XX,yb,zw,XX,yb,0,XX,ya,0);UV8[0]=u0;UV8[1]=va;UV8[2]=u1;UV8[3]=vb;UV8[4]=u1;UV8[5]=1;UV8[6]=u0;UV8[7]=1;G.d3q(shelfPanel,P12,UV8,col,col,.13,0)}
    if(outer&&(zn>zw+.002||pzn>pzw+.002)){const k=clamp(e/.2,0,1),nt=[(64-k*30)/255,(76-k*36)/255,(116-k*54)/255,1];quad4(X,ya,pzn,X,yb,zn,X,yb,zw,X,ya,pzw);emit(null,0,0,1,1,.13,0,nt,NAVYB)}
    if(pzw<.5||zw<.5||!(outer||inner)||(t<=.5?C3y<yb:C3y>ya)){quad4(X,ya,pzw,Xi,ya,pzw,Xi,yb,zw,X,yb,zw);emit(null,0,0,1,1,.13,0,CAPTOP)}}   /* the slab's top shows below eye level, and its curved edge whenever it faces you (seen from the shelf front it was missing, so the cap looked paper-thin); standing right in front of the cap's edge (neither side face in view) its rising arch faces you, so it is drawn too */
   pzw=zw;pzn=zn}}
}
/* Shop windows as geometry (same layout as pane()): wall above and below the glass, frames and sill, then the glass,
   window posters and stickers as see-through quads. The street photo behind (a picture on the plane y=-2.8, as street()
   paints it) is drawn only through the openings, via the stencil. Only with the photo street; the live street stays per column. */
const hx3=s=>{const n=parseInt(s.slice(1),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255,1]},pm3=(r,g,b,a)=>[r/255*a,g/255*a,b/255*a,a];
const WF_EDGE=hx3('#3e6082'),WF_TOP=hx3('#6686a5'),WF_BOT=hx3('#365c82'),WF_SILL=hx3('#c9ccd0'),WF_SILL2=hx3('#8b8f96'),WF_SKYD=hx3('#7897a1'),WF_SKYN=hx3('#152839'),
 WT_DARK=pm3(20,30,40,.18),WT_STREAK=pm3(255,255,255,.10),WT_HI=pm3(205,225,240,.45),WT_SILLHI=pm3(255,255,255,.12),WT_SHADOW=pm3(0,0,0,.18),WT_ST1=pm3(255,255,255,.92),WT_ST2=pm3(255,255,255,.85);
function liveStreet(){const simpleOut=outsideMode==='simple'||(outsideMode==='auto'&&isTV&&resScale<.85);return !!window.xvStreet&&!simpleOut}
let _w3=null;
// quad on window face w between u0..u1 (along the face) and wall fractions f0..f1 (0 = top of the raised wall, 1 = floor), eps toward the room
function wq(src,u0,u1,f0,f1,eps,ct,tu0=0,tv0=0,tu1=1,tv1=1,sm=0){const w=_w3,ex=w.ax+(w.bx-w.ax)*u0,ey=w.ay+(w.by-w.ay)*u0,fx=w.ax+(w.bx-w.ax)*u1,fy=w.ay+(w.by-w.ay)*u1,nx=-(w.by-w.ay)*eps,ny=(w.bx-w.ax)*eps,Z=1+RAISE;
 vq(src,ex+nx,ey+ny,fx+nx,fy+ny,Z*(1-f1),Z*(1-f0),tu0,tv0,tu1,tv1,w.fb,sm,ct)}
function win3draw(){
 if(liveStreet()||!G.d3portal)return false;
 const vis=[];for(const w of win3){_xs[0]=w.ax;_ys[0]=w.ay;_xs[1]=w.bx;_ys[1]=w.by;if(vis3(2))vis.push(w)}
 if(!vis.length)return true;
 const A=.10,B=.975,K=B-A,F=k=>A+K*k;
 // solid parts
 for(const w of vis){_w3=w;if(w.c!=='|')continue;
  wq(wall,0,1,0,A,0,null,0,0,1,A);wq(wall,0,1,B,1,0,null,0,B,1,1);   // wall above and below the glass
  wq(null,0,.02,A,B,0,WF_EDGE);wq(null,.98,1,A,B,0,WF_EDGE);   // side posts
  wq(null,0,1,A,A+.013,.002,WF_TOP);wq(null,0,1,B-.016,B+.006,.002,WF_BOT);   // top rail, bottom rail
  wq(null,0,1,B-.040,B-.016,.002,WF_SILL);wq(null,0,1,B-.020,B-.016,.0025,WF_SILL2)}   // white sill
 // the street, seen only through the glass and the open gaps
 G.d3portal(()=>{for(const w of vis){_w3=w;if(w.c==='|')wq(null,.02,.98,A,B,0,W13);else wq(null,0,1,0,1,0,W13)}},()=>{
  const day=through.get('day'),night=through.get('night'),Y=-2.8,ZT=2.3032,ZB=-1.3768;
  for(let k=-4;k<=5;k++){const x0=11.5+(k-.5)*8.6,x1=x0+8.6,u0=k&1?1:0,u1=1-u0;vq(null,x0,Y,x1,Y,-40,40,0,0,1,1,-1,0,exposure>.6?WF_SKYD:WF_SKYN)}
  const useDay=exposure>.002||!night.naturalWidth,useNight=exposure<.998,na=useDay?1-exposure:1,NC=useDay?[na,na,na,na]:W13;
  for(const pr of [useDay?[day,W13]:null,useNight?[night,NC]:null]){if(!pr)continue;const t=pr[0],c=pr[1];if(!t||!t.complete||!t.naturalWidth)continue;
   for(let k=-4;k<=5;k++){const x0=11.5+(k-.5)*8.6,x1=x0+8.6,u0=k&1?1:0,u1=1-u0;
    vq(t,x0,Y,x1,Y,ZB,ZT,u0,0,u1,1,-1,1,c);vq(t,x0,Y,x1,Y,ZT,40,u0,.002,u1,.002,-1,1,c);vq(t,x0,Y,x1,Y,-40,ZB,u0,.998,u1,.998,-1,1,c)}}});
 // see-through layers on the glass
 for(const w of vis){_w3=w;if(w.c!=='|')continue;const gx=w.gx;
  wq(glass,.02,.98,A,B,.001,GL3,.02,0,.98,1);
  if(gx%2===0){const wd=winDisplays[(((gx>>1)%winDisplays.length)+winDisplays.length)%winDisplays.length];wq(wd,.04,.96,F(.22),F(.96),.003,GL3,0,0,1,1,1);wq(null,.04,.96,F(.22),F(.96),.0035,WT_DARK)}
  /* no sheen stripes or top glint line on the glass: they read as lines across the windows */
  wq(null,0,1,A+.013,A+.019,.004,WT_SILLHI);wq(null,0,1,B+.002,B+.014,.004,WT_SHADOW);
  if(((gx%5)+5)%5===2)wq(sticker,.63,.76,F(.60),F(.76),.005,WT_ST1,0,0,1,1,1);
  if(((gx%7)+7)%7===4)wq(sticker,.05,.14,F(.12),F(.215),.005,WT_ST2,0,0,1,1,1)}
 return true}
function draw3(dx,dy,f){
 if(!walls3)build3Static();
 C3x=p.x;C3y=p.y;C3dx=dx;C3dy=dy;C3f=f;C3far=Math.min(FARD,40)+1.5;smBudget=8;phBud=2;impBud=4;c3Clock++;
 if(!G.d3begin({x:p.x,y:p.y,dx,dy,f,keep:1}))return false;   // keep: the floor pass already cleared depth and wrote the floor
 try{
  for(const w of walls3){_xs[0]=w.ax;_ys[0]=w.ay;_xs[1]=w.bx;_ys[1]=w.by;if(!vis3(2))continue;const c=w.c;
   const t=deals[c]||(c==='&'?speaker:c==='!'?brand:c==='9'?bucketTex[w.gx]:c==='%'?food:tvTiles.has(c)?(tvTex[c]||wallTV):wallAt(w.gx,w.gy));
   vq(t,w.ax,w.ay,w.bx,w.by,0,1+RAISE,0,0,1,1,w.fb,0)}
  for(const B of bays3)bay3(B);
  WIN3=false;WIN3=win3draw();
 }finally{G.d3end()}
 return true}
function geoAt(d,rx,ry,sy,gx){const ay=Math.max(.2,Math.abs(ry));for(let ti=0;ti<TIERS.length;ti++){const tr=TIERS[ti],f0=tr[0],f1=tr[1],ins=tr[2],dd=d+ins/ay,hh=H/dd,wx=p.x+dd*rx;let uu=wx-Math.floor(wx);if(sy>0)uu=1-uu;const out=wx<gx||wx>gx+1;const t0=f0===0;const ST=.06,u2=uu<ST||uu>1-ST?uu:.033+(uu-ST)/(1-2*ST)*.934;const o=GEOP[ti];o.f0=f0;o.f1=f1;o.top=t0?(H-hh)/2-hh*RAISE:(H-hh)/2;o.h=t0?hh*(.152+RAISE)/.152:hh;o.u=out?-1:u2;o.ur=out?-1:uu;o.out=out;o.wx=wx}return GEOP}
function draw(){
 if(!buf)return;shellClock++;shellSpent=0;bannerBud=1;_fnow=performance.now();_scrNext={};
 /* only once you have stopped at the shelf (then kept while you pick a row): turning or walking past shelves flicked the lock on and off,
    and each flick resized the picture and the GPU buffers mid-turn, which made turning by the shelves choppy (Dec 2026) */
 {const b=!!window.xvShelfBoost&&(boostOn||window.xvStill!==false);if(b!==boostOn){boostOn=b;needSize=true}}   /* standing at a shelf picking a film: a sharper picture (walking keeps the fast size) */
 if(needSize){needSize=false;size()}
 const _t0=performance.now(),_gap=last&&last.ts?_t0-last.ts:0,FS=resScale<.85&&W>=96?2:1;
 try{refreshBinTop()}catch(e){}
 last={x:p.x,y:p.y,a:p.a,rev,doorSlide,exposure,ts:performance.now()};
 const mid=H>>1, dx=Math.cos(p.a),dy=Math.sin(p.a),f=Math.max(.58,Math.min(1.30,W/H*.49)), ax=-dy*f,ay=dx*f;
 if(G){G.begin();G.floor({x:p.x,y:p.y,dx,dy,ax,ay,mid,exposure,raise:RAISE,d3:R3&&G.d3})}else for(let y=0;y<H;y++){const up=y<mid,d=(H*(up?.5+RAISE:.5))/Math.max(1,Math.abs(y-mid)), light=up?clamp(1.13-d*.041,.42,1):clamp(1.18-d*.055,.34,1)*(.94+exposure*.06),sh=(light*256)|0,yf=y*W,fs=FS>1||(quality!=='detail'&&W>=96&&d>1.7)?2:1,sx=d*2*ax/W,sy=d*2*ay/W;let xx=p.x+d*(dx-ax),yy=p.y+d*(dy-ay);
   if(up){for(let x=0;x<W;x+=fs,xx+=sx*fs,yy+=sy*fs){const X=Math.floor(xx),Y=Math.floor(yy),v=ceilPx[X%3===0&&Y%3===0?1:0][((yy-Y)*128|0)*128+((xx-X)*128|0)];const o=(0xff000000|(((v&0xff00ff)*sh>>>8)&0xff00ff)|(((v&0xff00)*sh>>>8)&0xff00))>>>0;pixels[yf+x]=o;if(fs>1&&x+1<W)pixels[yf+x+1]=o}}
   else{for(let x=0;x<W;x+=fs,xx+=sx*fs,yy+=sy*fs){const X=Math.floor(xx),Y=Math.floor(yy);let v;
    if(xx>=10.5&&xx<=12.5&&yy>=2.05&&yy<=3.05){const e=Math.min(xx-10.5,12.5-xx,yy-2.05,3.05-yy);v=e<.03?0xff34363a:e<.065?0xff0d0e10:matPx[(((1-(yy-2.05))*128)|0)*256+((((12.5-xx)*.5)*256)|0)]}   // black rubber shoe-wiping mat inside the front door
    else if(xx>=20.5&&xx<=22.5&&yy>=4.15&&yy<=5.15){const e=Math.min(xx-20.5,22.5-xx,yy-4.15,5.15-yy);v=e<.03?0xff34363a:e<.065?0xff0d0e10:matPx[(((yy-4.15)*128)|0)*256+(((xx-20.5)*.5*256)|0)]}   // matching mat where customers stand to pay, logo facing the counter
    else {const ix=((yy-Y)*128|0)*128+((xx-X)*128|0),lw=laneF(xx,yy);if(lw>.3&&lw<.7){const c=1-Math.abs(lw-.5)/.2,n=(ix*7)&7;v=0xff000000|((Math.min(255,52+c*70+n)|0)<<16)|((Math.min(255,128+c*80+n)|0)<<8)|(Math.min(255,172+c*70+n)|0)}   // brass edging strip where the light runner meets the dark carpet
    else if(lw>=1)v=lanePx[ix];else if(lw<=0)v=floorPx[ix];else{const a=lanePx[ix],b=floorPx[ix],q=1-lw;v=0xff000000|((((a>>>16&255)*lw+(b>>>16&255)*q)|0)<<16)|((((a>>>8&255)*lw+(b>>>8&255)*q)|0)<<8)|(((a&255)*lw+(b&255)*q)|0)}}{const o=(0xff000000|(((v&0xff00ff)*sh>>>8)&0xff00ff)|(((v&0xff00)*sh>>>8)&0xff00))>>>0;pixels[yf+x]=o;if(fs>1&&x+1<W)pixels[yf+x+1]=o}}}
 }window.__tf=performance.now()-_t0;if(G)G.api.reset();else if(SOFT)sctx.reset();else rctx.putImageData(buf,0,0);p.hit=null;newKey='';capHit=null;let facing=null;
 const F3=!!(G&&G.d3&&R3)&&draw3(dx,dy,f),aimCol=Math.round((p.aimX??.5)*(W-1)),ZD=F3?G.api:null;window.__t3=performance.now()-_t0;if(BX3)BX3.clear();BX3=F3?(BX3||new Map()):null;
 for(let x=0;x<W;x++){
  const k=2*(x+.5)/W-1,rx=dx+ax*k,ry=dy+ay*k;let gx=Math.floor(p.x),gy=Math.floor(p.y);
  const ex=Math.abs(1/(rx||1e-9)),ey=Math.abs(1/(ry||1e-9)),sx=rx<0?-1:1,sy=ry<0?-1:1;
  let tx=(sx<0?p.x-gx:gx+1-p.x)*ex,ty=(sy<0?p.y-gy:gy+1-p.y)*ey,side=0,d=1,c, props=null, lastProp='';
  {const c0=grid[gy]?.[gx];   // standing inside a prop tile (screen, stand-up, claw...): it still has to draw
   if(c0==='$'||c0==='¶'||c0==='z'||c0==='§'||c0==='\u00a4'||c0==='~'||c0==='s'||c0==='a'||c0==='?'||c0==='b'||(c0&&signTile(c0))){(props??=[]).push([c0,gx,.01,0,gy]);lastProp=c0}}
  for(let i=0;i<65;i++){
   if(tx<ty){d=tx;tx+=ex;gx+=sx;side=0}else{d=ty;ty+=ey;gy+=sy;side=1}
   c=grid[gy]?.[gx]||'#';
   if(d>FARD){c='≈';break}   /* end of the view: the painted backdrop */
   if(c==='~'||c==='$'||c==='='||c==='+'||c==='b'||c==='k'||c==='j'||c==='?'||c==='¶'||c==='s'||c==='a'||c==='z'||c==='§'||c==='\u00a4'||signTile(c)||(c==='@'&&(door||doorSlide>.015))){
    if(lastProp!==c||c==='§')(props??=[]).push([c,gx,d,side,gy]);lastProp=c;continue;
   }
   if(c!=='.')break;
   lastProp='';
  }
  let u=side?p.x+d*rx:p.y+d*ry;u-=Math.floor(u);if(side?sy>0:sx<0)u=1-u;
  const face=tkey(gy,gx), it=(side&&sy>0?facesBack:faces).get(face), h0=H/Math.max(.08,d), h=h0*(1+RAISE), top=(H-h0)/2-h0*RAISE, center=x===(W>>1);
  let nT=0,nB=0,own3=!F3;
  if(center&&sd[c]&&d<3.6)facing=c;
  if(center&&!side&&d<2.4&&tileOff.has(face)&&(c in textures))capHit={code:c,gx,gy,d,sx};   /* looking at the wooden end of a shelf */
  if(F3&&tileOff.has(face)&&(c in textures)){   // drawn by the 3D pass: only work out which case the reticle is on
   if(side&&x===aimCol&&d<3.05){const geo=geoAt(d,rx,ry,sy,gx),ayp=(p.aimY??.5)*H;let r2=-1;
    for(let r=0;r<rows;r++){const g=geo[r+1],y0=g.top+g.h*(.152+r*.184),y1=y0+g.h*.184;if(ayp>=y0&&ayp<=y1){r2=r;break}}
    const g2=geo[Math.max(0,r2)+1],tcol=clamp(((g2.u-.033)/.934)*cols|0,0,cols-1),onPost=g2.ur<.06||g2.ur>.94,mm=r2>=0&&!onPost?it?.[r2*cols+tcol]:null;
    p.hit={kind:'shelf',code:c,aim:clamp((top+h*.43)/H,.20,.76),m:mm||null,d,row:r2,gx,gy,col:tcol,back:sy>0};newKey=mm?`${face}:${tcol}:${r2}:${d<1.35?1:0}`:''}
  }
  else if(side&&d>NEARD&&(c in textures)&&tileOff.has(face)){   // a far shelf: its stand-in picture, one strip
   const B=bayAt.get(face),F=fakeBay(B,sy>0);if(F){const t3=sy>0?(2-(gx-B.x0)+u)/3:(gx-B.x0+u)/3;ctx.imageSmoothingEnabled=true;strip(F,t3,x,top,h);ctx.imageSmoothingEnabled=false}
  }
  else if(textures[c]&&tileOff.has(face)){   // only real shelf bays: a perimeter tile that merely shares a bay letter (e.g. the '&' wall speakers) stays a plain brick/wall tile
   const frontFace=!!side;
   const tex=textures[c][tileOff.get(face)??1];let geo=null;
   if(!frontFace){const wu=p.y+d*ry,pu=((wu*.9+gx*.37)%1+1)%1;
    // the end cap follows the stepped pyramid of the DVD tiers (tall at the back, stepping down toward the aisle) with a small lip overhanging at the very top
    const eu=u<.5?u:1-u,cs=capShape(eu),cutF=cs.cutF;
    const y0w=(H-h0)/2,yCut=cutF<=-.119?top:Math.max(top,y0w+h0*cutF),lipOn=cs.lip,yLip=y0w+h0*.08;
    const paintCap=(ya,yb)=>{if(yb<=ya)return;ctx.save();ctx.beginPath();ctx.rect(x,ya,1,yb-ya);ctx.clip();
     strip(shelfPanel,pu,x,top,h);
     if(eu<.1){ctx.fillStyle=eu<.012?'rgba(24,12,5,.7)':eu<.03?'rgba(255,230,180,.30)':'rgba(255,226,170,.14)';ctx.fillRect(x,top,1,h);
      if(eu>.085){ctx.fillStyle='rgba(20,10,4,.5)';ctx.fillRect(x,top,1,h)}}
     else if(eu<.135){ctx.fillStyle='rgba(18,9,3,.22)';ctx.fillRect(x,top,1,h)}
     else{ctx.fillStyle='rgba(18,9,3,.07)';ctx.fillRect(x,top+h*.06,1,h*.88)}
     ctx.restore()};
    if(cutF>-.119||lipOn){/* slab thickness: march into the cap so the stepped top/side faces show */
     const T=.17,N=d>NEARD?2:9,ty=Math.floor(wu),aX=Math.abs(rx)||1e-4;
     for(let k=N;k>=1;k--){const tk=d+(k/N)*T/aX,yy=p.y+tk*ry;if(Math.floor(yy)!==ty)continue;
      const tf=yy-ty,e2=Math.min(tf,1-tf),c2=capShape(e2).cutF,ht=c2<=-.119?1+RAISE:Math.min(1+RAISE,1-c2);
      const yT=H/2+H*(.5-ht)/tk,yB=H/2+H*.5/tk,ya=Math.max(top,yT,y0w+h0*capOuter(e2)),yb=Math.min(yB,yCut);if(yb<=ya||cutF<=-.119)continue;
      const sh=1-k/N*.45,end=e2<.03;ctx.fillStyle=end?'rgb('+(214*sh|0)+','+(170*sh|0)+','+(118*sh|0)+')':'rgb('+(150*sh|0)+','+(98*sh|0)+','+(52*sh|0)+')';
      ctx.fillRect(x,ya,1,yb-ya);
      if(yT>=top){ctx.fillStyle='rgba(255,226,170,'+(.5*sh).toFixed(2)+')';ctx.fillRect(x,yT,1,Math.max(1,Math.min(3,(yb-yT))))}}}
    paintCap(yCut,top+h);if(cutF>-.119){nT=top;nB=yCut;
     {const ya=Math.max(top,y0w+h0*capOuter(eu)),yb=nB;if(yb>ya)navySide(x,ya,yb,eu)}}
    if(lipOn){paintCap(top,yLip);ctx.fillStyle='rgba(255,230,180,.30)';ctx.fillRect(x,top,1,Math.max(1,h*.012));ctx.fillStyle='rgba(12,6,2,.55)';ctx.fillRect(x,yLip,1,Math.max(1,h*.012))}   // lip: lit top edge, shadow under it
    if(cutF>0.0){const bw=Math.max(2,h*.035);ctx.fillStyle='rgba(255,232,186,.34)';ctx.fillRect(x,yCut,1,bw);ctx.fillStyle='rgba(18,9,3,.28)';ctx.fillRect(x,yCut+bw,1,Math.max(1,bw*.8))}   // lit tread of each step
   }   // raw world coordinate (no left/right flip), so the grain never mirrors at a corner   // same world-space mapping from both sides, so the inside never mirrors the outside
   else{
    // tiered gondola: each shelf level sits further back than the one below it, so the bay reads as a thin pyramid with a flat top
    const ay=Math.max(.2,Math.abs(ry));
    geo=GEOP;for(let ti=0;ti<TIERS.length;ti++){const tr=TIERS[ti],f0=tr[0],f1=tr[1],ins=tr[2],dd=d+ins/ay,hh=H/dd,wx=p.x+dd*rx;let uu=wx-Math.floor(wx);if(sy>0)uu=1-uu;const out=wx<gx||wx>gx+1;const t0=f0===0;const ST=.06,u2=uu<ST||uu>1-ST?uu:.033+(uu-ST)/(1-2*ST)*.934;const o=GEOP[ti];o.f0=f0;o.f1=f1;o.top=t0?(H-hh)/2-hh*RAISE:(H-hh)/2;o.h=t0?hh*(.152+RAISE)/.152:hh;o.u=out?-1:u2;o.ur=out?-1:uu;o.out=out;o.wx=wx}   // past the end of the run: bare wood, never a wrapped copy of the DVDs
    const z=tex.naturalHeight||tex.height,tw=tex.naturalWidth||tex.width;
    if(!geo[0].out&&geo[0].top>top+1){nT=top;nB=geo[0].top}   // the tiers sit back from the wall plane: don't fog the empty strip above them (it tints the ceiling into a box)
    {const og=geo.find(g=>g.out);   // the end cap's inner face: a full-height wooden wall running back from the front edge, seen past the last row of DVDs
     if(og&&Math.abs(rx)>1e-4){const pl=og.wx<gx?gx:gx+1,dc=(pl-p.x)/rx;
      if(dc>d-.001){const hc=H/dc,yt=(H-hc)/2-hc*RAISE,yb2=(H+hc)/2,yc=p.y+dc*ry,col=Math.abs((yc*140)|0)%256;
       const tt=yc-Math.floor(yc),cs2=capShape(tt<.5?tt:1-tt),yc0=(H-hc)/2,ycut=cs2.cutF<=-.119?yt:Math.max(yt,yc0+hc*cs2.cutF);   // same taper + lip as the end caps
       const paintSeg=(ya,yb)=>{if(yb<=ya)return;ctx.save();ctx.beginPath();ctx.rect(x,ya,1,yb-ya);ctx.clip();
        ctx.drawImage(woodC,col,0,1,256,x,yt,1,Math.max(1,yb2-yt));ctx.fillStyle='rgba(30,16,6,.28)';ctx.fillRect(x,yt,1,Math.max(1,yb2-yt));ctx.restore()};
       paintSeg(ycut,yb2);if(cs2.lip)paintSeg(yt,yc0+hc*.08);nT=top;nB=top+h;   // no wall fog over this column: it would tint the ceiling above the arch (dark box)
       
       if(cs2.cutF>-.119){const ya=Math.max(yt,yc0+hc*capOuter(tt<.5?tt:1-tt));if(ycut>ya)navySide(x,ya,ycut,tt<.5?tt:1-tt)}if(cs2.cutF>-.119){const bw=Math.max(2,hc*.035);ctx.fillStyle='rgba(255,232,186,.34)';ctx.fillRect(x,ycut,1,bw);ctx.fillStyle='rgba(18,9,3,.28)';ctx.fillRect(x,ycut+bw,1,Math.max(1,bw*.8))}
       }}}
    geo.forEach((g,i)=>{
     if(g.out)return;
     const sx0=clamp(g.u*tw|0,0,tw-1);
     if(!g.out)ctx.drawImage(tex,sx0,g.f0*z,1,(g.f1-g.f0)*z,x,g.top+g.h*g.f0,1,Math.max(1,g.h*(g.f1-g.f0)));
     if(i===0&&!g.out&&g.u>.05&&g.u<.95&&(tileOff.get(face)??1)!==1){   // side banners carry a row of film posters; the middle banner carries the category name
      const pk=bannerPosters(c);if(pk.length){const tx=g.u*256-8,sl=246,side=(tileOff.get(face)??1)===0?0:2;if(tx>=0){const k=0,lx=tx,pw=sl-6;if(lx>=0&&lx<=pw){   // two landscape film stills per side banner (TMDB backdrops, featured title first)
       const m=pk[side],im=image(m,true)||art(m),iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,land=ih<=iw*1.1,ch=ih*.42,sy=ih*.2,yy=g.top+g.h*(5/256),hh=g.h*(25/256);   // the still fills the whole coloured panel; a middle slice of the backdrop is used so it is not squashed
       if(land){ctx.imageSmoothingEnabled=true;ctx.drawImage(im,clamp((lx/pw*iw)|0,0,iw-1),sy,1,ch,x,yy,1,hh);ctx.imageSmoothingEnabled=false}else{ctx.fillStyle='#10131c';ctx.fillRect(x,yy,1,hh)}   // portrait one-sheets are never stretched across a banner: wait for the landscape still
       ctx.fillStyle='rgba(10,12,18,.8)';ctx.fillRect(x,yy,1,Math.max(1,hh*.03));ctx.fillRect(x,yy+hh*.97,1,Math.max(1,hh*.03));if(lx<1.5||lx>pw-1.5)ctx.fillRect(x,yy,1,hh)}}}}
     if(g.out||g.ur<.06||g.ur>.94){const ye0=g.top+g.h*g.f0,he0=Math.max(1,g.h*(g.f1-g.f0)),mm=g.out?0:Math.min(g.ur,1-g.ur)/.06,cr=g.f0===0?.3*(1-Math.sqrt(Math.max(0,1-(1-mm)*(1-mm)))):0,ye=ye0+he0*cr,he=Math.max(1,he0*(1-cr)),inner=g.out?false:g.ur<.06?g.ur>.05:g.ur<.95;   // thick solid-wood stile (real wood grain, bevelled inner edge)
      ctx.drawImage(woodC,(Math.abs((g.out?g.wx*120:g.ur*240)|0)%256),g.f0*256,1,Math.max(1,(g.f1-g.f0)*256),x,ye,1,he);ctx.fillStyle=inner?'rgba(255,226,170,.28)':'rgba(40,22,10,.22)';ctx.fillRect(x,ye,1,he);
      if(!g.out){const m=g.ur<.5?g.ur:1-g.ur;ctx.fillStyle=m<.006?'rgba(14,7,2,.7)':m<.02?'rgba(255,232,186,.38)':m<.024?'rgba(14,7,2,.45)':m<.04?'rgba(255,226,170,.10)':m<.047?'rgba(14,7,2,.22)':m<.054?'rgba(14,7,2,.42)':'rgba(8,4,1,.62)';ctx.fillRect(x,ye,1,he)}}
     
     const nx=geo[i+1];if(nx){const ya=g.top+g.h*g.f1,yb=nx.top+nx.h*nx.f0;if(yb>ya+.5){ctx.drawImage(woodC,(Math.abs((g.out?g.wx*120:g.ur*240)|0)%256),60+i*30,1,26,x,ya,1,yb-ya);ctx.fillStyle='rgba(255,226,170,.35)';ctx.fillRect(x,yb-1,1,1);ctx.fillStyle='rgba(40,22,10,.3)';ctx.fillRect(x,ya,1,1)}}
    })
   }
   const t=(u-.033)/.934,col=clamp(t*cols|0,0,cols-1),part=t*cols-col;
   if(names[c]&&side&&geo)for(let r=0;r<rows;r++){
    const g=geo[r+1],tt=(g.u-.033)/.934,cl=clamp(tt*cols|0,0,cols-1),pt=tt*cols-cl;
    if(!(tt>0&&tt<1)||g.ur<.06||g.ur>.94)continue;   // never paint a case over the upright
    const m=it?.[r*cols+cl], ayy=Math.max(.2,Math.abs(ry)),ins=TIERS[r+1][2],dB=d+ins/ayy,dT=d+(ins+.07)/ayy,hB=H/dB,hT=H/dT,fT=.152+r*.184,yb=(H-hB)/2+hB*(fT+.178),yt=(H-hT)/2+hT*fT,yy0=yt,hh0=yb-yt,isSel=selKey.startsWith(`${face}:${cl}:${r}:`),yy=isSel?yy0-hh0*.07:yy0,hh=isSel?hh0*1.14:hh0;
    if(isSel){ctx.fillStyle='rgba(70,230,255,.5)';ctx.fillRect(x,yy-3,1,hh+6)}   // selected case: a cyan glow that stands out against warm covers and wood
    if(m){
     const thick=m.boxset||m.type==='series'||/collection|trilogy|box ?set|season|complete|series/i.test(m.title||'')||(m.year&&m.year<1992);
     ctx.imageSmoothingEnabled=true;
     _artD=d;strip(d<LAZYD?shell(m):(cases.get(m)?.img||fillerSleeve(face,r,cl)),pt,x,yy,hh,thick?2:1);_artD=50;   // widen to the right only: a stripe painted onto the previous column would overwrite props already drawn there
     if(thick){ctx.fillStyle='#e9bf62';ctx.fillRect(x, yy+hh*.16, 2, Math.max(1,hh*.018));ctx.fillStyle='#f7e6b4';ctx.fillRect(x,yy+hh*.80,2,Math.max(1,hh*.014))}
     ctx.imageSmoothingEnabled=false
    }else continue   /* empty slot: bare shelf */
    if(isSel){   // bright cyan frame and a white shine sweeping across the case
     ctx.fillStyle='#5ff2ff';ctx.fillRect(x,yy-1,1,2);ctx.fillRect(x,yy+hh-1,1,2);if(pt<.06||pt>.94)ctx.fillRect(x,yy,1,hh);
     const sh=((_fnow/850)%1.7)-.35,dd=Math.abs(pt-sh);if(dd<.09){ctx.fillStyle=`rgba(255,255,255,${(.42*(1-dd/.09)).toFixed(2)})`;ctx.fillRect(x,yy,1,hh)}}
   }
   if(frontFace&&geo&&x===Math.round((p.aimX??.5)*(W-1))&&d<3.05){
    const ayp=(p.aimY??.5)*H;let r2=-1;
    for(let r=0;r<rows;r++){const g=geo[r+1],y0=g.top+g.h*(.152+r*.184),y1=y0+g.h*.184;if(ayp>=y0&&ayp<=y1){r2=r;break}}
    const g2=geo[Math.max(0,r2)+1],tcol=clamp(((g2.u-.033)/.934)*cols|0,0,cols-1),onPost=g2.ur<.06||g2.ur>.94,mm=r2>=0&&!onPost?it?.[r2*cols+tcol]:null;   /* aiming at the wooden upright between bays picks nothing */
    p.hit={kind:'shelf',code:c,aim:clamp((top+h*.43)/H,.20,.76),m:mm||null,d,row:r2,gx,gy,col:tcol,back:sy>0};newKey=mm?`${face}:${tcol}:${r2}:${d<1.35?1:0}`:''
   }
  }else if(F3&&(!SPEC3.has(c)||(WIN3&&(c==='|'||c==='^')))){   // plain wall (and, with the photo street, shop windows): drawn by the 3D pass (TV picture spans and facing still worked out here)
   if(tvTiles.has(c)&&u>.082&&u<.918)scrSpan(gx+','+gy,x,top+h*.133,top+h*.566);
   if(center&&tvTiles.has(c)&&d<3.8){facing=c;p.hit={kind:'trailer',code:c,tile:gx+','+gy,aim:clamp((top+h*.40)/H,.22,.70)}}
  }else{
   if(F3){own3=true;ZD.zd(d)}
   if(['|','@','^'].includes(c))pane(c,u,x,top,h,rx,ry,false,gx);
   else if(c==='≈'){const T=backdrop();if(T){const an=Math.atan2(ry,rx)/(PI*2)*7+((p.x-p.y)*.012);ctx.imageSmoothingEnabled=true;strip(T,an-Math.floor(an),x,top,h);ctx.imageSmoothingEnabled=false}}
   else if(c==='q'){strip(wall,u,x,top,h);const uu=((13-gx)+u)/5;ctx.fillStyle='#07090c';ctx.fillRect(x,top+h*.10,1,h*.80);if(uu>.012&&uu<.988){strip(browseTex,(uu-.012)/.976,x,top+h*.13,h*.74);scrSpan('q',x,top+h*.13,top+h*.87)}}
   else strip(deals[c]||(c==='?'?arcade:c==='&'?speaker:c==='!'?brand:c==='9'?bucketTex[gx]:c==='%'?food:tvTiles.has(c)?(tvTex[c]||wallTV):wallAt(gx,gy)),u,x,top,h);
   if(c==='*'&&it&&u>.10&&u<.90){ctx.fillStyle='#1a1310';ctx.fillRect(x,top+h*.055,1,h*.845);ctx.fillStyle='#3a2a20';ctx.fillRect(x,top+h*.055,1,Math.max(1,h*.006));if(u>.125&&u<.875)strip(posterCard(it),(u-.125)/.75,x,top+h*.068,h*.815)}
   if(center&&c==='q'&&d<6.5){facing=c;p.hit={kind:'browse',code:c,aim:clamp((top+h*.5)/H,.22,.70)}}
   if(tvTiles.has(c)&&u>.082&&u<.918)scrSpan(gx+','+gy,x,top+h*.133,top+h*.566);   // where this TV's picture is on screen (for trailers played on the set)
    if(center&&tvTiles.has(c)&&d<3.8){facing=c;p.hit={kind:'trailer',code:c,tile:gx+','+gy,aim:clamp((top+h*.40)/H,.22,.70)}}
   /* Only DVDs are targetable. Doors, snacks, posters and arcade props are scenery. */
  }
  if(own3&&c!=='≈'){ctx.fillStyle=FOG1[Math.round(clamp(d*.050+(side?.025:.13),.03,.78)*48)];if(nB>nT){ctx.fillRect(x,top,1,Math.max(0,nT-top));ctx.fillRect(x,nB,1,Math.max(0,top+h-nB))}else ctx.fillRect(x,top,1,h)}
  if(props)for(let j=props.length-1;j>=0;j--){
   let [ch,g,rr,sdx,pgy]=props[j];   if(ch==='j'){   // snack shelf is only a quarter of a tile deep: slide its front face back toward the wall
    const ex=p.x+rr*rx;let nr=rr;if(ex<g+.75){if(rx<=.0001)continue;nr=rr+(g+.75-ex)/rx}
    const ey=p.y+nr*ry;if(ey<3||ey>5)continue;rr=nr;sdx=0
   }
   const ph=H/Math.max(.08,rr),start=(H-ph)/2,bottom=start+ph;if(F3)ZD.zd(rr);
   let uv=sdx?p.x+rr*rx:p.y+rr*ry;uv-=Math.floor(uv);if(sdx?sy>0:sx<0)uv=1-uv;
   if(ch==='@'){
    pane(ch,uv,x,start-ph*RAISE,ph*(1+RAISE),rx,ry,true);   // same raised-roof geometry as the closed door, so it doesn't change size when it starts to open
    continue
   }
   if(signTile(ch)){drawSign(x,rx,ry,ch,g,pgy);continue}
   if((ch==='$'||ch==='z')&&HALF2&&ctx.replay&&!center){   /* TV: the two counters are painted on even columns and the same strips repeated one pixel right on odd ones (at the same point in that column's far-to-near order) */
    const key=ch==='z'?'z':'$'+g,r=_half[key];
    if(x&1){if(r&&r.f===shellClock&&r.x===x-1){if(r.done||ctx.replay(r.n0,r.n1,1,r.sc)){r.done=true;continue}}}
    else{const n0=ctx.mark(),sc=ctx.markSub();if(ch==='$')drawCounter(x,rx,ry,center);else drawConcCounter(x,rx,ry);const n1=ctx.mark();
     if(ctx.markSub()===sc&&n1>n0)_half[key]={f:shellClock,x,n0,n1,sc,done:false};continue}
   }
   if(ch==='$'){drawCounter(x,rx,ry,center);continue}
   if(ch==='z'){drawConcCounter(x,rx,ry);continue}
   if(ch==='§'){drawSnackScreen(x,rx,ry,g);continue}
   if(ch==='\u00a4'){drawNeon(x,rx,ry,g);continue}
   if(ch==='~'){drawTv(x,rx,ry,center);continue}
   if(ch==='s'){drawCutout(x,rx,ry,g,pgy);continue}
   if(ch==='a'){drawGlassBin(x,rx,ry);continue}
   if(ch==='?'){if(drawClaw(x,rx,ry,center))facing='?';continue}
   if(ch==='¶'){drawShopMap(x,rx,ry,center);continue}
   if(ch==='b'){if(drawBin(x,rx,ry,center))facing='b';continue}
   if(ch==='~'&&center&&rr<3.4)p.hit={kind:'centreTV',aim:.5};
   const cap=ch==='~'?.36:ch==='k'?.03:ch==='j'?.42:ch==='$'?.52:ch==='='?.63:ch==='b'?.64:.73;
   const front=ch==='b'&&sdx, binU=uv;
   const t=ch==='~'?(sdx?(sy>0?ctvTex:ctvBack):ctvSide):ch==='k'?(sdx?fridge:fridgeSide):ch==='j'?snackShelf:ch==='$'?counter:ch==='='?bench:ch==='b'?(front?binFace:binEnd):coffee;
   const y0=start+ph*cap, bottomY=start+ph;
   // Every fixture gets a lit top face and a shaded flank, so counters stop
   // reading as flat wallpaper when you walk past them.
   const depth=ch==='~'?ph*.10:ch==='k'?0:ch==='j'?ph*.10:ch==='$'?ph*.14:ch==='b'?0:ph*.12;
   if(depth>0){
    const topLit=ch==='~'?'#9a9da2':ch==='$'?'#8a5738':ch==='j'?'#8d7f63':'#6f4a35', topDark=ch==='~'?'#6f7276':ch==='$'?'#5d3724':ch==='j'?'#635a49':'#4b3024';
    const near=ch==='~'?'#b7babf':ch==='$'?'#a06a44':ch==='j'?'#a4926f':'#845738';
    ctx.fillStyle=topLit;ctx.fillRect(x,y0-depth,1,depth*.55);
    ctx.fillStyle=topDark;ctx.fillRect(x,y0-depth*.45,1,depth*.45);
    ctx.fillStyle=near;ctx.fillRect(x,y0-depth,1,Math.max(1,depth*.16));
    ctx.fillStyle='rgba(250,226,180,.22)';ctx.fillRect(x,y0-depth,1,Math.max(1,depth*.05));
   }
   strip(t,binU,x,y0,ph*(1-cap));
   if(depth>0){
    ctx.fillStyle='rgba(255,228,178,.30)';ctx.fillRect(x,y0,1,Math.max(1,depth*.10));
    ctx.fillStyle='rgba(6,9,14,.38)';ctx.fillRect(x,y0+Math.max(1,depth*.10),1,Math.max(1,depth*.16));
    ctx.fillStyle='rgba(4,6,10,.55)';ctx.fillRect(x,bottomY-Math.max(1,ph*.015),1,Math.max(1,ph*.015));
   }
   if(ch==='k'&&uv>.06&&uv<.94){ctx.fillStyle='rgba(255,246,224,.10)';ctx.fillRect(x,y0,1,ph*.02);ctx.fillStyle='rgba(0,0,0,.28)';ctx.fillRect(x,bottomY-ph*.02,1,ph*.02)}
   if(ch==='b'&&front){
    // Inside the basket: a recessed wire floor with discs standing in it, all
    // kept below the rim so nothing pokes out over the top of the bin.
    const open=Math.max(4,Math.min(ph*.15,(bottomY-y0)*.9));
    const inner=y0+Math.max(2,ph*.012), floorTop=inner+open*.10;
    ctx.fillStyle='#05070b';ctx.fillRect(x,y0,1,open+4);
    // back of the basket, darker the deeper it goes
    ctx.fillStyle='rgba(18,24,31,.85)';ctx.fillRect(x,inner,1,open*.16);
    strip(binInside,binU,x,floorTop,open*.84);
    const n=Math.min(18,bargainStock.length),k0=Math.ceil(n/2),k1=n-k0;   /* the two rows share the films between them: none is shown twice */
    for(let row=0;row<2;row++){
     const k=row?k1:k0;if(k<1)continue;
     const su=binU*k+(row?.5:0), fi=(row?k0:0)+Math.floor(su)%k, fp=su%1, m2=bargainStock[fi];
     if(!m2||fp<=.05||fp>=.95)continue;
     const hh=open*(row?.30:.38), top=floorTop+open*(row?.46:.24)-hh;
     ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(x,Math.min(floorTop+open*.90,top+hh),1,Math.max(1,open*.06));
     ctx.imageSmoothingEnabled=true;strip(shell(m2),(fp-.05)/.90,x,Math.max(inner+1,top),hh);ctx.imageSmoothingEnabled=false
    }
    strip(binRim,binU,x,y0,Math.max(2,ph*.012));
    ctx.fillStyle='rgba(255,214,150,.10)';ctx.fillRect(x,y0,1,Math.max(1,open*.25));
   }
   if(ch==='$'){
    // popcorn machine standing on the counter top, with its own lit top and side
    drawMachines(x,rx,ry);
    // till and a rack of sleeves further along the counter
    if(g===21&&uv>.87&&uv<.97){const th=ph*.11,ty=y0-depth-th;ctx.fillStyle='#2a2d33';ctx.fillRect(x,ty,1,th);ctx.fillStyle='#3b4048';ctx.fillRect(x,ty,1,Math.max(1,th*.2));ctx.fillStyle='#7fd3c6';ctx.fillRect(x,ty+th*.28,1,Math.max(1,th*.3))}
   }
   ctx.fillStyle=FOG2[Math.round(clamp(rr*.058+(sdx?.02:.15),.08,.77)*48)];ctx.fillRect(x,y0,1,Math.max(1,bottomY-y0));
   if(center&&rr<3.6&&ch==='b'){facing=ch;p.hit={kind:'shelf',code:ch,aim:clamp((y0-ph*.02)/H,.42,.78)}}
  }
 }
if(F3&&(BX3.size||_conc3F===shellClock||_ctr3F===shellClock)&&G.d3begin({x:p.x,y:p.y,dx,dy,f,keep:1})){try{for(const e of BX3.values())box3(e);conc3draw()}finally{G.d3end()}}BX3=null;
window.__tc=performance.now()-_t0;if(G){try{G.end();glShow();
 glFrames++;
 {const nt=performance.now();if(window.xvStill===false){if(glLast&&nt-glLast>70)glSlow++;else glSlow=Math.max(0,glSlow-1)}else glSlow=0;glLast=nt;}   // (the old "under 14 fps -> software" switch is gone: with one upload per frame and the texture atlas the GPU path is about twice as fast as software on a Fire Stick, so dropping to software only made a slow moment slower. Context loss, blank frames and crashes still fall back.)
 if(glFrames===1){try{localStorage.setItem('xvGlTry',String(Date.now()))}catch{}}   // if the app dies before frame 400, next launch uses software
 if(glFrames===400){try{localStorage.removeItem('xvGlTry');localStorage.removeItem('xvGlTryN')}catch{}}
 if(glFrames===1&&!window.xvGlTryClr){window.xvGlTryClr=1;const clr=()=>{try{localStorage.removeItem('xvGlTry')}catch{}};addEventListener('pagehide',clr);document.addEventListener('visibilitychange',()=>{if(document.hidden)clr()})}
 if(glFrames===3){const q=document.createElement('canvas');q.width=24;q.height=14;const qc=q.getContext('2d');qc.drawImage(G.canvas,0,0,24,14);const d=qc.getImageData(0,0,24,14).data;let m=0;for(let k=0;k<d.length;k+=4)m=Math.max(m,d[k],d[k+1],d[k+2]);if(m<4){console.warn('gl: blank frame, using software');failGL()}}
}catch(e){console.warn('gl',e);failGL()}}else if(SOFT)rctx.putImageData(buf,0,0);window.__tu=performance.now()-_t0;window.__xvMs=(window.__xvMs||window.__tu)*.9+window.__tu*.1;
if(facing)p.zone=facing;_scr=_scrNext;
 if(!_redo)perfNote(performance.now()-_t0,_gap);
 // the highlighted item changed: show it on the next frame instead of drawing this whole frame a second time
 // (turning past a shelf changes the aimed-at case every few frames, which doubled the cost of those frames)
 if(BRW.on&&BRW.m&&!BRW.out){const f=tkey(BRW.gy,BRW.tx),h=p.hit;p.hit={kind:'shelf',code:BRW.code,aim:h?.aim??.5,m:BRW.m,d:Math.min(BRW.dist(),1.3),row:BRW.row,gx:BRW.tx,gy:BRW.gy,col:BRW.col,back:BRW.back};newKey=`${f}:${BRW.col}:${BRW.row}:1`;facing=BRW.code;p.zone=BRW.code}   /* at a shelf the picked case is the picked case: never whatever a pixel of the picture says */
 if(newKey!==selKey&&!_redo){selKey=newKey;rev++}
}
function toggleDoor(){
 if(door&&Math.floor(p.x)===11&&p.y<2.17)return false;
 door=!door;return true
}

/* ---- browsing a shelf ------------------------------------------------------------------------------------------------
   One film is selected and everything follows from it: the view glides to stand square in front of it, and the aim is worked
   out from where that case really stands (row, column and how far back its shelf sits). Before, the selection was whatever the
   middle of the picture landed on, so from an angle it skipped cases, and each press redrew the shop up to 40 times to find
   the next one. Now a press is a table lookup and the walk stays at full speed. */
const BDIST=.88,SLOT0=.06;
const slotX=(back,tx,col)=>{const U=SLOT0+(col+.5)/cols*(1-2*SLOT0);return tx+(back?1-U:U)};
const wrapA=a=>{a%=PI*2;return a>PI?a-PI*2:a<-PI?a+PI*2:a};
const bayName=code=>String(sd[code]?.[0]||names[code]?.[0]||'');
function bayFilms(B,back){const mp=back?facesBack:faces,out=[];for(let i=0;i<3;i++){const it=mp.get(B.keys[i]);if(!Array.isArray(it))continue;for(let j=0;j<rows*cols;j++){const m=it[j];if(m)out.push({m,tx:B.x0+i,col:j%cols,row:(j/cols)|0,x:slotX(back,B.x0+i,j%cols)})}}return out}
const rowBays=gy=>BAYS.filter(b=>b.gy===gy).sort((a,b)=>a.x0-b.x0);
function nextBay(B,s){let best=null;for(const b of rowBays(B.gy))if((b.x0-B.x0)*s>0&&(!best||(b.x0-best.x0)*s<0))best=b;return best}
function brSel(o){BRW.m=o.m||null;BRW.tx=o.tx;BRW.col=o.col;BRW.row=o.row;BRW.sx=o.x??slotX(BRW.back,o.tx,o.col)}
function brSet(B,back,o){BRW.B=B;BRW.code=B.code;BRW.gy=B.gy;BRW.back=back;BRW.Y=back?B.gy:B.gy+1;brSel(o)}
/* the case to start on: the one asked for, else the nearest film to (x,row), else an empty slot */
function brPick(B,back,x,row,m){const L=bayFilms(B,back);if(m){const f=L.find(o=>o.m===m);if(f)return f}let b=null,bd=1e9;for(const o of L){const d=Math.abs(o.x-x)+Math.abs(o.row-row)*.6;if(d<bd){bd=d;b=o}}
 if(b)return b;const tx=clamp(Math.floor(x),B.x0,B.x0+2),u=clamp((x-tx-SLOT0)/(1-2*SLOT0),0,.999),c=(u*cols)|0,col=back?cols-1-c:c;return {m:null,tx,col,row:clamp(row,0,rows-1)}}
function brCam(){   /* stand in front of the case, but only slide once it nears the edge of the picture, so short steps don't move the view */
 const f=Math.max(.58,Math.min(1.30,W/H*.49)),slack=Math.min(.55,f*1.15*.5);BRW.cx=clamp(BRW.cx??p.x,BRW.sx-slack,BRW.sx+slack);
 BRW.cx=clamp(BRW.cx,BRW.B.x0+.35,BRW.B.x0+2.65);BRW.cy=BRW.back?BRW.Y-BDIST:BRW.Y+BDIST;BRW.ca=BRW.back?PI/2:-PI/2}
function browse(m){   /* start at the shelf being looked at; false when there is none in reach */
 const h=p.hit;if(BRW.on)return true;if(!h||h.kind!=='shelf'||h.code==='b'||h.gx==null)return false;const B=bayAt.get(tkey(h.gy,h.gx));if(!B)return false;
 const back=!!h.back,Y=back?B.gy:B.gy+1;if(Math.abs(Y-p.y)>1.75)return false;
 const x=h.col!=null&&h.row>=0?slotX(back,h.gx,h.col):clamp(p.x,B.x0+.2,B.x0+2.8);
 BRW.cx=null;brSet(B,back,brPick(B,back,x,h.row>=0?h.row:1,m||h.m));BRW.cx=clamp(p.x,B.x0+.35,B.x0+2.65);brCam();BRW.on=true;BRW.out=false;BRW.path=null;BRW.k=9;turnV=0;rev++;return true}
function browseTo(code,back,x,row,viaX){   /* walk to another shelf (or the other side of this one), round its end if need be */
 const B=BAYS.find(b=>b.code===code);if(!B)return false;const from=[p.x,p.y,p.a],was=BRW.on&&!BRW.out;
 BRW.cx=null;brSet(B,back,brPick(B,back,x??p.x,row??BRW.row??1));BRW.cx=clamp(BRW.sx,B.x0+.6,B.x0+2.4);brCam();
 const same=was&&Math.abs(from[1]-BRW.cy)<.5;BRW.on=true;BRW.out=false;BRW.k=same?7:14;
 if(same&&Math.abs(BRW.cx-from[0])<1.1)BRW.path=null;
 else{const ex=viaX??(from[0]>B.x0+1.5?B.x0+3+(B.x0+3.8<width-1.2?.55:.5):B.x0-.55),da=wrapA(BRW.ca-from[2]);
  /* swing round the end cap the short way, always turning toward the shelf */
  const turn=Math.abs(Math.abs(da)-PI)<.35?(((ex>B.x0+1.5)===(from[1]>B.gy+.5))?-1:1)*Math.abs(da)*1:da;
  BRW.path={t:0,pts:same?[[from[0],from[1]],[BRW.cx,BRW.cy]]:[[from[0],from[1]],[ex,from[1]],[ex,BRW.cy],[BRW.cx,BRW.cy]],a0:from[2],turn};let L=0;const P=BRW.path.pts;BRW.path.len=P.slice(1).map((q,i)=>{const l=Math.hypot(q[0]-P[i][0],q[1]-P[i][1]);L+=l;return l});BRW.path.L=L||1;BRW.path.dur=clamp(.22+L*.115,.35,1.15)}
 turnV=0;rev++;return true}
function browseMove(k,fresh=true){   /* one case per press. Returns 'step', 'bay', 'round', 'out' or '' (nothing there) */
 if(!BRW.on||BRW.out)return '';const wait=()=>{BRW.q=k;return 'step'};const L=bayFilms(BRW.B,BRW.back),near=(list,cost)=>{let b=null,bd=1e9;for(const o of list){const c=cost(o);if(c<bd){bd=c;b=o}}return b};
 if(k==='left'||k==='right'){const s=(k==='right'?1:-1)*(BRW.back?-1:1),ahead=L.filter(o=>(o.x-BRW.sx)*s>.02),o=near(ahead.filter(o=>o.row===BRW.row),o=>Math.abs(o.x-BRW.sx));
  if(o){brSel(o);brCam();BRW.k=13;rev++;return 'step'}
  const N=nextBay(BRW.B,s);if(!fresh)return '';   /* a held key stops at the end of the shelf; press again to go on */
  if(BRW.path)return wait();   /* pressed while still walking round: done as soon as you arrive, not lost */
  if(N){browseTo(N.code,BRW.back,s>0?N.x0:N.x0+3,BRW.row);return 'bay'}
  return browseRound()}
 const up=k==='up',o=near(L.filter(o=>up?o.row<BRW.row:o.row>BRW.row),o=>Math.abs(o.row-BRW.row)*4+Math.abs(o.x-BRW.sx));
 if(o){brSel(o);brCam();BRW.k=13;rev++;return 'step'}
 if(!fresh)return '';if(BRW.path)return wait();if(up)return browseRound();browseEnd(true);return 'out'}
function browseRound(){const x=BRW.sx;return browseTo(BRW.code,!BRW.back,x,0)?'round':''}
function browseEnd(step){if(!BRW.on)return;if(step&&!BRW.out){BRW.out=true;BRW.path=null;BRW.k=8;let y=BRW.back?BRW.Y-1.75:BRW.Y+1.75;for(let i=0;i<8&&!free(BRW.cx,y);i++)y+=BRW.back?.1:-.1;BRW.cy=y;BRW.m=null}else{BRW.on=false;BRW.out=false}BRW.path=null;BRW.cool=performance.now()+650;BRW.q=null;p.aimX=.5;p.aimY=.5;rev++}
const smooth=t=>t*t*(3-2*t);
function browseTick(dt){   /* moves the view one frame; true while it is still moving */
 if(!BRW.on)return false;let tx=BRW.cx,ty=BRW.cy,ta=BRW.ca,mv=true;const P=BRW.path;
 if(P){P.t=Math.min(1,P.t+dt/P.dur);const e=smooth(P.t);let l=e*P.L,i=0;while(i<P.len.length-1&&l>P.len[i]){l-=P.len[i];i++}const q=P.len[i]?Math.min(1,l/P.len[i]):1,A=P.pts[i],Z=P.pts[i+1];tx=A[0]+(Z[0]-A[0])*q;ty=A[1]+(Z[1]-A[1])*q;ta=P.a0+P.turn*e;if(P.t>=1){BRW.path=null;BRW.k=12;if(BRW.q){const q=BRW.q;BRW.q=null;browseMove(q)}}}
 const k=1-Math.exp(-dt*BRW.k),da=wrapA(ta-p.a),dx=tx-p.x,dy=ty-p.y;
 if(!P&&Math.abs(da)<.0015&&Math.abs(dx)+Math.abs(dy)<.0025){p.x=tx;p.y=ty;p.a=ta;mv=false;if(BRW.out){BRW.on=false;BRW.out=false}}
 else{p.x+=dx*k;p.y+=dy*k;p.a+=da*k}
 const ox=p.aimX,oy=p.aimY;browseAim(dt);return mv||ox!==p.aimX||oy!==p.aimY}
function project(x,y,z){const dx=Math.cos(p.a),dy=Math.sin(p.a),f=Math.max(.58,Math.min(1.30,W/H*.49)),vx=x-p.x,vy=y-p.y,dp=vx*dx+vy*dy;return dp<.05?null:{x:((-vx*dy+vy*dx)/(dp*f)+1)/2,y:.5-(z-.5)/dp,d:dp}}
function browseAim(){if(!BRW.on||BRW.out)return;const T=TIERS[BRW.row+1],q=project(BRW.sx,BRW.Y+(BRW.back?1:-1)*T[2],1-(.152+(BRW.row+.5)*.184));if(q){p.aimX=clamp(q.x,.03,.97);p.aimY=clamp(q.y,.06,.94)}}
/* the film under a point of the picture while standing at a shelf (or 'banner' for the sign above the rows) */
function filmAt(ax,ay){if(!BRW.on||BRW.out)return null;let best=null,bd=1;const T=TIERS;for(const o of bayFilms(BRW.B,BRW.back)){const q=project(o.x,BRW.Y+(BRW.back?1:-1)*T[o.row+1][2],1-(.152+(o.row+.5)*.184));if(!q)continue;const f=Math.max(.58,Math.min(1.30,W/H*.49)),w=.15/(2*q.d*f),h=.19/q.d,e=Math.max(Math.abs(ax-q.x)/(w*.62),Math.abs(ay-q.y)/(h*.6));if(e<bd){bd=e;best=o}}
 if(best)return best;const b=project(BRW.sx,BRW.Y,1);return b&&ay<b.y+.07&&ay>b.y-.16?'banner':null}
function browseSelect(o){if(!BRW.on)return;brSel(o);brCam();BRW.k=13;rev++}
/* what lies past each end of the shelf in front of you: [{side:'l'|'r', x,y (0..1 of the picture), name, sub, act}] */
function shelfEnds(){
 const out=[];if(BRW.on&&(BRW.path||BRW.out))return out;
 let B=null,back=false,sq=0;if(BRW.on){B=BRW.B;back=BRW.back}else if(p.hit?.kind==='shelf'&&p.hit.gx!=null){B=bayAt.get(tkey(p.hit.gy,p.hit.gx));back=!!p.hit.back;sq=Math.abs(Math.sin(p.a));if(sq<.6||p.hit.d>2.9)B=null}
 if(B){const Y=back?B.gy:B.gy+1,L=BRW.on?bayFilms(B,back):null;
  for(const side of ['l','r']){const s=(side==='r'?1:-1)*(back?-1:1),ex=s>0?B.x0+3.08:B.x0-.08,q=project(ex,Y,.6);
   if(BRW.on){if(L.some(o=>o.row===BRW.row&&(o.x-BRW.sx)*s>.02)&&!(q&&q.x>.03&&q.x<.97))continue}else if(!q||q.x<.03||q.x>.97)continue;
   const N=nextBay(B,s);out.push({side,x:clamp(q?q.x:(side==='r'?.97:.03),.03,.97),name:N?bayName(N.code):bayName(B.code),sub:N?'':'other side',code:N?N.code:B.code,back:N?back:!back,at:N?(s>0?N.x0:N.x0+3):null})}
  if(BRW.on&&!L.some(o=>o.row<BRW.row))out.push({side:'u',name:'Other side',sub:bayName(B.code),code:B.code,back:!back,at:null});
  return out}
 if(capHit&&!BRW.on){const C=bayAt.get(tkey(capHit.gy,capHit.gx));if(!C||Math.abs(Math.cos(p.a))<.6)return out;
  for(const side of ['l','r']){const north=(side==='l')===(capHit.sx>0),gy=north?C.gy-1:C.gy+1;let opp=null;for(let k=2;k<=4&&!opp;k++)opp=BAYS.find(b=>b.gy===(north?C.gy-k:C.gy+k)&&b.x0===C.x0);
   const q=project(capHit.sx>0?C.x0:C.x0+3,north?C.gy:C.gy+1,.6);out.push({side,x:clamp(q?q.x:(side==='r'?.9:.1),.06,.94),name:bayName(C.code),sub:opp?'facing '+bayName(opp.code):'',code:C.code,back:north,at:capHit.sx>0?C.x0:C.x0+3,cap:true})}}
 return out}
/* names of the shelves you can see from where you stand, for the crisp tags drawn over the picture (the picture itself is too small to
   read lettering in the distance). Hidden behind another shelf = no tag. */
function clearTo(x,y,own){let gx=Math.floor(p.x),gy=Math.floor(p.y);const rx=x-p.x,ry=y-p.y,ex=Math.abs(1/(rx||1e-9)),ey=Math.abs(1/(ry||1e-9)),sx=rx<0?-1:1,sy=ry<0?-1:1;let tx=(sx<0?p.x-gx:gx+1-p.x)*ex,ty=(sy<0?p.y-gy:gy+1-p.y)*ey;
 for(let i=0;i<70;i++){let t;if(tx<ty){t=tx;tx+=ex;gx+=sx}else{t=ty;ty+=ey;gy+=sy}if(t>=.995)return true;const k=tkey(gy,gx);if(bayAt.has(k)&&bayAt.get(k)!==own)return false}return true}
function tags(){const out=[];if(BRW.on)return out;
 for(const B of BAYS){const south=p.y>B.gy+.5,Y=south?B.gy+1:B.gy;if(Math.abs(p.y-(B.gy+.5))<.7)continue;const q=project(B.x0+1.5,Y,1.0);if(!q||q.d<NEARD-1.4||q.d>26||q.x<-.02||q.x>1.02)continue;if(Math.abs(Y-p.y)<Math.abs(B.x0+1.5-p.x)*.16)continue;   /* seen almost edge-on */
  if(clearTo(B.x0+1.5,Y+(south?.02:-.02),B))out.push({k:B.code,x:q.x,y:q.y,d:q.d,t:bayName(B.code),c:sd[B.code]?.[2]})}
 for(const [i,level] of LEVELS.slice(0,nLevels).entries())for(const [gx,js,ar] of [[9,[2,1,0],-1],[13,[3,4,5],1]]){if(grid[level][gx]!==signCodes[i])continue;const q=project(gx+.5,level+.5,.78);if(!q||q.d<4.2||q.d>24||q.x<0||q.x>1)continue;if(!clearTo(gx+.5,level+.5))continue;
  const L=js.map(j=>AISLES[level][j]).filter(c=>c!=='.').map(bayName);if(!L.length)continue;const right=(ar>0)===(Math.sin(p.a)<0);out.push({k:'s'+i+gx,x:q.x,y:q.y,d:q.d,list:L,right})}
 return out.sort((a,b)=>a.d-b.d)}

window.shopWorld={ipodLive,filmAt,browseSelect,browse,browseTo,browseMove,browseTick,browseEnd,browseAim,browsing:()=>BRW.on,browseState:()=>BRW,shelfEnds,tags,stockShelf:()=>fakes.clear(),bayName,layout:()=>{const g=f=>{try{return f()}catch{return null}};   // blueprint export: everything that decides where things stand, in shop tiles (1 tile = 1 unit)
 return{units:'tiles',width,depth,OX,cols,rows,slots:layout,levels:LEVELS.slice(0,nLevels),maxLevels:LEVELS.length,grid:grid.map(r=>{let o='';for(let x=-OX;x<width;x++)o+=r[x]??' ';return o}),bays,aisles:AISLES,zones:Object.fromEntries(Object.entries(sd).filter(([k,v])=>v&&v.length>=6).map(([k,v])=>[k,{name:v[0],sub:v[1],colour:v[2],x:v[3],y:v[4],a:v[5]}])),speakers:g(()=>speakers),
  boxes:Object.fromEntries(Object.entries({binBox:g(()=>binBox),gBinBox:g(()=>gBinBox),clawBox:g(()=>clawBox),comboBox:g(()=>comboBox),machineBox:g(()=>machineBox),regBox:g(()=>regBox),termBox:g(()=>termBox),ipodBox:g(()=>ipodBox),ipodDock:g(()=>ipodDock),spotBox:g(()=>spotBox),counterBox:g(()=>counterBox),AVBOX:g(()=>AVBOX),concCounter:g(()=>CB),concRiser:g(()=>CRISER),slush:g(()=>SL),popBoxes:g(()=>popBoxes)}).filter(([k,v])=>v)),
  cutouts:g(()=>cutoutDefs),tvTiles:g(()=>[...tvTiles]),doorTile:{x:11,y:1},playerRadius:.15,eyeStart:{x:p.x,y:p.y,a:p.a}}},setOutside,stopTurn:()=>{turnV=0},glStats:()=>G?G.stats():null,gpu:()=>!!G,glCrashed:()=>glCrashed,glFrames:()=>glFrames,free,neonState,setBasket:list=>{const n=(list||[]).map(String);if(n.join('|')!==tillItems.join('|')){tillItems=n;paintTill();invalidate()}},setBrowseNet:ok=>{const n=ok==='blocked'?'blocked':ok?'ok':'off';if(n!==browseNet){browseNet=n;paintBrowse()}},ps2Time:()=>ps2T%42,_faces:faces,setCutouts,p,cover:m=>shell(m),sd:ordered,draw,wantsFrame,screenQuad,renameBay,resetBays,artDebug:()=>{const st=[...imgs.values()];return{busy:imgBusy,queued:imgQ.length,retry:imgRetry.length,failedOnce:st.filter(i=>i.__fails).length,failedNow:st.filter(i=>i.__fails&&!(i.__cv||(i.complete&&i.naturalWidth))).length,giveUp:st.filter(i=>i.__fails>=3&&!(i.__cv||(i.complete&&i.naturalWidth))).map(i=>String(i.__src).slice(-60)).slice(0,8),failSrc:st.filter(i=>i.__fails&&!(i.__cv||(i.complete&&i.naturalWidth))).slice(0,6).map(i=>String(i.__src).slice(0,90)+' f='+i.__fails),shrunk:st.filter(i=>i.__cv).length,known:imgs.size,held:st.filter(i=>i.__held).length,loaded:st.filter(i=>i.complete&&i.naturalWidth&&i.src).length,heldSrc:st.filter(i=>i.__held).slice(0,3).map(i=>String(i.src).slice(0,70)+' c='+i.complete)}},update,setStock,teleport,speakers,slotStep,mapLayout:shopMapLayout,mapIcon:iconURL,stalePlaceholders,retryArt,coverFailed,
 artFailed:m=>{for(const s of [lighter(m.poster),lighter(m.localPoster)]){if(!s)continue;const im=imgs.get(s);if(!im||!im.__fails||im.__cv||(im.complete&&im.naturalWidth))return false}return !!(m.poster||m.localPoster)},   /* every cover address this film has was tried and failed */clock,toggleDoor,restart,rows,cols,door:()=>door,buffer:()=>[W,H],physical:()=>physicalStock.slice(),setTrailers,tvOn:()=>tvOn,
 setOptions(q,s){quality=window.xvSafe?'lite':(q||'auto');if(quality!=='auto'&&!forcedScale)resScale=window.xvSafe?.6:1;streetMode=window.xvSafe?'simple':(s||'auto');clock();size()},poster:image};
// Loading-screen speed test: try picture sizes from sharp to soft on this very device and keep the sharpest one that holds ~50 fps
window.shopWorld.calibrate=async function(setMsg){
 if(quality!=='auto'&&!forcedScale)resScale=window.xvSafe?.6:1;if(forcedScale||!tvLite||quality!=='auto'||params.get('output')||(window.xvProfile&&window.xvProfile.skipCal))return resScale;   // a known stick starts from its tuned size; the live speed check still adjusts it as you walk
 const raf=()=>new Promise(r=>requestAnimationFrame(r)),steps=[1,.85,.72,.62,.55],t00=performance.now();let pick=steps[steps.length-1];
 resScale=steps[0];size();rev++;last=null;try{draw()}catch(e){}await raf();rev++;last=null;try{draw()}catch(e){}await raf();   // warm up: the first frames read every texture back once, which says nothing about steady speed
 for(let i=0;i<steps.length&&performance.now()-t00<6000;i++){
  resScale=steps[i];size();await raf();let tot=0,n=0;
  for(let k=0;k<2;k++){rev++;last=null;const a=performance.now();draw();tot+=performance.now()-a;n++;await raf();if(tot/n>250)break}
  const ms=tot/n;setMsg&&setMsg((i+1)/steps.length);
  if(ms<=22){pick=steps[i];break}
  if(ms>90)i++;
 }
 resScale=pick;needSize=true;perfCool=performance.now()+3500;perfN=0;perfEma=0;perfSlow=0;rev++;last=null;
 return pick
};
})();

