(() => {
'use strict';
const $=id=>document.getElementById(id), world=window.shopWorld, S=window.xvs, p=world.p, TV=!!window.FireTV;
const body=document.body, panel=$('panel'), overlay=$('overlay'), keyMap=new Set(), query=new URLSearchParams(location.search);
const XVD=window.xvDevice||{kind:'desktop',inspect:()=>({left:'← Turn',open:'Open case',right:'Turn →',hint:'Drag to turn the case',aria:{left:'Turn case left',right:'Turn case right'}})};
body.dataset.device=XVD.kind;
if(TV||XVD.kind==='firetv'||query.get('remote')==='1'||query.get('tv')==='1')body.classList.add('tv');
const remote=body.classList.contains('tv');
if(remote){const setK=()=>document.documentElement.style.setProperty('--k',String(Math.max(1,Math.min(4,innerHeight/540))));document.documentElement.style.setProperty('--k','1');setK();addEventListener('resize',setK);addEventListener('orientationchange',()=>setTimeout(setK,200))}
const Shelving=window.xvShelving, musicStation=window.xvMusic, Games=window.xvGames;
const E=(s)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function validImage(src){if(!src)return '';try{const u=new URL(src,location.href);return /^https:\/\/(images\.metahub\.space|image\.tmdb\.org)\//.test(u.href)||/^art\/(?:tt\d+(?:-wide)?\.jpg|after-hours\.jpg)$/.test(src)?src:''}catch{return ''}}
function image(m,load='lazy'){const src=validImage(m?.poster),backup=validImage(m?.localPoster);return src?`<img src="${E(src)}"${backup&&src!==backup?` data-poster-fallback="${E(backup)}"`:''} alt="${E(m.title)} cover" loading="${load}" decoding="async">`:`<span class="coverFallback">${E(m?.title)}</span>`}
document.addEventListener('error',e=>{const i=e.target;if(i instanceof HTMLImageElement&&i.dataset.posterFallback){i.src=i.dataset.posterFallback;delete i.dataset.posterFallback}},true);
function link(u,t){return `<a href="${E(u)}" target="_blank" rel="noopener noreferrer">${E(t)}</a>`}
function native(command,url){if(!TV)return '';try{return window.prompt('xv:'+command,url||'')||''}catch{return ''}}
const media={tt1727587:'sintel',tt1254207:'bunny'};
const localCopy={
 tt0460989:'As Ireland seeks independence, two brothers fight a guerrilla war against occupying forces.',
 tt0311113:'During the Napoleonic Wars, a bold Royal Navy captain pushes his ship and crew to their limits in pursuit of a formidable French warship.',
 tt5013056:'Allied soldiers surrounded by the German army are evacuated from Dunkirk during the Second World War.'
};
const base=[...(window.STOCK||[]),...(window.BARGAIN||[])].map(m=>({...m,desc:localCopy[m.id]||m.desc,...(media[m.id]?{media:media[m.id]}:{})}));
const featured=[...base.filter(m=>m.media),...base.filter(m=>m.s==='N'&&/^[\w-]{11}$/.test(m.trailer||''))];

let letter=S.read('letter',[]),trakt=S.read('trakt',[]),picks=S.read('picks',[]),traktPublic=S.read('traktPublic',[]),watching=S.read('watching',[]);
let genreIndex=S.read('genreIndexV1',{}),catalogue=[],letterShelf=[],traktShelf=[];
let cfg={music:25,effects:55,trailerVol:55,enabled:true,tvTrailers:true,detail:'auto',street:'auto',...S.read('config',{})};
window.xvScreen=()=>screen;
try{if(window.xvSafe){const b=document.getElementById('safeBadge');if(b)b.hidden=false}}catch{}
window.xvLockFps=()=>{if(window.xvSafe)return 30;let v='auto';try{v=localStorage.getItem('xvLock')||'auto'}catch{}return v==='60'?60:v==='30'?30:(TV?30:0)};   // frame lock: the Fire TV holds a steady 30 unless you pick 60
let hudT=0, screen='shop', state={}, previous=null, lastFocus=null, timer, joy={x:0,y:0,id:null}, touchCamera=null, touchWalk=null, touchLook=null, acc=0,t0=0,tStat=0,area='',targetKey='',clockKey='',wxKey='',grabbing=false, caseMesh=null;
let tvIndex=0, trailerPlayer=null,trailerReady=false,trailerChannel='', trailerPlay=false, wheelSeq=0,timerSpin;
let spk=[],audio,bus,musicGain,fxGain,pan,filter,beat=0,trackIndex=Math.max(0,Math.min(musicStation.tracks.length-1,cfg.track|0)),nextNote=0;
function audioInit(){
 try{
  if(!audio){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
   audio=new A();bus=audio.createGain();bus.gain.value=.65;musicGain=audio.createGain();musicGain.gain.value=0;fxGain=audio.createGain();fxGain.gain.value=cfg.effects/100;
   filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=4200;
   musicGain.connect(filter);spk=[];for(const [sx,sy] of world.speakers){const g=audio.createGain();g.gain.value=1/Math.sqrt(world.speakers.length)*1.5;let n=g;if(audio.createPanner){const pn=audio.createPanner();pn.panningModel='equalpower';pn.distanceModel='inverse';pn.refDistance=2.6;pn.rolloffFactor=1.15;pn.maxDistance=80;try{pn.positionX.value=sx;pn.positionY.value=1;pn.positionZ.value=sy}catch{pn.setPosition(sx,1,sy)}g.connect(pn);n=pn}filter.connect(g);n.connect(bus);spk.push(n)}
   if(!spk.length)filter.connect(bus);
   fxGain.connect(bus);bus.connect(audio.destination);try{window.xvStreet?.audio(audio,fxGain)}catch{}setInterval(musicBeat,25)
  }if(audio.state==='suspended')audio.resume().catch(()=>{})
 }catch{}
}
function tone(hz,dur,wave,gain,dst,offset=0){
 if(!audio||gain<=0)return;const t=audio.currentTime+offset,o=audio.createOscillator(),g=audio.createGain();
 o.frequency.value=hz;o.type=wave;g.gain.value=.0001;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.016);
 g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(dst);o.start(t);o.stop(t+dur+.008)
}
const hz=n=>440*2**((n-69)/12);
// sound effects for the arcade games: one-shots and a few self-fading loops (wind, fire, chainsaw grind)
const gameSfx=(()=>{
 let nbuf=null,drive=null;const loops={};
 const noise=()=>{if(!nbuf){nbuf=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}return nbuf};
 function nz(dur,type,f0,f1,q,gain,off=0){const t=audio.currentTime+off,s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();s.buffer=noise();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);if(f1!==f0)f.frequency.exponentialRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,gain),t+Math.min(.02,dur/3));g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(fxGain);s.start(t,Math.random());s.stop(t+dur+.02)}
 function sweep(f0,f1,dur,wave,gain,off=0,dst=null){const t=audio.currentTime+off,o=audio.createOscillator(),g=audio.createGain();o.type=wave;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(dst||fxGain);o.start(t);o.stop(t+dur+.02)}
 function dist(){if(!drive){drive=audio.createWaveShaper();const c=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/512-1;c[i]=Math.tanh(x*14)}drive.curve=c;const lp=audio.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2600;drive.connect(lp);lp.connect(fxGain);drive.out=lp}return drive}
 function guitar(f,dur,off,gain){const t=audio.currentTime+off,d=dist(),g=audio.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);g.connect(d);
  for(const m of [1,1.4983,2]){const o=audio.createOscillator();o.type='sawtooth';o.frequency.value=f*m;o.detune.value=(Math.random()-.5)*14;o.connect(g);o.start(t);o.stop(t+dur+.02)}}
 // loops: they fade themselves out unless refreshed every few frames
 const MAKE={
  wind(){const s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();s.buffer=noise();s.loop=true;f.type='bandpass';f.Q.value=.7;f.frequency.value=500;g.gain.value=0;s.connect(f);f.connect(g);g.connect(fxGain);s.start();return{g,f,vol:.22,fq:v=>300+v*2400}},
  fire(){const s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(),am=audio.createGain(),l=audio.createOscillator(),lg=audio.createGain();s.buffer=noise();s.loop=true;f.type='lowpass';f.frequency.value=1100;g.gain.value=0;am.gain.value=.6;l.type='sawtooth';l.frequency.value=23;lg.gain.value=.4;l.connect(lg);lg.connect(am.gain);l.start();s.connect(f);f.connect(am);am.connect(g);g.connect(fxGain);s.start();return{g,f,vol:.3,fq:v=>600+v*1200}},
  grind(){const g=audio.createGain(),m=audio.createGain(),l=audio.createOscillator(),lg=audio.createGain(),o=audio.createOscillator(),o2=audio.createOscillator(),s=audio.createBufferSource(),f=audio.createBiquadFilter(),sh=audio.createWaveShaper(),lp=audio.createBiquadFilter();
   // chainsaw: a buzzing saw pair chopped at ~40 Hz, over a ripping noise band
   const c=new Float32Array(512);for(let i=0;i<512;i++)c[i]=Math.tanh((i/256-1)*10);sh.curve=c;lp.type='lowpass';lp.frequency.value=3000;
   o.type='sawtooth';o.frequency.value=92;o2.type='sawtooth';o2.frequency.value=139;m.gain.value=.5;l.type='square';l.frequency.value=38;lg.gain.value=.5;l.connect(lg);lg.connect(m.gain);l.start();o.connect(m);o2.connect(m);o.start();o2.start();m.connect(sh);sh.connect(lp);lp.connect(g);
   s.buffer=noise();s.loop=true;f.type='bandpass';f.frequency.value=3200;f.Q.value=.9;s.connect(f);f.connect(g);s.start();g.gain.value=0;g.connect(fxGain);
   return{g,f,vol:.2,fq:v=>2400+v*2600,pitch:v=>{o.frequency.value=80+v*70;o2.frequency.value=(80+v*70)*1.5}}}
 };
 setInterval(()=>{if(!audio)return;const t=audio.currentTime;for(const k in loops){const v=loops[k];if(t>v.until)v.g.gain.setTargetAtTime(0,t,.06)}},100);
 function loop(name,level,x){const t=audio.currentTime;let v=loops[name];if(!v){if(!MAKE[name])return;v=loops[name]=MAKE[name]()}
  v.until=t+.22;v.g.gain.setTargetAtTime(Math.max(0,Math.min(1,level))*v.vol,t,.04);if(v.f)v.f.frequency.setTargetAtTime(v.fq(x??level),t,.05);if(v.pitch)v.pitch(level)}
 const ONE={
  riff(){const E=82.41,G=98,A=110,B=123.5,seq=[[E,.16,0],[E,.16,.2],[G,.16,.4],[E,.16,.6],[A,.16,.85],[G,.16,1.05],[E,.9,1.3]];
   for(const [f,d,o] of seq)guitar(f,d,o,.1);guitar(E*2,.9,1.3,.05);sweep(160,40,.5,'sine',.3);nz(.4,'lowpass',2200,200,.5,.16)},
  slam(){sweep(150,32,.5,'sine',.35);nz(.35,'lowpass',2500,150,.6,.22);sweep(900,200,.2,'sawtooth',.06)},
  whoosh(){nz(.45,'bandpass',300,3000,1.1,.14)},
  shake(){sweep(190,60,.14,'sine',.22);nz(.08,'bandpass',800,500,1,.06)},
  snip(){for(const o of [0,.1]){nz(.06,'highpass',5200,7500,.8,.14,o);sweep(3800,2600,.05,'triangle',.05,o)}},
  crumble(){nz(.9,'lowpass',500,110,.5,.18);for(let i=0;i<11;i++)nz(.1+Math.random()*.12,'bandpass',500+Math.random()*1100,180,2,.13,.04+i*.065+Math.random()*.03)},
  page(){nz(.36,'bandpass',800,4400,1.1,.15);nz(.12,'highpass',3200,3200,.5,.05,.24);nz(.08,'bandpass',2200,1200,1,.06,.4)},
  hit(i=1){sweep(2300,1500,.06,'square',.05*i);nz(.09,'bandpass',3800,1600,3,.12*i);sweep(140,70,.1,'triangle',.1*i)},
  clash(i=1){sweep(2600,1200,.18,'square',.04*i);nz(.2,'bandpass',4200,1200,2.5,.14*i);sweep(160,60,.15,'triangle',.12*i)},
  spark(){nz(.05,'highpass',6500,8000,.7,.07)},
  launch(){nz(.55,'bandpass',300,2600,1,.14);sweep(200,900,.4,'sawtooth',.05)},
  lock(){sweep(900,500,.04,'square',.08);sweep(420,300,.09,'square',.07,.05);nz(.06,'highpass',3000,3000,.7,.1)},
  ripPull(){for(let i=0;i<16;i++)nz(.025,'bandpass',2200+i*60,2600,5,.07,i*(.06-.0025*i));sweep(300,1500,.9,'sawtooth',.04)},
  ripSnap(){nz(.18,'highpass',2000,1500,.5,.16);sweep(1200,300,.25,'sawtooth',.08);sweep(130,50,.2,'sine',.18)},
  flick(){sweep(2100,1500,.06,'triangle',.08);nz(.1,'bandpass',2000,4200,2,.06)},
  impact(s=1){sweep(140,38,.3,'sine',.3*s);nz(.22,'lowpass',1000,180,.7,.22*s)},
  wow(){const t=audio.currentTime,o=audio.createOscillator(),f=audio.createBiquadFilter(),f2=audio.createBiquadFilter(),g=audio.createGain();
   o.type='sawtooth';o.frequency.setValueAtTime(170,t);o.frequency.exponentialRampToValueAtTime(330,t+.22);o.frequency.exponentialRampToValueAtTime(240,t+.62);o.frequency.exponentialRampToValueAtTime(190,t+.85);   // "waaa-ooow": pitch up, then settling down
   f.type='bandpass';f.Q.value=5;f.frequency.setValueAtTime(350,t);f.frequency.exponentialRampToValueAtTime(950,t+.22);f.frequency.exponentialRampToValueAtTime(520,t+.6);f.frequency.exponentialRampToValueAtTime(380,t+.85);   // vowel formant sweeping 'w-a-o-w'
   f2.type='bandpass';f2.Q.value=6;f2.frequency.setValueAtTime(900,t);f2.frequency.exponentialRampToValueAtTime(1500,t+.22);f2.frequency.exponentialRampToValueAtTime(900,t+.7);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.55,t+.08);g.gain.setValueAtTime(.55,t+.55);g.gain.exponentialRampToValueAtTime(.0001,t+.95);
   const mix=audio.createGain();mix.gain.value=.35;o.connect(f);o.connect(f2);f.connect(g);f2.connect(g);g.connect(mix);mix.connect(fxGain);o.start(t);o.stop(t+1);
   [1318,1568,2093,2637,3136].forEach((fq,i)=>tone(fq,.5,'sine',.05,fxGain,.12+i*.07));nz(1.6,'highpass',6500,5000,.5,.12);sweep(110,45,.35,'sine',.3);   /* cymbal crash and a boom under the reveal */nz(1,'bandpass',1800,2600,.7,.07,.15);sweep(90,40,.5,'sine',.22)},
  sizzle(){nz(1.3,'highpass',5200,3800,.5,.07);nz(.7,'bandpass',3000,2000,.9,.05);for(let i=0;i<30;i++){const k=1-i/34;nz(.02+Math.random()*.04,'highpass',3500+Math.random()*3500,5000,.7,(.05+Math.random()*.07)*k,i*.038+Math.random()*.03)}sweep(260,80,.25,'sine',.08)},
  drumroll(d=4.5){let tm=0,i=0;while(tm<d){const k=tm/d,gn=.03+.17*k*k;nz(.06,'bandpass',1700+Math.random()*700,1300,1.1,gn,tm);if(i%2)sweep(200,130,.09,'triangle',gn*.9,tm);tm+=1/(8+20*k)*(i%2?1.12:.88);i++}
   const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=58;g.gain.setValueAtTime(.002,t);g.gain.exponentialRampToValueAtTime(.2,t+d);g.gain.exponentialRampToValueAtTime(.0001,t+d+.25);o.connect(g);g.connect(fxGain);o.start(t);o.stop(t+d+.3)},
  paperDrop(){nz(.2,'bandpass',1900,800,1.2,.07);nz(.12,'highpass',4200,3000,.6,.04,.06)},
  rustle(){for(let i=0;i<9;i++)nz(.05,'bandpass',1500+Math.random()*2500,2000,2,.06,i*.045)},
  dartThrow(){nz(.3,'bandpass',900,5000,1.4,.12);sweep(1600,500,.25,'triangle',.04)},
  thunk(){sweep(220,80,.12,'sine',.3);nz(.07,'bandpass',2500,900,2,.14);sweep(3400,2800,.1,'triangle',.04,.02)},
  win(){[523,659,784,1047].forEach((f,i)=>tone(f,.16,'square',.06,fxGain,i*.09))},
  cast(){nz(.4,'bandpass',500,2600,1,.12);sweep(260,720,.28,'triangle',.05)},
  splash(){nz(.38,'lowpass',2800,300,.6,.2);sweep(520,150,.2,'sine',.14);for(let i=0;i<4;i++)nz(.05,'bandpass',1800+i*500,1200,3,.07,.05+i*.06)},
  plink(){sweep(900,1250,.05,'sine',.07);nz(.05,'bandpass',2400,1800,3,.05)},
  bite(){sweep(380,760,.09,'sine',.16);sweep(420,880,.09,'sine',.14,.13);tone(1480,.2,'triangle',.06,fxGain,.05)},
  hook(){nz(.06,'highpass',3500,3500,.7,.14);sweep(1000,260,.12,'square',.07);sweep(120,60,.12,'sine',.2)},
  reelclick(g=0){nz(.018,'bandpass',3200+g*600,3000,4,.05);sweep(1900+g*300,1300,.02,'square',.035)},
  reelin(){for(let i=0;i<22;i++){nz(.02,'bandpass',2600+i*45,2800,5,.05,i*.034);sweep(1500+i*30,1100,.018,'square',.025,i*.034)}sweep(500,1500,.75,'sawtooth',.022)},
  sink(){sweep(620,70,.65,'sine',.16);nz(.5,'lowpass',1800,160,.6,.1);for(let i=0;i<5;i++)sweep(320+Math.random()*260,150,.09,'sine',.05,.12+i*.1)},
  lost(){sweep(420,110,.45,'sawtooth',.06)},
  prize(){[784,988,1175,1568,1976].forEach((f,i)=>{tone(f,.2,'triangle',.08,fxGain,i*.075);tone(f*2,.14,'sine',.03,fxGain,i*.075+.01)});tone(2349,.7,'sine',.05,fxGain,.4);for(let i=0;i<8;i++)nz(.03,'highpass',6000,8000,.7,.04,.35+i*.05)},
  rtick(p=0){const q=Math.max(0,Math.min(1,p));sweep(1500-q*500,820-q*260,.045,'triangle',.07+q*.06);nz(.04,'bandpass',2600-q*900,1500,3,.1+q*.07);sweep(210-q*60,120,.06,'sine',.08+q*.06)},
  rfinal(){sweep(180,60,.3,'sine',.34);nz(.18,'bandpass',2200,700,2,.16);for(const [f,gn,d] of [[1318,.08,1.4],[1760,.05,1.1],[2637,.03,.9]])tone(f,d,'sine',gn,fxGain,.08)},
  ding(){for(const [f,gn,d] of [[1568,.09,1.5],[2349,.05,1.1],[3136,.03,.8]])tone(f,d,'sine',gn,fxGain)}
 };
 return (name,a,b)=>{try{audioInit();if(!audio||!fxGain)return;if(name==='loop'){loop(a,b);return}if(name==='loopx'){loop(a,b[0],b[1]);return}ONE[name]?.(a)}catch{}}
})();
function trackDisplay(){const track=musicStation.tracks[trackIndex];setupStatus('nowPlaying',`${track.name} · ${track.by} · ${track.bpm} BPM`)}
function trackNext(){trackIndex=(trackIndex+1)%musicStation.tracks.length;beat=0;trackDisplay()}
function musicBeat(){
 if(!audio||!cfg.enabled||document.hidden||screen==='stopped'||trailerPlay||(window.xvSpotify?.connected&&(window.xvSpotify.searching||window.xvSpotify.playing))||audio.state!=='running'){nextNote=0;return}
 if(nextNote<audio.currentTime)nextNote=audio.currentTime+.03;
 while(nextNote<audio.currentTime+.55){   // schedule half a second ahead on the audio clock, so a slow or stalled picture frame can never make the music stutter or drag
  if(beat>=384)trackNext();
  const track=musicStation.tracks[trackIndex], unit=15/track.bpm;
  for(const {pitch,duration,part,v} of musicStation.notes(track,beat++)){
   const seconds=unit*duration, t=Math.max(0,nextNote-audio.currentTime), g=v/127;
   if(part===9){
    if(pitch===36){tone(57,seconds,'sine',g*.29,musicGain,t);tone(115,.028,'sine',g*.10,musicGain,t)}
    else if(pitch===38){tone(186,seconds,'triangle',g*.14,musicGain,t);tone(1637,.035,'triangle',g*.043,musicGain,t)}
    else tone(pitch===42?1830:2245,seconds,'square',g*.028,musicGain,t);
   }else{
    tone(hz(pitch),seconds,['triangle','triangle','sine'][part],g*[.19,.30,.092][part],musicGain,t);
    if(part===0)tone(hz(pitch+12),seconds*.58,'sine',g*.046,musicGain,t)
   }
  }
  nextNote+=unit
 }
}
/* remember where you were standing so a page reload never drops you back at the entrance */
try{let raw=null;try{raw=localStorage.getItem('xvPos')}catch{}if(!raw){try{raw=JSON.stringify(JSON.parse(window.name||'{}').pos||null)}catch{}}const sv=JSON.parse(raw||'null');if(sv&&Date.now()-sv.t<864e5&&Number.isFinite(sv.x)&&Number.isFinite(sv.y)){Object.assign(world.p,{x:sv.x,y:sv.y,a:sv.a});if(sv.door&&world.toggleDoor&&!world.door())world.toggleDoor()}}catch{}
try{if(!/[?&]spawn=0/.test(location.search))world.teleport('$')}catch{}   // every launch starts at the computer by the tills (add ?spawn=0 to the address to keep your last spot)
try{window.xvSpotify?.on?.(()=>soundRefresh());setInterval(()=>{if(window.xvSpotify?.connected&&!document.hidden)window.xvSpotify.poll()},12000)}catch{}
function savePos(){const v={x:world.p.x,y:world.p.y,a:world.p.a,t:Date.now(),door:world.door()};try{localStorage.setItem('xvPos',JSON.stringify(v))}catch{}try{const o=JSON.parse(window.name||'null');const n=o&&o.xv===1?o:{xv:1};n.pos=v;window.name=JSON.stringify(n)}catch{}}
setInterval(()=>{if(typeof screen==='undefined'||screen!=='stopped')savePos()},1500);
// save everything the visitor has built (accounts, lists, picks, watching) whenever they leave or hide the app
function saveProfile(){try{S.write('letter',letter);S.write('trakt',trakt);S.write('picks',picks);S.write('traktPublic',traktPublic);S.write('watching',watching);S.write('genreIndexV1',genreIndex)}catch{}}
addEventListener('pagehide',()=>{savePos();saveProfile()});document.addEventListener('visibilitychange',()=>{if(document.hidden){savePos();saveProfile()}});

/* PS2 sounds around the centre TV: ambient menu drone, boot chime, menu blips, disc whirr. Only audible near the TV. */
const ps2Snd=(()=>{let built=false,padGain=null,lastT=0;
 function build(){if(built||!audio||!fxGain)return;built=true;padGain=audio.createGain();padGain.gain.value=0;
  const lp=audio.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;
  [[110,0],[164.8,3],[220.5,-4],[329.6,5]].forEach(([f,d],i)=>{const o=audio.createOscillator();o.type=i%2?'triangle':'sine';o.frequency.value=f;o.detune.value=d;const g=audio.createGain();g.gain.value=.05/(i+1);o.connect(g);g.connect(lp);o.start()});
  const lfo=audio.createOscillator(),lg=audio.createGain();lfo.frequency.value=.18;lg.gain.value=300;lfo.connect(lg);lg.connect(lp.frequency);lfo.start();
  lp.connect(padGain);padGain.connect(fxGain)}
 const ping=(f,dur,vol,delay=0,type='sine')=>{const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(padGain);o.start(t);o.stop(t+dur+.05)};
 const chime=()=>{const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(48,t);o.frequency.exponentialRampToValueAtTime(96,t+2.6);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.35,t+2.2);g.gain.exponentialRampToValueAtTime(.0001,t+4);o.connect(g);g.connect(padGain);o.start(t);o.stop(t+4.1);
  for(let i=0;i<9;i++)ping(660*Math.pow(1.5,i%4)*(1+i*.01),1.6,.05,.5+i*.22);ping(1318.5,2.2,.12,2.7);ping(1760,2.6,.09,2.75);ping(2637,1.8,.05,2.8)};
 const whirr=()=>{const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type='sawtooth';o.frequency.setValueAtTime(90,t);o.frequency.linearRampToValueAtTime(260,t+1.4);o.frequency.linearRampToValueAtTime(120,t+2.6);const lp=audio.createBiquadFilter();lp.type='lowpass';lp.frequency.value=420;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.05,t+.5);g.gain.linearRampToValueAtTime(.0001,t+2.8);o.connect(lp);lp.connect(g);g.connect(padGain);o.start(t);o.stop(t+2.9)};
 function tick(){if(!audio||!fxGain||document.hidden)return;build();if(!built)return;
  const d=Math.hypot(p.x-11.5,p.y-12.0),near=Math.max(0,1-d/5.5),lvl=near*near;
  padGain.gain.setTargetAtTime(screen==='shop'?lvl:0,audio.currentTime,.25);
  const T=world.ps2Time?.()??0;
  if(lvl>.03&&screen==='shop'){
   if(T<lastT-5)chime();
   if(lastT<5&&T>=5)ping(520,.5,.07);
   if(lastT<14.5&&T>=14.5){ping(880,.14,.1);ping(1175,.2,.08,.1)}
   if(lastT<24&&T>=24){ping(740,.16,.1);ping(988,.22,.09,.1);whirr()}
  }
  lastT=T}
 return {tick}})();
setInterval(()=>{try{ps2Snd.tick()}catch{}},120);
/* ---- room tone: tube-light buzz everywhere, an old beige PC humming by the tills ---- */
const roomHum=(()=>{let built=false,tube=null,pc=null,fan=null;
 function build(){if(built||!audio||!fxGain)return;built=true;
  // 50 Hz mains means a 100 Hz buzz plus harmonics, with a slightly unsteady ballast
  tube=audio.createGain();tube.gain.value=0;const tl=audio.createBiquadFilter();tl.type='lowpass';tl.frequency.value=1400;
  [[100,.5,'sawtooth'],[200,.22,'sawtooth'],[300,.12,'square'],[1200,.012,'sine']].forEach(([f,v,t],i)=>{const o=audio.createOscillator();o.type=t;o.frequency.value=f;o.detune.value=i*2;const g=audio.createGain();g.gain.value=v*.00175;o.connect(g);g.connect(tl);o.start()});
  const fl=audio.createOscillator(),fg=audio.createGain();fl.frequency.value=7.3;fg.gain.value=.0002;fl.connect(fg);fg.connect(tube.gain);fl.start();
  tl.connect(tube);tube.connect(fxGain);
  // old PC: transformer hum, whining fan and a hard-drive tick
  pc=audio.createGain();pc.gain.value=0;const pl=audio.createBiquadFilter();pl.type='lowpass';pl.frequency.value=700;
  [[50,.9],[100,.5],[150,.18]].forEach(([f,v])=>{const o=audio.createOscillator();o.type='sine';o.frequency.value=f;const g=audio.createGain();g.gain.value=v*.03;o.connect(g);g.connect(pl);o.start()});
  const buf=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const ns=audio.createBufferSource();ns.buffer=buf;ns.loop=true;const bp=audio.createBiquadFilter();bp.type='bandpass';bp.frequency.value=520;bp.Q.value=.8;fan=audio.createGain();fan.gain.value=.012;ns.connect(bp);bp.connect(fan);fan.connect(pc);ns.start();
  pl.connect(pc);pc.connect(fxGain)}
 let nextTick=0;
 function disk(){const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain(),f=audio.createBiquadFilter();o.type='square';o.frequency.value=180+Math.random()*60;f.type='bandpass';f.frequency.value=1300;g.gain.setValueAtTime(.02,t);g.gain.exponentialRampToValueAtTime(.0001,t+.025);o.connect(f);f.connect(g);g.connect(pc);o.start(t);o.stop(t+.03)}
 function tick(){if(!audio||!fxGain||document.hidden)return;build();if(!built)return;
  const inShop=screen==='shop',t=audio.currentTime;
  const d=Math.hypot(p.x-22.5,p.y-3.6),near=Math.max(0,1-d/4.5),lvl=near*near;
  tube.gain.setTargetAtTime(inShop?1:.3,t,.4);
  pc.gain.setTargetAtTime(inShop?lvl*lvl*1.3:0,t,.25);
  if(inShop&&lvl>.05&&t>nextTick){disk();nextTick=t+1.5+Math.random()*7}}
 return {tick}})();
setInterval(()=>{try{roomHum.tick()}catch{}},150);
/* ---- claw machine attract mode: a spaceship / quasar power-up and power-down swell, quiet, only near the cabinet ---- */
const clawTune=(()=>{let out=null,next=0;const CYC=7.2;
 function build(){if(out||!audio||!fxGain)return;out=audio.createGain();out.gain.value=0;const lp=audio.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2600;lp.connect(out);out.connect(fxGain);out.lp=lp;next=audio.currentTime+.1}
 function swell(t){
  const lo=55,hi=880,up=2.6,hold=1.0,down=3.4,end=t+up+hold+down;
  const mk=(type,mul,vol)=>{const o=audio.createOscillator(),g=audio.createGain();o.type=type;
   o.frequency.setValueAtTime(lo*mul,t);o.frequency.exponentialRampToValueAtTime(hi*mul,t+up);o.frequency.setValueAtTime(hi*mul,t+up+hold);o.frequency.exponentialRampToValueAtTime(lo*mul*.8,end);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+up*.8);g.gain.setValueAtTime(vol,t+up+hold);g.gain.exponentialRampToValueAtTime(.0001,end);
   o.connect(g);g.connect(out.lp);o.start(t);o.stop(end+.05);return o};
  mk('sawtooth',1,.05);mk('sine',2,.07);mk('triangle',.5,.09);
  // quasar shimmer: a high detuned pair with a fast wobble that peaks at the top of the swell
  const sh=audio.createOscillator(),sg=audio.createGain(),lf=audio.createOscillator(),lg=audio.createGain();sh.type='sine';sh.frequency.setValueAtTime(600,t);sh.frequency.exponentialRampToValueAtTime(2400,t+up);sh.frequency.exponentialRampToValueAtTime(300,end);
  lf.frequency.value=11;lg.gain.value=.012;lf.connect(lg);sg.gain.setValueAtTime(.0001,t);sg.gain.exponentialRampToValueAtTime(.03,t+up);sg.gain.exponentialRampToValueAtTime(.0001,end);lg.connect(sg.gain);sh.connect(sg);sg.connect(out.lp);sh.start(t);sh.stop(end+.05);lf.start(t);lf.stop(end+.05)}
 function tick(){if(!audio||!fxGain||document.hidden)return;build();if(!out)return;
  const d=Math.hypot(p.x-5.5,p.y-2.6),near=Math.max(0,1-d/6.5),lvl=near*near*near;
  out.gain.setTargetAtTime(screen==='shop'?lvl*.6:0,audio.currentTime,.3);
  if(lvl<.01){next=Math.max(next,audio.currentTime+.1);return}
  while(next<audio.currentTime+.4){swell(next);next+=CYC}}
 return {tick}})();
