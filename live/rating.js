/* Age-rating badges for box art (IFCO-style). Uses a real certificate when the film has one, otherwise infers from genre. */
(()=>{
'use strict';
const COL={G:['#2e9b4e','#ffffff'],PG:['#f2c230','#171717'],'12A':['#f08a24','#171717'],'12':['#f08a24','#171717'],'15A':['#d9453a','#ffffff'],'15':['#d9453a','#ffffff'],'16':['#7a4fb0','#ffffff'],'18':['#171717','#ff6a55'],NR:['#5a626c','#e8edf2']};
const US={G:'G',PG:'PG','PG-13':'12A',R:'15A','NC-17':'18','TV-Y':'G','TV-G':'G','TV-PG':'PG','TV-14':'15A','TV-MA':'18'};
const cache=new WeakMap();
function parse(raw){
 const t=String(raw||'').trim().toUpperCase();if(!t)return '';
 const m=/^([A-Z0-9+-]+)\s*(?:\((\w+)\))?/.exec(t);if(!m)return '';
 const code=m[1],reg=m[2];
 if(reg==='US')return US[code]||'';
 return COL[code]?code:(US[code]||'')
}
function infer(m){
 const g=[].concat(m.genre||m.genres||[]).join(' ').toLowerCase();
 if(!g)return 'NR';
 if(/horror/.test(g))return '18';
 if(/crime|thriller|war|mystery/.test(g))return '15A';
 if(/animation|family|kids|documentary|music|western/.test(g))return 'PG';
 return '12A'
}
function rating(m){
 if(!m||typeof m!=='object')return {code:'NR',bg:COL.NR[0],ink:COL.NR[1],est:true};
 const key=m.db||m;let hit=cache.get(m);
 const real=parse(m.db?.certificate)||parse(m.certificate);
 const code=real||infer(m);
 if(hit&&hit.code===code)return hit;
 hit={code,bg:COL[code][0],ink:COL[code][1],est:!real};cache.set(m,hit);return hit
}
/* Draw a rounded certificate badge with its top-left at (x,y), size s */
function draw(c,x,y,s,r){
 r=r||{code:'NR',bg:COL.NR[0],ink:COL.NR[1]};
 c.save();c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=s*.18;c.shadowOffsetY=s*.06;
 c.fillStyle='#fff8e4';c.beginPath();c.roundRect(x,y,s,s,s*.2);c.fill();c.restore();
 c.fillStyle=r.bg;c.beginPath();c.roundRect(x+s*.05,y+s*.05,s*.9,s*.9,s*.15);c.fill();
 const t=r.code,size=t.length>2?s*.4:s*.54;
 c.font=`900 ${size}px "Arial Black","Barlow Condensed",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=Math.max(2,s*.07);c.strokeStyle=r.ink==='#171717'?'rgba(255,255,255,.55)':'rgba(0,0,0,.6)';c.strokeText(t,x+s/2,y+s*.54,s*.84);c.fillStyle=r.ink;c.fillText(t,x+s/2,y+s*.54,s*.84);
 c.textBaseline='alphabetic';c.textAlign='left'
}
window.xvRating=rating;window.xvDrawRating=draw;
})();
