/* The Red Room, as a real walkable 3D space (small raycaster, same pixel look as the shop).
   Layout follows the set as it is seen in the show: a curtained room, black-and-white chevron floor, a marble Venus on a plinth,
   two black leather lounge chairs facing each other with a little table and a cup of coffee between them, a black sofa
   against the back curtain and standing lamps. No characters. Drink the coffee to wake up. */
(function(){
'use strict';
let CW=320,CH=180,PLN=.66;const TAU=Math.PI*2;
// 13 x 9 room, curtains on every side
const W=13,H=9,WH=1.75;   // curtains rise to 1.75 x the height of a prop unit
const wall=(x,y)=>x<0||y<0||x>=W||y>=H||x<1||y<1||x>=W-1||y>=H-1;
// props: x,y world position; w,h world size (wall height = 1); r collision radius; art = which sprite
const PROPS=[   // layout after the stills of the set: table + single armchair on the left, a pair of armchairs side by side on the right with the Venus behind, a trumpet lamp either side
  {art:'venus',x:8.3,y:2.5,w:.6,h:.9,r:.3},
  {art:'chair',x:4.7,y:4.7,w:.95,h:.6,r:.4,flip:0},
  {art:'table',x:3.5,y:4.9,w:.58,h:.46,r:.28,cup:true},
  {art:'chair',x:7.3,y:4.3,w:.95,h:.6,r:.4,flip:1},
  {art:'chair',x:8.5,y:4.5,w:.95,h:.6,r:.4,flip:1},
  {art:'lamp',x:6.0,y:2.8,w:.34,h:1.0,r:.12},
  {art:'lamp',x:10.4,y:3.6,w:.34,h:1.0,r:.12},
  {art:'venus',x:11.2,y:7.2,w:.6,h:.9,r:.3},
];
let raf=0,cv=null,cx=null,off=null,ox=null,img=null,buf=null,zb=new Float32Array(CW),keys={},onWake=null,t0=0,wake=0;
let P={x:6.5,y:7.6,a:-Math.PI/2},stick={x:0,y:0},ptrs=new Map(),sprites=null,nearCup=false,last=0;
let vgc=null;   // cached vignette
const mk=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c};
function buildSprites(){
  const S={};
  S.venus=mk(64,128,(g,w,h)=>{
    g.fillStyle='#17090b';g.fillRect(10,104,44,24);g.fillStyle='#4a1b20';g.fillRect(8,102,48,5);g.fillStyle='#2b1013';g.fillRect(14,110,36,3);
    const body=g.createLinearGradient(14,0,50,0);body.addColorStop(0,'#8a8279');body.addColorStop(.45,'#f3eee3');body.addColorStop(1,'#938b81');
    g.fillStyle=body;g.beginPath();g.moveTo(17,102);g.quadraticCurveTo(10,70,22,42);g.lineTo(42,42);g.quadraticCurveTo(54,70,47,102);g.closePath();g.fill();   // robed lower body
    g.fillStyle=body;g.beginPath();g.moveTo(24,44);g.quadraticCurveTo(20,30,26,24);g.lineTo(38,24);g.quadraticCurveTo(44,30,40,44);g.closePath();g.fill();   // torso
    g.beginPath();g.arc(32,17,8.5,0,7);g.fill();                                                                           // head
    g.strokeStyle='#00000033';g.lineWidth=1;for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(32+i*5,100);g.quadraticCurveTo(32+i*7,72,32+i*3.5,50);g.stroke()}
    g.fillStyle='#e9e3d6';g.fillRect(25,44,14,5);g.strokeStyle='#efe9dc';g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(26,30);g.quadraticCurveTo(30,40,36,32);g.stroke();                                                                          // drape at the hips
  });
  S.chair=mk(112,80,(g)=>{   // art-deco club armchair: low rounded back, fat scrolled arms with curved wooden ribs
    g.fillStyle='#050405';g.beginPath();g.roundRect(22,6,68,38,14);g.fill();                          // back
    g.fillStyle='#16110f';g.beginPath();g.roundRect(26,10,60,10,8);g.fill();
    g.fillStyle='#0b0909';g.beginPath();g.roundRect(24,40,64,26,5);g.fill();g.fillStyle='#1d1816';g.fillRect(28,41,56,3);   // seat
    for(const sx of [4,86]){g.fillStyle='#090707';g.beginPath();g.roundRect(sx,24,22,48,[11,11,6,6]);g.fill();
      for(let i=0;i<4;i++){g.strokeStyle=i%2?'#7a4b22':'#b27632';g.lineWidth=2;g.beginPath();g.moveTo(sx+3+i*5,30+i*1.5);g.quadraticCurveTo(sx+4+i*5,56,sx+2+i*5,70);g.stroke()}}   // wood ribs
    g.fillStyle='#4a2d14';g.fillRect(12,72,12,6);g.fillRect(88,72,12,6);
  });
  S.lamp=mk(36,120,(g)=>{   // tall silver trumpet floor lamp
    g.fillStyle='#c7cbd0';g.beginPath();g.moveTo(3,4);g.lineTo(33,4);g.lineTo(21,34);g.lineTo(15,34);g.closePath();g.fill();
    g.fillStyle='#eef0f2';g.beginPath();g.moveTo(5,4);g.lineTo(14,4);g.lineTo(16,32);g.lineTo(15,34);g.closePath();g.fill();
    g.fillStyle='#6d7278';g.beginPath();g.ellipse(18,4,15,2.5,0,0,7);g.fill();
    g.fillStyle='#aeb2b8';g.fillRect(17,34,2.4,76);g.beginPath();g.ellipse(18,112,12,4,0,0,7);g.fill();g.fillStyle='#d8dbe0';g.beginPath();g.ellipse(18,110,12,3.6,0,0,7);g.fill();
  });
  S.table=mk(72,64,(g)=>{   // little table with chrome loop legs, a green globe lamp and the cup
    const gl=g.createRadialGradient(34,12,1,34,12,12);gl.addColorStop(0,'#e7f5c8');gl.addColorStop(1,'#6fae7a');g.fillStyle=gl;g.beginPath();g.arc(34,12,10,0,7);g.fill();
    g.fillStyle='#8fb7a8';g.beginPath();g.moveTo(30,22);g.lineTo(38,22);g.lineTo(41,31);g.lineTo(27,31);g.closePath();g.fill();
    g.fillStyle='#1a0e0e';g.fillRect(8,34,56,5);g.fillStyle='#3a1d1c';g.fillRect(8,34,56,1.5);
    g.strokeStyle='#d4d8dd';g.lineWidth=2.4;for(const x of [14,24,48,58]){g.beginPath();g.moveTo(x,39);g.lineTo(x,58);g.stroke()}
    g.beginPath();g.moveTo(14,58);g.quadraticCurveTo(10,63,18,62);g.moveTo(58,58);g.quadraticCurveTo(62,63,54,62);g.stroke();
    g.fillStyle='#fffdf6';g.beginPath();g.moveTo(46,26);g.lineTo(57,26);g.lineTo(55,34);g.lineTo(48,34);g.closePath();g.fill();
    g.fillStyle='#2b1308';g.beginPath();g.ellipse(51.5,26,5.5,1.5,0,0,7);g.fill();
    g.strokeStyle='#fffdf6';g.lineWidth=1.3;g.beginPath();g.arc(57.5,29,2.4,-1.2,1.2);g.stroke();
  });
  return S;
}
const ok=(x,y,r)=>{
  for(const [dx,dy] of [[r,0],[-r,0],[0,r],[0,-r]])if(wall(Math.floor(x+dx),Math.floor(y+dy)))return false;
  for(const p of PROPS)if(Math.hypot(x-p.x,y-p.y)<p.r+r)return false;
  return true;
};
let stride=0;
function step(dt){
  const fw=(keys.ArrowUp||keys.w?1:0)-(keys.ArrowDown||keys.s?1:0)-stick.y;
  const sd=(keys.e?1:0)-(keys.q?1:0)+stick.x;
  const tu=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0);
  P.a+=tu*1.9*dt;
  const sp=2.1*dt,c=Math.cos(P.a),s=Math.sin(P.a);
  const nx=P.x+(c*fw-s*sd)*sp,ny=P.y+(s*fw+c*sd)*sp;
  const px0=P.x,py0=P.y;if(ok(nx,P.y,.22))P.x=nx;if(ok(P.x,ny,.22))P.y=ny;stride+=Math.hypot(P.x-px0,P.y-py0);if(stride>.7){stride=0;try{window.xvStep&&window.xvStep(true)}catch{}}
  const cup=PROPS.find(p=>p.cup),dx=cup.x-P.x,dy=cup.y-P.y,d=Math.hypot(dx,dy);
  let da=Math.atan2(dy,dx)-P.a;da=Math.atan2(Math.sin(da),Math.cos(da));
  nearCup=d<1.7&&Math.abs(da)<.7;
}
const sh=(d)=>Math.max(.07,1/(1+d*d*.045));
function render(time){
  const dirX=Math.cos(P.a),dirY=Math.sin(P.a),plX=-dirY*PLN,plY=dirX*PLN,u32=buf;
  // ceiling + floor
  const half=CH/2;
  // colours are worked out once per row (light only changes with distance); each floor pixel just picks the chevron colour
  const pk=(r,g,b)=>0xff000000|((b|0)<<16)|((g|0)<<8)|(r|0);
  for(let y=0;y<CH;y++){
    const p=y-half,row=y*CW;if(Math.abs(p)<.5){u32.fill(0xff0a0306,row,row+CW);continue}
    const isFloor=p>0,rd=(isFloor?.5:WH-.5)*CH/Math.abs(p),f=sh(rd);
    if(!isFloor){u32.fill(pk(46*f+4*(1-f),6*f,11*f+2*(1-f)),row,row+CW);continue}
    const lx=dirX-plX,ly=dirY-plY,rx=dirX+plX,ry=dirY+plY;
    const sx=rd*(rx-lx)/CW,sy=rd*(ry-ly)/CW;let fx=P.x+rd*lx,fy=P.y+rd*ly;
    const gl=.9+.1*Math.sin((fx+sx*CW*.5)*2+time*.0007);   // slow shimmer, per row
    const onC=pk(236*gl*f+4*(1-f),218*gl*f,196*gl*f+2*(1-f)),offC=pk(52*gl*f+4*(1-f),14*gl*f,16*gl*f+2*(1-f));
    for(let x=0;x<CW;x++,fx+=sx,fy+=sy){
      const fr=fx*.9-Math.floor(fx*.9),tri=fr<.5?1-fr*2:fr*2-1;          // triangle wave across x -> chevrons
      u32[row+x]=(Math.floor(fy*2.2+tri*1.1)&1)===0?onC:offC;
    }
  }
  // curtain walls
  for(let x=0;x<CW;x++){
    const cm=2*x/CW-1,rdx=dirX+plX*cm,rdy=dirY+plY*cm;
    let mx=Math.floor(P.x),my=Math.floor(P.y);
    const ddx=Math.abs(1/(rdx||1e-9)),ddy=Math.abs(1/(rdy||1e-9));
    let sx,sy,sdx,sdy;
    if(rdx<0){sx=-1;sdx=(P.x-mx)*ddx}else{sx=1;sdx=(mx+1-P.x)*ddx}
    if(rdy<0){sy=-1;sdy=(P.y-my)*ddy}else{sy=1;sdy=(my+1-P.y)*ddy}
    let side=0,n=0;
    while(n++<64){if(sdx<sdy){sdx+=ddx;mx+=sx;side=0}else{sdy+=ddy;my+=sy;side=1}if(wall(mx,my))break}
    const dist=Math.max(.05,side?sdy-ddy:sdx-ddx);zb[x]=dist;
    const wx=side?P.x+dist*rdx:P.y+dist*rdy,u=wx-Math.floor(wx);
    const lh=CH/dist,y0=Math.max(0,(half-lh*(WH-.5))|0),y1=Math.min(CH-1,(half+lh/2)|0),f=sh(dist)*(side?.82:1);
    // pleated drapes: broad folds with narrow shadow creases
    const fold=Math.sin(u*TAU*5+wx*1.7)*.5+.5,crease=Math.pow(Math.abs(Math.sin(u*TAU*2.5)),5);
    const base=.55+.45*fold-.35*crease;
    for(let y=y0;y<=y1;y++){
      const v=(y-(half-lh*(WH-.5)))/(lh*WH),vg=.6+.5*Math.sin(v*3.14159)*.9;
      const k=base*vg*f;
      u32[y*CW+x]=0xff000000|((Math.min(255,8*k+8)|0)<<16)|((Math.min(255,26*k)|0)<<8)|(Math.min(255,300*k)|0);
    }
  }
  ox.putImageData(img,0,0);
  // sprites, far to near
  const list=PROPS.map(p=>{const sx=p.x-P.x,sy=p.y-P.y,inv=1/(plX*dirY-dirX*plY);return{p,tx:inv*(dirY*sx-dirX*sy),ty:inv*(-plY*sx+plX*sy)}}).filter(o=>o.ty>.12).sort((a,b)=>b.ty-a.ty);
  for(const o of list){
    const {p}=o,art=sprites[p.art],lh=CH/o.ty,sw=Math.max(1,p.w*lh),shh=p.h*lh,sxc=CW/2*(1+o.tx/o.ty),top=half+lh/2-shh;
    const x0=Math.floor(sxc-sw/2),x1=Math.floor(sxc+sw/2);
    for(let x=Math.max(0,x0);x<Math.min(CW,x1);x++){
      if(o.ty>=zb[x])continue;
      let u=(x-x0)/sw;if(p.flip)u=1-u;
      ox.drawImage(art,Math.min(art.width-1,u*art.width|0),0,1,art.height,x,top,1,shh);
    }
    
  }
  if(!vgc||vgc.width!==CW||vgc.height!==CH){vgc=document.createElement('canvas');vgc.width=CW;vgc.height=CH;const vx=vgc.getContext('2d'),v=vx.createRadialGradient(CW/2,CH/2,50,CW/2,CH/2,CW*.62);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.6)');vx.fillStyle=v;vx.fillRect(0,0,CW,CH)}
  ox.drawImage(vgc,0,0);   // vignette, built once
  if(Math.sin(time*.011)>.985){ox.fillStyle='rgba(255,255,255,.05)';ox.fillRect(0,0,CW,CH)}
  if(wake>0){wake+=.03;ox.fillStyle=`rgba(255,255,255,${Math.min(1,wake)})`;ox.fillRect(0,0,CW,CH);if(wake>=1.15){const f=onWake;stop();f&&f();return false}}
  return true;
}
let lastNear=false;
function frame(now){
  raf=requestAnimationFrame(frame);if(!cv)return;
  const dt=Math.min(.05,(now-(last||now))/1000);last=now;step(dt);
  if(render(now-t0)===false)return;
  cx.imageSmoothingEnabled=false;cx.drawImage(off,0,0,cv.width,cv.height);
  if(nearCup){const g=cx.createRadialGradient(cv.width/2,cv.height*.72,10,cv.width/2,cv.height*.72,cv.height*.5);g.addColorStop(0,'rgba(255,220,150,.16)');g.addColorStop(1,'rgba(255,220,150,0)');cx.fillStyle=g;cx.fillRect(0,0,cv.width,cv.height);
    // prompt only while standing at the coffee
    const W=cv.width,H=cv.height,fs=Math.round(H*.05),txt=(matchMedia('(pointer:coarse)').matches?'Tap':'Press Enter / OK')+' to drink the coffee';
    cx.font='700 '+fs+'px system-ui,sans-serif';const tw=cx.measureText(txt).width+fs*1.6,bh=fs*2,bx=(W-tw)/2,by=H*.8-bh/2;
    cx.fillStyle='rgba(20,2,4,.78)';cx.strokeStyle='#ffd6d6';cx.lineWidth=2;cx.beginPath();cx.roundRect?cx.roundRect(bx,by,tw,bh,bh/2):cx.rect(bx,by,tw,bh);cx.fill();cx.stroke();
    cx.fillStyle='#fff3e0';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(txt,W/2,by+bh/2);cx.textAlign='left';cx.textBaseline='alphabetic'}
  if(nearCup!==lastNear){lastNear=nearCup;try{window.xvRedRoom.onNear?.(nearCup)}catch{}}
}
function start(canvas,cb){
  stop();cv=canvas;cx=canvas.getContext('2d');onWake=cb;{const iw=Math.max(320,window.innerWidth||960),ih=Math.max(240,window.innerHeight||540),asp=Math.max(.5,Math.min(2.4,iw/ih)),dpr=window.devicePixelRatio||1;
  // Fire TV: 180 rows (was 270) and a 2x output canvas: every pixel here is computed in JavaScript
  CH=Math.max(150,Math.min(window.FireTV?180:270,Math.round(Math.min(ih*dpr,1080)/4)));CW=Math.round(CH*asp);PLN=.66*(CW/CH)/(16/9);zb=new Float32Array(CW);
  const up=window.FireTV?2:3;canvas.width=Math.min(1920,Math.round(CW*up));canvas.height=Math.round(CH*up)}
  off=document.createElement('canvas');off.width=CW;off.height=CH;ox=off.getContext('2d');img=ox.createImageData(CW,CH);buf=new Uint32Array(img.data.buffer);
  sprites=sprites||buildSprites();P={x:6.5,y:7.6,a:-Math.PI/2};stick={x:0,y:0};ptrs.clear();keys={};wake=0;last=0;t0=performance.now();
  canvas.style.touchAction='none';
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);const r=canvas.getBoundingClientRect();ptrs.set(e.pointerId,{x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,left:(e.clientX-r.left)<r.width*.5,moved:0,t:performance.now()})};
  canvas.onpointermove=e=>{const p=ptrs.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x;p.moved+=Math.abs(dx)+Math.abs(e.clientY-p.y);
    if(p.left){const rad=48;stick.x=Math.max(-1,Math.min(1,(e.clientX-p.x0)/rad));stick.y=Math.max(-1,Math.min(1,(e.clientY-p.y0)/rad))}   // drag up = walk forward
    else P.a+=dx*.006;
    p.x=e.clientX;p.y=e.clientY};
  const up=e=>{const p=ptrs.get(e.pointerId);if(!p)return;if(p.left)stick={x:0,y:0};if(p.moved<10&&performance.now()-p.t<400&&nearCup)wakeUp();ptrs.delete(e.pointerId)};
  canvas.onpointerup=up;canvas.onpointercancel=up;
  window.addEventListener('keydown',kd);window.addEventListener('keyup',ku);
  raf=requestAnimationFrame(frame);
}
const MOVE=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '];
const kd=e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=true;if(MOVE.includes(e.key))e.preventDefault();if((e.key==='Enter'||e.key===' ')&&nearCup)wakeUp()};
const ku=e=>{keys[e.key.length===1?e.key.toLowerCase():e.key]=false};
function wakeUp(){if(!wake){wake=.001;try{window.xvSlurp&&window.xvSlurp()}catch{}}}
function stop(){lastNear=false;if(window.xvRedRoom)window.xvRedRoom.onNear=null;cancelAnimationFrame(raf);raf=0;cv=null;window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku)}
window.xvRedRoom={start,stop,onNear:null,wake:wakeUp,_p:()=>P};
})();