setInterval(()=>{try{clawTune.tick()}catch{}},120);
/* ---- neon OPEN LATE sign: a quiet mains buzz that follows the flicker, louder as you get close ---- */
const neonBuzz=(()=>{let out=null,o1=null,o2=null,last=1;
 function build(){if(out||!audio||!fxGain)return;out=audio.createGain();out.gain.value=0;const lp=audio.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1500;lp.Q.value=2;lp.connect(out);out.connect(fxGain);
  o1=audio.createOscillator();o1.type='sawtooth';o1.frequency.value=100;const g1=audio.createGain();g1.gain.value=.5;o1.connect(g1);g1.connect(lp);o1.start();
  o2=audio.createOscillator();o2.type='square';o2.frequency.value=200.6;const g2=audio.createGain();g2.gain.value=.16;o2.connect(g2);g2.connect(lp);o2.start()}
 function tick(){if(!audio||!fxGain||document.hidden||!world.neonState)return;build();if(!out)return;
  const st=world.neonState(),d=Math.hypot(p.x-13.5,p.y-2.1),near=Math.max(0,1-d/8),lvl=near*near;
  out.gain.setTargetAtTime(screen==='shop'?lvl*.018*(st.on?.7+.3*st.hum:.12):0,audio.currentTime,.02);
  if(st.on!==last){last=st.on;if(screen==='shop'&&lvl>.02){tone(st.on?3200:1900,.025,'square',.02*lvl,fxGain);tone(110,.05,'sawtooth',.025*lvl,fxGain)}}}
 return {tick}})();
setInterval(()=>{try{neonBuzz.tick()}catch{}},45);
/* ---- Coke fridge: a compressor motor hum and a rattling fan, louder as you walk up to it, with the odd thermostat click ---- */
const fridgeFan=(()=>{let out=null,fan=null,next=0;
 function build(){if(out||!audio||!fxGain)return;out=audio.createGain();out.gain.value=0;
  const lp=audio.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;lp.connect(out);out.connect(fxGain);
  [[50,.9],[100,.45],[150,.12]].forEach(([f,v])=>{const o=audio.createOscillator();o.type='sine';o.frequency.value=f;const g=audio.createGain();g.gain.value=v*.5;o.connect(g);g.connect(lp);o.start()});
  const buf=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const ns=audio.createBufferSource();ns.buffer=buf;ns.loop=true;const bp=audio.createBiquadFilter();bp.type='bandpass';bp.frequency.value=420;bp.Q.value=.7;
  fan=audio.createGain();fan.gain.value=.9;const lf=audio.createOscillator(),lg=audio.createGain();lf.frequency.value=23;lg.gain.value=.25;lf.connect(lg);lg.connect(fan.gain);lf.start();   // blade flutter
  ns.connect(bp);bp.connect(fan);fan.connect(lp);ns.start()}
 function click(t,l){const o=audio.createOscillator(),g=audio.createGain();o.type='square';o.frequency.value=140;g.gain.setValueAtTime(.05*l,t);g.gain.exponentialRampToValueAtTime(.0001,t+.03);o.connect(g);g.connect(fxGain);o.start(t);o.stop(t+.04)}
 function tick(){if(!audio||!fxGain||document.hidden)return;build();if(!out)return;
  const d=Math.hypot(p.x-24.5,p.y-2.6),near=Math.max(0,1-d/7),lvl=near*near,t=audio.currentTime;
  out.gain.setTargetAtTime(screen==='shop'?lvl*.075:0,t,.3);
  if(screen==='shop'&&lvl>.1&&t>next){click(t,lvl);next=t+6+Math.random()*14}}
 return {tick}})();
setInterval(()=>{try{fridgeFan.tick()}catch{}},150);
/* ---- quiet footsteps: a soft low thud and a faint scuff, alternating feet, very low in the mix ---- */
let footFoot=0;
window.xvStep=function(room){
 try{if(!audio||!fxGain||(!room&&screen!=='shop'))return;const t=audio.currentTime,side=(footFoot^=1)?1:-1,out=audio.createGain();out.gain.value=1;
  const pan=audio.createStereoPanner?audio.createStereoPanner():null;if(pan){pan.pan.value=side*.12;out.connect(pan);pan.connect(fxGain)}else out.connect(fxGain);
  const o=audio.createOscillator(),og=audio.createGain();o.type='sine';o.frequency.setValueAtTime(95+side*6,t);o.frequency.exponentialRampToValueAtTime(48,t+.09);
  og.gain.setValueAtTime(.0001,t);og.gain.exponentialRampToValueAtTime(.05,t+.008);og.gain.exponentialRampToValueAtTime(.0001,t+.11);o.connect(og);og.connect(out);o.start(t);o.stop(t+.12);
  const buf=audio.createBuffer(1,Math.floor(audio.sampleRate*.08),audio.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const ns=audio.createBufferSource(),f=audio.createBiquadFilter(),ng=audio.createGain();ns.buffer=buf;f.type='lowpass';f.frequency.value=700+Math.random()*250;
  ng.gain.setValueAtTime(.022,t);ng.gain.exponentialRampToValueAtTime(.0001,t+.07);ns.connect(f);f.connect(ng);ng.connect(out);ns.start(t)
 }catch{}};
/* ---- coffee slurp: a bandpassed noise sucked up through a narrowing gap, a gulp, and a little "ahh" */
function slurpSfx(){
 try{if(!audio||!fxGain)return;const t=audio.currentTime,out=audio.createGain();out.gain.value=1;out.connect(fxGain);
  const buf=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const ns=audio.createBufferSource(),bp=audio.createBiquadFilter(),g=audio.createGain(),wob=audio.createOscillator(),wg=audio.createGain();
  ns.buffer=buf;bp.type='bandpass';bp.Q.value=7;bp.frequency.setValueAtTime(500,t);bp.frequency.exponentialRampToValueAtTime(2300,t+.5);bp.frequency.exponentialRampToValueAtTime(1500,t+.85);
  wob.frequency.value=34;wg.gain.value=.05;wob.connect(wg);wg.connect(g.gain);   // bubbly sputter
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.2,t+.12);g.gain.setValueAtTime(.2,t+.6);g.gain.exponentialRampToValueAtTime(.0001,t+.9);
  ns.connect(bp);bp.connect(g);g.connect(out);ns.start(t);ns.stop(t+1);wob.start(t);wob.stop(t+1);
  const o=audio.createOscillator(),og=audio.createGain();o.type='sine';o.frequency.setValueAtTime(190,t+1.05);o.frequency.exponentialRampToValueAtTime(70,t+1.2);   // gulp
  og.gain.setValueAtTime(.0001,t+1.05);og.gain.exponentialRampToValueAtTime(.28,t+1.08);og.gain.exponentialRampToValueAtTime(.0001,t+1.25);o.connect(og);og.connect(out);o.start(t+1.05);o.stop(t+1.3);
  const a=audio.createOscillator(),ag=audio.createGain(),af=audio.createBiquadFilter();a.type='sawtooth';a.frequency.setValueAtTime(210,t+1.5);a.frequency.exponentialRampToValueAtTime(150,t+2);
  af.type='bandpass';af.frequency.value=800;af.Q.value=2;ag.gain.setValueAtTime(.0001,t+1.5);ag.gain.exponentialRampToValueAtTime(.05,t+1.65);ag.gain.exponentialRampToValueAtTime(.0001,t+2.05);a.connect(af);af.connect(ag);ag.connect(out);a.start(t+1.5);a.stop(t+2.1)
 }catch{}}
window.xvSlurp=slurpSfx;
/* ---- the Twin Peaks rune: a backwards-sounding swell, glassy detuned bells and a low drone, none of it quite in tune ---- */
function runeSfx(soft){
 try{if(!audio||!fxGain)return;const t=audio.currentTime,k=soft?.35:1,end=t+(soft?1.8:3.4),out=audio.createGain();out.gain.value=1;out.connect(fxGain);
  const lp=audio.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(500,t);lp.frequency.exponentialRampToValueAtTime(3200,t+1.6);lp.frequency.exponentialRampToValueAtTime(400,end);lp.connect(out);
  const env=(g,peak,at,dec)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak*k,t+at);g.gain.exponentialRampToValueAtTime(.0001,t+dec)};
  [[55,.12],[82.9,.07]].forEach(([f,v])=>{const o=audio.createOscillator(),g=audio.createGain(),lf=audio.createOscillator(),lg=audio.createGain();o.type='sine';o.frequency.value=f;lf.frequency.value=5.2;lg.gain.value=f*.012;lf.connect(lg);lg.connect(o.frequency);env(g,v,1.4,end-t);o.connect(g);g.connect(lp);o.start(t);lf.start(t);o.stop(end+.1);lf.stop(end+.1)});
  [[659,.03],[988.4,.022],[1318.5,.016],[1760,.01]].forEach(([f,v],i)=>{const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=f*(1+(i%2?.011:-.008));g.gain.setValueAtTime(.0001,t+.4+i*.25);g.gain.exponentialRampToValueAtTime(v*k,t+.5+i*.25);g.gain.exponentialRampToValueAtTime(.0001,end);o.connect(g);g.connect(lp);o.start(t+.4+i*.25);o.stop(end+.1)});
  const buf=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const ns=audio.createBufferSource(),bp=audio.createBiquadFilter(),ng=audio.createGain();ns.buffer=buf;bp.type='bandpass';bp.Q.value=4;bp.frequency.setValueAtTime(260,t);bp.frequency.exponentialRampToValueAtTime(2600,t+1.5);
  ng.gain.setValueAtTime(.0001,t);ng.gain.exponentialRampToValueAtTime(.06*k,t+1.45);ng.gain.exponentialRampToValueAtTime(.0001,t+1.6);ns.connect(bp);bp.connect(ng);ng.connect(out);ns.start(t);ns.stop(t+1.7)   // reversed-cymbal breath
 }catch{}}
// someone is quietly typing at the store terminal now and then, with a soft beep every so often
const termTyping=(()=>{let next=0,burst=0,clicks=0,nb=0,nbuf=null;
 function click(t,lvl){if(!nbuf){nbuf=audio.createBuffer(1,audio.sampleRate*.02|0,audio.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)}
  const s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();s.buffer=nbuf;f.type='bandpass';f.frequency.value=1800+Math.random()*1800;f.Q.value=1.2;g.gain.value=lvl*(.05+Math.random()*.04);s.connect(f);f.connect(g);g.connect(fxGain);s.start(t)}
 function tick(){if(!audio||!fxGain||document.hidden||screen!=='shop')return;
  const d=Math.hypot(p.x-22.48,p.y-3.5),lvl=Math.max(0,1-d/7);if(lvl<.02)return;const now=audio.currentTime,l2=lvl*lvl;
  if(now<next)return;
  if(burst<=0){burst=4+Math.random()*10|0;next=now+4+Math.random()*7;clicks=0;nb++;
   if(nb%4===0)tone(1320,.07,'sine',.03*l2,fxGain,.35+burst*.11)}   // little "bip" when the line is finished
  let t=now;for(let i=0;i<burst;i++){t+=.07+Math.random()*.16;click(t,l2)}burst=0}
 return {tick}})();
setInterval(()=>{try{termTyping.tick()}catch{}},250);



function soundRefresh(){
 if(!audio)return;
 const pairs=world.speakers.map(([x,y])=>[x-p.x,y-p.y,Math.hypot(x-p.x,y-p.y)]).sort((a,b)=>a[2]-b[2]),[dx,dy,d]=pairs[0];
 const sp=window.xvSpotify,spotOn=!!(sp&&sp.connected&&(sp.searching||sp.playing)),quiet=cfg.enabled&&!trailerPlay&&!spotOn&&!document.hidden&&screen!=='stopped'?1:0;
 musicGain.gain.setTargetAtTime((cfg.music/100)*quiet*.95,audio.currentTime,.16);
 fxGain.gain.setTargetAtTime(cfg.effects/100,audio.currentTime,.05);
 try{window.xvStreet?.enabled(cfg.effects>0&&cfg.enabled);window.xvStreet?.mute(!cfg.effects)}catch{}
 filter.frequency.setTargetAtTime(Math.max(950,4800-d*240),audio.currentTime,.2);
 try{const L=audio.listener,t=audio.currentTime,fx=Math.cos(p.a),fz=Math.sin(p.a);if(L.positionX){L.positionX.setTargetAtTime(p.x,t,.05);L.positionY.setTargetAtTime(.5,t,.05);L.positionZ.setTargetAtTime(p.y,t,.05);L.forwardX.setTargetAtTime(fx,t,.05);L.forwardY.setTargetAtTime(0,t,.05);L.forwardZ.setTargetAtTime(fz,t,.05);L.upX.setTargetAtTime(0,t,.05);L.upY.setTargetAtTime(1,t,.05);L.upZ.setTargetAtTime(0,t,.05)}else{L.setPosition(p.x,.5,p.y);L.setOrientation(fx,0,fz,0,1,0)}}catch{}
}
function kazoo(){
 audioInit();if(!audio||!fxGain)return;const notes=[[67,.16],[67,.16],[67,.16],[72,.5],[71,.14],[71,.14],[71,.14],[76,.6]];let t=0;
 for(const [n,d] of notes){
  const o=audio.createOscillator(),lfo=audio.createOscillator(),lg=audio.createGain(),bp=audio.createBiquadFilter(),g=audio.createGain(),st=audio.currentTime+t;
  o.type='sawtooth';o.frequency.value=hz(n+12);lfo.frequency.value=26;lg.gain.value=14;lfo.connect(lg);lg.connect(o.frequency);
  bp.type='bandpass';bp.frequency.value=1500;bp.Q.value=2.2;
  g.gain.setValueAtTime(.0001,st);g.gain.exponentialRampToValueAtTime(.32,st+.02);g.gain.setValueAtTime(.3,st+d*.8);g.gain.exponentialRampToValueAtTime(.0001,st+d);
  o.connect(bp);bp.connect(g);g.connect(fxGain);o.start(st);lfo.start(st);o.stop(st+d+.02);lfo.stop(st+d+.02);t+=d*1.05
 }
}
function celebrate(){
 try{kazoo()}catch{}
 const cv=document.createElement('canvas');cv.id='confetti';cv.width=innerWidth;cv.height=innerHeight;document.body.appendChild(cv);
 const c=cv.getContext('2d'),cols=['#ff4d6d','#ffd23f','#3bceac','#4cc9f0','#b388ff','#ff9f1c'];
 const ps=Array.from({length:150},()=>({x:Math.random()*cv.width,y:-Math.random()*cv.height*.6,vx:(Math.random()-.5)*160,vy:120+Math.random()*260,r:Math.random()*6,vr:(Math.random()-.5)*12,w:6+Math.random()*7,h:4+Math.random()*6,c:cols[Math.random()*cols.length|0]}));
 let last=performance.now(),life=0;
 (function tick(now){const dt=Math.min(.05,(now-last)/1000);last=now;life+=dt;c.clearRect(0,0,cv.width,cv.height);
  for(const q of ps){q.x+=q.vx*dt+Math.sin(life*3+q.r)*30*dt;q.y+=q.vy*dt;q.r+=q.vr*dt;c.save();c.translate(q.x,q.y);c.rotate(q.r);c.fillStyle=q.c;c.globalAlpha=Math.max(0,Math.min(1,(4.2-life)));c.fillRect(-q.w/2,-q.h/2,q.w,q.h*Math.abs(Math.cos(q.r*2)+.2));c.restore()}
  if(life<4.2)requestAnimationFrame(tick);else cv.remove()})(last)
}
function sfx(hi=true){audioInit();if(audio)tone(hi?460:175,.11,'triangle',.13,fxGain)}
document.addEventListener('visibilitychange',()=>{if(document.hidden){keyMap.clear();audio?.suspend()}else if(audio&&!trailerPlay&&screen!=='stopped')audio.resume().catch(()=>{});soundRefresh();if(!document.hidden&&screen==='shop'){world.draw();updateHUD(true)}});
/* unlock audio on the very first touch / key / click anywhere (browsers refuse sound before a gesture), and keep trying until it is running */
{const evs=['pointerdown','pointerup','touchstart','touchend','mousedown','mouseup','keydown','keyup','click','wheel'];
 const unlock=()=>{if(screen==='stopped')return;try{audioInit();if(audio){if(audio.state!=='running')audio.resume().catch(()=>{});try{const b=audio.createBuffer(1,1,22050),s=audio.createBufferSource();s.buffer=b;s.connect(audio.destination);s.start(0)}catch{}
   if(audio.state==='running'){soundRefresh();evs.forEach(e=>removeEventListener(e,unlock,true))}}}catch{}};
 evs.forEach(e=>addEventListener(e,unlock,{capture:true,passive:true}));window.xvUnlock=unlock;
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&audio&&audio.state!=='running')audio.resume().catch(()=>{})})}
function toneOnGesture(){if(screen!=='stopped'){audioInit();soundRefresh()}}
function message(s){const t=$('tip');t.replaceChildren();const sp=document.createElement('span');sp.className='tipText';sp.textContent=s;const x=document.createElement('button');x.type='button';x.className='tipX';x.setAttribute('aria-label','Close message');x.textContent='×';
 const shut=()=>{clearTimeout(timer);t.classList.remove('on')};x.onclick=e=>{e.stopPropagation();e.preventDefault();shut()};x.onpointerdown=e=>e.stopPropagation();
 t.append(sp,x);t.classList.add('on');clearTimeout(timer);timer=setTimeout(shut,Math.max(3500,String(s).length*70))}
const rawCatalogue=()=>S.dedupe([...base,...letter,...trakt,...traktPublic,...watching]);
const genreHint=m=>genreIndex[S.getId(m)]||genreIndex[`${m.type}:tmdb:${m.tmdb}`];
const titleRecord=m=>S.lookup(m,genreHint(m)?.id);
function labelMovie(m){const hint=genreHint(m),record=S.lookup(m,hint?.id);return Shelving.labels(S.cacheMovie(m,record),record?.genre?.genres?.length?record.genre:hint)}
// Genre bays inherit whatever the catalogue happens to hold, so quiet genres end
// up with two titles on a six-wide shelf. Top thin bays up from busy bays using
// films that genuinely carry that genre, so every aisle reads like it is stocked.
function rebalance(){
 const by={};
 for(const m of catalogue)(by[m.displayShelf]??=[]).push(m);
 const skip=new Set(['L','T','b']);
 const thin=Object.entries(by).filter(([k,v])=>!skip.has(k)&&v.length<7);
 const rich=Object.entries(by).filter(([k,v])=>!skip.has(k)&&v.length>13).sort((a,b)=>b[1].length-a[1].length);
 for(const [code,list] of thin){
  let need=7-list.length;
  for(const [,pool] of rich){
   for(let i=pool.length-1;i>=0&&need>0;i--){
    const m=pool[i];
    if(m.displayShelf===code||!m.shelves?.includes(code))continue;
    pool.splice(i,1);m.displayShelf=code;list.push(m);need--;
   }
  }
 }
}
// The five extra bays on the low-x side hold curated shelves instead of genres: each borrows films from busy genre bays.
const SPECIAL_BAYS=[
 ['c',m=>(+m.year||0)>=2015],
 ['e',m=>(+m.year||0)>=1980&&(+m.year||0)<2000],
 ['d',m=>(+m.year||0)>=2000&&(+m.year||0)<2010],
 ['f',m=>parseFloat(m.rating)>=7.8],
 ['i',m=>m.type!=='series'&&parseInt(m.runtime,10)>=40&&parseInt(m.runtime,10)<100]
];
// the Biography and Unclassified bays are gone: their films shelve under History and Drama
function retireBays(){for(const m of catalogue){if(m.displayShelf==='%')m.displayShelf='B';else if(m.displayShelf==='&')m.displayShelf='D'}}
function fillSpecial(){
 const skip=new Set(['L','T','b','&',...SPECIAL_BAYS.map(x=>x[0])]),count={};
 for(const m of catalogue)count[m.displayShelf]=(count[m.displayShelf]||0)+1;
 for(const [code,test] of SPECIAL_BAYS){
  let need=24;
  for(const m of catalogue){
   if(need<=0)break;
   const from=m.displayShelf;
   if(skip.has(from)||count[from]<=9||m.type==='series'||!test(m))continue;
   count[from]--;m.displayShelf=code;need--;
  }
 }
}
/* Stand-up cut-outs in the shop are made from the films liked on Letterboxd (the bundled export plus any
   liked-films CSV the user imports). world.js die-cuts each poster automatically. */
