/* Small CPU mesh renderer: actual XYZ vertices, perspective, hinged lid and textured faces.
   Canvas2D keeps it compatible with Fire WebViews that cannot create a WebGL context. */
(() => {
'use strict';
const X=.71,Y=1.06,D=Math.PI/180;
// Shared caches: images are fetched once, and each rendered sleeve texture is reused when a case is revisited or the shelf preview changes.
const imgCache=new Map(),sleeveCache=new Map();
function getImg(src,backup,cb){
 let e=imgCache.get(src);
 if(!e){const im=new Image();e={im,ok:false,cbs:[]};imgCache.set(src,e);im.decoding='async';
  im.onload=()=>{e.ok=true;e.cbs.splice(0).forEach(f=>f(im))};
  if(backup&&backup!==src)im.onerror=()=>{im.onerror=null;im.src=backup};
  im.src=src;if(imgCache.size>90)imgCache.delete(imgCache.keys().next().value)}
 if(e.ok){cb&&cb(e.im)}else if(cb)e.cbs.push(cb)
}
window.xvPreload=(src,backup)=>{if(src)getImg(src,backup)};
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const wrap=(c,text,x,y,width,line,count)=>{
 const words=String(text||'').split(/\s+/).filter(Boolean),rows=[];let row='';
 for(const word of words){const t=row?row+' '+word:word;if(c.measureText(t).width>width&&row){rows.push(row);row=word}else row=t}
 if(row)rows.push(row);
 let cut=rows.length>count;const shown=rows.slice(0,count);
 if(cut){let last=shown[count-1];while(last&&c.measureText(last+'…').width>width)last=last.slice(0,-1).replace(/[\s,;:.-]+$/,'');shown[count-1]=last+'…'}
 shown.forEach((r,n)=>c.fillText(r,x,y+n*line));return y+shown.length*line
};
const fit=(c,text,max,size,weight='800')=>{let s=size;do{c.font=`${weight} ${s}px Barlow,Arial,sans-serif`;if(c.measureText(text).width<=max)return s;s-=1}while(s>13);
 let t=String(text);while(t.length>3&&c.measureText(t+'…').width>max)t=t.slice(0,-1);return t+'…'};
function sleeve(kind,m,format,im){
 const cv=document.createElement('canvas'),w=kind==='spine'?72:kind==='disc'?480:320,h=480;   // the disc is printed on a square: it maps onto a round, square-UV face
 const q=kind==='front'?2:1.5;cv.width=w*q;cv.height=h*q;
 const c=cv.getContext('2d'),gold='#f3cc75';c.scale(q,q);c.imageSmoothingQuality='high';
 const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#6d342c');g.addColorStop(.42,'#242a3c');g.addColorStop(1,'#111722');c.fillStyle=g;c.fillRect(0,0,w,h);
 const crop=(dx,dy,dw,dh)=>{if(!im?.naturalWidth)return false;
  const s=Math.max(dw/im.width,dh/im.height);const sw=dw/s,sh=dh/s;c.drawImage(im,(im.width-sw)/2,(im.height-sh)/2,sw,sh,dx,dy,dw,dh);return true};
 if(kind==='front'){
  if(!crop(0,0,w,445)){c.fillStyle=gold;c.fillRect(0,0,w,9);c.font='800 43px Barlow,sans-serif';wrap(c,m.title,20,110,280,49,5)}
  const glare=c.createLinearGradient(0,0,w,180);glare.addColorStop(0,'#fff3ce47');glare.addColorStop(.30,'#fff3ce12');glare.addColorStop(.48,'#fff3ce00');c.fillStyle=glare;c.fillRect(0,0,w,445);
  window.xvDrawRating?.(c,12,12,58,window.xvRating?.(m));
  c.fillStyle='#0a0d15';c.fillRect(0,445,w,35);c.fillStyle='#e6bd61';c.fillRect(0,444,w,2);c.fillStyle='#faf1db';c.font='800 20px Barlow,sans-serif';c.fillText(format,11,470,146);c.fillStyle=gold;c.fillText('XTRA-VISION',193,470,116);
 }else if(kind==='back'){
  const fg='#f3c876',ink='#fff0d0',soft='#e7ddc7';
  // three "screen grabs" cropped from the artwork
  c.fillStyle='#07090e';c.fillRect(0,0,w,112);
  [0,1,2].forEach(i=>{const x=10+i*101,y=10,dw=96,dh=88;
   if(im?.naturalWidth){const s=Math.max(dw/im.width*1.9,dh/im.height*1.9),sw=dw/s,sh=dh/s,sx=(im.width-sw)*[.1,.5,.9][i],sy=(im.height-sh)*[.2,.5,.8][i];c.drawImage(im,sx,sy,sw,sh,x,y,dw,dh)}
   else{c.fillStyle=['#43302b','#2c3a4c','#3b3347'][i];c.fillRect(x,y,dw,dh)}
   c.strokeStyle='#f3c87666';c.lineWidth=1;c.strokeRect(x+.5,y+.5,dw-1,dh-1)});
  c.fillStyle=fg;c.fillRect(0,112,w,3);
  c.fillStyle=ink;const fs=fit(c,m.title,296,25);if(typeof fs==='number')c.font=`800 ${fs}px Barlow,Arial,sans-serif`;c.fillText(typeof fs==='number'?m.title:fs,12,146);
  const meta=[m.year,(m.genres||[]).slice(0,2).join(' / '),m.runtime?m.runtime+' min':''].filter(Boolean).join('  ·  ');
  c.fillStyle=fg;c.font='700 14px Barlow,Arial,sans-serif';c.fillText(meta||'XTRA-VISION RENTAL',12,166,296);
  c.fillStyle=soft;c.font='17px Barlow,Arial,sans-serif';
  const endY=wrap(c,m.desc||'A title from the Xtra-Vision rental collection. Be kind, rewind.',12,192,296,21,8);
  // feature box
  const by=Math.max(endY+4,368);c.strokeStyle='#f3c87677';c.strokeRect(12.5,by+.5,295,34);
  c.fillStyle='#f3c876';c.font='700 11px Barlow,Arial,sans-serif';
  c.fillText('WIDESCREEN 16:9  ·  DOLBY DIGITAL 5.1',20,by+14,280);c.fillText('ENGLISH SUBTITLES  ·  SCENE SELECTION',20,by+28,280);
  // rating badge, barcode, rental line
  window.xvDrawRating?.(c,14,423,46,window.xvRating?.(m));
  c.fillStyle='#bcae88';c.font='700 10px Barlow,Arial,sans-serif';c.fillText('REGION 2 · PAL · XTRA-VISION',68,442,130);c.fillText('PLEASE REWIND BEFORE RETURN',68,455,130);
  c.fillStyle='#e7d9ad';c.fillRect(202,424,106,46);c.fillStyle='#202128';for(let i=0,x=209;x<298;i++,x+=3+i%4)c.fillRect(x,429,1+i%3,28);
  c.fillStyle='#202128';c.font='8px monospace';c.fillText(String(((m.id||m.title).split('').reduce((n,ch)=>(n*31+ch.charCodeAt(0))>>>0,7))).padStart(12,'0').slice(0,12),216,466);
}else if(kind==='spine'){
  c.save();c.translate(w,0);c.scale(-1,1);/* spine UVs are mirrored on the mesh; pre-flip so the print reads correctly */
  let sg=c.createLinearGradient(0,0,w,0);sg.addColorStop(0,'#0c1018');sg.addColorStop(.5,'#1a2130');sg.addColorStop(1,'#0c1018');c.fillStyle=sg;c.fillRect(0,0,w,h);
  c.fillStyle=gold;c.fillRect(0,0,w,14);c.fillRect(0,h-14,w,14);
  c.fillStyle='#f3cf7c55';c.fillRect(8,20,2,h-40);c.fillRect(w-10,20,2,h-40);
  // title: upper-case condensed type, centred on the spine in both directions, reading top to bottom
  const FONT='"Barlow Condensed","Arial Narrow","Helvetica Neue",Arial,sans-serif';
  const title=String(m.title||'').toUpperCase(),top=26,bot=h-78,avail=bot-top;
  c.textAlign='center';c.textBaseline='middle';
  const setF=sz=>{c.font=`800 ${sz}px ${FONT}`;try{c.letterSpacing=Math.round(sz*.06)+'px'}catch(e){}};
  const wid=t=>c.measureText(t).width;
  let lines=[title],size=44;
  setF(size);while(size>24&&wid(title)>avail){size--;setF(size)}
  if(wid(title)>avail){
    // too long for one line: break near the middle so both lines stay large and centred
    const words=title.split(' ');let best=1,bd=1e9;
    for(let i=1;i<words.length;i++){const d=Math.abs(words.slice(0,i).join(' ').length-words.slice(i).join(' ').length);if(d<bd){bd=d;best=i}}
    lines=words.length>1?[words.slice(0,best).join(' '),words.slice(best).join(' ')]:[title];
    size=lines.length>1?30:24;setF(size);
    while(size>13&&Math.max(...lines.map(wid))>avail){size--;setF(size)}
    lines=lines.map(t=>{if(wid(t)<=avail)return t;let u=t;while(u.length>3&&wid(u+'…')>avail)u=u.slice(0,-1).trim();return u+'…'})
  }
  c.save();c.translate(w/2,(top+bot)/2);c.rotate(Math.PI/2);
  const lh=size*1.02;
  lines.forEach((t,i)=>{const oy=(i-(lines.length-1)/2)*lh;c.fillStyle='#00000066';c.fillText(t,1.5,oy+1.5);c.fillStyle='#f7ecd0';c.fillText(t,0,oy)});
  c.restore();
  try{c.letterSpacing='0px'}catch(e){}
  c.save();c.translate(w/2,h-40);c.rotate(Math.PI/2);c.fillStyle=gold;c.font=`800 17px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText('DVD',0,0);c.restore();c.restore();
}else if(kind==='disc'){
  // printed disc: the whole poster, zoomed out to fit (never stretched), over a darkened copy that fills the circle
  c.fillStyle='#1b2030';c.fillRect(0,0,w,h);
  if(im?.naturalWidth){
   c.save();c.globalAlpha=.6;crop(0,0,w,h);c.restore();c.fillStyle='rgba(8,10,16,.5)';c.fillRect(0,0,w,h);
   const s=Math.min(w*.6/im.width,h*.84/im.height),dw=im.width*s,dh=im.height*s;
   c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=14;c.drawImage(im,(w-dw)/2,(h-dh)/2-h*.02,dw,dh);c.restore();
  }
  const tint=c.createConicGradient?.(.3,w/2,h/2);if(tint){['#a9bac6','#e6d8c0','#749fac','#e4caff','#bccad0','#a9bac6'].forEach((v,i)=>tint.addColorStop(i/5,v));c.globalAlpha=.18;c.fillStyle=tint;c.fillRect(0,0,w,h);c.globalAlpha=1}
  c.textAlign='center';c.fillStyle='rgba(12,15,24,.78)';c.fillRect(w*.16,h*.785,w*.68,h*.075);
  c.fillStyle='#fff1cc';c.font='800 24px Barlow,sans-serif';c.fillText(m.title,w/2,h*.835,w*.62);
  c.fillStyle='#ffe6aa';c.font='800 18px Barlow,sans-serif';c.fillText(format.toUpperCase(),w/2,h*.15,w*.5);
 }else{
  const tint=c.createConicGradient?.(.3,w/2,h/2);if(tint){['#a9bac6','#e6d8c0','#749fac','#e4caff','#bccad0','#a9bac6'].forEach((v,i)=>tint.addColorStop(i/5,v));c.fillStyle=tint;c.fillRect(0,0,w,h)}
  if(im?.naturalWidth){c.globalAlpha=.77;crop(17,23,286,434);c.globalAlpha=1}
  c.fillStyle='#161b2bc7';c.fillRect(0,329,w,74);c.fillStyle='#fff1cc';c.font='800 28px Barlow,sans-serif';c.textAlign='center';c.fillText(m.title,160,370,242);c.fillStyle='#ffe6aa';c.font='800 19px Barlow,sans-serif';c.fillText(format.toUpperCase(),160,88,189);
 }
 return cv;
}
const rim=(x,y,z,r)=>[[x-r,-y], [x,-y+r],[x,y-r],[x-r,y],[-x+r,y],[-x,y-r],[-x,-y+r],[-x+r,-y]].map(([x,y])=>[x,y,z]);
const rect=(x,y,z,rev=false,cx=0,cy=0)=>(rev?[[x,-y],[-x,-y],[-x,y],[x,y]]:[[-x,-y],[x,-y],[x,y],[-x,y]]).map(([x,y])=>[x+cx,y+cy,z]);
const circle=(r,z)=>range(64,i=>[Math.cos(i*Math.PI/32)*r,Math.sin(i*Math.PI/32)*r,z]);
const yRot=([x,y,z],a)=>[x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a)];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function affine(c,img,s,t){
 const [a,b,d]=s,[e,f,g]=t;
 const det=(b[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(b[1]-a[1]);if(Math.abs(det)<.01)return;
 const m=(j)=>[( (f[j]-e[j])*(d[1]-a[1])-(g[j]-e[j])*(b[1]-a[1]))/det,((b[0]-a[0])*(g[j]-e[j])-(d[0]-a[0])*(f[j]-e[j]))/det];
 const [xx,xy]=m(0),[yx,yy]=m(1);
 // Tiny overlap avoids dark antialiasing seams between the perspective triangles.
 const [mx,my]=t.reduce(([x,y],p)=>[x+p[0]/3,y+p[1]/3],[0,0]);
 c.save();c.beginPath();t.forEach(([x,y],i)=>{const d=Math.hypot(x-mx,y-my)||1,x1=x+.78*(x-mx)/d,y1=y+.78*(y-my)/d;i?c.lineTo(x1,y1):c.moveTo(x1,y1)});c.closePath();c.clip();
 c.transform(xx,yx,xy,yy,e[0]-xx*a[0]-xy*a[1],e[1]-yx*a[0]-yy*a[1]);c.drawImage(img,0,0);c.restore();
}
function paper(c,img,v,project){
 const [bl,br,tr,tl]=v,w=img.width,h=img.height,segments=5;
 const at=(u,t)=>project(mix(mix(tl,tr,u),mix(bl,br,u),t));
 for(let y=0;y<segments;y++)for(let x=0;x<segments;x++){
  const u=x/segments,t=y/segments,j=(x+1)/segments,k=(y+1)/segments;
  const a=at(u,t),b=at(j,t),d=at(u,k),e=at(j,k);
  affine(c,img,[[u*w,t*h],[j*w,t*h],[u*w,k*h]],[a,b,d]);
  affine(c,img,[[j*w,t*h],[j*w,k*h],[u*w,k*h]],[b,e,d]);
 }
}
window.makeCase3D=(cv,m,format,frontURL,rearURL,fallbackURL)=>{
 const c=cv.getContext('2d');let yaw=-12,tilt=0,lid=0,target={yaw,tilt,lid},from=target,started=0,raf=0,ready=false,hold=false;
 let M=m,F=format,imgs={},srcs={},asked={},backup='';
 const need=k=>{if(asked[k]||!srcs[k])return;asked[k]=1;getImg(srcs[k],backup,im=>{imgs[k]=im;schedule()})};
 const mat=k=>{
  const ik=k==='disc'?'front':k;need(ik);const im=imgs[ik]||null,key=`${M.id||M.title}|${M.year||''}|${k}|${im?1:0}|${M.db?1:0}|${F}`;
  let v=sleeveCache.get(key);if(v){sleeveCache.delete(key);sleeveCache.set(key,v);return v}
  v=sleeve(k,M,F,im);sleeveCache.set(key,v);if(sleeveCache.size>30)sleeveCache.delete(sleeveCache.keys().next().value);return v
 };
 function swap(mm,ff,front,rear,fallback){M=mm;F=ff;backup=fallback;imgs={};asked={};srcs={front:front||fallback,back:rear||fallback};need('front');schedule()}
 swap(m,format,frontURL,rearURL,fallbackURL);
 function schedule(){if(!raf)raf=requestAnimationFrame(draw)}
 function draw(now){
  raf=0;if(!cv.isConnected){observer.disconnect();return}
  const width=cv.clientWidth,height=cv.clientHeight;if(!width||!height)return;
  const dpr=Math.min(2,devicePixelRatio||1,1440/width),w=Math.round(width*dpr),h=Math.round(height*dpr);
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const t=Math.max(0,Math.min(1,(now-started)/335)),k=1-(1-t)**3;
  const tween=key=>from[key]+(target[key]-from[key])*k;
  yaw=hold?target.yaw:tween('yaw');tilt=hold?target.tilt:tween('tilt');lid=tween('lid');
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';c.clearRect(0,0,w,h);
  const focus=Math.min(h*.382,w/(2.0+(lid/166)*1.23)), offset=Math.sin(lid*D/2)*.65,
        cx=w/2,cy=h*.474,dist=5.8;
  c.save();c.translate(w/2,h*.875);c.scale(1,.16);const s=c.createRadialGradient(0,0,1,0,0,focus*(.74+lid/260));s.addColorStop(0,'#06070c99');s.addColorStop(1,'#06070c00');c.fillStyle=s;c.fillRect(-w/2,-w/2,w,w);c.restore();
  const proj=([x,y,z])=>[cx+x*focus*dist/(dist-z),cy-y*focus*dist/(dist-z)];
  const world=([x,y,z],hinged)=>{
   if(hinged){[x,y,z]=yRot([x+X,y,z-.08],-lid*D);x-=X;z+=.08}
   [x,y,z]=yRot([x+offset,y,z],yaw*D);
   return [x,y*Math.cos(tilt*D)-z*Math.sin(tilt*D),y*Math.sin(tilt*D)+z*Math.cos(tilt*D)];
  };
  const polys=[];
  function add(vertices,color,hinge=false,img=null,uv=null,edge=null,layer=0){
   const v=vertices.map(p=>world(p,hinge)),[a,b,d]=v;
   const u=b.map((n,i)=>n-a[i]),q=d.map((n,i)=>n-a[i]),n=[u[1]*q[2]-u[2]*q[1],u[2]*q[0]-u[0]*q[2],u[0]*q[1]-u[1]*q[0]];
   if(n[0]*-a[0]+n[1]*-a[1]+n[2]*(dist-a[2])<0)return;
   polys.push({v,color,img,uv:uv?.map(p=>world(p,hinge)),edge,depth:v.reduce((n,p)=>n+p[2],0)/v.length+layer});
  }
  function slab(x,y,z0,z1,front,back,hinge=false){
   const a=rim(x,y,z0,.036),b=rim(x,y,z1,.036);
   add(a.slice().reverse(),back,hinge);add(b,front,hinge);
   for(let i=0;i<a.length;i++){const k=(i+1)%a.length;add([a[i],a[k],b[k],b[i]],['#242934','#414953','#222832','#171c24','#303744','#46505b','#161b23','#333b46'][i],hinge)}
  }
  function print(key,x,y,z,reverse,hinge=false){
   const box=rect(x,y,z,reverse);add(box,'#332f35',hinge,key,box,null,.007)
  }
  slab(X,Y,-.106,.061,'#242933','#1a1f27');
  print('back',.647,.994,-.110,true);
  if(lid>13){
   add(rect(.622,.968,.063),'#343940',false,null,null,'#78808a',.004);
   add(rect(.598,.925,.066),'#2a303a',false,null,null,'#10131a',.009);
   // Ring, stamped label, centre hole and push-release hub.
   add(circle(.610,.072),'#10131a',false,null,null,'#474d58',.012);
   add(circle(.561,.080),'#c6c8c1',false,null,null,'#f3e4bc',.016);
   add(circle(.536,.084),'#abb5c7',false,'disc',rect(.536,.536,.084),null,.023);
   add(circle(.106,.087),'#acb3bb',false,null,null,'#d9cfb7',.028);
   add(circle(.071,.091),'#232832',false,null,null,'#0d121b',.030);
   add(circle(.037,.116),'#626771',false,null,null,'#979ca3',.031);
  }
  slab(X,Y,.071,.133,'#2c3440','#262b32',true);
  print('front',.647,.994,.137,false,true);
  add(rect(.625,.964,.068,true),'#303640',true,null,null,'#677380',.007);
  add(rect(.573,.889,.066,true),'#242831',true,null,null,'#14181e',.010);
  for(const yy of [-.64,.64])add(rect(.055,.12,.063,true,-.49,yy),'#414955',true,null,null,'#12171b',.014);
  // Flat printed spine rides along the living hinge between both shells.
  const spine=[[-X-.003,-1.00,.116],[-X-.003,-1.00,-.089],[-X-.003,1,-.089],[-X-.003,1,.116]].reverse();
  const uv=[spine[3],spine[2],spine[1],spine[0]];
  add(spine,'#2c323b',false,'spine',uv,null,.006);
  for(const item of polys.sort((a,b)=>a.depth-b.depth)){
   c.save();c.beginPath();item.v.map(proj).forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=item.color;c.fill();
   if(item.img){c.clip();paper(c,mat(item.img),item.uv,proj)}
   if(item.edge){c.strokeStyle=item.edge;c.lineWidth=Math.max(.8,dpr);c.stroke()}
   c.restore();
  }
  cv.dataset.animating=t<1?'true':'false';
  if(t<1)schedule();
 }
 const observer=new ResizeObserver(schedule);observer.observe(cv);
 const api=(pose,instant=false)=>{
  const next={yaw:pose.angle,tilt:pose.tilt,lid:pose.open?166:0};
  hold=instant;
  if(next.yaw!==target.yaw||next.tilt!==target.tilt||next.lid!==target.lid||!ready){
   if(!ready||matchMedia('(prefers-reduced-motion: reduce)').matches){yaw=next.yaw;tilt=next.tilt;lid=next.lid}
   from={yaw,tilt,lid};target=next;started=performance.now();cv.dataset.animating='true';
  }
  ready=true;schedule();
 };
 api.swap=swap;return api;
};
})();
