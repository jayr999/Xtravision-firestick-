(() => {
'use strict';
// MIDI-note arrangements. No samples, stems, or copyrighted pop melodies.
const tracks=[
 {name:'Last Rental',by:'Original • synth pop',bpm:113,chords:[[48,0],[43,0],[45,1],[41,0],[48,0],[43,0],[41,0],[43,0]], patterns:[
  [72,0,76,79,0,79,0,76,74,0,71,0,74,77,76,0],
  [69,0,72,76,0,79,0,76,72,0,71,69,0,72,74,0],
  [84,0,79,0,76,79,0,81,79,0,77,0,74,76,0,0],
  [81,0,77,0,72,74,0,77,79,0,77,74,76,0,72,0]]},
 {name:'Popcorn After Five',by:'Original • funk pop',bpm:105,chords:[[45,1],[50,1],[43,0],[48,0],[45,1],[50,1],[41,0],[43,0]], patterns:[
  [0,69,0,72,76,0,0,72,74,0,76,0,79,76,0,0],
  [0,67,71,0,74,0,74,76,79,0,76,0,72,0,67,0],
  [81,0,76,0,72,76,0,0,77,0,74,0,72,74,0,0],
  [0,77,0,76,72,0,69,0,71,74,0,77,76,74,0,0]]},
 {name:'High Street Lights',by:'Original • soft pop',bpm:99,chords:[[50,1],[46,0],[53,0],[48,0],[50,1],[46,0],[53,0],[48,0]],patterns:[
  [74,0,0,77,0,81,0,79,77,0,74,0,0,70,0,0],
  [72,0,0,77,0,79,0,81,79,0,76,0,72,0,0,0],
  [86,0,0,81,0,77,0,79,82,0,81,0,77,0,0,0],
  [84,0,0,81,0,77,0,74,76,0,79,0,72,0,0,0]]},
 {name:'Ode to Joy (Ceiling Mix)',by:'Beethoven • public-domain melody',bpm:110,chords:[[48,0],[43,0],[48,0],[43,0],[48,0],[43,0],[48,0],[48,0]],
  melody:[76,76,77,79,79,77,76,74,72,72,74,76,76,74,74,0,76,76,77,79,79,77,76,74,72,72,74,76,74,72,72,0]},
 {name:'Twinkle (Midnight Mix)',by:'Traditional • public-domain melody',bpm:104,chords:[[48,0],[41,0],[48,0],[43,0],[48,0],[41,0],[43,0],[48,0]],
  melody:[72,72,79,79,81,81,79,0,77,77,76,76,74,74,72,0,79,79,77,77,76,76,74,0,79,79,77,77,76,76,74,0]},
 {name:'Frère Jacques (Stockroom Mix)',by:'Traditional • public-domain melody',bpm:117,chords:[[48,0],[41,0],[48,0],[43,0],[48,0],[41,0],[43,0],[48,0]],
  melody:[72,74,76,72,72,74,76,72,76,77,79,0,76,77,79,0,79,77,76,72,79,77,76,72,72,67,72,0,72,67,72,0]},
 {name:'Moonlight Aisle',by:'Original • 80s pop-funk pastiche',bpm:118,chords:[[45,1],[45,1],[41,0],[43,0],[45,1],[45,1],[48,0],[43,0]],patterns:[
  [0,69,0,0,72,0,76,0,0,72,0,69,0,0,67,0],
  [0,72,0,76,0,0,79,76,0,72,0,0,69,0,67,0],
  [81,0,79,0,76,0,72,0,0,76,0,79,0,76,0,0],
  [0,67,0,69,0,72,0,0,76,0,74,0,72,0,0,0]]},
 {name:'Car Park Pop-Punk',by:'Original • pop-punk pastiche',bpm:172,chords:[[48,0],[43,0],[45,0],[41,0],[48,0],[43,0],[45,0],[41,0]],patterns:[
  [72,72,0,72,74,0,76,0,74,72,0,72,76,74,72,0],
  [67,67,0,67,69,0,72,0,69,67,0,67,72,69,67,0],
  [79,0,79,79,0,77,76,0,74,0,72,0,74,76,0,0],
  [84,0,81,0,79,0,76,0,79,0,81,0,84,0,79,0]]},
 {name:'Bargain Basket Shuffle',by:'Original • blues shuffle',bpm:96,chords:[[45,1],[50,1],[43,0],[48,0],[45,1],[50,1],[41,0],[43,0]],patterns:[
  [0,69,72,0,74,0,72,69,0,67,0,69,0,0,64,0],
  [0,72,74,0,76,0,74,72,0,69,0,72,0,0,67,0],
  [79,0,77,0,76,0,74,0,72,0,69,0,72,74,0,0],
  [84,0,0,79,0,76,0,72,0,74,0,76,0,79,0,0]]},
 {name:'Last Late Fee',by:'Original • slow synth ballad',bpm:84,chords:[[50,1],[46,0],[48,0],[45,1],[50,1],[46,0],[53,0],[48,0]],patterns:[
  [74,0,0,0,77,0,0,0,81,0,0,0,77,0,0,0],
  [72,0,0,0,74,0,0,0,77,0,0,0,74,0,0,0],
  [86,0,0,0,81,0,0,0,77,0,0,0,79,0,0,0],
  [84,0,0,0,81,0,0,0,77,0,0,0,72,0,0,0]]}
];
function notes(track,step){
 const bar=Math.floor(step/16)%8,k=step%16,[root,minor]=track.chords[bar], out=[];
 const add=(pitch,duration,part,v)=>{if(pitch)out.push({pitch,duration,part,v})};
 if([0,3,6,8,11,14].includes(k))add(root+(k===6||k===14?12:k===11?7:0),k===0?2.5:1.1,1,k===0?90:69);
 if(k===2||k===7||k===10||k===15)for(const v of [12,minor?15:16,19,24])add(root+v,1.55,2,k===2?54:42);
 if(track.melody){if(!(k%4)){const n=track.melody[bar*4+k/4];add(n,2.95,0,78);if(bar>=4)add(n&&n-12,2.82,2,42)}}
 else add(track.patterns[Math.floor(bar/2)][k],k===0?2.4:1.22,0,k%4?65:85);
 if(k===0||k===8||k===14)add(36,.43,9,87);
 if(k===4||k===12)add(38,.52,9,76);
 if(!(k%2))add(k%4===2?46:42,.34,9,k%4===2?50:36);
 return out
}
function midi(track){
 const chunks=[],events=[],ticks=120, beat=480, tempo=Math.round(60000000/track.bpm);
 const vlq=n=>{n=Math.max(0,n);const out=[n&127];while(n>127){n>>=7;out.unshift((n&127)|128)}return out};
 const name=Array.from(track.name,c=>c.charCodeAt(0)<128?c.charCodeAt(0):32);
 const meta=[0,255,3,...vlq(name.length),...name,0,255,81,3,tempo>>16&255,tempo>>8&255,tempo&255,0,192,81,0,193,38,0,194,4];
 for(let s=0;s<128;s++)for(const {pitch,duration,part,v} of notes(track,s)){
  events.push([s*ticks,144|part,pitch,v],[(s+duration)*ticks|0,128|part,pitch,0]);
 }
 events.sort((a,b)=>a[0]-b[0]||(a[1]&240)-(b[1]&240));
 let last=0;for(const [t,...ev] of events){chunks.push(...vlq(t-last),...ev);last=t}
 chunks.push(...vlq(Math.max(0,128*ticks-last)),255,47,0);
 const len=meta.length+chunks.length;
 return Uint8Array.of(77,84,104,100,0,0,0,6,0,0,0,1,beat>>8,beat&255,77,84,114,107,len>>>24,len>>>16&255,len>>>8&255,len&255,...meta,...chunks)
}
 window.xvMusic={tracks,notes,midi};
})();