let cutTimer=0,cutSig='',likedSeed=null;
function likedFilms(){
 if(likedSeed===null){likedSeed=[];try{if(window.XV_LB?.['Liked films'])likedSeed=S.importCsv(window.XV_LB['Liked films'],'Liked films.csv')}catch(e){}}
 const mine=letter.filter(m=>/like/i.test(m.sourceNote||''));
 return S.dedupe([...likedSeed,...mine]).map(m=>catalogue.find(x=>S.sameMovie(x,m))||m)
}
function refreshCutouts(){
 try{
  const films=likedFilms().filter(m=>m.poster||m.localPoster),sig=films.length+':'+films.slice(0,16).map(S.getId).join(',');
  if(sig===cutSig)return;cutSig=sig;world.setCutouts?.(films)
 }catch(e){console.warn('Cut-outs',e)}
}
function scheduleCutouts(){clearTimeout(cutTimer);cutTimer=setTimeout(refreshCutouts,350)}
let revStamp=0;
window.xvShelfLive=()=>!!(S.tmdbKey()||(letter&&letter.length)||(trakt&&trakt.length)||window.xvSpotify?.connected);
function store(){
 revStamp++;
 const builtIn=new Set(base.map(S.getId));
 catalogue=S.dedupe(rawCatalogue().map(m=>{
  const entry=labelMovie(m);return {...entry,displayShelf:m.s==='b'?'b':!builtIn.has(S.getId(m))&&entry.shelf==='&'?m.source==='Letterboxd'?'L':m.source==='Trakt'?'T':'&':entry.shelf}
 }));
 letterShelf=S.dedupe(letter).map(labelMovie);traktShelf=S.dedupe(trakt).map(labelMovie);
 retireBays();rebalance();fillSpecial();
 world.setStock(catalogue);
 scheduleCutouts();
 stockTvReel();
 if(screen==='shelf'&&state.items)state.items=state.items.map(m=>catalogue.find(x=>sameMovie(x,m))||m)
}
// The four shop televisions loop a silent trailer reel drawn from whatever is
// actually on the shelves, so the screens always match the catalogue.
function stockTvReel(){
 const reel=catalogue.filter(m=>m.type==='movie'&&(m.db?.backdrop||m.bg)).slice(0,60);
 const start=reel.findIndex(m=>m.s==='N'||/new release/i.test(m.sourceNote||''));
 const ordered=start>0?[...reel.slice(start),...reel.slice(0,start)]:reel;
 world.setTrailers?.(ordered,true)
}
store();world.setOptions(cfg.detail,cfg.street);
function focusSoon(kind){
 requestAnimationFrame(()=>{const first=kind==='case'?panel.querySelector('#caseOpen'):kind==='shelf'?panel.querySelector(`[data-shelf-item="${state.index||0}"]`)||panel.querySelector('.panelBody button'):kind==='directory'?panel.querySelector('[data-go]'):kind==='synopsis'?panel.querySelector('#fullText'):kind==='trailer'?panel.querySelector('[data-action="playTrailer"]:enabled')||panel.querySelector('.close'):['remoteMenu','games','ipod','collections','vote','claw','basket','battle','chance','quit','stopped','browse'].includes(kind)?panel.querySelector('.panelBody button'):panel.querySelector('.close');
  if(overlay.hidden||screen!==kind)return;(first||panel.querySelector('button'))?.focus({preventScroll:kind!=='shelf'})
 })
}
function show(kind,options={},remember=false,returnTo=null){
 window.xvRedRoom?.stop();
 grabbing=false;overlay.classList.remove('taking');
 if(screen==='shop')lastFocus=document.activeElement;
 if(remember&&screen!=='shop')previous={kind:screen,state,previous};else previous=returnTo;
 if(screen==='trailer')stopTrailer();
 Games?.stop&&document.querySelectorAll('canvas').forEach(c=>{if(c.id==='battleCanvas'||c.id==='clawCanvas'||c.id==='coinCanvas'||c.id==='inspectCanvas'||c.id==='fishCanvas')Games.stop(c)});fishRig=null;stopSpinMeter();
 screen=kind;state=options;caseMesh=null;keyMap.clear();resetJoy();overlay.hidden=false;$('shell').inert=true;
 paint(true);focusSoon(kind);
}
function back(){if($('tip')?.classList.contains('on')&&screen==='shop'){clearTimeout(timer);$('tip').classList.remove('on');return}
 if(screen==='shop'){show('basket');return}
 if(screen==='stopped')return;
 if(screen==='ipod'&&window.xvIpodBack?.())return;
 if(screen==='case'&&state.open){toggleCase();return}
 if(previous){
  const prev=previous,action=screen==='qr'?({tmdb:'qrTmdb',letter:'qrLetter',traktApp:'qrTraktApp',trakt:'qrTrakt'}[state.service]):'';
  show(prev.kind,prev.state,false,prev.previous);
  if(action&&prev.kind==='settings')requestAnimationFrame(()=>{if(screen==='settings')(panel.querySelector(`[data-action="${action}"]`)||(action==='qrTrakt'?$('traktLink'):null))?.focus()});
  return
 }
 if(screen==='trailer')stopTrailer();if(screen==='wheel')clearTimeout(timerSpin);
 returnShop();
}
function returnShop(){basketFromTV=false;clearTimeout(window.xvThemeT);window.xvThemeFor=null;window.xvRedRoom?.stop();screen='shop';state={};previous=null;caseMesh=null;grabbing=false;overlay.hidden=true;overlay.classList.remove('taking');$('shell').inert=false;body.classList.remove('stopped');panel.replaceChildren();keyMap.clear();if(!remote&&lastFocus?.isConnected)lastFocus.focus({preventScroll:true});world.draw();updateHUD(true);soundRefresh()}
function closeAll(){if(screen==='case')state.open=false;back()}
let gt=null,gtWanted=false;
function stopTimer(){if(gt){clearInterval(gt.iv);gt=null}}
function timerDraw(){
 if(!gt||!gt.el)return;const left=Math.max(0,gt.end-performance.now()),sec=Math.ceil(left/1000);
 gt.el.style.setProperty('--p',(left/(gt.sec*1000)).toFixed(3));gt.el.classList.toggle('low',sec<=3);gt.el.lastChild.textContent=sec+'s';
}
function timerTick(){
 if(!gt)return;if(screen!=='chance'&&screen!=='vote'){stopTimer();return}
 timerDraw();const sec=Math.ceil((gt.end-performance.now())/1000);
 if(sec!==gt.last&&sec>0){
  gt.last=sec;audioInit();if(audio){const low=sec<=3,tock=sec%2===0;tone(tock?760:980,low?.09:.045,low?'square':'triangle',low?.07:.04,fxGain);if(low)tone(tock?760:980,.05,'square',.03,fxGain,.12)}
 }
 if(sec<=0){
  const f=gt.onExpire;stopTimer();audioInit();if(audio){tone(150,.5,'sawtooth',.09,fxGain);tone(110,.5,'square',.05,fxGain,.05)}
  try{f&&f()}catch{}
 }
}
function gameTimer(out,key,sec,onExpire){
 gtWanted=true;const el=document.createElement('div');el.className='gameTimer';el.innerHTML='<i></i><b></b>';
 const host=out.querySelector('.voteStage')||out;host.prepend(el);
 if(!gt||gt.key!==key){stopTimer();gt={key,sec,end:performance.now()+sec*1000,last:-1,onExpire,el};gt.iv=setInterval(timerTick,100)}
 else{gt.el=el;gt.onExpire=onExpire}
 timerDraw();
}
function rpsStage(out,ids,moves,id,done,finish){
 // plays the bowling-alley reveal once; afterwards the plain text and buttons show
 const cv=document.createElement('canvas');cv.id='rpsCanvas';cv.setAttribute('aria-label','Rock paper scissors played out as a bowling alley animation. Tap to skip.');
 const host=out.querySelector('.voteStage')||out;host.insertBefore(cv,host.querySelector('h3')?.nextSibling||null);
 if(!Games?.rps){finish();return}
 const h=Games.rps(cv,{moves,sfx:gameSfx,onBeat:n=>{audioInit();if(!audio)return;
   if(n==='smash'){tone(90,.3,'sawtooth',.14,fxGain);tone(1700,.12,'square',.06,fxGain,.02);tone(2300,.1,'square',.05,fxGain,.08)}
   else if(n==='cover'){tone(260,.35,'triangle',.1,fxGain);tone(180,.4,'sine',.08,fxGain,.15)}
   else if(n==='shred'){for(let i=0;i<12;i++)tone(900+(i%2)*500,.05,'sawtooth',.045,fxGain,i*.07)}
   else if(n==='clash'){tone(500,.15,'square',.08,fxGain);tone(400,.2,'triangle',.08,fxGain,.05)}
   else if(n==='win'){[523,659,784,1047].forEach((f,i)=>tone(f,.14,'square',.06,fxGain,i*.09))}
   else if(n==='pins'){for(let i=0;i<9;i++)tone(300+Math.random()*500,.08,'triangle',.07,fxGain,i*.035);tone(70,.4,'sawtooth',.1,fxGain)}},
  onEnd:finish});
 cv.onclick=()=>h.skip();
}
function paint(resetScroll=false){
 const info={fish:['Bargain bin','Go fishing'],case:['Rental counter','Inspect DVD'],shelf:[state.code==='b'?'Clearance / Display only':state.code?'Shelf browser':'Store collection',world.sd[state.code]?.[0]||Shelving.lists[state.collection]?.[0]||state.label||'Store collection'],synopsis:['Rental counter','Full synopsis & details'],collections:['Branch 001','Collections'],inventory:['Store terminal / 01','Inventory'],wheel:['Store terminal / 02','Random movie wheel'],browse:['Back of the shop','Reviews & lists'],settings:['Windows 97','Control Panel — Store settings'],games:['Play together','Games & voting'],ipod:['By the tills','iPod'],redroom:['Somewhere else','The Red Room'],qr:['Account setup / Use your phone',qrInfo[state.service]?.title],directory:['Branch 001','Store directory'],trailer:['Channel 03 / On demand','Trailer TV'],remoteMenu:['Branch 001 / Dundalk','Store menu'],snacks:['Concession counter','Popcorn & snacks'],deal:['Window display',world.sd[state.code]?.[0]],vote:['Group rental / One remote','Movie night vote'],claw:['Arcade / Free play','Xtra-Grab claw machine'],basket:['Your basket','Basket'],battle:['Arcade / Arena','DVD spin battle'],chance:['Arcade / Chance',chance?.mode==='rps'?'Rock paper scissors':'Coin flip'],quit:['Branch 001','Quit the shop?'],stopped:['Branch 001 / See you next time','Shop closed']}[screen];
 if(!info)return;
 const old=panel.scrollTop;
 panel.dataset.screen=screen;overlay.classList.toggle('sky',screen==='shelf'||screen==='case');
 panel.innerHTML=`<header class="panelHead"><div><span class="eyebrow">${E(info[0])}</span><h2>${E(info[1])}</h2></div>${screen==='stopped'?'':`<button class="close" data-action="close">${previous?'← Back':'× Close'}</button>`}</header><div class="panelBody" id="content"></div>`;
 const fn={case:casePaint,shelf:shelfPaint,synopsis:synopsisPaint,collections:collectionPaint,inventory:inventoryPaint,wheel:wheelPaint,settings:settingsPaint,qr:qrPaint,directory:directoryPaint,trailer:trailerPaint,browse:browsePaint,remoteMenu:remotePaint,games:gamesPaint,ipod:ipodPaint,redroom:redroomPaint,snacks:snacksPaint,deal:dealPaint,vote:votePaint,claw:clawPaint,fish:fishPaint,basket:basketPaint,battle:battlePaint,chance:chancePaint,quit:quitPaint,stopped:quitPaint}[screen];
 gtWanted=false;fn($('content'));if(!gtWanted)stopTimer();panel.scrollTop=resetScroll?0:old
}
let ipodOff=null,roomEl=null;
function teleportRoom(){
 if(roomEl)return;closeAll();
 const el=roomEl=document.createElement('div');el.id='roomTake';
 el.innerHTML='<canvas id="roomCv" aria-label="A red curtained room with a zig-zag floor, statues and a cup of coffee"></canvas><div id="roomFlash"></div>';
 document.body.append(el);
 $('shell').inert=true;
 requestAnimationFrame(()=>el.classList.add('in'));
 window.xvRedRoom.start($('roomCv'),()=>wakeRoom(true));
 const Sp=window.xvSpotify;if(Sp?.connected)Sp.playQuery('Twin Peaks Red Room music').catch(()=>{});
}
function wakeRoom(){
 window.xvRedRoom?.stop();
 const el=roomEl;roomEl=null;
 const fin=()=>{el?.remove();$('shell').inert=false;returnShop();goTo('@');message('You wake up at the shop entrance.')};
 if(el){el.classList.add('out');setTimeout(fin,500)}else fin();
}
function redroomPaint(out){
 const Sp=window.xvSpotify;
 out.innerHTML=`<div class="redRoom"><canvas id="roomCv" aria-label="A red curtained room with a zig-zag floor, marble statues and a cup of coffee"></canvas><p id="roomHint">Walk with WASD / arrows (touch: drag on the left side to walk, right side to look). Walk up to the coffee on the little table; when you are standing at it you can drink it to wake up.</p><div class="actions"><button data-action="wake" class="primary" hidden>Drink the coffee (wake up)</button></div></div>`;
 window.xvRedRoom.onNear=n=>{const b=out.querySelector('[data-action="wake"]');if(b)b.hidden=!n};
 window.xvRedRoom.start($('roomCv'),()=>wakeRoom());
 const q='Twin Peaks Red Room music';
 if(Sp?.connected){Sp.playQuery(q).then(n=>{$('roomHint')&&($('roomHint').textContent=n?`Spotify: ${n}. Find the coffee on the table between the chairs to wake up.`:'Spotify could not find the music. Activate the coffee to wake up.')})}
 else $('roomHint').textContent+=' Connect Spotify in the PC settings and the music from the show will play here.';
}
/* iPod's own UI sounds: the wheel's tiny mechanical tick, a firmer centre-button click, soft blips */
function ipodSfx(kind,lvl=50){
 audioInit();if(!audio||!fxGain)return;const t=audio.currentTime;
 const click=(f,vol,len=.006,q=1.3,at=0)=>{const n=Math.ceil(audio.sampleRate*len),b=audio.createBuffer(1,n,audio.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.2);
  const s=audio.createBufferSource();s.buffer=b;const bp=audio.createBiquadFilter();bp.type='bandpass';bp.frequency.value=f;bp.Q.value=q;const g=audio.createGain();g.gain.value=vol;s.connect(bp);bp.connect(g);g.connect(fxGain);s.start(t+at)};
 const blip=(hz,d,vol,at=0)=>tone(hz,d,'sine',vol,fxGain,at);
 if(kind==='tick'){click(4200,.55,.004,1.6);blip(2600+lvl*8,.012,.035)}
 else if(kind==='press'){click(1900,.9,.012,1.1);blip(520,.05,.06);click(3200,.4,.004,1.4,.035)}
 else if(kind==='back'){click(1500,.8,.012,1.1);blip(380,.07,.06)}
 else if(kind==='skip'){click(2400,.7,.008,1.2);click(3000,.55,.005,1.4,.07);blip(700,.04,.05);blip(940,.05,.05,.07)}
 else if(kind==='open'){blip(587,.09,.05);blip(784,.09,.05,.08);blip(1175,.16,.045,.16)}
 else if(kind==='limit'){click(900,.7,.01,1);blip(220,.06,.05)}
}
function ipodPaint(out){
 const Sp=window.xvSpotify,live=Sp?.connected;
 out.innerHTML=`<div class="ipod"><div class="ipodBody"><div class="ipodScreen"><div class="ipTop"><span id="ipPlay">▶</span><b id="ipHead">iPod</b><span class="ipBatt"></span></div><div id="ipView"></div></div>
  <div class="wheel" id="ipWheel"><button data-ip="menu" class="wMenu">MENU</button><button data-ip="next" class="wNext" aria-label="Next">▶▶</button><button data-ip="prev" class="wPrev" aria-label="Previous">◀◀</button><button data-ip="play" class="wPlay" aria-label="Play or pause">▶ II</button><button data-ip="mid" class="wMid" aria-label="Select"></button></div></div>
  <button class="ipodX" data-action="close" aria-label="Close iPod">✕</button></div>`;
 const view=$('ipView'),head=$('ipHead');
 let stack=['main'],sel=0;
 const menus={main:()=>['Now Playing','Music','Volume','Settings','Close'],music:()=>live?['Play / pause','Next track','Previous track']:musicStation.tracks.map(t=>t.name||t.title),volume:()=>[]};
 const title={main:'iPod',music:live?'Spotify':'Xtra-Vision FM',now:'Now Playing',volume:'Volume'};
 const vol=()=>live?(Sp.now?.vol??50):cfg.music;
 const setVol=v=>{v=Math.max(0,Math.min(100,v));if(live)Sp.volume(v);else{cfg.music=v;S.write('config',cfg);soundRefresh()}};
 const cur=()=>{const n=Sp?.now;if(live)return{t:n?n.title:'Nothing playing',a:n?n.artist:(Sp.status||'Search a film to start'),on:!!n?.playing};const t=musicStation.tracks[trackIndex];return{t:t?.title||t?.name||'Store radio',a:t?.by||'Xtra-Vision FM',on:cfg.enabled}};
 const paint=()=>{const s=stack[stack.length-1];head.textContent=title[s]||'iPod';$('ipPlay').textContent=cur().on?'▶':'❚❚';
  if(s==='now'){const c=cur();view.innerHTML=`<div class="ipNow"><b>${c.t}</b><span>${c.a}</span><i class="ipBar"><u style="width:${Math.min(100,(Date.now()/400)%100)}%"></u></i></div>`}
  else if(s==='volume'){view.innerHTML=`<div class="ipNow"><b>Volume</b><i class="ipBar"><u style="width:${vol()}%"></u></i><span>Turn the wheel · ${vol()}%</span></div>`}
  else{const m=menus[s]();sel=Math.max(0,Math.min(m.length-1,sel));view.innerHTML=`<ul class="ipList">${m.map((x,k)=>`<li class="${k===sel?'on':''}" data-k="${k}">${x}<em>${s==='main'&&x!=='Close'?'›':''}</em></li>`).join('')}</ul>`;view.querySelectorAll('li').forEach(li=>li.onclick=()=>{sel=+li.dataset.k;choose()});view.querySelector('li.on')?.scrollIntoView({block:'nearest'})}};
 const go=s=>{stack.push(s);sel=0;paint()};
 const choose=()=>{const s=stack[stack.length-1];
  if(s==='main'){const x=menus.main()[sel];if(x==='Now Playing')go('now');else if(x==='Music')go('music');else if(x==='Volume')go('volume');else if(x==='Settings')show('settings',{},true);else closeAll()}
  else if(s==='music'){if(live)[Sp.toggle,Sp.next,Sp.prev][sel]?.();else{trackIndex=sel;beat=0;nextNote=0;cfg.track=sel;cfg.enabled=true;S.write('config',cfg);soundRefresh();trackDisplay()}stack.push('now');paint()}
  else if(s==='now')cur().on!==undefined&&(live?Sp.toggle():(cfg.enabled=!cfg.enabled,S.write('config',cfg),soundRefresh()));paint()};
 const scroll=d=>{const s=stack[stack.length-1];ipodSfx('tick',vol());if(s==='volume'){setVol(vol()+d*5)}else if(s==='now'){setVol(vol()+d*5)}else sel+=d;paint()};
 ipodOff?.();ipodOff=live?Sp.on(()=>{if(screen==='ipod')paint()}):null;
 const tick=setInterval(()=>{if(screen!=='ipod'||!$('ipView')){clearInterval(tick);return}if(stack[stack.length-1]==='now')paint()},400);
 out.querySelectorAll('[data-ip]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();const k=b.dataset.ip;ipodSfx(k==='menu'?'back':k==='mid'||k==='play'?'press':'skip');
  if(k==='menu'){if(stack.length>1){stack.pop();sel=0;paint()}}
  else if(k==='mid')choose();
  else if(k==='play'){live?Sp.toggle():(cfg.enabled=!cfg.enabled,S.write('config',cfg),soundRefresh());paint()}
  else if(live){(k==='next'?Sp.next:Sp.prev)()}
  else{toneOnGesture();trackNext();if(k==='prev'){trackNext();for(let n=musicStation.tracks.length-2;n>0;n--)trackNext()}nextNote=0;cfg.track=trackIndex;S.write('config',cfg);paint()}});
 // spin a finger round the wheel ring to scroll, like the real thing
 const w=$('ipWheel');let last=null,acc=0;
 const ang=e=>{const r=w.getBoundingClientRect();return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2))};
 const dist=e=>{const r=w.getBoundingClientRect();return Math.hypot(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2))/(r.width/2)};
 w.addEventListener('pointerdown',e=>{if(dist(e)>.38&&dist(e)<1){last=ang(e);acc=0;try{w.setPointerCapture(e.pointerId)}catch{}}});
 w.addEventListener('pointermove',e=>{if(last==null)return;const a=ang(e);let d=a-last;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;last=a;acc+=d;while(Math.abs(acc)>.5){scroll(acc>0?1:-1);acc-=Math.sign(acc)*.5;sfx()}});
 const up=()=>{last=null};w.addEventListener('pointerup',up);w.addEventListener('pointercancel',up);
 w.addEventListener('wheel',e=>{e.preventDefault();scroll(e.deltaY>0?1:-1)},{passive:false});
 window.xvIpodKey=k=>{const s=stack[stack.length-1];if(k==='ArrowDown')scroll(1);else if(k==='ArrowUp')scroll(-1);else if(k==='ArrowRight'||k==='FastForward'){if(s==='volume'||s==='now')scroll(1);else if(k==='FastForward')out.querySelector('[data-ip=next]').click();else choose()}else if(k==='ArrowLeft'||k==='Rewind'){if(s==='volume'||s==='now')scroll(-1);else if(stack.length>1){stack.pop();sel=0;paint()}else closeAll()}else if(k==='Enter'){choose()}else if(k==='MediaPlayPause'){out.querySelector('[data-ip=play]').click()}};
 window.xvIpodBack=()=>{if(stack.length>1){stack.pop();sel=0;ipodSfx('back');paint();return true}return false};
 ipodSfx('open');paint();
}
function gamesPaint(out){
 const tiles=[['vote','Movie night vote','Pass the remote and choose'],['battle','Spin battle','DVDs as tops in a tiny arena'],['chance','Coin flip / RPS','Whoever wins, their film plays'],['wheel','Random wheel','Let chance pick a film'],['claw','Claw machine','Free play, unlimited tries'],['basket','Basket','The discs you have grabbed']];
 out.innerHTML=`<p>Pick a way to choose tonight’s film, or just play.</p><div class="menuGroup"><div class="directory gamesGrid">${tiles.map(([a,b,c])=>`<button data-action="${a}"><b>${b}</b><small>${c}</small></button>`).join('')}</div></div>`
}
function remotePaint(out){
 const groups=[
  ['Browse the shop',[['directory','Aisles','Jump to any shelf'],['bargain','Bargain bin','So bad it’s good'],['inventory','Inventory','Catalogue and saved picks'],['games','Games & voting','Pick something together'],['collections','Collections','Staff picks, lists and eras']]],
  ['Pick something together',[['basket','Basket','The discs you have grabbed'],['vote','Movie night vote','Pass the remote and choose'],['battle','Spin battle','DVDs as tops in a tiny arena'],['chance','Coin flip / RPS','Whoever wins, their film plays'],['wheel','Random wheel','Let chance pick a film'],['claw','Claw machine','3D claw with real physics']]],
  ['This visit',[['ipod','iPod','Shop music and Spotify'],['settings','Settings (PC)','Accounts, weather and audio'],['padDemo','Controller demo','Try the Fire TV remote and gamepad'],['restart','Restart at entrance','Keep accounts and saved picks'],['quit','Quit','Close the shop']]]
 ];
 out.innerHTML=`<p>${remote?'Up and down walk. Left and right turn. Select opens a shelf. In a shelf, use the D-pad to choose a case; Rewind and Fast Forward change pages.':'Walk the aisles, open a whole shelf, or choose what to watch together.'}</p>`+
  groups.map(([head,tiles])=>`<div class="menuGroup"><span class="eyebrow">${head}</span><div class="directory">${tiles.map(([a,b,c])=>`<button data-action="${a}"><b>${b}</b><small>${c}</small></button>`).join('')}</div></div>`).join('')
}
function directoryPaint(out){
 out.innerHTML=`<div class="dirScene"><p>Jump to an aisle, then Select to browse the whole shelf.</p><div class="actions"><button data-action="inventory">Browse all titles</button><button data-action="collections">Open collections</button></div></div><div class="directory">${Object.entries(world.sd).filter(([k,[n]])=>!/Trailer TV$/.test(n)).map(([k,[n,l,color]])=>`<button data-go="${k}" style="--zone:${color}"><b>${E(n)}</b><small>${E(l)}${Shelving.bays[k]||k==='b'?` · ${bayItems(k).length} titles`:''}</small></button>`).join('')}<button data-action="trailer" style="--zone:#a27244"><b>Trailer TVs</b><small>Four screens in the shop · on demand</small></button></div>`
}
function importShelves(){
 const groups=new Map();
 const add=(key,title,note,m)=>{const g=groups.get(key)||{key,title,note,items:[]};if(!g.items.some(x=>sameMovie(x,m)))g.items.push(m);groups.set(key,g)};
 for(const m of catalogue){
  if(m.sourceNote)add(`${m.source}|${m.sourceNote}`,m.sourceNote,m.source==='Letterboxd'?'Letterboxd list':'Trakt list',m);
  for(const l of m.lists||[])add(`traktlist|${l}`,l,'Trakt list',m);
 }
 return [...groups.values()].filter(g=>g.items.length).sort((a,b)=>b.items.length-a.items.length)
}
function collectionPaint(out){
 const mine=importShelves();
 out.innerHTML=`<p>Browse by era, runtime or mood, or open one of your own lists. Each list shows a title only once.</p><div class="directory">${watching.length?`<button data-action="traktWatching" style="--zone:#a23c40"><b>Watching now</b><small>Trakt · ${watching.length} ${watching.length===1?'title':'titles'}</small></button>`:''}${Object.entries(Shelving.lists).map(([k,[title,note,match]])=>`<button data-collection="${k}"><b>${E(title)}</b><small>${E(note)} · ${catalogue.filter(match).length} titles</small></button>`).join('')}${mine.map(g=>`<button data-import="${E(g.key)}"><b>${E(g.title)}</b><small>${E(g.note)} · ${g.items.length} titles</small></button>`).join('')}</div>`
}
let bayRev=-1, bayMemo=new Map();
/* Shelf payloads are derived from the whole catalogue, so we remember the
   result on this device: each bay's members as indices into the catalogue. On a
   reload the shelf is rebuilt from those indices instead of re-filtering every
   title, which is what keeps the first paint quick. Live list shelves (L/T) are
   always recomputed because their contents change with your Trakt/Letterboxd. */
const SHELF_CACHE='xv:v3:shelfCacheV3';
let shelfCache=null,shelfCacheTimer=0;
const cacheable=code=>code!=='L'&&code!=='T';
function catalogueSignature(){return `${catalogue.length}|${catalogue[0]?.title||''}|${catalogue[catalogue.length-1]?.title||''}`}
function loadShelfCache(){
 if(shelfCache)return shelfCache;
 try{
  const raw=JSON.parse(localStorage.getItem(SHELF_CACHE)||'null');
  shelfCache=raw&&raw.sig===catalogueSignature()&&raw.bays?raw.bays:{};
 }catch{shelfCache={}}
 return shelfCache
}
function saveShelfCache(){
 if(shelfCacheTimer)return;
 shelfCacheTimer=setTimeout(()=>{shelfCacheTimer=0;
  try{localStorage.setItem(SHELF_CACHE,JSON.stringify({sig:catalogueSignature(),bays:loadShelfCache()}))}catch{}
 },450);
}
function bayItems(code){
 if(bayRev!==revStamp){bayMemo=new Map();bayRev=revStamp}
 if(bayMemo.has(code))return bayMemo.get(code);
 let list=null;
 if(cacheable(code)){
  const hits=loadShelfCache()[code];
  if(Array.isArray(hits)&&hits.length){
   const restored=hits.map(i=>catalogue[i]);
   if(restored.every(m=>m&&m.displayShelf===code))list=restored;
  }
 }
 if(!list)list=code==='L'?letterShelf:code==='T'?traktShelf:catalogue.filter(m=>m.displayShelf===code);
 if(cacheable(code)){
  const cache=loadShelfCache();
  const index=new Map();for(let i=0;i<catalogue.length;i++)index.set(catalogue[i],i);
  const keep=list.map(m=>index.get(m)).filter(i=>i!==undefined);
  if(keep.length)cache[code]=keep;
  const keys=Object.keys(cache);
  if(keys.length>48)for(const k of keys.slice(0,keys.length-48))delete cache[k];
  saveShelfCache();
 }
 bayMemo.set(code,list);return list
}
const shelfPageSize=100000;
function showShelf(code,collection){
 const items=(code?bayItems(code):catalogue.filter(Shelving.lists[collection][2])).slice();
 show('shelf',{code,collection,items,index:0},screen!=='shop')
}
let shelfMesh=null,shelfTimer=0,swayTimer=0,swayBase=-18,swayDrag=false;
const fmt=m=>m.type==='series'?'TV Box Set':'DVD Video';
const ratingChip=m=>{const r=m.db?.rating??(m.rating?Number(m.rating):null);return r&&Number.isFinite(r)?` · ★ ${Number(r).toFixed(1)}`:''};
function skyCard(m){
 const el=$('skyCard');if(!el)return;const d=m.db,chosen=picks.some(x=>sameMovie(x,m));
 el.innerHTML=`<span class="eyebrow">${E(fmt(m))}</span><h3>${E(d?.name||m.title)}</h3><div class="caseChips">${[m.year,m.runtime,d?.certificate,d?.rating!=null?`TMDB ${d.rating.toFixed(1)}`:m.rating?`IMDb ${m.rating}`:null].filter(Boolean).map(v=>`<span>${E(v)}</span>`).join('')}</div><p class="caseGenres">${E((m.genre||[]).slice(0,3).join(' · '))}</p><p class="synopsis">${E(d?.overview||m.desc||'No synopsis available for this title.')}</p>${chosen?'<p class="skyPick">★ Saved to your picks</p>':''}`
}
function shelfMark(i,noScroll){
 panel.querySelectorAll('.bayCover.on').forEach(x=>x.classList.remove('on'));
 const c=panel.querySelector(`[data-shelf-item="${i}"]`);if(!c)return;c.classList.add('on');
 const g=c.parentElement;if(g&&!noScroll)g.scrollTo?.({left:c.offsetLeft-g.clientWidth/2+c.offsetWidth/2,behavior:'auto'})
}
function preview(i,now,keepScroll){
 const m=(state.view||state.items)?.[i];if(!m)return;state.index=i;state.previewed=i;skyCard(m);
 shelfMark(i,keepScroll);
 for(const j of [i+1,i-1,i+2]){const n=(state.view||state.items)[j];if(n)window.xvPreload(validImage(n.poster),validImage(n.localPoster))}
 if(now||!shelfMesh)return;
 clearTimeout(shelfTimer);
 shelfTimer=setTimeout(()=>{if(screen!=='shelf'||state.items[i]!==m||!shelfMesh)return;swayBase=-18;shelfMesh.swap(m,fmt(m),validImage(m.poster),validImage(m.bg),validImage(m.localPoster));shelfMesh({angle:-18,tilt:0,open:false},true)},40)
}
function sway(){
 clearTimeout(swayTimer);
 if(remote||matchMedia('(prefers-reduced-motion: reduce)').matches||!shelfMesh)return;
 const t0=performance.now(),step=()=>{
  if(screen!=='shelf'||!$('shelfModel')?.isConnected||!shelfMesh)return;
  if(!swayDrag&&!document.hidden)shelfMesh({angle:swayBase+Math.sin((performance.now()-t0)/1100)*26,tilt:0,open:false},true);
  swayTimer=setTimeout(step,45)
 };step()
}
function shelfPaint(out){
 const all=state.items||[],code=state.code,collection=state.collection;
 const used=state.label||(code?world.sd[code]?.[1]:Shelving.lists[collection]?.[1]);
 shelfMesh=null;clearTimeout(swayTimer);clearTimeout(shelfTimer);
 out.classList.toggle('bargainBrowse',code==='b');
 if(!all.length){out.innerHTML=`<div class="bayEmpty"><h3>No titles on this shelf yet</h3><p>${code==='L'||code==='T'?'Connect or import your collection in Settings.':'Browse another category or see all available titles in Inventory.'}</p><button class="primary" data-action="${code==='L'||code==='T'?'settings':'inventory'}">${code==='L'||code==='T'?'Open settings':'Open inventory'}</button></div>`;return}
 // Subcategories: box sets, then whatever decades this bay actually holds.
 const subs=[['all','All'],['box','Box sets']];
 const decades=[...new Set(all.map(m=>m.type==='series'?'box':m.year?String(m.year).slice(0,3)+'0':'')).values()].filter(v=>v&&v!=='box').sort();
 for(const d of decades)subs.push([d,d+'s']);
 const sub=state.sub||'all',items=all.filter(m=>sub==='all'||(sub==='box'?m.type==='series'||m.boxset:(m.year&&String(m.year).slice(0,3)+'0'===sub)));
 if(!items.length){state.items=all;state.sub='all';return shelfPaint(out)}
 state.view=items;
 const G=XVD.glyph,dk=XVD.kind,g=dk==='firetv'?{i:G.dpad('c'),s:G.dpad('r'),b:G.dpad('c'),k:G.backKey()}:XVD.touch?{i:G.tap(),s:G.tap(),b:G.drag(),k:G.swipe(-1)}:{i:'<kbd>Enter</kbd>',s:'<kbd>F</kbd>',b:'<kbd>← →</kbd>',k:'<kbd>Esc</kbd>'};
 const k=[g.i,g.b,g.k];
 const chip=([v,label])=>`<button class="subChip" data-sub="${v}" aria-pressed="${sub===v}">${label}</button>`;
 out.innerHTML=`<div class="skyList"><div class="skyBar"><span>${E(used)}</span><b>${items.length}</b></div><div class="subRow">${subs.map(chip).join('')}</div><div class="shelfCovers" role="list"></div></div><div class="skyStage"><div class="caseSlot skyCase" id="shelfSlot"><canvas id="shelfModel" role="img" aria-label="DVD case preview"></canvas></div></div><aside class="skyCard" id="skyCard"></aside><footer class="skyKeys"><button data-action="skyInspect">${g.i}Inspect DVD</button><button data-action="skySave">${g.s}Save pick</button><span>${g.b}${XVD.touch?'Swipe to browse':'Browse'}</span><button data-action="close">${g.k}Back</button></footer>`;
 const cover=(m,j)=>`<button class="bayCover${m.type==='series'?' boxSet':''}" data-shelf-item="${j}"><span class="bayCase">${image(m,j<10?'eager':'lazy')}</span><span class="bayTitle">${E(m.title)}</span><small>${E(m.year)}${m.type==='series'?' · TV':''}${ratingChip(m)}</small></button>`;
 // Paint the first row straight away, then stream the rest in as the browser
 // gets a breath: a sixty-title bay no longer blocks on one giant innerHTML.
 const grid=out.querySelector('.shelfCovers'),first=Math.min(14,items.length);
 grid.innerHTML=items.slice(0,first).map((m,j)=>cover(m,j)).join('');
 let at=first;
 const more=()=>{
  if(screen!=='shelf'||!grid.isConnected||state.view!==items)return;
  const end=Math.min(at+18,items.length);
  grid.insertAdjacentHTML('beforeend',items.slice(at,end).map((m,j)=>cover(m,at+j)).join(''));
  at=end;shelfMark(state.previewed??0,true);if(at<items.length)requestAnimationFrame(more)
 };
 if(at<items.length)requestAnimationFrame(more);
 const i=Math.min(state.index||0,items.length-1),m=items[i];
 shelfMesh=window.makeCase3D($('shelfModel'),m,fmt(m),validImage(m.poster),validImage(m.bg),validImage(m.localPoster));
 shelfMesh({angle:-18,tilt:0,open:false},true);swayBase=-18;
 items.slice(0,8).forEach(n=>window.xvPreload(validImage(n.poster),validImage(n.localPoster)));
 preview(i,true);sway()
}
function shelfPage(direction){
 const to=Math.max(0,Math.min(state.items.length-1,(state.index||0)+direction*8));
 panel.querySelector(`[data-shelf-item="${to}"]`)?.focus();sfx(false)
}
function shelfMove(dir){
 const a=document.activeElement, i=a?.dataset.shelfItem;
 if(i===undefined)return false;
 const grid=panel.querySelector('.shelfCovers'), cols=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
 const start=Math.floor(Number(i)/shelfPageSize)*shelfPageSize, max=Math.min(start+shelfPageSize,state.items.length)-1;
 const j=Number(i), to=j+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[dir]||0);
 if(to<start&&dir==='ArrowLeft'){shelfPage(-1);return true}
 if(to>max&&dir==='ArrowRight'){shelfPage(1);return true}
 if(to<start||to>max)return false;
 panel.querySelector(`[data-shelf-item="${to}"]`)?.focus();return true
}
function snacksPaint(out){
 out.innerHTML=window.xvSnacks?window.xvSnacks.html():'<p>The concession counter is closed for the night.</p><div class="actions"><button data-action="close">Back to the shop</button></div>';
}
function dealPaint(out){
 const games=state.code==='g';out.innerHTML=`<div class="dealCard ${games?'gameDeal':''}"><span>${games?'XTRA–GAME':'XTRA–VISION'}</span><p>${games?'Pre-owned games':'New releases'}</p><strong>${games?'3 for €10':'2 for €6'}</strong><p>${games?'Weekend special':'Two nights'}</p></div><p>A fictional shop-window offer. Nothing is for sale.</p><button data-action="${games?'close':'inventory'}">${games?'Back to the shop':'Browse the films'}</button>`;
}
const newVote=()=>({films:[],counts:[],slips:[],people:0,phase:'nominations'});
let vote=newVote();
function refreshGame(action){paint(false);const b=panel.querySelector(`[data-action="${action}"]:not(:disabled)`);if(b)b.focus();else focusSoon(screen)}
function addNominee(m){
 if(vote.phase!=='nominations'){message('Finish this vote or start a new one to nominate again.');show('vote',{},true);return}
 if(m?.type==='movie'&&vote.films.length<8&&!vote.films.some(f=>sameMovie(f,m))){vote.films.push(m);sfx()}
}
function voteSearch(){
 const term=$('voteQuery')?.value.trim().toLowerCase()||'', root=$('nominees');if(!root)return;
 const films=S.dedupe([...picks,...base,...letter,...trakt]).filter(m=>m.type==='movie'&&!vote.films.some(v=>sameMovie(v,m))&&(!term||`${m.title} ${m.year}`.toLowerCase().includes(term)));
 const limit=state.listLimit||8;state.suggestions=films.slice(0,limit);
 root.innerHTML=state.suggestions.map((m,i)=>`<button data-action="addNominee" data-choice="${i}"><b>${E(m.title)}</b><small>${E(m.year)}</small></button>`).join('')+(films.length>limit?'<button data-action="moreNominees"><b>More titles</b><small>Load another group</small></button>':'');
 if(!films.length)root.textContent='No matching films.';
}
function votePaint(out){
 const v=vote, btn=(text,action,extra='')=>`<button data-action="${action}" ${extra}>${text}</button>`;
 const film=(i,action)=>{const m=v.films[i];return `<button data-action="${action}" data-choice="${i}"><b>${E(m.title)}</b><small>${E(m.year)}</small></button>`};
 if(v.phase==='nominations'){
  out.innerHTML=`<p>Nominate 2–8 films, then pass the remote so each person can cast one vote. You can also nominate from any DVD inspection.</p><div class="voteBallot"><span class="eyebrow">Ballot / ${v.films.length} of 8</span><div class="directory">${v.films.map((m,i)=>`<button data-action="removeNominee" data-choice="${i}" aria-label="Remove ${E(m.title)}"><b>${E(m.title)}</b><small>Remove from ballot</small></button>`).join('')||'<p>No films nominated yet.</p>'}</div></div><div class="actions">${btn('Start voting','startVote',`class="primary" ${v.films.length<2?'disabled':''}`)}</div>${v.films.length<8?`<label for="voteQuery">Find a movie by title or year</label><input id="voteQuery" placeholder="Search the catalogue" maxlength="120"><div class="directory" id="nominees"></div>`:''}`;
  if($('voteQuery')){$('voteQuery').value=state.find||'';$('voteQuery').oninput=e=>{state.find=e.target.value;state.listLimit=8;voteSearch()};voteSearch()}
 }else if(v.phase==='ballot'){
  out.innerHTML=`<div class="voteStage"><span class="eyebrow">Voter ${v.people+1}</span><h3>Pick tonight’s film</h3><p>Five seconds to choose. The ballots go in the hat, so nobody sees the tally.</p><div class="directory">${v.films.map((_,i)=>film(i,'castVote')).join('')}</div></div>`;
  gameTimer(out,'vb'+v.people+'-'+(v.skips||0),5,()=>{if(screen!=='vote'||vote.phase!=='ballot')return;vote.skips=(vote.skips||0)+1;vote.timedOut=true;vote.phase='handoff';refreshGame('nextVoter')});
 }else if(v.phase==='casting'||v.phase==='drawing'){
  const cast=v.phase==='casting',tieD=!cast&&v.pulls.length>1;
  out.innerHTML=`<div class="voteStage"><span class="eyebrow">${cast?'Voter '+v.people:(tieD?'A tie - the dart decides':'Drawing the winner')}</span><h3>${cast?'Ballot in the hat':(tieD?'Pulling '+v.pulls.length+' slips':'Pulling a slip')}</h3><canvas id="rpsCanvas" aria-label="${cast?'A hand drops your ballot into a top hat':'A hand pulls the winning ballot out of the top hat'}. Tap to skip."></canvas></div>`;
  const cv=out.querySelector('#rpsCanvas'),id=v.phase+v.people;
  if(!Games?.voteHat){cast?(vote.phase='handoff'):(vote.winner=v.pick,vote.phase='winner');refreshGame('nextVoter');return}
  const hh=Games.voteHat(cv,cast?{mode:'cast',voter:v.people,prior:v.people-1,sfx:gameSfx,onEnd:()=>{if(vote.phase!=='casting'||screen!=='vote')return;vote.phase='handoff';refreshGame('nextVoter')}}
   :{mode:'draw',names:v.films.map(f=>f.title),covers:v.films.map(f=>{try{return world.cover(f)}catch(e){return null}}),slips:v.slips,pulls:v.pulls,pick:v.pick,sfx:gameSfx,onEnd:()=>{if(vote.phase!=='drawing'||screen!=='vote')return;vote.winner=v.pick;vote.decidedByTie=v.pulls.length>1;vote.phase='winner';celebrate();refreshGame('inspectWinner')}});
  cv.onclick=()=>hh.skip();
 }else if(v.phase==='handoff'){
  out.innerHTML=`<div class="voteStage"><span class="eyebrow">${v.people} ${v.people===1?'vote':'votes'} received</span><h3>${v.timedOut?'Time’s up':'Vote recorded'}</h3><p>${v.timedOut?'No vote was counted for that turn. ':''}Pass the remote to the next person, or reveal the result once everyone has voted.</p><div class="actions">${btn('Next voter','nextVoter','class="primary"')}${btn('Finish voting','finishVote',v.people<2?'disabled':'')}</div></div>`;
 }else if(v.phase==='winner'){
  const m=v.films[v.winner];out.innerHTML=`<div class="voteResult"><div class="rentalCover">${image(m)}</div><div><span class="eyebrow">Rental night winner</span><h3>${E(m.title)}</h3><p>${v.people} votes cast${v.decidedByTie?' · Won the dart throw':''}</p>${v.decidedByTie&&v.reveal?`<p>${E(v.reveal)}</p>`:''}<ul class="voteTally">${v.films.map((f,i)=>`<li><b>${E(f.title)}</b><span>${v.counts[i]}</span></li>`).join('')}</ul><div class="actions">${btn('Inspect winning DVD','inspectWinner','class="primary"')}${btn('New vote','resetVote')}</div></div></div>`;
 }else{
  const [i,j]=v.duel,a=v.films[i].title,b=v.films[j].title;
  const copy={ready:'Pass the remote to the person playing for the named title. Choices stay hidden until both have played.',move:'Choose your move. The next player won’t see your choice.',reveal:v.reveal}[v.rps];
  out.innerHTML=`<div class="voteStage rpsStage"><span class="eyebrow">Tied vote / Tie-break</span><h3>Rock, paper, scissors</h3><p><b>${E(a)}</b> vs. <b>${E(b)}</b>${v.queue.length?` · ${v.queue.length} more tied ${v.queue.length===1?'film':'films'} waiting`:''}</p><p>${v.rps==='reveal'&&!v.animDone?'Rolling down the lane… tap to skip.':E(copy)}</p>${v.rps==='reveal'?(v.animDone?`<div class="actions">${btn(v.final?'See the winner':v.moves[0]===v.moves[1]?'Play again':'Continue tie-break','rpsContinue','class="primary"')}</div>`:''):`<p>Playing for <b>${E(v.player?b:a)}</b></p><div class="actions">${v.rps==='ready'?btn('Ready','rpsReady','class="primary"'):''}</div>${v.rps==='ready'||v.rps==='reveal'?'':rpsCards()}`}</div>`;
  if(v.rps==='move')gameTimer(out,'vm'+v.turn+'-'+v.player+'-'+v.duel.join(),8,()=>{if(screen==='vote'&&vote.phase==='tie'&&vote.rps==='move'){message('Time’s up. A random move was played.');rpsMove(Math.random()*3|0)}});
  if(v.rps==='reveal'&&!v.animDone)rpsStage(out,0,v.moves,v.revealId,0,()=>{if(vote.revealId!==v.revealId||screen!=='vote')return;vote.animDone=true;paint(false);focusSoon('vote')});
 }
}
function finishVote(){
 const max=Math.max(...vote.counts),ties=vote.counts.flatMap((n,i)=>n===max?[i]:[]);
 // one top film: the hand pulls it out of the hat. A tie: it pulls the tied slips (up to four) and a thrown dart picks one.
 const pulls=ties.length===1?ties:ties.slice().sort(()=>Math.random()-.5).slice(0,4);
 vote.pulls=pulls;vote.pick=pulls.length===1?pulls[0]:pulls[Math.random()*pulls.length|0];vote.phase='drawing';
 refreshGame('inspectWinner');
}
function prepDuel(){vote.rps='ready';vote.player=0;vote.moves=[]}
const RPS_ICON=['rock','paper','scissors'].map(k=>`<span class="rpsHand"><img src="art/hand-${k}.png" alt="" draggable="false"></span>`);
function rpsCards(order,lockAction){
 const names=['Rock','Paper','Scissors'];
 return `<div class="rpsPick" role="group" aria-label="Choose your move">${(order||[0,1,2]).map(i=>`<button type="button" class="rpsCard" data-action="rpsPick" data-choice="${i}" aria-pressed="false">${RPS_ICON[i]}<b>${names[i]}</b></button>`).join('')}</div><div class="actions"><button class="primary rpsLock" data-action="rpsLock" disabled>Lock in</button></div>`;
}
function rpsPick(i){
 const box=document.querySelector('.rpsPick');if(!box)return;
 box.querySelectorAll('.rpsCard').forEach(b=>{const on=Number(b.dataset.choice)===i;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',on)});
 const l=document.querySelector('.rpsLock');if(l){l.disabled=false;l.dataset.choice=i;if(remote)l.focus({preventScroll:true})}
 try{gameSfx('shake')}catch{}
}
function rpsLock(){
 const sel=document.querySelector('.rpsCard.sel');if(!sel)return;const i=Number(sel.dataset.choice);
 try{gameSfx('lock')}catch{}
 if(screen==='vote')rpsMove(i);else chanceRps(i)
}
function rpsMove(i){
 const v=vote, moves=['Rock','Paper','Scissors'];if(v.phase!=='tie'||v.rps!=='move'||!moves[i])return;
 v.moves[v.player]=i;
 if(v.player===0){v.player=1;v.rps='ready';refreshGame('rpsReady');return}
 const [a,b]=v.moves, result=(a-b+3)%3;
 v.roundWinner=result===0?null:v.duel[result===1?0:1];
 v.reveal=`${moves[a]} vs. ${moves[b]}. ${result===0?'Draw. Play the same matchup again.':`${v.films[v.roundWinner].title} wins this matchup.`}`;
 v.final=result!==0&&!v.queue.length;v.revealId=(v.revealId||0)+1;v.animDone=false;
 v.rps='reveal';refreshGame('rpsContinue');
}
/* ---------------------------------------------------- claw machine (3D, physics) */
let clawRig=null,clawResult=null,clawPrizePool=[];
function clawFilms(){
 const all0=movieList('all').filter(m=>m.type!=='series'&&validImage(m.poster)),local=all0.filter(m=>/^art\//.test(m.poster||'')),films=local.length>=12?local:[...local,...all0.filter(m=>!local.includes(m))];
 const out=[];const used=new Set();
 while(out.length<12&&films.length){
  const i=Math.random()*films.length|0,m=films[i];
  if(used.has(S.getId(m))){films.splice(i,1);continue}
  used.add(S.getId(m));out.push(m)
 }
 return out
}
function clawPaint(out){
 clawResult=null;clawPrizePool=clawFilms();
 out.innerHTML=`<div class="clawLayout"><div class="clawStage"><canvas id="clawCanvas" aria-label="Claw machine with a bed of DVD cases"></canvas></div>
 <div class="clawSide"><p id="clawNote" role="status">Line the claw up over a case, then press DROP.</p>
 <div class="clawPad"><button data-action="aimUp" aria-label="Move claw further away">▲</button><button data-action="aimLeft" aria-label="Move claw left">◀</button><button class="dropBtn" data-action="dropClaw" ${clawRig&&clawRig.state!=='aim'?'disabled':''}>DROP</button><button data-action="aimRight" aria-label="Move claw right">▶</button><button data-action="aimDown" aria-label="Move claw nearer">▼</button></div>
 <div id="clawWin" class="clawWin"></div></div></div>`;
 clawRig=Games.claw($('clawCanvas'),{prizes:clawPrizePool,refill:()=>clawFilms(),onEvent:(type,payload)=>{
  const note=$('clawNote')||{},win=$('clawWin');
  if(type==='ready'){const b=panel?.querySelector('[data-action="dropClaw"]');if(b)b.disabled=false;return}
  if(type==='grab')note.textContent='Got one…';
  else if(type==='miss')note.textContent='Missed. Line up closer to the middle of a case.';
  else if(type==='slip')note.textContent='It slipped. Try again.';
  else if(type==='empty')note.textContent='Line up over another case.';
  else if(type==='won'){clawResult=payload;sfx(true);celebrate();
   if(!picks.some(x=>sameMovie(x,payload))){picks.push(payload);S.write('picks',picks);syncBasketBadge()}
   note.textContent='Prize won! It is in your basket.';
   setTimeout(()=>{if(screen==='claw'){closeAll();message('Prize added to your basket.')}},1600)}
  else if(type==='restock')note.textContent='';
  else if(type==='closed')sfx(false);
 }}) 
}
function clawMove(dx,dz){
 if(!clawRig||clawRig.state!=='aim')return;
 clawRig.move(dx,dz);sfx(false);
}
function dropClaw(){
 if(!clawRig||clawRig.state!=='aim')return;
 const b=panel.querySelector('[data-action="dropClaw"]');if(b)b.disabled=true;
 const w=$('clawWin');if(w)w.innerHTML='';
 clawRig.drop();sfx(false);
}
/* ------------------------------------------------------------ the basket */
let re4Sel=0,basketFromTV=false;const re4Rot=new Set();
function re4Pack(items){
 const COLS=10,cells=[];let rows=7;const used=new Set(),key=(x,y)=>x+','+y,out=[];
 for(const m of items){
  const rot=re4Rot.has(m.id||m.title),w=rot?3:2,h=rot?2:3;let placed=false;
  for(let y=0;!placed;y++){for(let x=0;x+w<=COLS&&!placed;x++){
   let ok=true;for(let i=0;i<w&&ok;i++)for(let j=0;j<h;j++)if(used.has(key(x+i,y+j))){ok=false;break}
   if(ok){for(let i=0;i<w;i++)for(let j=0;j<h;j++)used.add(key(x+i,y+j));out.push({m,x,y,w,h,rot});rows=Math.max(rows,y+h);placed=true}
  }}
 }
 return {out,rows,COLS}
}
function basketPaint(out){
 const items=S.dedupe(picks).map(labelMovie);re4Sel=Math.max(0,Math.min(items.length-1,re4Sel));
 const {out:cells,rows,COLS}=re4Pack(items),cur=items[re4Sel];
 out.innerHTML=`<div class="re4"><div class="re4Head"><b>Attaché case</b><span>${items.length} ${items.length===1?'disc':'discs'} · ${COLS*rows-cells.reduce((n,c)=>n+c.w*c.h,0)} free</span></div>
 <div class="re4Main"><div class="re4Grid" style="--cols:${COLS};--rows:${rows}">${cells.map((c,i)=>`<button class="re4Item${i===re4Sel?' sel':''}${c.rot?' rot':''}" data-action="re4Sel" data-choice="${i}" style="grid-column:${c.x+1}/span ${c.w};grid-row:${c.y+1}/span ${c.h}" aria-label="${E(c.m.title)}"><span class="bayCase">${image(c.m,'eager')}</span></button>`).join('')}</div>
 <aside class="re4Info">${cur?`<h3>${E(cur.title)}</h3><p>${E([cur.year,cur.runtime?String(cur.runtime).replace(/\s*min.*/i,'')+' min':''].filter(Boolean).join(' · '))}</p><div class="re4Cmds"><button data-action="re4Inspect" class="primary">Inspect</button><button data-action="carryTV">To the TV</button><button data-action="re4Rotate">Rotate</button><button data-action="re4Drop">Discard</button></div>`:`<h3>Empty</h3><p>Pick a disc off a shelf and choose Add to basket.</p>`}</aside></div>
 <div class="re4Cmds re4Games"><button data-action="voteFromBasket">Vote</button><button data-action="battleSetup">Spin battle</button><button data-action="coinSetup">Coin flip</button><button data-action="rpsSetup">Rock paper scissors</button><button data-action="wheel">Wheel</button>${basketFromTV?'':'<button data-action="claw">Claw</button>'}</div>
</div>`;
 const sel=out.querySelector('.re4Item.sel');sel?.focus({preventScroll:true})
}
function re4Sel_(i){re4Sel=i;basketPaint($('content'))}
function re4Cur(){return S.dedupe(picks).map(labelMovie)[re4Sel]}
function re4Rotate(){const m=re4Cur();if(!m)return;const k=m.id||m.title;re4Rot.has(k)?re4Rot.delete(k):re4Rot.add(k);sfx();basketPaint($('content'))}
function re4Drop(){const m=re4Cur();if(!m)return;const i=picks.findIndex(x=>sameMovie(x,m));if(i>=0)picks.splice(i,1);S.write('picks',picks);syncBasketBadge();sfx(false);basketPaint($('content'))}
function re4Inspect(){const m=re4Cur();if(m)openCase(m)}
function voteFromBasket(){
 vote=newVote();vote.films=S.dedupe(picks).map(labelMovie).filter(m=>m.type==='movie').slice(0,8);
 show('vote',{},true)
}
function clearBasket(){picks.length=0;S.write('picks',picks);syncBasketBadge();sfx(false);message('Basket emptied.');basketPaint($('content'))}

/* ------------------------------------------------------- spin battle (beyblade) */
const pickPool=()=>S.dedupe([...picks.map(labelMovie),...catalogue]).filter(m=>m.type!=='series');
function battleSetup(){
 battle={a:null,b:null,phase:'pick',slot:0,power:[null,null],winner:null,label:['','']};
 const pool=S.dedupe(picks.map(labelMovie)).filter(m=>m.type!=='series');
 if(pool.length>=2){battle.a=pool[0];battle.b=pool[1];battle.phase='spin';battle.slot=0}
 show('battle',{},true)
}
function battlePaint(out){battlePaint0(out);autoPrimary(out)}
function battlePaint0(out){
 if(!battle)battleSetup();
 const b=battle, films=[b.a,b.b].filter(Boolean);
 if(b.phase==='pick'){
  out.innerHTML=`<div class="battleIntro"><p>Two discs go into the arena. Pick a film for each side, wind them up with the spin meter, then let physics decide.</p>
  <div class="battleSlots">${[0,1].map(i=>`<div class="battleSlot ${b.slot===i?'live':''}"><span>Player ${i+1}</span><b>${E((i?b.b:b.a)?.title||'Choose a film')}</b></div>`).join('')}</div>
  <div class="directory pickList">${pickPool().slice(0,40).map((m,i)=>`<button data-action="battlePick" data-choice="${i}"><b>${E(m.title)}</b><small>${E(m.year)}</small></button>`).join('')}</div></div>`;
  state.pickPool=pickPool().slice(0,40);
  return
 }
 if(b.phase==='spin'){
  const i=b.slot, m=i?b.b:b.a;
  out.innerHTML=`<div class="spinStage"><span class="eyebrow">Player ${i+1} · wind up</span><h3>${E(m.title)}</h3><p>The marker is fast and unpredictable. Catch the thin gold line for a perfect launch.</p>
  <div class="ripper" id="ripper"><div class="ripLauncher">${RIP_SVG}</div><div class="spinTrack ripStrip" id="spinTrack"><div class="spinZone"></div><div class="spinMarker" id="spinMarker"></div></div><div class="ripRing" aria-hidden="true"></div></div>
  <div class="ripGrade" id="ripGrade" aria-live="polite"></div>
  <div class="actions"><button class="primary" data-action="lockSpin">Rip it!</button><button data-action="battleReset">Start over</button></div>
  <p class="subline">${i?'Pass the remote to player 2.':''}</p></div>`;
  startSpinMeter();
  return
 }
 if(b.phase==='fight'){
  out.innerHTML=`<div class="battleStage"><canvas id="battleCanvas" aria-label="Two DVDs spinning as tops in a small arena"></canvas><div class="battleNames"><span>${E(b.a.title)}</span><span>${E(b.b.title)}</span></div></div><p class="subline" id="battleNote">Both tops are live. Last one spinning wins.</p>`;
  const rig=Games.battle($('battleCanvas'),{sfx:gameSfx,films:[b.a,b.b],power:b.power,onEnd:w=>{b.winner=w;b.phase='result';if(screen==='battle'){celebrate();refreshGame('playBattleWinner')}}});
  battleRig=rig;
  return
 }
 if(b.phase==='result'){
  const w=b.winner===0?b.a:b.b;
  out.innerHTML=`<div class="voteResult"><div class="rentalCover">${image(w)}</div><div><span class="eyebrow">Spin battle / winner</span><h3>${E(w.title)}</h3><p>${E(b.a.title)} ${b.winner===0?'burst':'was outspun'} · ${E(b.b.title)} ${b.winner===1?'burst':'was outspun'}</p><div class="actions"><button class="primary" data-action="playBattleWinner">Take ${E(w.title)} to the TV</button><button data-action="battleSetup">New battle</button><button data-action="battleReset">Same two discs</button></div></div></div>`;
  return
 }
 if(b.phase==='spinning'){out.innerHTML=`<div class="spinStage ripGo"><span class="eyebrow">Both tops locked in</span><div class="ripCount" id="ripCount">3</div><div class="ripPair"><div class="ripLauncher">${RIP_SVG}</div><div class="ripVs">VS</div><div class="ripLauncher flip">${RIP_SVG}</div></div></div>`;return}
}
const RIP_SVG='<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M14 74c0-14 8-22 20-22h52c12 0 20 8 20 22v18c0 8-6 14-14 14H28c-8 0-14-6-14-14z" fill="#f4f6ff" stroke="#1b1020" stroke-width="4" stroke-linejoin="round"/><path d="M26 70h68" stroke="#c9d0ee" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="86" r="14" fill="#2b4bd0" stroke="#1b1020" stroke-width="4"/><circle cx="60" cy="86" r="5" fill="#fff" stroke="#1b1020" stroke-width="2"/><g class="ripBey"><path d="M60 8l8 10 13-4 3 13 13 3-4 13 10 8-10 8 4 13-13 3-3 13-13-4-8 10-8-10-13 4-3-13-13-3 4-13-10-8 10-8-4-13 13-3 3-13 13 4z" transform="translate(0 0) scale(.58) translate(43 4)" fill="#ffb02e" stroke="#1b1020" stroke-width="5" stroke-linejoin="round"/><circle cx="60" cy="40" r="13" fill="#1b2442" stroke="#1b1020" stroke-width="3"/><circle cx="60" cy="40" r="5" fill="#ffe14a"/></g></svg>';
let battle=null,battleRig=null,spinMeter=null,ripBusy=false;
function startSpinMeter(){
 stopSpinMeter();
 const el=$('spinMarker');if(!el)return;
 let pos=0,dir=1,last=performance.now(),spd=220;
 spinMeter=requestAnimationFrame(function tick(now){
  const dt=Math.min(.06,(now-last)/1000);last=now;
  spd+=(Math.random()-.5)*dt*900;spd=Math.max(150,Math.min(330,spd));pos+=dir*dt*spd;if(pos>100){pos=100;dir=-1}if(pos<0){pos=0;dir=1}if(Math.random()<dt*.9)dir=-dir
  spinMeterPos=pos;
  if($('spinMarker'))$('spinMarker').style.left=`${pos}%`;
  spinMeter=requestAnimationFrame(tick)
 });
}
let spinMeterPos=0;
function stopSpinMeter(){if(spinMeter)cancelAnimationFrame(spinMeter);spinMeter=null}
function lockSpin(){
 if(!battle||battle.phase!=='spin'||ripBusy)return;
 stopSpinMeter();ripBusy=true;
 const d=Math.abs(spinMeterPos-50);
 const power=d<=2.5?1:d<=6?.88:d<=13?.72:.5;
 battle.power[battle.slot]=power;sfx(d<=2.5);
 const grade=d<=2.5?'PERFECT RIP!':d<=6?'GOOD RIP!':d<=13?'WOBBLY RIP':'WEAK RIP…';
 message(d<=2.5?'Perfect spin.':d<=6?'Good spin.':d<=13?'A wobble.':'That launch was almost still.');
 // the strip is yanked out of the launcher, the top screams and the grade is stamped
 const rp=$('ripper'),gr=$('ripGrade');if(rp)rp.classList.add('pulled');rp?.style.setProperty('--pow',power);
 if(gr){gr.textContent=grade;gr.dataset.q=power>=1?'p':power>=.88?'g':'w';gr.classList.add('show')}
 try{gameSfx('ripPull');setTimeout(()=>gameSfx('ripSnap'),420)}catch{}
 setTimeout(()=>{
  ripBusy=false;if(!battle||screen!=='battle')return;
  battle.slot++;
  if(battle.slot>1){battle.phase='spinning';paint(false);ripCountdown()}
  else paint(false)
 },1150);
}
function ripCountdown(){
 const steps=['3','2','1','LET IT RIP!'];
 steps.forEach((w,k)=>setTimeout(()=>{
  if(screen!=='battle'||!battle||battle.phase!=='spinning')return;
  const el=$('ripCount');if(el){el.textContent=w;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');el.dataset.last=k===3?'1':''}
  try{k<3?gameSfx('lock'):gameSfx('launch')}catch{}
 },k*520));
 setTimeout(()=>{if(screen==='battle'&&battle?.phase==='spinning'){battle.phase='fight';paint(false)}},steps.length*520+380);
}
let carry=null;
function playWinnerFilm(m){
 if(!m)return;carry=labelMovie(m);celebrate();closeAll();showCarry();
 message(`Take ${carry.title} to the big TV in the middle of the shop and press ${remote?'Select':'Enter / tap'}.`)
}
function showCarry(){let t=$('carryTag');if(!carry){t?.remove();return}
 if(!t){t=document.createElement('div');t.id='carryTag';$('stage').appendChild(t)}
 t.textContent=`Carrying: ${carry.title} → big TV in the middle`}
let held=null;
function showHeld(){let t=$('heldDisc');if(!held){t?.remove();return}
 if(!t){t=document.createElement('div');t.id='heldDisc';['pointerdown','touchstart','mousedown'].forEach(ev=>t.addEventListener(ev,e=>e.stopPropagation()));$('stage').appendChild(t)}
 t.innerHTML=`<div class="heldCase">${image(held,'eager')}</div><div class="heldInfo"><b>${E(held.title)}</b><small>${E(held.year||'')}</small><div class="heldBtns"><button data-action="heldInspect" class="primary">Inspect</button><button data-action="heldBasket">Add to basket</button><button data-action="heldTV">To the TV</button><button data-action="heldBack">Put back</button></div>${remote||TV?'<small class="heldHint">D-pad to choose · Select to confirm · Back to keep walking</small>':''}</div>`}
function pickFromShelf(m){held=labelMovie(m);showHeld();sfx();message(`Picked up ${held.title}.`);if(remote||TV)requestAnimationFrame(()=>$('heldDisc')?.querySelector('button')?.focus({preventScroll:true}))}
function heldClear(){held=null;showHeld()}
function heldInspect(){const m=held;heldClear();if(m)openCase(m)}
function discToBasket(){const m=held;if(!m)return;if(!picks.some(x=>sameMovie(x,m)))picks.push(m);S.write('picks',picks);syncBasketBadge();heldClear();sfx();message(`${m.title} added to your basket.`)}
function heldTV(){const m=held;if(!m)return;carry=labelMovie(m);heldClear();showCarry();message(`Take ${carry.title} to the big TV in the middle of the shop and press ${remote?'Select':'Enter / tap'}.`)}
function carryTV(){const m=state.m||re4Cur?.();if(!m)return;carry=labelMovie(m);closeAll();showCarry();message(`Take ${carry.title} to the big TV in the middle of the shop and press ${remote?'Select':'Enter / tap'}.`)}
function launchOnTV(){
 const m=carry;if(!m)return;carry=null;showCarry();celebrate();audioInit();
 try{tone(hz(67),.25,'triangle',.18,fxGain);tone(hz(72),.25,'triangle',.18,fxGain,.12);tone(hz(76),.5,'triangle',.18,fxGain,.24)}catch{}
 try{if(window.xvSpotify?.connected)window.xvSpotify.playTheme(m)}catch{}
 const uri=S.stremioURL(m);
 if(TV)native('stremio',uri);else{try{window.open(uri,'_blank')}catch{}}
 setTimeout(()=>{openCase(m,null,false);setTimeout(()=>{try{state.m=m;handoff()}catch{}},400)},900)
}
function playWinnerFilmOld(m){
 if(!m)return;
 const film=labelMovie(m);
 if(film.trailer||media[film.id]){
  show('trailer',{movie:film},true);
  requestAnimationFrame(()=>{if(screen==='trailer'){try{playTrailer()}catch{}};panel.querySelector('.close')?.focus()});
  return
 }
 openCase(film,null,false,'caseTrailer')
}

/* ------------------------------------------------- coin flip + rock paper scissors */
function chanceSetup(){
 battleResetChance();show('chance',{},true)
}
function coinSetup(){battleResetChance();chance.mode='coin';show('chance',{},true)}
function rpsSetup(){battleResetChance();Object.assign(chance,{mode:'rps',phase:'rps',step:'ready',player:0,moves:[],score:[0,0],winner:null,reveal:'',order:null});show('chance',{},true)}
function battleResetChance(){
 const pool=S.dedupe(picks.map(labelMovie)).filter(m=>m.type!=='series');
 chance={a:pool[0]||null,b:pool[1]||null,mode:'coin',side:'heads',phase:'choose',winner:null,reveal:'',score:[0,0],moves:[],player:0}
}
let chance=null;
function chancePaint(out){chancePaint0(out);autoPrimary(out)}
function autoPrimary(out){requestAnimationFrame(()=>{if(overlay.hidden)return;const a=document.activeElement;if(a&&a!==document.body&&panel.contains(a)&&a.tagName==='BUTTON')return;(out.querySelector('.actions .primary,.callBtns .primary')||null)?.focus({preventScroll:true})})}
function chancePaint0(out){
 if(!chance)battleResetChance();
 const c=chance,films=[c.a,c.b];
 if(!films[0]||!films[1]){
  const pool=pickPool(),off=(chance.pickOff||0)%Math.max(1,pool.length),vis=pool.slice(off,off+12);
  out.innerHTML=`<p class="subline pickHint">${c.a?`Now pick the opponent for <b>${E(c.a.title)}</b>`:'Pick the two films that are on the line'}</p><div class="directory pickList">${vis.map((m,i)=>`<button data-action="chancePick" data-choice="${i}"><b>${E(m.title)}</b><small>${E(m.year)}</small></button>`).join('')}</div>${pool.length>12?'<div class="actions"><button data-action="chanceMore">Show other films</button></div>':''}`;
  state.pickPool=vis;return
 }
 const tabs=''&&`<div class="tabs"><button data-action="chanceMode" data-choice="0" aria-pressed="${c.mode==='coin'}">Coin flip</button><button data-action="chanceMode" data-choice="1" aria-pressed="${c.mode==='rps'}">Rock paper scissors</button></div>`;
if(c.phase==='choose'&&c.mode==='coin'){
  out.innerHTML=`${tabs}<div class="voteStage coinCall callClean"><h3 class="callHead">Call it for <b>${E(c.a.title)}</b></h3><div class="coinStage inspectStage"><canvas id="inspectCanvas" aria-label="Your hand holding a one euro coin. Tap to turn it over."></canvas></div><div class="callBtns"><button class="primary" data-action="coinSide" data-choice="0" id="turnH"><b>Heads</b><small>the harp</small></button><button class="primary" data-action="coinSide" data-choice="1" id="turnT"><b>Tails</b><small>the 1</small></button></div><p class="callNote">${E(c.b.title)} gets the other side.</p></div>`;
  chance.pending='heads';try{Games.coinPreload?.(0)}catch{}
  if(Games?.inspect){inspectRig=Games.inspect($('inspectCanvas'),{sfx:gameSfx});$('inspectCanvas').onclick=()=>coinTurn(inspectRig.side()?0:1);for(const [id,s] of [['turnH',0],['turnT',1]]){const b=$(id);if(b){b.onfocus=b.onmouseenter=()=>coinTurn(s)}}}
  return
 }
 if(c.phase==='pass'){
  out.innerHTML=`${tabs}<div class="voteStage coinCall"><span class="eyebrow">Pass the remote</span><h3>Player 2 takes ${E(c.side==='heads'?'tails':'heads')}</h3><div class="coinPop"><div class="rentalCover">${image(c.b)}</div><div><h3>${E(c.b.title)}</h3><p>Player 1 called ${E(c.side)} for ${E(c.a.title)}. This is the other side of the coin.</p></div></div><div class="actions"><button class="primary" data-action="flipCoin">Flip the coin</button></div></div>`;
  return
 }
 if(c.phase==='flipping'){
  const order=c.side==='heads'?[c.a,c.b]:[c.b,c.a];
  out.innerHTML=`${tabs}<div class="coinStage" id="coinBox" role="img" aria-label="A hand flips a coin. ${E(order[0].title)} is heads, ${E(order[1].title)} is tails."></div>`;
  (Games.coinVideo||Games.coin)($('coinBox'),{sfx:gameSfx,films:order,call:c.side,onEnd:w=>{if(screen!=='chance')return;const f=order[w];c.winner=f===c.a?0:1;c.reveal=`The coin came up ${w?'tails':'heads'}. ${f.title} wins.`;c.phase='result';setTimeout(()=>{if(screen==='chance'){celebrate();refreshGame('playChanceWinner')}},700)}});
  return
 }
  if(c.mode==='rps'){
  const moves=['Rock','Paper','Scissors'];
 if(c.phase==='rps'&&c.step==='ready'){
   out.innerHTML=`${tabs}<div class="voteStage rpsStage"><span class="eyebrow">Best of three · ${c.score[0]}–${c.score[1]}</span><h3>Pass the remote to Player ${c.player+1}</h3><p>Playing for <b>${E((c.player?c.b:c.a).title)}</b>. The other player looks away. Nothing is shown until you are ready.</p><div class="actions"><button class="primary" data-action="rpsShow">I'm Player ${c.player+1}. Show my choices</button></div></div>`;
   return
  }
  if(c.phase==='rps'){
   out.innerHTML=`${tabs}<div class="voteStage rpsStage"><span class="eyebrow">Best of three · ${c.score[0]}–${c.score[1]}</span><h3>${c.step==='reveal'?'Reveal':`Player ${c.player+1}, choose`}</h3><p>${c.step==='reveal'?(c.animDone?E(c.reveal):'Rolling down the lane… tap to skip.'):`Playing for <b>${E((c.player?c.b:c.a).title)}</b>. Buttons are shuffled so nobody can read your choice from where you tap.`}</p><div class="actions">${c.step==='reveal'?(c.animDone?`<button class="primary" data-action="rpsNext">${c.winner!==null?'See the winner':'Next round'}</button>`:''):''}</div>${c.step==='reveal'?'':rpsCards(c.order)}</div>`;
   if(c.step==='choose')gameTimer(out,'cc'+c.turn,8,()=>{if(screen==='chance'&&chance&&chance.step==='choose'){message('Time’s up. A random move was played.');chanceRps(Math.random()*3|0)}});
   if(c.step==='reveal'&&!c.animDone){const id=c.revealId;rpsStage(out,0,c.moves,id,0,()=>{if(!chance||chance.revealId!==id||screen!=='chance')return;chance.animDone=true;paint(false);focusSoon('chance')})}
   return
  }
 }
 if(c.phase==='result'){
  const w=c.winner===0?c.a:c.b;
  out.innerHTML=`<div class="voteResult"><div class="rentalCover">${image(w)}</div><div><span class="eyebrow">${c.mode==='coin'?'Coin flip':'Rock paper scissors'} / winner</span><h3>${E(w.title)}</h3><p>${E(c.reveal||'')}</p><div class="actions"><button class="primary" data-action="playChanceWinner">Take ${E(w.title)} to the TV</button><button data-action="chanceAgain">Again</button></div></div></div>`;
  return
 }
 out.innerHTML=tabs
}
let inspectRig=null;
function coinTurn(i){if(!chance)return;chance.pending=i?'tails':'heads';try{Games.coinPreload?.(i?1:0)}catch{}inspectRig?.turn(i);
 const h=$('turnH'),t=$('turnT'),b=$('coinChoose');if(h)h.setAttribute('aria-pressed',String(!i));if(t)t.setAttribute('aria-pressed',String(!!i));if(b)b.textContent=i?'Choose tails':'Choose heads'}
function coinChoose(){if(!chance)return;try{gameSfx('lock')}catch{}coinSide(chance.pending==='tails'?1:0)}
function coinSide(i){if(!chance)return;chance.side=i?'tails':'heads';flipCoin()}   // picking a side starts the flip straight away: no second player to pass the remote to
function flipCoin(){if(!chance)return;chance.phase='flipping';chance.winner=null;paint(false);sfx(false)}
function chanceMode(i){if(!chance)return;chance.mode=i?'rps':'coin';chance.phase=i?'rps':(chance.winner!==null?'result':'choose');if(i){chance.step='ready';chance.player=0;chance.moves=[];chance.score=[0,0];chance.winner=null;chance.reveal=''}paint(false)}
function chanceRps(i){
 if(!chance||chance.step!=='choose')return;
 const moves=['Rock','Paper','Scissors'];
 chance.moves[chance.player]=i;
 if(chance.player===0){chance.player=1;chance.step='ready';chance.order=null;paint(false);return}
 const [a,b]=chance.moves,res=(a-b+3)%3;
 chance.step='reveal';chance.revealId=(chance.revealId||0)+1;chance.animDone=false;
 if(res===0){chance.reveal=`${moves[a]} vs ${moves[b]} — a draw.`;chance.winner=null}
 else{const w=res===1?0:1;chance.score[w]++;chance.reveal=`${moves[a]} vs ${moves[b]} — ${(w?chance.b:chance.a).title} takes the round.`;chance.winner=chance.score[w]>=2?w:null;
  if(chance.winner!==null)chance.reveal+=` ${(w?chance.b:chance.a).title} wins the match.`}
 sfx(res!==0);paint(false)
}
function rpsShow(){if(!chance)return;const o=[0,1,2];for(let i=2;i>0;i--){const j=Math.random()*(i+1)|0;[o[i],o[j]]=[o[j],o[i]]}chance.order=o;chance.step='choose';chance.turn=(chance.turn||0)+1;paint(false)}
function rpsNext(){
 if(!chance)return;
 if(chance.winner!==null){chance.phase='result';celebrate();paint(false);return}
 chance.player=0;chance.moves=[];chance.step='ready';chance.order=null;paint(false)
}
function chanceAgain(){const a=chance?.a,b=chance?.b;battleResetChance();if(a&&b){chance.a=a;chance.b=b}chance.phase='choose';paint(false)}
function quitPaint(out){
 const closed=screen==='stopped';
 out.innerHTML=`<div class="stopCard"><p>${closed?'Your saved picks, imports and settings are unchanged.':'Leave this visit? Saved picks, imports and settings will stay. The current vote and arcade round will end.'}</p><div class="actions">${closed?'<button data-action="restart" class="primary">Reopen at entrance</button>':'<button data-action="close" class="primary">Keep browsing</button><button data-action="confirmQuit">Quit shop</button>'}</div></div>`;
}
function resetVisit(){
 vote=newVote();battle=null;battleRig=null;chance=null;clawRig?.stop();clawRig=null;stopSpinMeter();clearTimeout(timerSpin);wheelSeq=0;
 stopTrailer();tvIndex=0;world.restart();grabbing=false;touchCamera=null;keyMap.clear();resetJoy();clearTimeout(timer);$('tip').classList.remove('on');store();
}
function restartVisit(){resetVisit();returnShop();document.activeElement?.blur();toneOnGesture();message('Back at the entrance.')}
function quitVisit(){
 resetVisit();show('stopped');body.classList.add('stopped');soundRefresh();audio?.suspend();
 if(TV)native('quit');
}
function openCase(m,origin=null,stay=false,focus=''){
 if(!m)return;
 const record=titleRecord(m);
 const inspection={m:record?.db?labelMovie(m):m,origin,open:false,angle:-12,tilt:0,meta:record?.db||m.db?'ready':record?.missing?'missing':S.tmdbKey()?'unloaded':'offline'};
 const parent=previous;
 show('case',inspection,!stay&&screen!=='shop',stay?parent:null);
 if(focus)requestAnimationFrame(()=>{if(screen==='case'&&state===inspection)(panel.querySelector(`[data-action="${focus}"]:enabled`)||$('caseOpen'))?.focus()});
}
async function loadCurrentTitle(){
 if(screen!=='case'||!S.tmdbKey()||state.meta==='loading')return;
 const inspection=state,m=state.m;
 inspection.meta='loading';replaceCase();
 try{
  const result=await S.loadDetails(m,{refresh:inspection.retry===true,knownId:genreHint(m)?.id});
  inspection.m=labelMovie(m);inspection.meta=result.db?'ready':'missing';if(!sortJob)sortResult='';store();
 }catch{inspection.meta='error';inspection.retry=true}
 if(screen==='case'&&state===inspection)replaceCase();
 else if(screen==='synopsis'&&state.inspection===inspection){const pos=$('fullText').scrollTop;synopsisPaint($('content'));$('fullText').focus({preventScroll:true});$('fullText').scrollTop=pos}
}
function takeFromShelf(i){
 const view=state.view||state.items;
 if(screen!=='shelf'||!view[i]||grabbing)return;
 const origin=state,m=view[i];origin.index=i;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){openCase(m,origin);return}
 grabbing=true;overlay.classList.add('taking');sfx();
 setTimeout(()=>{overlay.classList.remove('taking');if(grabbing&&screen==='shelf'&&state===origin)openCase(m,origin)},110)
}
function switchCase(d){
 const origin=state.origin,ix=(origin?.index??0)+d;
 if(!origin?.items[ix])return;
 origin.index=ix;openCase(origin.items[ix],origin,true,d<0?'casePrev':'caseNext');sfx(false)
}
const dateLabel=s=>s&&/^\d{4}-\d{2}-\d{2}$/.test(s)?new Date(`${s}T12:00:00Z`).toLocaleDateString('en-IE',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}):s;
function tmdbFacts(m){
 const d=m.db;if(!d)return '';
 const currency=new Intl.NumberFormat('en-IE',{style:'currency',currency:'USD',maximumFractionDigits:0});
 const facts=[[m.type==='series'?'Created by':'Directed by',d.people],['Featuring',d.cast],['Genres',m.genre],
  [m.type==='series'?'First aired':'Released',dateLabel(d.date)],['Last aired',dateLabel(d.lastAir)],['Certificate',d.certificate],
  ['Original title',d.original&&d.original!==(d.name||m.title)?d.original:''],['Studios',d.studios],['Networks',d.networks],['Production',d.countries],
  ['Languages',d.languages?.length?d.languages:d.originalLanguage?.toUpperCase()],['Status',d.status],['Seasons',d.seasons],['Episodes',d.episodes],
  ['Budget',d.budget>0?currency.format(d.budget):''],['Box office',d.revenue>0?currency.format(d.revenue):'']];
 return `<dl class="caseFacts">${facts.filter(([,v])=>Array.isArray(v)?v.length:v).map(([k,v])=>`<div><dt>${E(k)}</dt><dd>${E(Array.isArray(v)?v.join(', '):v)}</dd></div>`).join('')}</dl>`;
}
function faceName(){const yaw=((state.angle+180)%360+360)%360-180;return state.open?'Disc tray':Math.abs(yaw)<48?'Front sleeve':Math.abs(yaw)>132?'Back sleeve':yaw>0?'Spine':'Case edge'}
function updateCase(){
 const el=$('caseModel'),name=faceName();if(!el)return;
 caseMesh?.(state,$('caseSlot').classList.contains('dragging'));el.dataset.face=name;
 $('caseFace').textContent=name;$('caseOpen').textContent=state.open?'Close case':'Open case';$('caseOpen').setAttribute('aria-expanded',String(state.open));
}
function casePaint(out){
 const m=state.m,d=m.db,chosen=picks.some(x=>sameMovie(x,m)),a=validImage(m.poster),b=validImage(m.bg), format=m.type==='series'?'TV Box Set':'DVD Video';
 const label={loading:'Loading TMDB details…',unloaded:'Catalogue details. TMDB has not been loaded for this title.',offline:'Catalogue details. Connect TMDB in Settings for more.',ready:'Saved TMDB details',missing:'No TMDB match was found. Showing catalogue details.',error:'Could not load TMDB details. Try again or check the connection in Settings.'}[state.meta];
 const origin=state.origin, DV=XVD.inspect();
 const shelfName=m.s==='b'?'Bargain basket':m.source||world.sd[m.shelf]?.[0]||'Catalogue';
 const facts=[['Year',m.year||'—'],['Runtime',m.runtime?`${m.runtime} min`:'—'],['Certificate',d?.certificate||'—'],['Rating',d?.rating!=null?d.rating.toFixed(1):m.rating||'—'],['Format',format],['Shelf',shelfName]];
 out.innerHTML=`<div class="inspect">
  <div class="inspectVignette" aria-hidden="true"></div>
  <header class="inspectTop"><div><span class="eyebrow">${E(shelfName)} / ${E(format)}</span><h3>${E(d?.name||m.title)}</h3><div class="caseChips">${[m.year,m.runtime,d?.certificate,d?.rating!=null?`TMDB ${d.rating.toFixed(1)}`:m.rating?`IMDb ${m.rating}`:null].filter(Boolean).map(v=>`<span>${E(v)}</span>`).join('')}</div></div><div class="inspectMark"><b>XV</b><span>ITEM<br>INSPECT</span></div></header>
  <div class="inspectMain">
   <div class="inspectItem"><div class="caseSlot" id="caseSlot"><div class="inspectRing" aria-hidden="true"></div><canvas id="caseModel" role="img" aria-label="Rotatable 3D DVD case of ${E(m.title)}"></canvas></div>
    <p class="caseHint"><strong id="caseFace"></strong><span class="deviceHint">${DV.hint}</span></p>
    <div class="actions caseControls" data-device="${XVD.kind}"><button data-action="turnLeft" aria-label="${DV.aria.left}">${DV.left}</button><button id="caseOpen" data-action="openCase" aria-expanded="false">${DV.open}</button><button data-action="turnRight" aria-label="${DV.aria.right}">${DV.right}</button></div><div class="actions caseBasketRow"><button id="caseSave" data-action="save" aria-pressed="${chosen}">${chosen?'Take out of basket':'Add to basket'}</button></div></div>
   <aside class="inspectStats" tabindex="0" aria-label="Details. Scroll down for Stremio, trailer and basket"><div class="statGrid">${facts.map(([k,v])=>`<div><span>${E(k)}</span><b>${E(v)}</b></div>`).join('')}</div>
    <p class="caseGenres">${E((m.genre||[]).slice(0,3).join(' · ')||'Genre not listed')}</p>
    <p class="synopsis">${E(d?.overview||m.desc||'No synopsis available for this title.')}</p>
    <button data-action="synopsis" aria-label="Read full synopsis and movie details">Read full synopsis</button>
    <p class="metadataState" role="status">${E(label||'')}</p>${!S.tmdbKey()?'<button class="loadTitle" data-action="linkDb">Link film DB (TMDB)</button>':''}${S.tmdbKey()&&['unloaded','error'].includes(state.meta)?`<button class="loadTitle" data-action="loadTitle">${state.meta==='error'?'Retry TMDB details':'Load TMDB details'}</button>`:''}
    <div class="actions caseActions"><button class="primary" data-action="stremio">Open in Stremio ↗</button><button data-action="carryTV">Take to the TV</button>${m.type==='movie'?'<button data-action="nominate">Nominate</button>':''}${m.trailer||media[m.id]?'<button data-action="caseTrailer">Trailer</button>':''}</div><p class="subline" id="handoff" role="status"></p>
    ${origin?`<div class="caseBrowse"><span>${origin.index+1} of ${origin.items.length} on this shelf</span><div class="actions"><button data-action="casePrev"${origin.index===0?' disabled':''}>← Previous disc</button><button data-action="caseNext"${origin.index>=origin.items.length-1?' disabled':''}>Next disc →</button></div></div>`:''}
   </aside>
  </div>
  <footer class="inspectBar">${XVD.bar?XVD.bar():''}<span class="inspectOnly">Floating item menu · ${E(m.type==='series'?'Box set':'DVD')}</span></footer>
 </div>`;
 caseMesh=window.makeCase3D($('caseModel'),m,format,a,b,validImage(m.localPoster));updateCase();
 const slot=$('caseSlot');let drag=null;
 if(/twin peaks/i.test(m.title||'')){const b=document.createElement('button');b.type='button';b.className='secretDisc';b.dataset.action='enterRoom';b.setAttribute('aria-label','Strange glowing disc');b.innerHTML='<svg viewBox="0 0 40 40" width="34" height="34" fill="none" stroke="#ffd6d6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4L29.5 13.5L20 23L10.5 13.5Z"/><path d="M14.5 18L8 35M25.5 18L32 35"/></svg>';b.hidden=!state.open;slot.append(b)}
 if(window.xvThemeFor!==m){clearTimeout(window.xvThemeT);window.xvThemeFor=m;if(window.xvSpotify?.connected){const mm=m;window.xvThemeT=setTimeout(()=>{if(screen==='case'&&state.m===mm)window.xvSpotify.playTheme(mm).then(n=>{if(n)message('Spotify: playing '+n)})},5000)}}
 slot.onpointerdown=e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,id:e.pointerId};slot.setPointerCapture(e.pointerId);slot.classList.add('dragging')};
 slot.onpointermove=e=>{if(drag?.id!==e.pointerId)return;const angle=state.angle+(e.clientX-drag.x)*.85;state.angle=state.open?Math.max(-44,Math.min(44,angle)):angle;state.tilt=Math.max(-24,Math.min(24,state.tilt-(e.clientY-drag.y)*.38));drag={x:e.clientX,y:e.clientY,id:e.pointerId};updateCase()};
 slot.onlostpointercapture=()=>{drag=null;slot.classList.remove('dragging');if(screen==='case')updateCase()};
}
function synopsisPaint(out){const {inspection}=state,m=inspection.m;out.innerHTML=`<span class="eyebrow">${m.db?.overview?'The Movie Database':'Catalogue'} / ${E(m.year)}</span><h3>${E(m.db?.name||m.title)}</h3><p class="subline">${remote?'Press Up or Down to scroll. Press Back to return.':'Scroll to read the complete synopsis and credits.'}</p><div id="fullText" tabindex="0" aria-label="Complete synopsis and movie facts"><p class="synopsis">${E(m.db?.overview||m.desc||'No synopsis available for this title.')}</p>${tmdbFacts(m)}</div>`}
function replaceCase(){const active=document.activeElement?.dataset?.action,scroll=panel.scrollTop;casePaint($('content'));if(active)(panel.querySelector(`[data-action="${active}"]`)||(active==='loadTitle'?panel.querySelector('[data-action=synopsis]'):null))?.focus({preventScroll:true});panel.scrollTop=scroll}
function turnCase(direction){if(screen!=='case')return;let a=state.angle+direction*(state.open?18:90);state.angle=state.open?Math.max(-44,Math.min(44,a)):a;state.tilt=0;updateCase();sfx(false)}
function toggleCase(){state.open=!state.open;const sd=document.querySelector('.secretDisc');if(sd){sd.hidden=!state.open;if(state.open)runeSfx(true)}state.angle=state.open?0:-12;state.tilt=0;updateCase();sfx(state.open)}
const sameMovie=S.sameMovie;
function savePick(){
 const m=state.m, i=picks.findIndex(x=>sameMovie(x,m));if(i<0)picks.push(m);else picks.splice(i,1);S.write('picks',picks);syncBasketBadge();
 sfx();if(i<0){returnShop();message(`${m.title} added to your basket.`);return}
 const b=$('caseSave');if(b){b.textContent='Add to basket';b.setAttribute('aria-pressed','false')}
}
function handoff(){
 const m=state.m, uri=S.stremioURL(m), note=$('handoff');
 if(TV){const res=native('stremio',uri);note.textContent=res==='ok'?`Opening ${m.title} in Stremio…`:'Stremio did not accept the link. Install or update the Android TV version of Stremio and try again.';return}
 const web=`https://web.stremio.com/#/search?search=${encodeURIComponent(m.title+(m.year?' '+m.year:''))}`;
 note.innerHTML=`Continue in ${link(web,'Stremio Web ↗')}, or <a href="${E(uri)}" id="nativeTry">try the installed Stremio app</a>.`;
 note.querySelector('a')?.focus()
}
const sources={all:'All shelves',picks:'My picks',letter:'Letterboxd',trakt:'Trakt'};
function movieList(source){return source==='letter'?letterShelf:source==='trakt'?traktShelf:source==='picks'?S.dedupe(picks).map(labelMovie):catalogue}
function inventoryPaint(out){
 state.filter=state.filter||'all';state.term=state.term||'';state.genre=state.genre||'';
 const kinds=[['all','Everything'],['movie','Films'],['series','TV box sets'],['new','New releases'],['pre','Pre-owned']];
 out.innerHTML=`<div class="filters">${Object.entries(sources).map(([k,n])=>`<button data-filter="${k}" aria-pressed="${state.filter===k}">${n} (${movieList(k).length})</button>`).join('')}<button data-action="collections">Collections</button></div>
 <div class="subRow">${kinds.map(([v,n])=>`<button class="subChip" data-kind="${v}" aria-pressed="${(state.kind||'all')===v}">${n}</button>`).join('')}</div>
 <div class="inventoryTools"><input id="search" type="search" aria-label="Search titles" placeholder="Search titles…" value="${E(state.term)}"><select id="genre" aria-label="Filter genre"><option value="">All categories</option>${Object.entries(Shelving.bays).filter(([k])=>!['L','T','%','&'].includes(k)).sort((a,b)=>a[1][0].localeCompare(b[1][0])).map(([k,[n]])=>`<option value="${k}"${state.genre===k?' selected':''}>${E(n)}</option>`).join('')}</select></div><p class="subline" id="stockStatus"></p><div id="stockGrid" class="stockGrid"></div><div class="actions" id="stockMore"></div>`;
 $('search').oninput=()=>{state.term=$('search').value;state.limit=96;listPaint()};$('genre').onchange=()=>{state.genre=$('genre').value;state.limit=96;listPaint()};listPaint();
}
function listPaint(){
 const kind=state.kind||'all';
 const list=movieList(state.filter).filter(m=>(kind==='all'||(kind==='movie'?m.type!=='series':kind==='series'?m.type==='series':kind==='new'?m.s==='N':m.s==='P'))&&(!state.genre||m.shelves?.includes(state.genre))&&(!state.term||`${m.title} ${m.year}`.toLowerCase().includes(state.term.toLowerCase().trim())));
 const limit=state.limit||96;state.items=list.slice(0,limit);
 $('stockStatus').textContent=`${list.length} ${list.length===1?'title':'titles'}${list.length>limit?` · showing ${limit}`:''}`;
 $('stockGrid').innerHTML=state.items.map((m,i)=>`<button class="stockCard" data-item="${i}"><span class="bayCase">${image(m,i<12?'eager':'lazy')}</span><span>${E(m.title)}<small>${E(m.year)}${m.type==='series'?' · TV':''}</small></span></button>`).join('');
 if(!list.length)$('stockGrid').outerHTML='<div id="stockGrid" class="empty">'+(state.term||state.genre?'No titles match. Try clearing the search or category.':state.filter==='picks'?'Inspect a DVD and choose Save pick.':'Import or link this shelf through Settings.')+'</div>';else $('stockGrid').className='stockGrid';
 $('stockMore').innerHTML=list.length>limit?'<button data-action="more">Show more titles</button>':(!list.length&&!state.term&&!state.genre&&state.filter!=='picks'?'<button data-action="settings">Open settings</button>':'');
}
function wheelPool(){return movieList(state.source||'all').filter(x=>x.type==='movie')}
function wheelPaint(out){
 state.source=state.source||'all';const pool=wheelPool();
 out.innerHTML=`<div class="filmWheel"><label for="wheelSource">Draw from </label><select id="wheelSource">${Object.entries(sources).map(([k,n])=>`<option value="${k}"${state.source===k?' selected':''}>${n}</option>`).join('')}</select><div class="wheelArt" aria-hidden="true"><canvas id="wheelCv" width="480" height="480" aria-label="Film roulette wheel"></canvas></div><h3 id="wheelTitle">${E(state.winner?.title||'What are we watching?')}</h3><p id="wheelNote">${pool.length?`${pool.length} films in the draw. TV box sets are excluded.`:'No films in this pool. Try All shelves or save a few picks.'}</p><div class="actions"><button class="primary" id="spin" data-action="spin"${pool.length?'':' disabled'}>Spin the wheel</button><button id="wheelInspect" data-action="wheelInspect"${state.winner?'':' hidden'}>Inspect winner</button></div></div>`;
 wheelSample(pool);wheelDraw();wheelAnim();
 $('wheelSource').onchange=()=>{clearTimeout(timerSpin);wheelSeq++;state.source=$('wheelSource').value;state.winner=null;wheelPaint(out);$('wheelSource').focus()};
}
const wheelCols=['#b3262f','#1f4e8c','#c78a1a','#1d7a5a','#7b3a96','#c4571f','#2a6f97','#8f2d56'];
function wheelSample(pool,must){
 const pick=[...pool].sort(()=>Math.random()-.5).slice(0,Math.min(12,pool.length));
 if(must&&!pick.includes(must))pick[Math.random()*pick.length|0]=must;
 state.wheel={segs:pick,rot:state.wheel?.rot||0}
}
let wheelRate=1,wheelSpinning=false,wheelFlash=0,wheelAnimOn=false;
const BULBS=['#ff3b3b','#ffd23a','#3bff6a','#3ba8ff','#ff3bd9','#ff9a2e'];
function wheelDraw(){
 const cv=$('wheelCv'),w=state.wheel;if(!cv||!w)return;const c=cv.getContext('2d'),S0=cv.width,R=S0/2-34,n=Math.max(1,w.segs.length),sec=Math.PI*2/n,now=performance.now()/1000;
 c.clearRect(0,0,S0,S0);c.save();c.translate(S0/2,S0/2);
 // marquee ring: a plate of dark wood studded with bulbs that chase and change colour like Christmas lights
 const RO=S0/2-3;c.beginPath();c.arc(0,0,RO,0,7);const pg=c.createLinearGradient(-RO,-RO,RO,RO);pg.addColorStop(0,'#5a3a1c');pg.addColorStop(1,'#241408');c.fillStyle=pg;c.fill();c.strokeStyle='#e7c06a';c.lineWidth=3;c.stroke();
 const NB=28,RB=S0/2-17,flashing=now<wheelFlash,ph=now*wheelRate;
 for(let i=0;i<NB;i++){
  const a=i/NB*Math.PI*2,x=Math.cos(a)*RB,y=Math.sin(a)*RB,ci=(i+Math.floor(ph*3))%BULBS.length,on=flashing?Math.floor(now*7)%2===0:((i+Math.floor(ph*6))%3!==0)||wheelRate>2,col=flashing?'#fff6c8':BULBS[ci];
  c.beginPath();c.arc(x,y,7.5,0,7);c.fillStyle='#1b120a';c.fill();
  if(on){const g=c.createRadialGradient(x,y,0,x,y,19);g.addColorStop(0,col+'ff');g.addColorStop(.35,col+'aa');g.addColorStop(1,col+'00');c.fillStyle=g;c.beginPath();c.arc(x,y,19,0,7);c.fill();c.beginPath();c.arc(x,y,6.4,0,7);c.fillStyle=col;c.fill();c.beginPath();c.arc(x-2,y-2.2,2.3,0,7);c.fillStyle='#ffffffcc';c.fill()}
  else{c.beginPath();c.arc(x,y,6,0,7);c.fillStyle='#3a2b1d';c.fill();c.beginPath();c.arc(x-2,y-2,2,0,7);c.fillStyle='#ffffff30';c.fill()}
 }
 c.beginPath();c.arc(0,0,R+6,0,7);c.fillStyle='#2a1d10';c.fill();
 for(let i=0;i<n;i++){
  const a0=w.rot+i*sec,a1=a0+sec;c.beginPath();c.moveTo(0,0);c.arc(0,0,R,a0,a1);c.closePath();c.fillStyle=wheelCols[i%wheelCols.length];c.fill();c.strokeStyle='#ffe9b0';c.lineWidth=2;c.stroke();
  c.save();c.rotate(a0+sec/2);c.fillStyle='#fff';c.textAlign='right';c.textBaseline='middle';
  const fs=Math.max(12,Math.min(24,R*.62*sec));c.font=`800 ${fs}px "Barlow Condensed",system-ui,sans-serif`;c.shadowColor='#000a';c.shadowBlur=3;
  let t=String(w.segs[i].title||'');const maxW=R*.74;while(c.measureText(t).width>maxW&&t.length>4)t=t.slice(0,-2);if(t!==w.segs[i].title)t=t.trimEnd()+'…';
  c.fillText(t,R-14,0);c.restore()
 }
 c.beginPath();c.arc(0,0,R*.13,0,7);c.fillStyle='#f3d98a';c.fill();c.strokeStyle='#7a5a1a';c.lineWidth=3;c.stroke();
 c.restore()
}
function wheelAnim(){
 if(wheelAnimOn)return;wheelAnimOn=true;let last=0;
 const f=t=>{if(screen!=='wheel'||!$('wheelCv')?.isConnected){wheelAnimOn=false;return}
  if(!wheelSpinning&&t-last>33){last=t;wheelDraw()}requestAnimationFrame(f)};
 requestAnimationFrame(f)
}
function wheelUnder(){const w=state.wheel,n=w.segs.length,sec=Math.PI*2/n;const ang=((-Math.PI/2-w.rot)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);return Math.min(n-1,Math.floor(ang/sec))}
function spin(){
 const pool=wheelPool();if(!pool.length||$('spin').disabled)return;
 const winner=pool[Math.floor(Math.random()*pool.length)];wheelSample(pool,winner);
 const w=state.wheel,n=w.segs.length,sec=Math.PI*2/n,wi=w.segs.indexOf(winner);
 $('spin').disabled=true;$('wheelSource').disabled=true;$('wheelInspect').hidden=true;sfx();
 const seq=++wheelSeq,start=w.rot,target0=-Math.PI/2-(wi+.5)*sec,turns=5+Math.floor(Math.random()*3);
 let end=target0;while(end<start+turns*Math.PI*2)end+=Math.PI*2;
 const dur=7200,t0=performance.now();let lastSeg=-1;wheelSpinning=true;wheelRate=1;
 const tick=now=>{
  if(screen!=='wheel'||seq!==wheelSeq||!$('wheelCv')?.isConnected){wheelSpinning=false;return}
  const k=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-k,4);w.rot=start+(end-start)*e;wheelRate=1+(1-k)*5;wheelDraw();try{gameSfx('loop','wind',(1-k)*.5)}catch{}
  const u=wheelUnder();if(u!==lastSeg){lastSeg=u;if($('wheelTitle'))$('wheelTitle').textContent=w.segs[u].title;if(k<.985)try{gameSfx('rtick',k)}catch{}}
  if(k<1){requestAnimationFrame(tick);return}
  wheelSpinning=false;wheelRate=1;wheelFlash=performance.now()/1000+2.2;try{gameSfx('rfinal')}catch{}
  state.winner=winner;$('spin').disabled=false;$('wheelSource').disabled=false;$('wheelTitle').textContent=winner.title;$('wheelNote').textContent=[winner.year,winner.genre?.[0],'Tonight’s pick'].filter(Boolean).join(' · ');$('wheelInspect').hidden=false;if(remote)$('wheelInspect').focus();celebrate()
 };
 requestAnimationFrame(tick)
}

/* bargain-bin fishing: a rod, a Stardew-style meter, and the disc you land is yours to keep or throw back */
var fishRig=null,fishCatch=null;
function fishPaint(out){
 let films=bayItems('b').filter(m=>m&&m.title);if(!films.length)films=catalogue.filter(m=>m&&m.title).slice(0,24);
 fishCatch=null;
 out.innerHTML=`<div class="fishLayout"><div class="fishStage"><canvas id="fishCanvas" aria-label="First person view of a fishing rod over the bargain bin full of DVD cases. Hold Select to cast and reel."></canvas><div class="fishCatch" id="fishCatch" hidden></div></div><p class="subline" id="fishNote" role="status">${remote?'Press SELECT to cast. Press it again at the bite, then tap SELECT to keep the green bar on the disc.':'Press and hold REEL to cast into the bin.'}</p><div class="actions" id="fishActions"><button class="primary fishReel" id="fishReel" type="button"${remote?' hidden':''}>Hold to cast / reel</button></div></div>`;
 fishRig=Games.fish($('fishCanvas'),{sfx:gameSfx,films,onEvent:fishEvent,easy:remote});
 [60,250].forEach(d=>setTimeout(()=>{if(screen==='fish'&&!fishCatch){if(remote){const st=document.querySelector('.fishStage');if(st){st.tabIndex=-1;st.focus({preventScroll:true})}}else $('fishReel')?.focus({preventScroll:true})}},d));
 $('fishCanvas').closest('.fishLayout').addEventListener('contextmenu',e=>e.preventDefault());
 const rb=$('fishReel');const dn=e=>{e.preventDefault();fishRig?.hold(true)},up=()=>fishRig?.hold(false);
 rb.addEventListener('pointerdown',dn);rb.addEventListener('pointerup',up);rb.addEventListener('pointerleave',up);rb.addEventListener('pointercancel',up);
}
function fishEvent(type,m){
 const note=$('fishNote');if(!note)return;
 const say={idle:remote?'Press SELECT to cast into the bin.':'Press and hold REEL to cast into the bin.',cast:'Casting…',wait:'Waiting for a bite… keep still.',bite:remote?'BITE! Press SELECT!':'BITE! Press now!',reel:remote?'Tap SELECT to lift the green bar. Keep it on the disc.':'Hold to lift the green bar. Keep it on the disc.',caught:'Got one!',away:'It slipped off the hook.',lost:'It got away…',early:'Too soon. Reeled in.'};
 if(type==='phase'){if(say[m])note.textContent=say[m];if(m==='idle'){const r=$('fishReel');if(r&&!remote)r.hidden=false}return}
 if(type==='away'||type==='lost'||type==='early'){note.textContent=say[type];return}
 if(type==='caught'){
  fishCatch=m;const box=$('fishCatch');if(!box)return;
  const meta=[m.year,m.genre?.[0]].filter(Boolean).join(' · ');
  box.hidden=false;box.innerHTML=`<div class="catchCard"><span class="eyebrow">You caught</span><div class="rentalCover">${image(m)}</div><h3>${E(m.title)}</h3>${meta?`<p>${E(meta)}</p>`:''}<div class="actions"><button class="primary" data-action="fishKeep" id="fishKeep">Add to basket</button><button data-action="fishThrow" id="fishThrow">Throw back</button></div></div>`;
  const r=$('fishReel');if(r)r.hidden=true;note.textContent=`You landed ${m.title}.`;
  if(remote||matchMedia('(pointer:coarse)').matches)setTimeout(()=>$('fishKeep')?.focus(),50);else $('fishKeep')?.focus()
 }
}
function fishDone(){const box=$('fishCatch');if(box){box.hidden=true;box.innerHTML=''}fishCatch=null;fishRig?.again();const r=$('fishReel');if(r&&!remote)r.hidden=false}
function fishKeep(){const m=fishCatch;if(!m)return;if(!picks.some(x=>sameMovie(x,m))){picks.push(m);S.write('picks',picks);syncBasketBadge()}
 try{gameSfx('prize')}catch{}message(`${m.title} added to your basket.`);fishDone()}
function fishThrow(){const m=fishCatch;if(!m)return;try{gameSfx('splash')}catch{}message(`${m.title} thrown back.`);fishDone()}
function setupStatus(id,t){if($(id))$(id).textContent=t}
let authGeneration=0,busy=false, syncBusy=false, codeView=null;
let sortJob=null, sortResult='', tmdbNote='', traktNote='';
function storageStatus(){
 const {native,errors}=S.saves();
 setupStatus('saveStatus',TV&&native?errors?'Some changes could not be written to this Fire TV. Check available storage.':'Settings, connections and imported shelves are saved on this Fire TV.':TV?'This build could not open device storage. Changes will last for this visit only.':'Browser preview: settings, account connections and imports last for this visit only. Use the Fire TV app to save them.')
}
function sortStatus(){
 const items=rawCatalogue(), checked=items.filter(titleRecord).length, saved=items.filter(m=>titleRecord(m)?.db).length;
 setupStatus('sortStatus',sortResult||`${saved} of ${items.length} titles have saved TMDB details.${checked>saved?` ${checked-saved} checked with no match.`:''}`);
 if($('tmdbSort')){
  $('tmdbSort').disabled=!!sortJob||!S.tmdbKey()||checked===items.length;
  $('tmdbSort').textContent=checked?'Load remaining titles':'Load TMDB catalogue';
  $('tmdbRefresh').disabled=!!sortJob||!S.tmdbKey()||!checked;
 }
 storageStatus()
}
async function loadCatalogue(refresh=false){
 if(!S.tmdbKey()||sortJob)return;
 const token=S.tmdbKey(),items=rawCatalogue(),pending=refresh?items:items.filter(m=>!titleRecord(m));sortJob=true;
 let done=0,failed=0,halt='';
 const progress=()=>{sortResult=`${refresh?'Refreshing':'Loading'} ${done} of ${pending.length} titles…`;sortStatus()};
 progress();
 try{
  for(let i=0;i<pending.length;i+=3){
   if(token!==S.tmdbKey()||halt)break;
   await Promise.all(pending.slice(i,i+3).map(async m=>{
    try{await S.loadDetails(m,{refresh,knownId:genreHint(m)?.id,persist:false})}catch(e){
     failed++;if([401,403,429].includes(e.status))halt=e.status===429?'TMDB rate limit reached. Try again later.':'TMDB rejected the connection. Check the key.';
    }finally{done++}
   }));
   if((i/3|0)%8===7)S.saveDetails();progress();   // saving the whole film cache every few batches, not every one
   if(i+3<pending.length&&!halt&&token===S.tmdbKey())await new Promise(r=>setTimeout(r,450));
  }
  const saved=items.filter(m=>titleRecord(m)?.db).length,none=items.filter(m=>titleRecord(m)?.missing).length;
  sortResult=`${saved} of ${items.length} titles have saved TMDB details.${none?` ${none} checked with no match.`:''}${failed?` ${failed} requests failed; any previously saved details were kept.`:''}${halt?' '+halt:''}`;
 }finally{
  sortJob=null;try{S.saveDetails()}catch{}store();sortStatus();
 }
}
const qrInfo={
 tmdb:{title:'Get a TMDB API key',image:'tmdb',url:'https://www.themoviedb.org/settings/api',note:'Scan to sign in and open TMDB API settings. Enter your key or read access token back here. Scanning does not send your key to your TV.'},
 letter:{title:'Export your Letterboxd shelf',image:'letterboxd',url:'https://letterboxd.com/user/exportdata/',note:'Scan and sign in to Letterboxd to download your export. Unzip it, then import a CSV in Settings. This is an import, not a live link.'},
 traktApp:{title:'Get a Trakt Client ID',image:'trakt-app',url:'https://trakt.tv/oauth/applications',note:'Scan to open Trakt’s application settings. Copy your app’s Client ID, enter it here, then choose Link Trakt.'},
 trakt:{title:'Link Trakt on your phone',image:'trakt',url:'https://trakt.tv/activate',note:'Scan with your phone, enter the code shown here on Trakt, then approve access.'}
};
function traktLoginUrl(){const base=String(codeView?.url||'https://trakt.tv/activate').replace(/\/+$/,'');return codeView?.code?`${base}/${encodeURIComponent(codeView.code)}`:base}
function qrPaint(out){
 const q=qrInfo[state.service];if(!q)return;
 const active=state.service==='trakt',code=active&&codeView?.code,url=(code&&codeView.url)||q.url,loginUrl=code?traktLoginUrl():'';
 out.innerHTML=active&&!code?`<p role="status">${E(traktNote||(S.traktLinked()?'Trakt is linked.':'No active code. Go back and choose Link Trakt.'))}</p>`:
 `<div class="qrCard">${code&&window.xvQR?`<span class="qrLive" role="img" aria-label="Trakt login QR code">${window.xvQR.svg(loginUrl,{px:248})}</span>`:`<img src="art/qr-${q.image}.svg" alt="QR code for ${E(q.title)}" width="248" height="248">`}<div><p>${E(code?'Scan with your phone, sign in to Trakt and approve. The code is filled in for you.':q.note)}</p>${code?`<code class="deviceCode">${E(code)}</code>`:''}<p class="qrAddress">${E(url.replace(/^https:\/\//,''))}</p>${link(url,'Open the official page ↗')}</div></div>`;
 if(TV)out.querySelector('a')?.addEventListener('click',ev=>{ev.preventDefault();if(native('url',url)!=='ok')message('Open the address on your phone instead.')});
}
function showTraktCode(){
 const el=$('traktCode');if(!el||!codeView)return;
 el.innerHTML=`<div class="qrMini">${window.xvQR?`<span class="qrLive" role="img" aria-label="Trakt login QR code">${window.xvQR.svg(traktLoginUrl(),{px:120})}</span>`:`<img src="art/qr-trakt.svg" alt="Trakt activation QR code" width="120" height="120">`}<div><code class="deviceCode">${E(codeView.code)}</code><p>Scan to sign in to Trakt. The code is filled in for you.</p><button data-action="qrTrakt">Enlarge QR code</button></div></div>`;
}
function settingsPaint(out){
 out.append($('settingsTemplate').content.cloneNode(true));
 const displayNote=()=>{const [w,h]=world.buffer();$('displayNote').textContent=`World render: ${w} × ${h}, scaled to fit the screen. Menus and text use the full layout resolution. Speed: about ${window.__xvMs?Math.min(60,Math.round(1000/Math.max(1,window.__xvMs))):'—'} fps.${remote?' Use Left / Right to change a focused option.':''}`};

 if($('spotClient')){const Sp=window.xvSpotify;$('spotClient').value=Sp.clientId();$('spotRedirect').textContent=Sp.redirect;const st=()=>{$('spotStatus').textContent=Sp.connected?('Connected. '+(Sp.status||(Sp.now?('Now playing: '+Sp.now.title):'')) ):(Sp.status||'Not connected.');$('spotConnect').hidden=Sp.connected;$('spotDisconnect').hidden=!Sp.connected};st();$('spotClient').onchange=()=>Sp.setClientId($('spotClient').value);$('spotConnect').onclick=()=>{Sp.setClientId($('spotClient').value);Sp.connect()};$('spotDisconnect').onclick=()=>{Sp.disconnect();st()};Sp.on(()=>{if(screen==='settings'&&$('spotStatus'))st()})}
 if($('deviceMode')){$('deviceMode').value=XVD.current?.()||'auto';$('deviceNote').textContent=`Showing controls for: ${XVD.label||'Keyboard and mouse'}${XVD.detected&&XVD.detected!==XVD.kind?' (manual choice)':' (detected)'}.`;$('deviceMode').onchange=()=>{XVD.override?.($('deviceMode').value);location.reload()}}
 for(const [id,prop] of [['streetMode','street'],['detailMode','detail']]){const el=$(id);el.value=cfg[prop];el.onchange=()=>{cfg[prop]=el.value;S.write('config',cfg);world.setOptions(cfg.detail,cfg.street);displayNote()}}
 displayNote();
 {const sb=$('specsBtn');if(sb)sb.onclick=()=>window.xvCrash&&window.xvCrash.specs()}
 {const gm=$('gfxMode');if(gm){let v=window.xvGfxDefault||(window.FireTV?'soft':'auto');try{v=localStorage.getItem('xvGfx')||v}catch{}gm.value=v;gm.onchange=()=>{try{localStorage.setItem('xvGfx',gm.value);localStorage.setItem('xvGfxUser','1')}catch{}message('Restart the app to switch graphics.')}}}
 {const om=$('outsideMode');if(om){let v='auto';try{v=localStorage.getItem('xvOutside')||'auto'}catch{}om.value=v;om.onchange=()=>world.setOutside(om.value)}}
 {const fm=$('fpsMode');if(fm){let on=false;try{on=localStorage.getItem('xvFps')==='1'}catch{}fm.value=on?'1':'0';fm.onchange=()=>{try{localStorage.setItem('xvFps',fm.value)}catch{}window.xvFpsShow&&window.xvFpsShow(fm.value==='1')}}}
 {const ab=$('apkBtn'),an=$('apkNote');if(TV&&ab&&an){let busy=false,tm=0;const say=t=>{an.hidden=false;an.textContent=t};
  const poll=()=>{clearTimeout(tm);const st=String(native('apkstate')||'idle');
   if(st==='checking'){say('Looking for the newest release on GitHub…');ab.disabled=true}
   else if(st==='none'){say('You already have the newest version.');ab.disabled=false;ab.textContent='Check again';busy=false;return}
   else if(st==='available'){say('A newer version is on GitHub. Press Install now to download it. The app closes, updates, then opens again.');ab.disabled=false;ab.textContent='Install now';busy=false;return}
   else if(st.startsWith('downloading')){say('Downloading the update… '+st.split(':')[1]+'%');ab.disabled=true}
   else if(st==='installing'){say('Confirm “Install” on the system screen. The app reopens when it has finished.');ab.disabled=false}
   else if(st==='needperm'){say('Allow “Install unknown apps” for Xtravision on the screen that just opened, come back, then press the button again.');ab.disabled=false;ab.textContent='Install now';busy=false;return}
   else if(st==='done'){say('Updated. Reopening…');return}
   else if(st.startsWith('error')){say(st.slice(6)||'Something went wrong. Try again.');ab.disabled=false;ab.textContent='Try again';busy=false;return}
   else {ab.disabled=false;return}
   tm=setTimeout(poll,600)};
  ab.hidden=false;ab.onclick=()=>{if(busy)return;busy=true;if(ab.textContent==='Install now'){native('apkinstall')}else{native('apkcheck')}poll()}}}
 {const lb=$('liveBtn'),lr=$('liveResetBtn'),ln=$('liveNote');if(TV&&lb&&ln){const info=()=>{const r=native('liveinfo');const v=parseInt(String(r).split('|')[0],10)||0;ln.hidden=false;ln.textContent=v?`Live update ${v} is running. Press Check for updates to fetch newer changes.`:'Running the version built into the app.';lr.hidden=!v;return r};lb.hidden=false;info();lb.onclick=()=>{native('liveupdate');message('Checking for updates… the shop reloads by itself if there is something new.')};lr.onclick=()=>{native('livereset');message('Back to the built-in version. Reloading…');setTimeout(()=>location.reload(),600)}}}
 {const pm=$('presetMode');if(pm){try{pm.value=localStorage.getItem('xvPreset')||''}catch{}
  const P={fast:{detailMode:'lite',outsideMode:'simple',artMode:'1',fpsLock:'60'},balanced:{detailMode:'auto',outsideMode:'auto',artMode:'0',fpsLock:'60'},sharp:{detailMode:'detail',outsideMode:'full',artMode:'0',fpsLock:'30'}};   // measured with the Fire Stick speed simulator: 'Sharpest' averaged ~13 fps, auto detail with the street on ~30-35
  pm.onchange=()=>{const v=P[pm.value];try{localStorage.setItem('xvPreset',pm.value)}catch{}if(!v)return;for(const [id,val] of Object.entries(v)){const el=$(id);if(el){el.value=val;try{el.onchange&&el.onchange()}catch{}}}message('Preset applied. Restart the app to apply everything.')}}}
 {const sm=$('safeMode');if(sm){try{sm.value=localStorage.getItem('xvSafe')==='1'?'1':'0'}catch{}sm.onchange=()=>{try{localStorage.setItem('xvSafe',sm.value);localStorage.setItem('xvStrikes','0');if(sm.value==='1')localStorage.setItem('xvSafeWhy','You turned it on.');else localStorage.removeItem('xvSafeWhy')}catch{}message('Restart the app to apply this.')}}}
 {const fl=$('fpsLock');if(fl){try{fl.value=localStorage.getItem('xvLock')||'auto'}catch{}fl.onchange=()=>{try{localStorage.setItem('xvLock',fl.value)}catch{}try{world.retarget&&world.retarget()}catch{}message(fl.value==='60'?'Aiming for 60 frames a second. The picture gets smaller if the stick cannot keep up.':fl.value==='30'?'Locked at 30 frames a second: steadier on a Fire Stick.':'Automatic: 30 on a Fire TV.')}}}
 {const am=$('artMode');if(am){try{am.value=localStorage.getItem('xvNoArt')==='1'?'1':'0'}catch{}am.onchange=()=>{try{localStorage.setItem('xvNoArt',am.value);localStorage.setItem('xvNoArtAuto','0')}catch{}message('Restart the app to apply this.')}}}
 {const pm=$('preloadMode');if(pm){try{pm.value=localStorage.getItem('xvPreload')==='1'?'1':'0'}catch{}pm.onchange=()=>{try{localStorage.setItem('xvPreload',pm.value)}catch{}}}}
 const wx=window.xvStreet;
 const wxStatus=()=>{const el=$('wxStatus');if(!el)return;const st=wx?.state||{};el.textContent=st.updated?`${st.text}, ${Math.round(st.temp)}°C · feels ${Math.round(st.feels)}° · ${st.cloud}% cloud · ${st.wind} km/h wind · ${st.place} · ${st.source}`:'Waiting for the first forecast.'};
 wxStatus();
 if($('wxRefresh'))$('wxRefresh').onclick=async()=>{const b=$('wxRefresh');b.disabled=true;$('wxStatus').textContent='Checking the sky…';try{await wx.refresh()}catch{}b.disabled=false;wxStatus();world.draw()};
 if($('wxLocate'))$('wxLocate').onclick=async()=>{const b=$('wxLocate');b.disabled=true;try{await wx.locate()}catch(e){$('wxStatus').textContent=e.message}finally{b.disabled=false}wxStatus()};
 if($('wxStreet')){$('wxStreet').value=cfg.street;$('wxStreet').onchange=()=>{cfg.street=$('wxStreet').value;S.write('config',cfg);world.setOptions(cfg.detail,cfg.street);wxStatus()}}
 if($('traktWatching'))$('traktWatching').onclick=async()=>{
  const b=$('traktWatching'),note=$('traktStatus');b.disabled=true;note.textContent='Reading your Trakt progress…';
  try{watching=await S.watchingNow();S.write('watching',watching);store();note.textContent=watching.length?`${watching.length} ${watching.length===1?'title':'titles'} in progress. Shows are shelved as box sets.`:'Trakt has no playback progress saved yet.'}
  catch(e){note.textContent=e.message||'Could not read Trakt playback.'}
  finally{b.disabled=false}
 };
 if($('clearCache')){const mb=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
  const show=async()=>{const u=await window.xvCacheUsage?.();$('cacheStatus').textContent=u==null?'Cache size is not reported on this device.':`Storage used by this app: ${mb(u)}.`};show();
  $('clearCache').onclick=async()=>{const b=$('clearCache');b.disabled=true;$('cacheStatus').textContent='Clearing…';
   try{const r=await window.xvClearCaches();const saved=Math.max(0,(r.before||0)-(r.after||0));$('cacheStatus').textContent=`Cache cleared${saved?` · freed about ${mb(saved)}`:''}. Covers will load again as you browse.`;message('Cache cleared.')}
   catch{$('cacheStatus').textContent='Could not clear the cache on this device.'}
   finally{b.disabled=false}}}
 if($('saveStatus'))$('saveStatus').textContent=`Saved on this device: ${localStorage.getItem('xv:v3:config')?'yes':'waiting for first change'}. Accounts, picks and saved details persist between visits.`;
 for(const k of ['music','effects','trailerVol']){const x=$(k);x.value=cfg[k];$(k+'Out').value=cfg[k]+'%';x.oninput=()=>{cfg[k]=+x.value;$(k+'Out').value=cfg[k]+'%';S.write('config',cfg);if(k==='trailerVol')setTrailerVolume();soundRefresh()};x.onchange=()=>{if(k==='effects')sfx()}}
 $('musicToggle').textContent=cfg.enabled?'Mute store music':'Enable store music';$('musicToggle').setAttribute('aria-pressed',String(!cfg.enabled));
 $('musicToggle').onclick=()=>{toneOnGesture();cfg.enabled=!cfg.enabled;S.write('config',cfg);$('musicToggle').textContent=cfg.enabled?'Mute store music':'Enable store music';$('musicToggle').setAttribute('aria-pressed',String(!cfg.enabled));soundRefresh()};
 $('musicNext').onclick=()=>{toneOnGesture();trackNext();nextNote=0;cfg.track=trackIndex;S.write('config',cfg)};
 $('musicDownload').hidden=TV;$('musicDownload').onclick=()=>{
  const track=musicStation.tracks[trackIndex],url=URL.createObjectURL(new Blob([musicStation.midi(track)],{type:'audio/midi'})),a=document.createElement('a');
  a.href=url;a.download=track.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')+'.mid';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)
 };
 trackDisplay();
 $('tmdb').value=S.tmdbKey();
 const tmdbStatus=()=>setupStatus('tmdbStatus',tmdbNote||(S.tmdbKey()?S.read('tmdbChecked',false)?'TMDB key saved and tested.':'TMDB key saved. Test it if the connection changes.':'No key entered.'));
 $('tmdbSave').onclick=async()=>{
  const k=$('tmdb').value.trim(), btn=$('tmdbSave');
  if(!k){S.setTmdb('');tmdbNote='Key removed. Existing cached details are kept.';tmdbStatus();sortStatus();return}
  tmdbNote='Testing connection…';btn.disabled=true;tmdbStatus();
  try{await S.tmdb('/configuration',{},k);S.setTmdb(k);S.write('tmdbChecked',true);try{store()}catch{};tmdbNote='TMDB connected. Load the catalogue when ready.'}
  catch(e){tmdbNote=e.message+(S.tmdbKey()?' The previously saved key was kept.':'')}
  finally{btn.disabled=false;tmdbStatus();sortStatus()}
 };
 $('tmdbSort').onclick=()=>loadCatalogue();$('tmdbRefresh').onclick=()=>loadCatalogue(true);tmdbStatus();sortStatus();
 setupStatus('letterStatus',letter.length?`${letter.length} films on the Letterboxd shelf.`:'');
 $('csvFile').onchange=async e=>{const files=[...e.target.files];if(!files.length)return;let add=[],errors=[];for(const f of files){try{if(f.size>7500000)throw Error('CSV is too large (7.5 MB limit).');add.push(...S.importCsv(await f.text(),f.name))}catch(err){errors.push(`${f.name}: ${err.message}`)}}if(add.length)saveLetter(add);setupStatus('letterStatus',[add.length?`Imported ${add.length}. ${letter.length} on the shelf.`:'',...errors].filter(Boolean).join(' '))};
 $('csvDrop').onclick=()=>{const b=$('csvLinkBox');b.hidden=!b.hidden;$('csvDrop').setAttribute('aria-expanded',String(!b.hidden));$('csvDrop').textContent=b.hidden?'Import from a link ▾':'Hide link import ▴'};
 const csvDirect=u=>{u=u.trim();if(!/^https?:\/\//i.test(u))u='https://'+u;let m;
  if(m=u.match(/^https?:\/\/gist\.github\.com\/([^\/?#]+)\/([0-9a-f]+)\/?(?:[?#].*)?$/i))return `https://gist.githubusercontent.com/${m[1]}/${m[2]}/raw`;
  if(m=u.match(/^https?:\/\/github\.com\/([^\/]+)\/([^\/]+)\/blob\/(.+?)(?:[?#].*)?$/i))return `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}`;
  if(m=u.match(/^https?:\/\/(?:www\.)?dropbox\.com\/(.+?)(?:[?#].*)?$/i))return `https://dl.dropboxusercontent.com/${m[1]}`;
  if(m=u.match(/drive\.google\.com\/file\/d\/([\w-]+)/i)||u.match(/drive\.google\.com\/open\?id=([\w-]+)/i))return `https://drive.google.com/uc?export=download&id=${m[1]}`;
  return u};
 $('csvLink').onclick=async()=>{const raw=$('csvUrl').value.trim();if(!raw){setupStatus('letterStatus','Paste a link first.');return}
  setupStatus('letterStatus','Fetching…');
  try{const r=await fetch(csvDirect(raw),{cache:'no-store'});if(!r.ok)throw Error(`The link returned ${r.status}.`);const txt=await r.text();if(txt.length>7500000)throw Error('CSV is too large (7.5 MB limit).');const add=S.importCsv(txt,raw.split('/').pop()||'Link CSV');saveLetter(add);$('csvUrl').value='';setupStatus('letterStatus',`Imported ${add.length}. ${letter.length} on the shelf.`)}
  catch(e){setupStatus('letterStatus',/Failed to fetch|NetworkError|Load failed/i.test(e.message)?'Could not read that link. Use a GitHub Gist link, or check the file is public.':e.message)}};
 $('csvImport').onclick=()=>{try{const add=S.importCsv($('csvPaste').value);saveLetter(add);$('csvPaste').value='';setupStatus('letterStatus',`Imported ${add.length}. ${letter.length} on the shelf.`)}catch(e){setupStatus('letterStatus',e.message)}};
 $('traktId').value=S.traktClient();
 $('traktSecret').placeholder=S.traktHasSecret()?'Saved on this device':'';
 $('traktLink').textContent=busy?'Cancel linking':'Link Trakt';
 $('traktLink').onclick=async()=>{
  if(busy){++authGeneration;busy=false;codeView=null;$('traktCode').replaceChildren();$('traktLink').textContent='Link Trakt';setupStatus('traktStatus','Link cancelled.');return}
  S.setTrakt($('traktId').value,$('traktSecret').value);$('traktSecret').value='';let n=++authGeneration;
  busy=true;traktNote='';storageStatus();$('traktLink').textContent='Cancel linking';setupStatus('traktStatus','Requesting a device code…');
  try{if(await S.deviceLink(d=>{codeView=d;showTraktCode();setupStatus('traktStatus','Waiting for phone approval…')},()=>n===authGeneration))await syncTrakt()}
  catch(e){if(n===authGeneration){traktNote=e.message;setupStatus('traktStatus',traktNote)}}
  finally{if(n===authGeneration){busy=false;codeView=null;if($('traktLink')){$('traktLink').textContent='Link Trakt';$('traktSecret').placeholder=S.traktHasSecret()?'Saved on this device':''}$('traktCode')?.replaceChildren();if(screen==='qr'&&state.service==='trakt')qrPaint($('content'));storageStatus()}}
 };
 let chartsBusy=false;
 $('traktCharts').onclick=async()=>{
  if(chartsBusy)return;
  if($('traktId').value.trim())S.setTrakt($('traktId').value,$('traktSecret').value);
  $('traktSecret').value='';$('traktSecret').placeholder=S.traktHasSecret()?'Saved on this device':'';
  chartsBusy=true;$('traktCharts').disabled=true;setupStatus('traktStatus','Reading the Trakt charts…');
  try{const add=await S.traktCharts();traktPublic=S.dedupe([...add,...traktPublic]);S.write('traktPublic',traktPublic);store();traktNote=`${add.length} titles from Trakt’s top lists.`;setupStatus('traktStatus',traktNote);if(!sortJob)sortResult='';sortStatus()}
  catch(e){setupStatus('traktStatus',e.message)}
  finally{chartsBusy=false;$('traktCharts').disabled=false}
 };
 $('traktSync').onclick=()=>{if(busy)return;if($('traktId').value.trim())S.setTrakt($('traktId').value,$('traktSecret').value);$('traktSecret').value='';$('traktSecret').placeholder=S.traktHasSecret()?'Saved on this device':'';syncTrakt()};
 $('traktDisconnect').onclick=()=>{++authGeneration;busy=false;codeView=null;S.disconnect();trakt=[];S.write('trakt',[]);store();$('traktId').value='';$('traktSecret').value='';$('traktSecret').placeholder='';$('traktCode').replaceChildren();$('traktLink').textContent='Link Trakt';traktNote='Disconnected. The Trakt shelf was cleared.';setupStatus('traktStatus',traktNote);sortResult='';sortStatus()};
 if(busy){showTraktCode();setupStatus('traktStatus',codeView?'Waiting for phone approval…':'Requesting a device code…')}
 else if(traktNote||S.traktLinked())setupStatus('traktStatus',traktNote||`Trakt linked · ${trakt.length} titles on its shelf.`);
 storageStatus();
}
function saveLetter(a){letter=S.dedupe([...a,...letter]);S.write('letter',letter);store();if(!sortJob)sortResult='';sortStatus()}
async function syncTrakt(){
 if(syncBusy)return;syncBusy=true;if($('traktSync'))$('traktSync').disabled=true;
 setupStatus('traktStatus','Stocking films and TV shows…');const n=authGeneration;
 try{const a=await S.syncTrakt();if(n!==authGeneration)return;trakt=a;S.write('trakt',trakt);store();traktNote=`Trakt linked · ${trakt.length} films and shows stocked.`;setupStatus('traktStatus',traktNote);if(!sortJob)sortResult='';sortStatus()}
 catch(e){if(n===authGeneration){traktNote=e.message;setupStatus('traktStatus',traktNote)}}
 finally{syncBusy=false;if($('traktSync'))$('traktSync').disabled=false}
}
function trailerItem(){return state.movie||featured[tvIndex]}

/* ---- back-wall browse screen: Trakt / Letterboxd reviews and lists, with a Wi-Fi check ---- */
let netState={online:navigator.onLine!==false,why:'',slow:false};
async function checkNet(){
 try{netState=await S.netProbe()}catch{netState={online:navigator.onLine!==false,why:''}}
 try{world.setBrowseNet(netState.online)}catch{}
 return netState
}
function netBanner(){
 const el=$('netBar');if(!el)return;
 el.className='netBar '+(!netState.online?'bad':netState.slow?'warn':'good');
 el.textContent=!netState.online?'⚠ '+netState.why:netState.slow?'⚠ '+netState.why:'✓ Online. Live lists and reviews can load.'
}
window.addEventListener('offline',()=>{netState={online:false,why:'No Wi-Fi or network connection detected. Live reviews, lists, posters and trailers will not load until you reconnect.'};try{world.setBrowseNet(false)}catch{};netBanner();message('Wi-Fi dropped. Reviews, lists and posters may not load until you reconnect.')});
window.addEventListener('online',()=>{checkNet().then(netBanner)});
setTimeout(()=>checkNet().then(()=>{if(!netState.online)message('No internet detected. Posters, lists and reviews may not load.')}),2500);
function browsePaint(out){
 const keyT='browseTrakt',keyL='browseLb';
 out.innerHTML=`<div id="netBar" class="netBar">Checking connection…</div>
 <div class="bTabs"><button class="bTab" data-t="trakt">Trakt</button><button class="bTab" data-t="lb">Letterboxd</button></div>
 <div id="bTools" class="bTools"></div><div id="bOut" class="bOut" aria-live="polite"></div>`;
 netBanner();checkNet().then(netBanner);
 const bOut=$('bOut'),tools=$('bTools');
 const busy=t=>{bOut.innerHTML=`<p class="bNote">${E(t)}</p>`};
 const fail=e=>{
  const m=e?.message==='NOCLIENT'?'Trakt needs a Client ID before it can load public lists and reviews. Add one in Settings (Control Panel → Trakt).':!netState.online?netState.why:(e?.message||'That did not load.');
  bOut.innerHTML=`<p class="bNote bad">${E(m)}</p>`;if(!navigator.onLine)checkNet().then(netBanner)
 };
 const stars=r=>r?` · ${E(r)}${Number(r)>5?'/10':'★'}`:'';
 const reviews=rows=>{bOut.innerHTML=rows.length?rows.map(r=>`<article class="bCard"><h4>${E(r.film||'Untitled')}${r.year?` <span>(${E(r.year)})</span>`:''}</h4><p class="bMeta">${r.user?E(r.user):''}${stars(r.rating)}${r.date?` · ${E(r.date)}`:''}</p><p>${r.spoiler?'<em>Contains spoilers.</em> ':''}${E(r.text)||'<em>No written review.</em>'}</p>${/^https:\/\//.test(r.url||'')?`<a href="${E(r.url)}" target="_blank" rel="noopener">Open page ↗</a>`:''}</article>`).join(''):'<p class="bNote">Nothing here yet.</p>'};
 const lists=(rows,user)=>{bOut.innerHTML=rows.length?rows.map(l=>`<article class="bCard"><h4>${E(l.name||'List')}</h4><p class="bMeta">${l.user?E(l.user)+' · ':''}${E(l.count??'?')} films${l.likes?` · ${E(l.likes)} likes`:''}</p>${l.desc?`<p>${E(l.desc)}</p>`:''}<button class="bBtn" data-open="${E(l.id)}" data-u="${E(l.user||user||'')}">Open list</button></article>`).join(''):'<p class="bNote">No public lists found.</p>';
  bOut.querySelectorAll('[data-open]').forEach(b=>b.onclick=async()=>{busy('Loading list…');try{const it=await S.traktListItems(b.dataset.u,b.dataset.open);bOut.innerHTML=`<button class="bBtn" id="bBack">← Lists</button><ol class="bFilms">${it.map(f=>`<li>${E(f.title)}${f.year?` <span>(${E(f.year)})</span>`:''}${f.kind==='show'?' <span>· TV</span>':''}</li>`).join('')||'<li>Empty list.</li>'}</ol>`;$('bBack').onclick=()=>lists(rows,user)}catch(e){fail(e)}})};
 const run=async(label,fn,render)=>{busy(label);try{render(await fn())}catch(e){fail(e)}};
 function tab(t){
  document.querySelectorAll('.bTab').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  if(t==='trakt'){
   tools.innerHTML=`<label>Trakt username <input id="bUser" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="e.g. justin" value="${E(S.read(keyT,''))}"></label><div class="bRow"><button class="bBtn" id="bTrend">Trending reviews</button><button class="bBtn" id="bPop">Popular lists</button><button class="bBtn" id="bUL">Their lists</button><button class="bBtn" id="bUR">Their reviews</button></div>`;
   const u=()=>{const v=$('bUser').value.trim();S.write(keyT,v);return v};
   const need=f=>()=>{const v=u();if(!v){bOut.innerHTML='<p class="bNote bad">Type a Trakt username first.</p>';return}f(v)};
   $('bTrend').onclick=()=>run('Loading trending reviews…',S.traktReviews,reviews);
   $('bPop').onclick=()=>run('Loading popular lists…',S.traktPopularLists,r=>lists(r));
   $('bUL').onclick=need(v=>run('Loading lists…',()=>S.traktUserLists(v),r=>lists(r,v)));
   $('bUR').onclick=need(v=>run('Loading reviews…',()=>S.traktUserReviews(v),reviews));
   if(!bOut.innerHTML)bOut.innerHTML='<p class="bNote">Pick trending reviews or popular lists, or type a username for theirs.</p>'
  }else{
   tools.innerHTML=`<label>Letterboxd username <input id="bLb" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="e.g. dave" value="${E(S.read(keyL,''))}"></label><div class="bRow"><button class="bBtn" id="bLbGo">Recent reviews</button><a class="bBtn" id="bLbL" target="_blank" rel="noopener" href="https://letterboxd.com/lists/">Popular lists ↗</a><a class="bBtn" id="bLbR" target="_blank" rel="noopener" href="https://letterboxd.com/reviews/popular/">Popular reviews ↗</a></div>`;
   const lb=()=>$('bLb').value.trim().replace(/[^\w-]/g,'');
   $('bLb').oninput=()=>{const v=lb();$('bLbL').href=v?`https://letterboxd.com/${v}/lists/`:'https://letterboxd.com/lists/';$('bLbR').href=v?`https://letterboxd.com/${v}/films/reviews/`:'https://letterboxd.com/reviews/popular/';$('bLbL').textContent=v?'Their lists ↗':'Popular lists ↗';$('bLbR').textContent=v?'Their reviews ↗':'Popular reviews ↗'};$('bLb').oninput();
   $('bLbGo').onclick=()=>{const v=lb();S.write(keyL,v);if(!v){bOut.innerHTML='<p class="bNote bad">Type a Letterboxd username first.</p>';return}
    run('Loading recent activity…',()=>S.letterboxdFeed(v),reviews);
    setTimeout(()=>{if(bOut.querySelector('.bNote.bad'))bOut.insertAdjacentHTML('beforeend','<p class="bNote">Letterboxd has no public web API and often blocks pages from reading it. If this failed while you are online, use the ↗ buttons to open their lists and reviews on Letterboxd directly.</p>')},300)};
   if(!bOut.innerHTML)bOut.innerHTML='<p class="bNote">Letterboxd has no public API, so this reads a user’s public activity feed when the device allows it. Lists and popular reviews open on Letterboxd itself.</p>'
  }
 }
 out.querySelectorAll('.bTab').forEach(b=>b.onclick=()=>{bOut.innerHTML='';tab(b.dataset.t)});
 tab('trakt')
}
function trailerPaint(out){
 const m=trailerItem(), local=media[m?.id], code=/^[\w-]{11}$/.test(m?.trailer||'')?m.trailer:'', bg=validImage(m?.bg||m?.poster);
 out.innerHTML=`<div class="crtBody"><div id="crt" class="crtScreen"${bg?` style="background-image:linear-gradient(#0d16244d,#090e1580),url('${E(bg)}')"`:''}><button class="primary" data-action="playTrailer"${code||local?'':' disabled'}>▶ Play trailer</button></div><div class="crtBar"><strong>${E(m?.title||'No trailer available')}</strong>${!state.movie?'<button data-action="nextTrailer">Next trailer</button>':''}${!local&&code?`<a id="youtubeLink" href="https://www.youtube.com/watch?v=${E(code)}" rel="noopener noreferrer" target="_blank">Open in YouTube ↗</a>`:''}</div></div><p class="subline" id="trailerStatus">${local?'Bundled trailer. © Blender Foundation · CC BY 3.0 · re-encoded.':'Trailer availability depends on YouTube. If the embedded player is blocked, use Open in YouTube.'} Trailer volume is in Settings.</p>`;
 if(TV&&$('youtubeLink'))$('youtubeLink').onclick=e=>{e.preventDefault();if(native('url',$('youtubeLink').href)!=='ok')setupStatus('trailerStatus','No external YouTube player is available. '+$('youtubeLink').href)};
}
const YT='https://www.youtube-nocookie.com';
function playTrailer(){
 if(screen!=='trailer')return;
 const m=trailerItem(),k=m?.trailer;if(trailerPlayer)return;
 const box=$('crt'), local=media[m?.id];
 if(local){
  const video=document.createElement('video');trailerPlayer=video;video.controls=true;video.playsInline=true;video.preload='auto';
  video.setAttribute('aria-label',`${m.title} trailer`);video.src=`media/${local}.mp4`;
  ['play','pause','ended'].forEach(e=>video.addEventListener(e,()=>{if(trailerPlayer===video){trailerPlay=e==='play';soundRefresh()}}));
  video.onerror=()=>{if(trailerPlayer===video)setupStatus('trailerStatus','This device could not load the bundled trailer.')};
  box.replaceChildren(video);setTrailerVolume();video.play().catch(()=>{});
  if(remote)panel.querySelector('.close')?.focus();return
 }
 if(!/^[\w-]{11}$/.test(k||''))return;
 trailerPlayer=document.createElement('iframe');
 trailerPlayer.title=`${m.title} trailer`;trailerPlayer.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';trailerPlayer.allowFullscreen=true;
 trailerPlayer.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation allow-popups');
 trailerPlayer.referrerPolicy='strict-origin-when-cross-origin';trailerChannel='xv-'+Date.now();const args=new URLSearchParams({autoplay:'1',enablejsapi:'1',playsinline:'1',rel:'0',mute:'1'});
 if(location.protocol==='https:'||location.protocol==='http:')args.set('origin',location.origin);
 trailerPlayer.src=`${YT}/embed/${k}?${args}`;
 trailerPlayer.onload=()=>{if(!trailerPlayer)return;trailerPlayer.contentWindow?.postMessage(JSON.stringify({event:'listening',id:trailerChannel,channel:'widget'}),YT);
  for(const event of ['onReady','onError','onStateChange'])ytMsg('addEventListener',[event]);setTrailerVolume()};
 box.replaceChildren(trailerPlayer);trailerReady=false;trailerPlay=true;soundRefresh();if(remote)panel.querySelector('.close')?.focus();
 setupStatus('trailerStatus','Loading trailer… If it does not play, choose Open in YouTube.');
}
function ytMsg(func,args=[]){trailerPlayer?.contentWindow?.postMessage(JSON.stringify({event:'command',func,args,id:trailerChannel,channel:'widget'}),YT)}
function setTrailerVolume(){if(!trailerPlayer)return;if(trailerPlayer.nodeName==='VIDEO'){trailerPlayer.volume=cfg.trailerVol/100;trailerPlayer.muted=!cfg.trailerVol;return}ytMsg('setVolume',[cfg.trailerVol]);ytMsg(cfg.trailerVol?'unMute':'mute')}
window.addEventListener('message',e=>{
 if(!trailerPlayer||e.source!==trailerPlayer.contentWindow||e.origin!==YT)return;
 let d=e.data;if(typeof d==='string')try{d=JSON.parse(d)}catch{return}
 if(!d)return;
 if(d.event==='onReady'||d.event==='initialDelivery'){if(!trailerReady){trailerReady=true;setTrailerVolume();setupStatus('trailerStatus','Trailer ready. Use the player controls or launch YouTube.');}}
 if(d.event==='onError'){setupStatus('trailerStatus','This trailer can’t play here. Use Open in YouTube.');trailerPlay=false;soundRefresh()}
 const q=d.event==='onStateChange'?d.info:d.info?.playerState;
 if(q===0||q===2||q===1){trailerPlay=q===1;soundRefresh()}
});
function stopTrailer(){const player=trailerPlayer;trailerPlayer=null;trailerReady=false;trailerPlay=false;if(player?.nodeName==='VIDEO'){player.pause();player.removeAttribute('src');player.load()}player?.remove();soundRefresh()}
function nextTrailer(){stopTrailer();tvIndex=(tvIndex+1)%Math.max(1,featured.length);store();trailerPaint($('content'));if(remote)panel.querySelector('[data-action="nextTrailer"]')?.focus()}
function use(fromView=false){
 if(grabbing||screen!=='shop')return;
 if(fromView&&p.hit?.kind==='trailer')return;
 if(!p.hit){message('Walk closer and aim at a shelf, poster, door, counter, TV or claw machine.');return}
 if(p.hit.kind==='shelf'&&p.hit.code==='b'){sfx(false);show('fish',{});return}
 if(p.hit.kind==='shelf'){sfx(false);if(p.hit.m&&p.hit.code!=='b'&&(p.hit.d??0)<1.35)pickFromShelf(p.hit.m);else showShelf(p.hit.code)}   // close up: inspect that DVD; further back: the whole shelf
 else if(p.hit.kind==='poster'){sfx();openCase(p.hit.m)}
 else if(p.hit.kind==='centreTV'){sfx();
  if(carry){launchOnTV();return}
  const pool=S.dedupe(picks).map(labelMovie);
  if(pool.length===1){carry=pool[0];launchOnTV()}
  else if(pool.length>1){state={};basketFromTV=true;message('Settle it with a vote or a game, then bring the winner back to the TV.');show('basket')}
  else message('Your basket is empty. Add a film from a shelf, then come back to the TV.')}
 else if(p.hit.kind==='trailer')show('trailer');
 else if(p.hit.kind==='browse'){sfx();show('browse')}
 else if(p.hit.kind==='door'){if(world.toggleDoor()){sfx(false);world.draw();updateHUD(true);message(world.door()?'Front door open. Step up to the threshold.':'Front door closed.')}else message('Step clear of the doorway first.')}
 else if(p.hit.kind==='ipod'){sfx();show('ipod')}
 else if(p.hit.kind==='terminal'){sfx();show('settings')}
 else if(p.hit.kind==='snacks'){sfx();show('snacks')}
 else if(p.hit.kind==='claw'){sfx();show('claw')}
 else if(p.hit.kind==='deal'){sfx();show('deal',{code:p.hit.code})}
}
function goTo(spot){grabbing=false;world.teleport(spot);if(screen!=='shop')returnShop();else{world.draw();updateHUD(true)}document.activeElement?.blur()}
function fromMenu(name){show(name,{},screen==='remoteMenu'||screen==='games'||screen==='shelf'||name==='collections'&&screen!=='shop')}
const ops={heldInspect,heldBasket:discToBasket,heldTV,heldBack:()=>{heldClear();sfx(false)},linkDb:()=>show('settings',{},true),enterRoom:()=>{runeSfx();teleportRoom()},wake:()=>{slurpSfx();setTimeout(wakeRoom,900)},ipod:()=>show('ipod',{},screen==='remoteMenu'),games:()=>show('games',{},screen==='remoteMenu'),padDemo:()=>{closeAll();window.xvPadDemo(true)},inventory:()=>fromMenu('inventory'),directory:()=>fromMenu('directory'),collections:()=>fromMenu('collections'),front:()=>goTo('@'),settings:()=>fromMenu('settings'),trailer:()=>fromMenu('trailer'),wheel:()=>fromMenu('wheel'),menu:()=>show('basket'),carryTV,re4Sel:re4Sel_,re4Rotate,re4Drop,re4Inspect,close:closeAll,use:()=>use(),shelfPrev:()=>shelfPage(-1),shelfNext:()=>shelfPage(1),casePrev:()=>switchCase(-1),caseNext:()=>switchCase(1),openCase:toggleCase,turnLeft:()=>turnCase(-1),turnRight:()=>turnCase(1),save:savePick,stremio:handoff,spin,more:()=>{state.limit=(state.limit||96)+96;listPaint()},wheelInspect:()=>state.winner&&openCase(state.winner),caseTrailer:()=>show('trailer',{movie:state.m},true),playTrailer,nextTrailer,
 bargain:()=>showShelf('b'),loadTitle:loadCurrentTitle,qrTmdb:()=>show('qr',{service:'tmdb'},true),qrLetter:()=>show('qr',{service:'letter'},true),qrTraktApp:()=>show('qr',{service:'traktApp'},true),qrTrakt:()=>show('qr',{service:'trakt'},true),
 synopsis:()=>show('synopsis',{inspection:state},true),
 vote:()=>fromMenu('vote'),nominate:()=>{addNominee(state.m);if(screen==='case')show('vote',{},true)},
 addNominee:i=>{addNominee(state.suggestions?.[i]);if(screen==='vote')refreshGame('addNominee')},
 removeNominee:i=>{vote.films.splice(i,1);refreshGame('removeNominee')},
 moreNominees:()=>{const n=state.listLimit||8;state.listLimit=n+12;voteSearch();$('nominees').querySelectorAll('[data-action="addNominee"]')[n]?.focus()},
 startVote:()=>{if(vote.films.length<2)return;vote.phase='ballot';vote.counts=vote.films.map(()=>0);refreshGame('castVote')},
 castVote:i=>{if(vote.phase!=='ballot'||!vote.films[i])return;vote.counts[i]++;vote.slips.push(i);vote.people++;vote.timedOut=false;vote.phase='casting';stopTimer();sfx();refreshGame('nextVoter')},
 nextVoter:()=>{vote.phase='ballot';refreshGame('castVote')},finishVote,resetVote:()=>{vote=newVote();refreshGame('addNominee')},inspectWinner:()=>openCase(vote.films[vote.winner]),
 rpsReady:()=>{vote.rps='move';vote.turn=(vote.turn||0)+1;refreshGame('rpsMove')},rpsMove,rpsContinue:()=>{if(vote.final){vote.winner=vote.roundWinner;vote.phase='winner';vote.final=false;celebrate();refreshGame('inspectWinner');return}if(vote.roundWinner!==null)vote.duel=[vote.roundWinner,vote.queue.shift()];prepDuel();refreshGame('rpsReady')},
 claw:()=>fromMenu('claw'),dropClaw,aimLeft:()=>clawMove(-1,0),aimRight:()=>clawMove(1,0),aimUp:()=>clawMove(0,1),aimDown:()=>clawMove(0,-1),
 inspectPrize:()=>openCase(clawResult),retryClaw:()=>{clawPaint($('content'));focusSoon('claw')},
 basket:()=>fromMenu('basket'),clearBasket,voteFromBasket,traktWatching:()=>show('shelf',{code:null,collection:null,label:'Watching now',items:watching.map(labelMovie),index:0},true),
 fishKeep,fishThrow,fish:()=>show('fish',{}),
 battleSetup,chanceSetup:coinSetup,coinSetup,rpsSetup,battle:()=>battleSetup(),chance:()=>coinSetup(),
 battlePick:i=>{if(!battle)return;const m=state.pickPool?.[i];if(!m)return;if(battle.slot===0)battle.a=m;else battle.b=m;battle.slot++;if(battle.slot>1){battle.phase='spin';battle.slot=0;battle.power=[null,null]}paint(false);if(battle.phase==='spin')startSpinMeter()},
 battleReset:()=>{if(!battle)return;battle.power=[null,null];battle.slot=0;battle.winner=null;battle.phase=battle.a&&battle.b?'spin':'pick';paint(false);if(battle.phase==='spin')startSpinMeter()},
 lockSpin,playBattleWinner:()=>playWinnerFilm(battle?.winner===0?battle.a:battle.b),
 chanceMore:()=>{if(!chance)return;chance.pickOff=(chance.pickOff||0)+12;paint(false)},
 chancePick:i=>{if(!chance)return;const m=state.pickPool?.[i];if(!m)return;if(!chance.a)chance.a=m;else if(!chance.b)chance.b=m;paint(false)},
 chanceMode,coinSide,coinTurn,coinChoose,flipCoin,chanceRps,rpsPick,rpsLock,rpsShow,rpsNext,chanceAgain,
 playChanceWinner:()=>playWinnerFilm(chance?.winner===0?chance?.a:chance?.b),
 skyInspect:()=>takeFromShelf(state.index||0),skySave:()=>{const m=(state.view||state.items)?.[state.index||0];if(!m)return;const i=picks.findIndex(x=>sameMovie(x,m));if(i<0)picks.push(m);else picks.splice(i,1);S.write('picks',picks);syncBasketBadge();skyCard(m);message(i<0?'Added to your basket.':'Taken out of your basket.');sfx()},
 restart:restartVisit,quit:()=>show('quit',{},true),confirmQuit:quitVisit};
if(/[?&]debug=1/.test(location.search))window.xvShow=(k,o)=>show(k,o||{});   // test hook
document.addEventListener('click',e=>{
 const b=e.target.closest('button,#heldBasket');if(!b||b.disabled)return;toneOnGesture();
 if(b.dataset.action){ops[b.dataset.action]?.(Number(b.dataset.choice));return}if(b.dataset.go){goTo(b.dataset.go);return}
 if(b.dataset.collection){showShelf(null,b.dataset.collection);return}
 if(b.dataset.import){const g=importShelves().find(x=>x.key===b.dataset.import);if(g)show('shelf',{code:null,collection:null,label:g.title,items:g.items,index:0},true);return}
 if(b.dataset.shelfItem!==undefined){const i=+b.dataset.shelfItem;if(!remote&&matchMedia('(pointer:coarse)').matches&&!state.wasSel){preview(i);return}takeFromShelf(i);return}
 if(b.dataset.kind!==undefined){state.kind=b.dataset.kind;state.limit=96;listPaint();document.querySelectorAll('#panel .subChip[data-kind]').forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.kind===state.kind)));return}
 if(b.dataset.sub!==undefined){state.sub=b.dataset.sub;state.index=0;state.items=state.items||[];shelfPaint($('content'));$('content').querySelector(`[data-sub="${b.dataset.sub}"]`)?.focus({preventScroll:true});return}
 if(b.dataset.filter){state.filter=b.dataset.filter;state.genre='';state.limit=96;inventoryPaint($('content'));$(`content`).querySelector(`[data-filter="${b.dataset.filter}"]`)?.focus({preventScroll:true});return}
 if(b.dataset.item!==undefined)openCase(state.items[+b.dataset.item]);
 if(b.dataset.basket!==undefined)openCase(S.dedupe(picks).map(labelMovie)[+b.dataset.basket])
});
overlay.addEventListener('click',e=>{if(e.target===overlay)closeAll()});
// scrolling the row highlights whichever film sits in the middle, and the card below follows
let railRaf=0,railLock=false;
panel.addEventListener('scroll',e=>{const g=e.target;if(screen!=='shelf'||!g.classList?.contains('shelfCovers')||railRaf)return;
 railRaf=requestAnimationFrame(()=>{railRaf=0;if(screen!=='shelf'||!g.isConnected)return;
  const mid=g.scrollLeft+g.clientWidth/2;let best=-1,bd=1e9;
  for(const c of g.children){const d=Math.abs(c.offsetLeft+c.offsetWidth/2-mid);if(d<bd){bd=d;best=+c.dataset.shelfItem}}
  if(best>=0&&best!==state.previewed){preview(best,false,true);sfx(false)}
  // keyboard focus follows the centred film, so the first film (focused on open) stops staying enlarged
  const bc=g.querySelector(`[data-shelf-item="${best}"]`),af=document.activeElement;if(bc&&af!==bc&&af?.dataset?.shelfItem!==undefined){railLock=true;bc.focus({preventScroll:true});railLock=false}})},true);
panel.addEventListener('focusin',e=>{if(railLock)return;const b=e.target.closest?.('[data-shelf-item]');if(b&&screen==='shelf')preview(+b.dataset.shelfItem)});
panel.addEventListener('mouseover',e=>{if(screen!=='shelf'||matchMedia('(pointer:coarse)').matches)return;const b=e.target.closest?.('[data-shelf-item]');if(b&&document.activeElement!==b)b.focus({preventScroll:true})});
panel.addEventListener('pointerdown',e=>{
 const s=e.target.closest?.('#shelfSlot');if(s&&screen==='shelf'){swayDrag=true;s.setPointerCapture(e.pointerId);s._x=e.clientX;return}
 const b=e.target.closest?.('[data-shelf-item]');if(b)state.wasSel=state.previewed===+b.dataset.shelfItem});
panel.addEventListener('pointermove',e=>{const s=$('shelfSlot');if(!swayDrag||!s)return;swayBase+=(e.clientX-s._x)*.9;s._x=e.clientX;shelfMesh?.({angle:swayBase,tilt:0,open:false},true)});
for(const ev of ['pointerup','pointercancel'])panel.addEventListener(ev,()=>{swayDrag=false});
const editable=el=>!!el?.matches?.('input:not([type=range]),textarea,select');
function focusable(){return [...panel.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea,select:not(:disabled),a[href],iframe,[tabindex="0"]')].filter(el=>!el.hidden&&el.getClientRects().length)}
function focusMove(dir){
 // Edge-based spatial navigation: wide items (search bars, full-width buttons) count as "in the way" whenever they share a row/column with the focused item,
 // so they are no longer jumped over in favour of a small button whose centre happens to be nearer.
 const all=focusable(),a=document.activeElement,i=all.indexOf(a);if(i<0){all[0]?.focus();return}
 const r=a.getBoundingClientRect(),horiz=/Left|Right/.test(dir),pos=/Right|Down/.test(dir);
 let best=null,bs=Infinity;
 for(const el of all){if(el===a)continue;const z=el.getBoundingClientRect();
  const gap=dir==='ArrowRight'?z.left-r.right:dir==='ArrowLeft'?r.left-z.right:dir==='ArrowDown'?z.top-r.bottom:r.top-z.bottom;
  const cr=horiz?(z.left+z.width/2)-(r.left+r.width/2):(z.top+z.height/2)-(r.top+r.height/2);
  if((pos?cr:-cr)<=2)continue;   // must lie beyond the focused item
  const lo=horiz?Math.max(r.top,z.top):Math.max(r.left,z.left),hi=horiz?Math.min(r.bottom,z.bottom):Math.min(r.right,z.right);
  const cross=hi>lo?0:lo-hi,off=horiz?Math.abs((z.top+z.height/2)-(r.top+r.height/2)):Math.abs(z.left-r.left);
  const score=Math.max(gap,0)+cross*4+off*.3+(cross>0?500:0);   // same row/column always beats a diagonal neighbour
  if(score<bs){bs=score;best=el}}
 (best||all[i+(pos?1:-1)])?.focus()
}
const moveKeys=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'];
function key(k,down,repeat=false){
 if(!down){keyMap.delete(k);if(screen==='fish'&&fishRig&&['Enter',' ','ArrowUp'].includes(k))fishRig.hold(false);return moveKeys.includes(k)}
 toneOnGesture();
 if(k==='Escape'||k==='Back'){if(!repeat)back();return true}
 if(k==='ContextMenu'||k==='Menu'||k==='m'||k==='r'){
  if(!repeat){if(screen==='shop')show('remoteMenu');else closeAll()}return true
 }
 if(screen==='fish'&&fishRig&&fishRig.phase()!=='show'&&['Enter',' ','ArrowUp'].includes(k)&&!document.activeElement?.matches('[data-action="close"]')){if(!repeat)fishRig.hold(true);return true}
 if(screen==='ipod'&&remote&&window.xvIpodKey&&(k.startsWith('Arrow')||['Enter','Rewind','FastForward','MediaPlayPause'].includes(k))&&!document.activeElement?.matches('.ipodX')){if(!repeat||k.startsWith('Arrow'))window.xvIpodKey(k);return true}
 if(screen!=='shop'){
  if(screen==='shelf'){
   if(['ArrowUp','ArrowDown'].includes(k)&&document.activeElement?.dataset?.shelfItem!==undefined&&shelfMove(k))return true;
   if(k==='f'&&!repeat&&!editable(document.activeElement)){ops.skySave();return true}
  }
  if((screen==='shelf'||screen==='case')&&['Rewind','FastForward','PageUp','PageDown'].includes(k)){
   if(!repeat){const direction=['Rewind','PageUp'].includes(k)?-1:1;if(screen==='shelf')shelfPage(direction);else switchCase(direction)}
   return true
  }
  if(screen==='synopsis'&&['ArrowUp','ArrowDown','Rewind','FastForward','PageUp','PageDown'].includes(k)&&document.activeElement===$('fullText')){
   $('fullText').scrollTop+=(/Down|Forward/.test(k)?1:-1)*(/Arrow/.test(k)?Math.max(42,$('fullText').clientHeight*.19):$('fullText').clientHeight*.9);return true
  }
  if(screen==='claw'){
   const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]};
   if(directions[k]&&clawRig?.state==='aim'){clawMove(...directions[k]);return true}
   if(k==='Enter'&&!repeat&&clawRig?.state==='aim'&&!document.activeElement?.matches('[data-action="close"]')){dropClaw();return true}
  }
  if(screen==='battle'&&battle?.phase==='spin'&&(k==='Enter'||k===' ')){if(!repeat){lockSpin();return true}}
  if(screen==='battle'&&battle?.phase==='result'&&k==='Enter'&&!repeat){playWinnerFilm(battle.winner===0?battle.a:battle.b);return true}
  if(k==='Tab'){const available=focusable();if(available.length&&document.activeElement===available.at(-1)){available[0].focus();return true}return false}
  if(remote&&k.startsWith('Arrow')){
   const a=document.activeElement;
   if(screen==='shelf'&&shelfMove(k))return true;
   if(a?.type==='range'&&/Right|Left/.test(k)){const old=Number(a.value);a.value=old+(k==='ArrowRight'?5:-5);a.dispatchEvent(new Event('input'));return true}
   if(a?.nodeName==='SELECT'&&/Right|Left/.test(k)){const n=Math.max(0,Math.min(a.options.length-1,a.selectedIndex+(k==='ArrowRight'?1:-1)));if(n!==a.selectedIndex){a.selectedIndex=n;a.dispatchEvent(new Event('change'))}return true}
   if(editable(a)&&/Right|Left/.test(k))return false;
   focusMove(k);return true
  }
  if(remote&&k==='Enter'&&document.activeElement?.matches('button,a')){if(!repeat)document.activeElement.click();return true}
  return false
 }
 if(moveKeys.includes(k)){keyMap.add(k);return true}
 if(!repeat){
  if(k==='Enter'||k===' '){if(!remote&&document.activeElement?.matches('button'))return false;use();return true}
  if(['PageUp','PageDown','Rewind','FastForward'].includes(k)&&p.hit?.kind==='shelf'){showShelf(p.hit.code);return true}
  if((k==='b'||(k==='FastForward'&&p.hit?.kind!=='shelf'))&&!document.activeElement?.matches('input,textarea')){show('basket');return true}
  if(k==='i'){show('inventory');return true}if(k==='t'){show('trailer');return true}
  if(k==='p'||k==='MediaPlayPause'){cfg.enabled=!cfg.enabled;S.write('config',cfg);soundRefresh();message(cfg.enabled?'Store music enabled.':'Store music muted.');return true}
 }return false
}
// Fire TV / Silk send a few non-standard key names; normalise them once, up front.
const KEY_ALIAS={MediaRewind:'Rewind',MediaFastForward:'FastForward',MediaTrackPrevious:'Rewind',MediaTrackNext:'FastForward',BrowserBack:'Back',GoBack:'Back',Select:'Enter',SoftLeft:'Menu',SoftRight:'Menu',AudioPlay:'MediaPlayPause',AudioPause:'MediaPlayPause',AudioPlayPause:'MediaPlayPause'};
const normKey=k=>KEY_ALIAS[k]||k;
document.addEventListener('keydown',e=>{if(editable(e.target)&&screen!=='shop'&&!['Escape','Back','Menu','ContextMenu'].includes(e.key)&&!(remote&&e.key.startsWith('Arrow')))return;const k=normKey(e.key.length===1?e.key.toLowerCase():e.key);if(e.shiftKey&&e.key==='Tab'){const a=focusable();if(a.length&&document.activeElement===a[0]){a.at(-1).focus();e.preventDefault()}return}if(key(k,true,e.repeat))e.preventDefault()});
document.addEventListener('keyup',e=>key(normKey(e.key.length===1?e.key.toLowerCase():e.key),false));
if(TV){
 let inputMode=false;
 const syncInput=()=>{const on=!!document.activeElement?.matches('input:not([type=range]),textarea,iframe');if(on!==inputMode){inputMode=on;native('editor',on?'on':'off')}};
 document.addEventListener('focusin',syncInput);
 document.addEventListener('focusout',()=>queueMicrotask(syncInput));
}
window.addEventListener('blur',()=>{keyMap.clear();resetJoy()});
window.fireKey=(k,d,r)=>key(k,d,r);
function syncBasketBadge(){const el=$('basketCount');if(el)el.textContent=String(S.dedupe(picks).length);try{world.setBasket(S.dedupe(picks).map(m=>m.title))}catch(e){}try{paintHeldBasket()}catch(e){}}
function resetJoy(){
 joy={x:0,y:0,id:null};touchWalk=null;
 const k=$('knob');if(k)k.style.transform='';
 walkKnob?.classList.remove('on')
}
let walkKnob=null,zoneHintL=null,zoneHintR=null;
const coarseQuery=window.matchMedia('(pointer: coarse)');
function setupTouchUI(){
 if(!coarseQuery.matches)return;
 if(!walkKnob){walkKnob=document.createElement('div');walkKnob.className='walkKnob';document.body.appendChild(walkKnob)}
 const stage=$('stage');
 if(!zoneHintL){zoneHintL=document.createElement('span');zoneHintL.className='zoneHint l';zoneHintL.textContent='◀ walk here';stage.appendChild(zoneHintL)}
 if(!zoneHintR){zoneHintR=document.createElement('span');zoneHintR.className='zoneHint r';zoneHintR.textContent='look ▶';stage.appendChild(zoneHintR)}
 stage.classList.add('showZones');setTimeout(()=>stage.classList.remove('showZones'),4200)
}
const cv=$('view');
// One thumb on the left half walks; the other on the right half looks, and a
// tap on the right half interacts. Works with two thumbs at once.
cv.onpointerdown=e=>{
 toneOnGesture();
 if(screen!=='shop'||grabbing)return;
 if(!coarseQuery.matches){
  if(e.button!==0||touchCamera)return;
  touchCamera={id:e.pointerId,x:e.clientX,y:e.clientY,n:0};cv.setPointerCapture(e.pointerId);return
 }
 // Walk is confined to the bottom-left quarter of the screen: the rest of the
 // glass is free for looking and tapping, so one thumb never fights the other.
 if(e.clientX<innerWidth*.5&&e.clientY>innerHeight*.5){
  if(touchWalk)return;
  touchWalk={id:e.pointerId,ox:e.clientX,oy:e.clientY};
  joy.id=e.pointerId;joy.x=0;joy.y=0;
  if(walkKnob){walkKnob.style.left=`${e.clientX}px`;walkKnob.style.top=`${e.clientY}px`;walkKnob.classList.add('on')}
 }else{
  if(touchLook)return;
  touchLook={id:e.pointerId,x:e.clientX,y:e.clientY,n:0}
 }
 cv.setPointerCapture(e.pointerId)
};
cv.onpointermove=e=>{
 if(touchWalk?.id===e.pointerId){
  const dx=e.clientX-touchWalk.ox,dy=e.clientY-touchWalk.oy,rad=Math.max(38,Math.min(innerWidth,innerHeight)*.13);
  const s=Math.max(1,Math.hypot(dx,dy)/rad),x=dx/s,y=dy/s;
  window.xvUnlock?.();joy.x=Math.abs(x)<7?0:Math.max(-1,Math.min(1,x/rad));joy.y=Math.abs(y)<7?0:Math.max(-1,Math.min(1,-y/rad));
  return
 }
 if(touchLook?.id===e.pointerId){
  const dx=e.clientX-touchLook.x,dy=e.clientY-touchLook.y;
  touchLook.x=e.clientX;touchLook.y=e.clientY;touchLook.n+=Math.abs(dx)+Math.abs(dy);
  p.a+=dx*.0058;
  return
 }
 if(screen==='shop'&&touchCamera?.id===e.pointerId){const dx=e.clientX-touchCamera.x,dy=e.clientY-touchCamera.y;touchCamera.x=e.clientX;touchCamera.y=e.clientY;touchCamera.n+=Math.hypot(dx,dy);p.a+=dx*.0048}
};
const setAim=e=>{if(screen!=='shop')return;const r=cv.getBoundingClientRect();if(!r.width)return;p.aimX=Math.min(.98,Math.max(.02,(e.clientX-r.left)/r.width));p.aimY=Math.min(.95,Math.max(.05,(e.clientY-r.top)/r.height));if(!aimRaf)aimRaf=requestAnimationFrame(()=>{aimRaf=0;try{world.draw()}catch{}})};let aimRaf=0;
cv.addEventListener('pointerdown',setAim);cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons===0)setAim(e)});
cv.onpointerup=e=>{
 if(touchWalk?.id===e.pointerId){touchWalk=null;joy={x:0,y:0,id:null};walkKnob?.classList.remove('on');return}
 if(touchLook?.id===e.pointerId){
  const moved=touchLook.n+Math.hypot(e.clientX-touchLook.x,e.clientY-touchLook.y);
  touchLook=null;if(moved<12)use();return
 }
 if(touchCamera?.id!==e.pointerId)return;
 const moved=touchCamera.n+Math.hypot(e.clientX-touchCamera.x,e.clientY-touchCamera.y);
 touchCamera=null;if(moved<8&&joy.id===null)use(true)
};
cv.onpointercancel=e=>{if(touchWalk?.id===e.pointerId){touchWalk=null;joy={x:0,y:0,id:null};walkKnob?.classList.remove('on')}if(touchLook?.id===e.pointerId)touchLook=null;if(touchCamera?.id===e.pointerId)touchCamera=null};
cv.onlostpointercapture=e=>{if(touchCamera?.id===e.pointerId)touchCamera=null};
setupTouchUI();
coarseQuery.addEventListener?.('change',setupTouchUI);
function warmBay(code){
 const list=bayItems(code);if(!list||!list.length)return;
 for(const m of list.slice(0,18))window.xvPreload&&window.xvPreload(validImage(m.poster),validImage(m.localPoster),validImage(m.bg))
}
function updateHUD(force=false){
 {const n=(typeof picks!=='undefined'&&picks)?picks.length:0;if(window.__pn>0&&n===0&&carry){carry=null;showCarry()}window.__pn=n}   // emptying the basket drops the 'carrying … to the big TV' tag
 const zone=world.sd[p.zone], hit=p.hit, tgt=hit?.m?.title||({shelf:world.sd[hit?.code]?.[0],trailer:'Trailer TV',browse:'Reviews & lists screen',centreTV:carry?`Play ${carry.title}`:'Big screen TV',terminal:'Windows 97 PC',ipod:'iPod music player',snacks:'Popcorn & snacks',door:world.door()?'Close front door':'Open front door',claw:'Xtra-Grab claw machine',deal:world.sd[hit?.code]?.[0]}[hit?.kind]||''), target=hit?hit.kind+tgt:'';
 if(force||area!==p.zone){area=p.zone;$('area').textContent=zone[0];$('areaLine').textContent=zone[1];if(Shelving.bays[p.zone]||p.zone==='b')warmBay(p.zone)}
 $('reticle').style.top=`${(hit?.aim||.5)*100}%`;
 if(force||targetKey!==target){targetKey=target;$('target').hidden=!tgt;$('reticle').style.opacity=tgt?'1':'.52';
  $('targetType').textContent=hit?.code==='b'?'Clearance':({shelf:'DVD shelf',poster:'Wall poster',door:'High street',snacks:'Concessions',trailer:'Preview station',browse:'Trakt & Letterboxd',centreTV:'Movie night',terminal:'Store PC',ipod:'Shop music',claw:'Free play arcade',deal:'Promotional poster'}[hit?.kind]||'');
  const select=remote?'Select':matchMedia('(pointer: coarse)').matches?'Tap SELECT':'Enter';
  const verb=hit?.kind==='shelf'&&hit.m&&hit.code!=='b'&&(hit.d??9)<1.35?'inspect':hit?.kind==='shelf'&&hit.code==='b'?'go fishing':hit?.kind==='shelf'||hit?.kind==='b'?'browse':hit?.kind==='door'?'door':hit?.kind==='trailer'||hit?.kind==='browse'?(hit.kind==='browse'?'browse':'watch'):hit?.kind==='trailer'?'watch':hit?.kind==='centreTV'?(carry?'play':'look'):'inspect';
  {const im=$('targetArt'),u=hit?.m&&(hit.m.poster||hit.m.localPoster);if(im){if(u){if(im.dataset.u!==u){im.dataset.u=u;im.hidden=false;im.onerror=()=>{im.hidden=true};im.src=u}else im.hidden=false}else{im.hidden=true;im.dataset.u=''}}}$('targetTitle').textContent=tgt;$('targetKey').textContent=`${select} · ${verb}`;{const fc=$('focusCard');if(fc){fc.hidden=!tgt;$('fcTitle').textContent=tgt||'';$('fcType').textContent=$('targetType').textContent;$('fcKey').textContent=`${select} · ${verb}`}}
 }
 const {minute,period}=world.clock(), current=Math.floor(minute);
 if(force||clockKey!==`${current}${period}`){clockKey=`${current}${period}`;$('storeTime').textContent=`${String(current/60|0).padStart(2,'0')}:${String(current%60).padStart(2,'0')}`;$('storePeriod').textContent=period;$('weatherIcon').textContent=period==='Night'?'☾':'☀'}
 const st=window.xvStreet?.state;
 if(st){
  const glyph={clear:'☀',partly:'⛅',cloudy:'☁',fog:'≋',drizzle:'☂',rain:'☂',snow:'❄',storm:'ϟ'}[st.kind]||'☁';
  const key=`${st.temp}${st.text}${st.kind}${st.place}${st.source}`;
  if(force||wxKey!==key){wxKey=key;
   $('weatherIcon').textContent=glyph;if($('wxIcon'))$('wxIcon').textContent=glyph;
   if($('wxTemp'))$('wxTemp').textContent=`${Math.round(st.temp)}°`;
   if($('wxText'))$('wxText').textContent=st.text;
   if($('wxPlace'))$('wxPlace').textContent=`${st.place} · feels ${Math.round(st.feels)}°`;
  }
 }
 const tr=musicStation.tracks[trackIndex];
 if($('hudTrack')&&$('hudTrack').textContent!==tr.name)$('hudTrack').textContent=tr.name;
 if($('hudTime')&&$('hudTime').textContent!==`${tr.by} · ${tr.bpm} BPM`)$('hudTime').textContent=`${tr.by} · ${tr.bpm} BPM`;
 if($('hudKeys'))$('hudKeys').innerHTML=XVD.hud?XVD.hud():'';
}

/* ---- Game controller / Fire TV controller (Gamepad API) + virtual remote ----
   A=OK  B=Back  X=Inventory  Y=Trailer  Start/Menu=Store menu  LB/RB=page shelf / turn disc
   Left stick = walk + strafe, Right stick = turn, D-pad = arrows. */
const PAD={prev:{},hold:{},last:''};
const padKeys={0:'Enter',1:'Back',2:'i',3:'t',4:'Rewind',5:'FastForward',8:'t',9:'Menu',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'};
function padPulse(k){key(k,true,false);key(k,false)}
function pollPad(menuMode){
 const out={x:0,y:0,turn:0};
 const pads=navigator.getGamepads?[...navigator.getGamepads()].filter(Boolean):[];
 if(!pads.length){if(PAD.last){PAD.last='';updatePadDemo(null)}return out}
 const g=pads[0],dz=v=>Math.abs(v)<.2?0:v;
 const lx=dz(g.axes[0]||0),ly=dz(g.axes[1]||0),rx=dz(g.axes[2]||0),ry=dz(g.axes[3]||0);
 const now=performance.now();
 // buttons -> keys (edge triggered, with auto-repeat for d-pad/stick when navigating menus)
 g.buttons.forEach((b,i)=>{
  const k=padKeys[i];if(!k)return;
  const was=PAD.prev[i];PAD.prev[i]=b.pressed;
  if(b.pressed&&!was){PAD.hold[i]=now+380;if(screen==='shop'&&i>=12&&i<=15){key(k,true,false)}else padPulse(k)}
  else if(b.pressed&&was&&i>=12&&i<=15){
    if(screen==='shop'){/* held d-pad keeps walking */}
    else if(now>PAD.hold[i]){PAD.hold[i]=now+140;padPulse(k)}
  }else if(!b.pressed&&was&&screen==='shop'&&i>=12&&i<=15)key(k,false);
 });
 if(screen!=='shop'||grabbing){
  // stick as arrow keys in menus / shelf browsing
  const dirs=[[ly<-.55,'ArrowUp'],[ly>.55,'ArrowDown'],[lx<-.55,'ArrowLeft'],[lx>.55,'ArrowRight']];
  dirs.forEach(([on,k])=>{const id='s'+k,was=PAD.prev[id];PAD.prev[id]=on;if(on&&!was){PAD.hold[id]=now+380;padPulse(k)}else if(on&&now>PAD.hold[id]){PAD.hold[id]=now+150;padPulse(k)}});
 }else{out.y=-ly;out.x=lx;out.turn=rx}
 const trig=(g.buttons[6]?.value||0)-(g.buttons[7]?.value||0);
 if(screen==='shop'&&Math.abs(trig)>.4)out.turn+=-trig*.5;
 const sig=g.id+'|'+g.buttons.map(b=>b.pressed?1:0).join('')+[lx,ly,rx,ry].map(v=>v.toFixed(1)).join();
 if(sig!==PAD.last){PAD.last=sig;updatePadDemo(g,{lx,ly,rx,ry})}
 return out
}
window.addEventListener('gamepadconnected',e=>{message(`Controller connected: ${e.gamepad.id.slice(0,38)}`)});
window.addEventListener('gamepaddisconnected',()=>message('Controller disconnected'));
/* Controller demo overlay: a clickable Fire TV remote + live gamepad display. Open with C, from the store menu, or ?demo=1 */
function buildPadDemo(){
 let d=document.getElementById('padDemo');if(d)return d;
 d=document.createElement('div');d.id='padDemo';d.hidden=true;
 d.innerHTML=`<div class="pdCard" role="dialog" aria-label="Controller demo"><button type="button" class="pdClose" aria-label="Close demo">×</button>
 <h3>Fire TV controller demo</h3>
 <div class="pdCols"><div class="pdRemote" aria-label="Fire TV remote">
  <div class="pdRing"><button data-k="ArrowUp" class="u">▲</button><button data-k="ArrowLeft" class="l">◀</button><button data-k="Enter" class="ok">OK</button><button data-k="ArrowRight" class="r">▶</button><button data-k="ArrowDown" class="dn">▼</button></div>
  <div class="pdRow"><button data-k="Back">⟲ Back</button><button data-k="Menu">☰ Menu</button></div>
  <div class="pdRow"><button data-k="Rewind">◀◀</button><button data-k="MediaPlayPause">⏯</button><button data-k="FastForward">▶▶</button></div>
 </div>
 <div class="pdInfo"><p id="pdPad" class="pdPad">No game controller detected. Connect a Bluetooth/Fire TV gamepad and press any button, or use the remote on the left (tap/click or keyboard arrows).</p>
 <table class="pdMap"><tr><th>Remote / pad</th><th>Does</th></tr>
 <tr><td>▲ ▼ / left stick</td><td>Walk forward / back</td></tr>
 <tr><td>◀ ▶ / right stick</td><td>Turn (stick left/right also strafes)</td></tr>
 <tr><td>OK / A</td><td>Interact, open, select</td></tr>
 <tr><td>Back / B</td><td>Close, go back</td></tr>
 <tr><td>Menu / Start</td><td>Store menu</td></tr>
 <tr><td>◀◀ ▶▶ / LB RB</td><td>Page shelf, turn disc</td></tr>
 <tr><td>X / Y</td><td>Inventory / trailer</td></tr>
 <tr><td>⏯</td><td>Music on/off</td></tr></table>
 <p class="pdLast" id="pdLast">Last input: –</p></div></div></div>`;
 document.body.appendChild(d);
 const close=()=>{d.hidden=true;document.activeElement?.blur?.()};
 d.querySelector('.pdClose').onclick=close;
 d.addEventListener('pointerdown',e=>e.stopPropagation());
 d.querySelectorAll('.pdRemote button').forEach(b=>{
  const k=b.dataset.k;
  const go=e=>{e.preventDefault();b.classList.add('on');$('pdLast').textContent='Last input: remote '+b.textContent.trim();if(k==='Back'&&!d.hidden&&false)return;key(k,true,false)};
  const up=()=>{b.classList.remove('on');key(k,false)};
  b.addEventListener('pointerdown',go);b.addEventListener('pointerup',up);b.addEventListener('pointerleave',up);b.addEventListener('pointercancel',up);
  b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.stopPropagation()}});
 });
 return d
}
function updatePadDemo(g,ax){
 const d=document.getElementById('padDemo');if(!d||d.hidden)return;
 const el=$('pdPad');if(!g){el.textContent='No game controller detected. Connect one and press a button.';return}
 const names=['A','B','X','Y','LB','RB','LT','RT','Select','Start','L3','R3','↑','↓','←','→','Home'];
 const down=g.buttons.map((b,i)=>b.pressed?names[i]||('#'+i):'').filter(Boolean);
 el.textContent=`${g.id.slice(0,46)} — pressed: ${down.join(' ')||'none'} · L(${ax.lx.toFixed(1)}, ${ax.ly.toFixed(1)}) R(${ax.rx.toFixed(1)}, ${ax.ry.toFixed(1)})`;
 if(down.length)$('pdLast').textContent='Last input: pad '+down.join('+')
}
function togglePadDemo(force){const d=buildPadDemo();d.hidden=force===undefined?!d.hidden:!force;if(!d.hidden)d.querySelector('.ok').focus()}
window.xvPadDemo=togglePadDemo;
document.addEventListener('keydown',e=>{if(e.key==='c'&&!e.repeat&&!editable(e.target)&&!e.ctrlKey&&!e.metaKey){togglePadDemo()}});
document.addEventListener('keydown',e=>{const d=document.getElementById('padDemo');if(d&&!d.hidden&&(e.key==='Escape'||e.key==='Back'||e.key==='BrowserBack')){e.stopPropagation();e.preventDefault();d.hidden=true}},true);
if(query.get('demo')==='1')setTimeout(()=>togglePadDemo(true),600);

/* ---- Held basket: a red hand basket carried in first person, holding the discs you've picked ---- */
const heldBasket=document.createElement('canvas');heldBasket.id='heldBasket';heldBasket.width=1200;heldBasket.height=560;heldBasket.setAttribute('aria-hidden','true');
heldBasket.dataset.action='menu';heldBasket.tabIndex=0;heldBasket.setAttribute('role','button');heldBasket.setAttribute('aria-label','Your basket. Activate for inventory, games and options');heldBasket.removeAttribute('aria-hidden');$('stage').appendChild(heldBasket);heldBasket.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();ops.menu()}});
let basketSig='';const basketFist=new Image();basketFist.src='art/ph-fistbackL.png?v=2';
function paintHeldBasket(force){
 const all=S.dedupe(picks),items=all.slice(-8),sig=items.map(m=>m.id||m.title).join('|')+'|'+all.length+'|'+items.map(m=>{try{return world.cover(m).width}catch(e){return 0}}).join(',');
 if(!force&&sig===basketSig)return;basketSig=sig;
 const c=heldBasket.getContext('2d'),W=800,H=560;c.clearRect(0,0,1200,H);
 const rim=(g)=>{g.addColorStop(0,'#ff8173');g.addColorStop(.4,'#df3f34');g.addColorStop(1,'#8e1c16')};
 // ---- wire handle (raised, held at the grip) ----
 const handle=()=>{c.beginPath();c.moveTo(176,298);c.bezierCurveTo(168,40,632,40,624,298)};
 c.lineCap='round';c.strokeStyle='#17191d';c.lineWidth=17;handle();c.stroke();
 let hg=c.createLinearGradient(0,60,0,300);hg.addColorStop(0,'#c9d0d8');hg.addColorStop(.5,'#8a929c');hg.addColorStop(1,'#5b626b');c.strokeStyle=hg;c.lineWidth=10;handle();c.stroke();
 c.strokeStyle='#ffffffa0';c.lineWidth=2.5;c.beginPath();c.moveTo(181,288);c.bezierCurveTo(176,70,330,52,420,56);c.stroke();
 // ---- interior of the basket, seen from above and behind ----
 let ig=c.createLinearGradient(0,290,0,352);ig.addColorStop(0,'#2a0807');ig.addColorStop(1,'#561512');
 c.fillStyle=ig;c.beginPath();c.moveTo(188,294);c.lineTo(612,294);c.lineTo(692,352);c.lineTo(108,352);c.closePath();c.fill();
 c.fillStyle='#00000055';c.beginPath();c.moveTo(188,294);c.lineTo(214,294);c.lineTo(160,352);c.lineTo(108,352);c.closePath();c.fill();
 c.beginPath();c.moveTo(612,294);c.lineTo(586,294);c.lineTo(640,352);c.lineTo(692,352);c.closePath();c.fill();
 // ---- DVD cases standing in the basket ----
 const n=items.length,span=Math.min(440,n*66+120),x0=W/2-span/2+4;
 items.forEach((m,i)=>{
  const t=n>1?i/(n-1):.5,cw=150,ch=212,cx=x0+(n>1?t*(span-cw):(span-cw)/2),tilt=(t-.5)*.34+((i%2)?.03:-.03),lift=Math.abs(t-.5)*30+((i%2)?10:0);
  c.save();c.translate(cx+cw/2,346);c.rotate(tilt);
  let cv=null;try{cv=world.cover(m)}catch(e){}
  c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=14;c.shadowOffsetX=6;
  if(cv)c.drawImage(cv,-cw/2,-ch-6-lift,cw,ch);else{c.fillStyle='#262c38';c.fillRect(-cw/2,-ch-6-lift,cw,ch)}
  c.restore()
 });
 // ---- front wall: moulded red plastic, tapering toward the base ----
 const L=y=>108+(158-108)*(y-352)/194,R=y=>692-(692-642)*(y-352)/194;
 let fg=c.createLinearGradient(0,350,0,548);fg.addColorStop(0,'#e4483c');fg.addColorStop(.35,'#c32e27');fg.addColorStop(1,'#781410');
 c.fillStyle=fg;c.beginPath();c.moveTo(108,350);c.lineTo(692,350);c.lineTo(642,546);c.quadraticCurveTo(400,566,158,546);c.closePath();c.fill();
 c.save();c.clip();
 // vertical moulding ribs
 for(let i=0;i<=20;i++){const f=i/20,xt=108+(692-108)*f,xb=158+(642-158)*f;c.strokeStyle=i%2?'#ffffff12':'#00000030';c.lineWidth=2;c.beginPath();c.moveTo(xt,352);c.lineTo(xb,548);c.stroke()}
 // ventilation slots
 for(let r=0;r<5;r++){const y=372+r*32,l=L(y)+16,rr=R(y)-16,cols=22,sw=(rr-l)/cols;
  for(let q=0;q<cols;q++){const x=l+q*sw+(r%2?sw*.5:0);if(x+sw*.7>rr)continue;
   c.fillStyle='#2e0d0b';c.beginPath();c.roundRect(x,y,sw*.62,20,6);c.fill();
   c.fillStyle='#ff9488aa';c.fillRect(x+2,y+19,sw*.62-4,1.6);c.fillStyle='#00000055';c.fillRect(x+2,y,sw*.62-4,3)}}
 // embossed label plate
 c.fillStyle='#00000055';c.fillRect(268,448,274,66);c.fillStyle='#f7cf55';c.beginPath();c.roundRect(264,443,274,66,10);c.fill();c.fillStyle='#fff1a8';c.fillRect(268,447,266,4);
 c.fillStyle='#8a1b17';c.font='900 46px "Barlow Condensed",Impact,sans-serif';c.textAlign='center';c.fillText('XTRA-VISION',401,492,250);
 // soft light and base shadow
 const sh=c.createLinearGradient(110,0,420,0);sh.addColorStop(0,'rgba(255,255,255,.28)');sh.addColorStop(.45,'rgba(255,255,255,0)');c.fillStyle=sh;c.fillRect(0,340,W,230);
 const ao=c.createLinearGradient(0,500,0,560);ao.addColorStop(0,'rgba(0,0,0,0)');ao.addColorStop(1,'rgba(0,0,0,.45)');c.fillStyle=ao;c.fillRect(0,500,W,60);
 c.restore();
 // ---- rolled rim: back, sides, then the thick front bar ----
 c.lineCap='round';c.lineJoin='round';
 c.strokeStyle='#8e1c16';c.lineWidth=17;c.beginPath();c.moveTo(188,294);c.lineTo(612,294);c.stroke();
 for(const [x1,y1,x2,y2] of [[188,294,108,350],[612,294,692,350]]){c.strokeStyle='#a52720';c.lineWidth=19;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.strokeStyle='#ff7a6c66';c.lineWidth=3;c.beginPath();c.moveTo(x1,y1-4);c.lineTo(x2,y2-4);c.stroke()}
 let rg=c.createLinearGradient(0,332,0,372);rim(rg);c.fillStyle=rg;c.beginPath();c.roundRect(94,334,612,36,16);c.fill();
 c.fillStyle='#ffffff77';c.fillRect(112,339,576,4);c.fillStyle='#00000040';c.fillRect(100,364,600,4);
 // handle pivots on the rim
 for(const hx of [176,624]){c.fillStyle='#1a1c20';c.beginPath();c.arc(hx,300,12,0,Math.PI*2);c.fill();c.fillStyle='#9aa2ac';c.beginPath();c.arc(hx,299,6,0,Math.PI*2);c.fill()}
 // ---- rubber grip, gloved-style hand wrapped around it, jacket sleeve ----
 c.save();c.translate(402,66);c.rotate(-.02);
 let gg=c.createLinearGradient(0,-17,0,17);gg.addColorStop(0,'#3a3d42');gg.addColorStop(.5,'#1b1d21');gg.addColorStop(1,'#0c0d0f');c.fillStyle=gg;c.beginPath();c.roundRect(-104,-17,208,34,17);c.fill();
 c.fillStyle='#ffffff20';for(let i=-92;i<92;i+=9)c.fillRect(i,-13,2,26);c.restore();
 // hand: the owner's own fist photo, hanging from the grip, forearm running off the bottom-right
 if(basketFist.complete&&basketFist.naturalWidth){c.save();c.translate(414,80);c.rotate(-1.62);c.scale(-.56,.56);c.translate(-110,-150);
  c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=16;c.shadowOffsetX=8;c.shadowOffsetY=10;c.drawImage(basketFist,0,0);c.restore()}
 else if(!basketFist._w){basketFist._w=1;basketFist.onload=()=>paintHeldBasket(true)}
 // ---- state tag ----
 const total=all.length;
 if(total>8){c.fillStyle='#ffd45a';c.beginPath();c.arc(104,300,32,0,Math.PI*2);c.fill();c.strokeStyle='#8a1b17';c.lineWidth=4;c.stroke();c.fillStyle='#4a1411';c.font='900 32px "Barlow Condensed",Impact,sans-serif';c.textAlign='center';c.fillText('+'+(total-8),104,312)}
 else if(!total){c.fillStyle='rgba(255,236,190,.78)';c.font='800 30px "Barlow Condensed",Impact,sans-serif';c.textAlign='center';c.fillText('BASKET EMPTY',W/2-14,328)}
}
setInterval(()=>{try{paintHeldBasket()}catch(e){}},900);
let basketWalking=false;
function setWalking(on){if(on!==basketWalking){basketWalking=on;heldBasket.classList.toggle('walking',on)}}
const clamp=(v)=>Math.max(-1,Math.min(1,v)), k=x=>keyMap.has(x)?1:0;
function step(dt){
 world.clock(dt);heldBasket.style.visibility=screen==='shop'?'visible':'hidden';
 if(screen!=='shop'||grabbing){pollPad(true);setWalking(false);return}
 const gp=pollPad();let fw=clamp(k('ArrowUp')+k('w')-k('ArrowDown')-k('s')+joy.y+gp.y),tu=clamp(k('ArrowRight')-k('ArrowLeft')+joy.x+gp.turn),sd2=clamp(k('d')-k('a')+gp.x);if(fw||tu||sd2)window.xvMoveT=performance.now();if((fw||tu||sd2)&&screen==='shop'&&(!audio||audio.state!=='running'))window.xvUnlock?.();{const lk=screen==='shop'&&p.hit?.kind==='shelf'&&p.hit.code!=='b'&&p.hit.m&&(p.hit.d??9)<1.35;if(lk){sd2=0;const ay=p.aimY??.5;if(fw>0)p.aimY=Math.max(.2,ay-fw*dt*.55);else if(fw<0&&ay<.8){p.aimY=Math.min(.8,ay-fw*dt*.55);fw=0}   /* locked at a shelf: up/down picks the DVD row; keep pressing down past the bottom row to step away */ if(fw>0)fw=0}else if(remote&&screen==='shop'&&p.aimY!=null&&Math.abs((p.aimY??.5)-.5)>.01&&!(p.hit?.kind==='shelf'))p.aimY=.5}world.update(dt,fw,tu,sd2);setWalking(Math.abs(fw)+Math.abs(sd2)>.08)
}
function loop(t){
 if(!t0){t0=t;tStat=t}const dt=Math.min(.05,(t-t0)/1000);t0=t;window.xvStill=t-(window.xvMoveT||0)>350;   // standing still: new box art may be painted three times faster, nothing is moving to stutter
 step(dt);
 if(screen==='shop'&&!window.xvIdle){acc=Math.min(.05,acc+dt);const lk=window.xvLockFps(),gap=lk===30?.0325:lk===60?.0155:(TV?.0155:.028);if(acc>=gap&&world.wantsFrame()){acc%=gap;world.draw();if(t-hudT>=90){hudT=t;updateHUD()}}}
 if(t-tStat>=750){tStat=t;if(screen==='shop'){soundRefresh();updateHUD()}}
 requestAnimationFrame(loop)
}
window.render_game_to_text=()=>JSON.stringify({screen,position:[+p.x.toFixed(2),+p.y.toFixed(2),+p.a.toFixed(3)],zone:p.zone,target:p.hit?.m?.title||p.hit?.kind||null,grab:grabbing,door:world.door(),street:world.clock(),render:world.buffer(),shelves:[world.cols,world.rows],physicalCount:world.physical().length,trailerPlaying:trailerPlay,track:musicStation.tracks[trackIndex].name,shelf:screen==='shelf'?{code:state.code,collection:state.collection,count:state.items.length,focus:Number(document.activeElement?.dataset.shelfItem??state.index)}:null,case:screen==='case'?{title:state.m.title,open:state.open,angle:state.angle,face:faceName(),metadata:state.meta}:null,picks:picks.length,letter:letter.length,trakt:trakt.length,winner:state.winner?.title||null});
window.advanceTime=ms=>{for(let i=0;i<Math.max(1,Math.round(ms/16.667));i++)step(1/60);world.draw();updateHUD()};
syncBasketBadge();world.draw();updateHUD(true);
{const ld=document.getElementById('xvLoad'),bar=ld?.querySelector('.ldBar i'),msg=document.getElementById('ldMsg'),t00=performance.now();
 let prog=0;const car=ld?.querySelector('.ldCar'),pctEl=document.getElementById('ldPct'),mphEl=document.getElementById('ldMph'),needle=document.getElementById('ldNeedle');
 const setProg=(f,force)=>{prog=force?f:Math.max(prog,Math.min(1,f));const P=Math.round(prog*100),v=Math.round(prog*88);if(bar)bar.style.width=P+'%';if(pctEl)pctEl.textContent=P+'%';if(mphEl)mphEl.textContent=v;if(needle)needle.style.transform='rotate('+(-120+v/100*240)+'deg)';ld?.style.setProperty('--lp',prog.toFixed(2));if(prog>=1)ld?.classList.add('hit88')};ld?.classList.add('live');setProg(Math.max(.06,window.xvBootF||0));window.xvLdProg=setProg;
 const creepT=setInterval(()=>{if(prog<.9)setProg(prog+(.9-prog)*.05)},400);   // keeps easing forward while accounts and the first picture finish, so it never looks stuck
 // tips, shuffled, one every few seconds
 const tips=['Walk up to a shelf and your steps lock so you can read the covers. Up and Down choose the shelf row.','Press B on a keyboard, or Fast Forward on the Fire TV remote, to open your basket.','The iPod by the tills plays shop music and, once linked, your Spotify.','Can\u2019t agree on a film? A coin flip, rock paper scissors or a spinning-top battle will decide it.','Link Trakt in Settings to stock the shelves with your own films and shows.','Import a Letterboxd list from a link or a CSV and it appears on the shelves.','Pick up a case to read its details. With Spotify linked, the film\u2019s theme tune plays.','Look up at the TVs: they play trailers while you browse.','Open the iPod menu and choose Settings to change your accounts, weather and audio.','Your basket keeps your picks between visits. Fill it, then take it to the till.','Link Spotify and the shop plays songs from your liked songs.','The shop adjusts its picture to your screen. If it feels slow, it will lower the detail on its own.'];
 for(let i=tips.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[tips[i],tips[k]]=[tips[k],tips[i]]}
 const tipEl=document.getElementById('ldTip');let ti=0;const nextTip=()=>{if(!tipEl)return;tipEl.style.opacity=0;setTimeout(()=>{tipEl.textContent=tips[ti++%tips.length];tipEl.style.opacity=1},380)};
 if(tipEl){tipEl.textContent=tips[ti++];}const tipT=setInterval(nextTip,4200);
 // DVD-style bouncing logo
 const lg=document.getElementById('ldLogo');
 // the logo drifts on two compositor animations, so it stays smooth even while the page is busy building the shop
 if(lg){const y=document.createElement('div'),x=document.createElement('div');y.className='ldY';x.className='ldX';lg.parentNode.insertBefore(y,lg);y.appendChild(x);x.appendChild(lg);
  const fix=()=>{if(!lg.isConnected)return;const W=ld.clientWidth,H=ld.clientHeight,w=lg.offsetWidth,h=lg.offsetHeight;if(!w||!h)return;const bx=Math.max(1,W-w),by=Math.max(1,H-h);y.style.cssText+=`--bx:${bx}px;--by:${by}px;--dx:${(bx/150).toFixed(2)}s;--dy:${(by/105).toFixed(2)}s`};
  fix();if(lg.complete)fix();lg.addEventListener('load',fix);addEventListener('resize',fix)}
 const say=t=>{if(msg)msg.textContent=t;try{window.xvStage&&window.xvStage(t)}catch{}};
 // sync the accounts in the background while the picture is calibrated
 const withTimeout=(p,ms)=>Promise.race([Promise.resolve(p).catch(e=>console.warn(e)),new Promise(r=>setTimeout(r,ms))]);
 const tasks=[];
 try{
  if(S.traktLinked&&S.traktLinked()){say('Syncing Trakt…');tasks.push(withTimeout(syncTrakt(),9000).then(()=>setProg(.5)))}
  if(S.tmdbKey&&S.tmdbKey()){setTimeout(()=>{try{loadCatalogue().catch(e=>console.warn(e))}catch(e){console.warn(e)}},25000);setProg(.6)}   // filling in missing film details is slow work: do it quietly once the shop is open, not while loading
 }catch(e){console.warn(e)}
 const wantAll=(()=>{try{return localStorage.getItem('xvPreload')==='1'}catch{return false}})();
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const preload=async()=>{
  let items=[];try{items=S.dedupe(rawCatalogue()).filter(m=>m&&(m.poster||m.localPoster))}catch(e){console.warn(e)}
  const total=items.length;if(!total||!world.poster)return;
  const pending=new Set(items);let lastDone=-1,lastChange=performance.now();const t1=performance.now();
  while(pending.size&&performance.now()-t1<20000&&performance.now()-lastChange<12000){
   for(const m of [...pending]){let im=null;try{im=world.poster(m)}catch{}if(im)pending.delete(m)}
   const done=total-pending.size;if(done!==lastDone){lastDone=done;lastChange=performance.now()}
   say(`Loading box art ${done} of ${total}…`);setProg(.55+.35*done/total);
   if(pending.size)await sleep(250)
  }
  let i=0;for(const m of items){if(performance.now()-t1>32000)break;try{world.cover&&world.cover(m)}catch{}if(++i%5===0){say(`Setting out cases ${i} of ${total}…`);setProg(.9+.08*i/total);await sleep(0)}}
 };
 // accounts first, so the box art list is complete
 const accounts=Promise.all(tasks).then(()=>wantAll?preload():null);
 const finish=()=>{clearInterval(creepT);window.xvBootDone=true;try{native('livegood')}catch{}try{if(window.xvSafe)setTimeout(()=>message('Safe mode is on'+(window.xvSafeWhy?' ('+window.xvSafeWhy+')':'')+'. Turn it off in Settings → Safe mode.'),2600)}catch{}try{window.xvStage&&window.xvStage('shop open')}catch{}try{if(window.xvProfile&&window.xvProfile.fresh&&window.xvProfile.kind==='tv'){window.xvProfile.fresh=false;setTimeout(()=>message(`Detected ${window.xvProfile.label}. Settings tuned for it (${window.xvProfile.preset.note}). You can change these in Settings.`),3200)}}catch{}try{window.xvCrash&&window.xvCrash.ready();setTimeout(()=>window.xvCrash&&window.xvCrash.report(),1200)}catch{}setTimeout(()=>{try{if(world.glCrashed&&world.glCrashed())message('The app closed last time while using GPU graphics, so it is now using software graphics. You can change this in Settings.')}catch{}},2500);const wait=Math.max(0,(location.search.includes('hold=1')?9000:1300)-(performance.now()-t00));setTimeout(()=>{clearInterval(tipT);ld?.classList.add('done');setTimeout(()=>{ld?.remove()},500);world.draw();updateHUD(true);requestAnimationFrame(loop);
   try{if(window.xvSpotify?.connected)setTimeout(()=>window.xvSpotify.playLiked().catch(()=>{}),1500)}catch{}
   try{let first=true;try{first=!localStorage.getItem('xvFirstRun');localStorage.setItem('xvFirstRun','1')}catch{}if(first)show('settings')}catch(e){console.warn(e)}},wait)};
 const steps=['Stocking the shelves…','Rewinding the tapes…','Dusting the cases…','Checking this TV…'];
 const cal=Promise.race([(ld&&world.calibrate)?world.calibrate(f=>setProg(.1+f*.4)).catch(()=>{}):Promise.resolve(),sleep(9000)]);
 let fin=false;const finishOnce=()=>{if(fin)return;fin=true;finish()};
 let n=0;const mt=setInterval(()=>{if(!tasks.length&&!wantAll)say(steps[++n%steps.length])},1100);
 Promise.all([cal,accounts]).finally(()=>{clearInterval(mt);setProg(1);finishOnce()});
 // never sit on the loading screen: whatever is still running, open the shop after this long
 setTimeout(()=>{if(fin)return;say('Opening the shop…');clearInterval(mt);setProg(1);finishOnce()},wantAll?36000:14000)}

// after 30 seconds without any input the picture softens and the Xtra-vision logo bounces round the screen like an old DVD player; any button wakes it
{const ip=document.getElementById('idlePano');let last=performance.now(),idle=false;
 const wake=e=>{last=performance.now();if(!idle)return;idle=false;window.xvIdle=false;if(e&&e.type!=='pointermove'&&e.type!=='mousemove'){e.preventDefault?.();e.stopImmediatePropagation?.()}ip.classList.remove('on');document.body.classList.remove('xvIdleOn');setTimeout(()=>{if(!idle)ip.hidden=true},1250);world.draw?.()};
 for(const ev of ['keydown','pointerdown','touchstart','wheel','mousedown','pointermove'])addEventListener(ev,wake,true);
 const GAP=(Number(new URLSearchParams(location.search).get('idle'))||30)*1000;
 setInterval(()=>{try{for(const g of (navigator.getGamepads?.()||[]))if(g&&(g.buttons.some(b=>b.pressed)||g.axes.some(a=>Math.abs(a)>.5))){wake();return}}catch{}
  if(ip&&!idle&&screen==='shop'&&overlay.hidden&&!document.hidden&&performance.now()-last>GAP){idle=true;window.xvIdle=true;ip.hidden=false;document.body.classList.add('xvIdleOn');requestAnimationFrame(()=>requestAnimationFrame(()=>ip.classList.add('on')))}},2000)}
// remote / keyboard control for the menu on a case you are holding
document.addEventListener('keydown',e=>{
 if(!held||screen!=='shop'||!overlay.hidden)return;
 const hd=$('heldDisc');if(!hd)return;
 const btns=[...hd.querySelectorAll('button')],k=e.key,inMenu=hd.contains(document.activeElement);
 const eat=()=>{e.preventDefault();e.stopImmediatePropagation()};
 if(!inMenu){if(k==='Enter'||k==='Select'){eat();btns[0]?.focus({preventScroll:true})}return}
 const i=Math.max(0,btns.indexOf(document.activeElement));
 if(k==='ArrowRight'||k==='ArrowLeft'||k==='ArrowDown'||k==='ArrowUp'){eat();const n=k==='ArrowRight'?i+1:k==='ArrowLeft'?i-1:k==='ArrowDown'?i+2:i-2;if(n>=0&&n<btns.length)btns[n].focus({preventScroll:true})}
 else if(k==='Enter'||k===' '||k==='Select'){eat();btns[i].click()}
 else if(k==='Escape'||k==='Backspace'||k==='GoBack'){eat();document.activeElement.blur()}
},true);
})();

;/* xvNoCallout */document.addEventListener('contextmenu',e=>{if(!e.target.closest?.('input,textarea,[contenteditable="true"]'))e.preventDefault()});document.addEventListener('selectstart',e=>{if(!e.target.closest?.('input,textarea,[contenteditable="true"]'))e.preventDefault()});

;(function(){const fb=document.getElementById('fpsBadge');let tm=0,f0=0,t0=0,fr=0,run=false;
 const pump=()=>{fr++;if(run)requestAnimationFrame(pump)};
 window.xvFpsShow=on=>{if(!fb)return;fb.hidden=!on;clearInterval(tm);if(on&&!run){run=true;requestAnimationFrame(pump)}if(!on){run=false;return}
  t0=performance.now();f0=fr;fb.textContent='… fps';tm=setInterval(()=>{const t=performance.now(),n=fr-f0;f0=fr;const v=Math.round(n*1000/(t-t0));t0=t;fb.textContent=v+' fps'+(window.shopWorld&&window.shopWorld.gpu&&window.shopWorld.gpu()?' · GPU':' · soft')+' · draw '+Math.round(window.__xvMs||0)+' ms'},500)};
 let on=false;try{on=localStorage.getItem('xvFps')==='1'}catch{}if(on)window.xvFpsShow(true)})();

