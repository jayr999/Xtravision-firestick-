/* Poster cache: remote cover art is fetched once, stored (Cache API, else IndexedDB) and served from disk next launch. */
(()=>{
'use strict';
const REMOTE=/^https:\/\/(images\.metahub\.space|image\.tmdb\.org|live\.metahub\.space|episodes\.metahub\.space)\//;
const TV=!!window.FireTV,SMALLW=256,NAME=TV?'xv-posters-s1':'xv-posters-v1',MAX=TV?12000:4000,MEMCAP=TV?420:800,mem=new Map(),inflight=new Map();let puts=0;
/* every cover kept on disk (shrunk, ~15 KB each on the stick: about 180 MB for 12000, room for every shelf and list; was 3000, fewer than the shop stocks, so covers were thrown away and fetched again) so they are not downloaded and decoded again;
   the in-memory copies are capped and the oldest let go, so memory stays flat however long you browse */
function remember(src,url){mem.delete(src);mem.set(src,url);if(mem.size>MEMCAP){for(const [k,u] of mem){if(mem.size<=MEMCAP-40)break;mem.delete(k);try{URL.revokeObjectURL(u)}catch(e){}}}}
// On a Fire Stick covers are stored already shrunk (about 15 KB each instead of 60+): less storage, less to decode, quicker reboots.
async function shrink(blob){
 try{
  const bm=await createImageBitmap(blob,{resizeWidth:SMALLW,resizeQuality:'medium'});
  const c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;c.getContext('2d').drawImage(bm,0,0);bm.close&&bm.close();
  const out=await new Promise(r=>c.toBlob(r,'image/jpeg',.82));c.width=c.height=0;
  return out&&out.size>200&&out.size<blob.size?out:blob
 }catch(e){return blob}
}
if(TV){try{window.caches&&caches.delete('xv-posters-v1')}catch(e){}try{indexedDB.deleteDatabase('xv-posters')}catch(e){}}
const stats={hit:0,miss:0,saved:0,fail:0};window.xvCacheStats=()=>({...stats,memory:mem.size});
// storage backends
let backend=null;
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open(TV?'xv-posters-s':'xv-posters',1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function open(){
 if(backend)return backend;
 try{if(window.caches){const c=await caches.open(NAME);backend={
  async get(k){const r=await c.match(k);return r?await r.blob():null},
  async put(k,b){await c.put(k,new Response(b,{headers:{'content-type':b.type||'image/jpeg'}}));if(++puts%250)return;const keys=await c.keys();if(keys.length>MAX)for(const q of keys.slice(0,keys.length-MAX))await c.delete(q)}};return backend}}catch(e){}
 try{const db=await idb();backend={
  get:k=>new Promise(r=>{const q=db.transaction('p').objectStore('p').get(k);q.onsuccess=()=>r(q.result||null);q.onerror=()=>r(null)}),
  put:(k,b)=>new Promise(r=>{const t=db.transaction('p','readwrite');t.objectStore('p').put(b,k);t.oncomplete=()=>r();t.onerror=()=>r()})};return backend}catch(e){}
 backend={get:async()=>null,put:async()=>{}};return backend
}
async function resolve(src){
 if(mem.has(src)){const u=mem.get(src);remember(src,u);return u}
 if(inflight.has(src))return inflight.get(src);
 const job=(async()=>{
  try{
   const b=await open();let blob=await b.get(src);
   if(blob&&blob.size>200){stats.hit++}
   else{
    stats.miss++;
    const res=await fetch(src,{mode:'cors',credentials:'omit'});
    if(!res.ok)throw Error(res.status);
    blob=await res.blob();if(!/^image\//.test(blob.type)||blob.size<200)throw Error('not an image');
    if(TV)blob=await shrink(blob);
    b.put(src,blob).then(()=>stats.saved++).catch(()=>{})
   }
   const url=URL.createObjectURL(blob);remember(src,url);return url
  }catch(e){stats.fail++;return null}
  finally{inflight.delete(src)}
 })();
 inflight.set(src,job);return job
}
const d=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
Object.defineProperty(HTMLImageElement.prototype,'src',{get:d.get,configurable:true,set(v){
 if(typeof v==='string'&&REMOTE.test(v)){
  const url=mem.get(v);if(url){remember(v,url);d.set.call(this,url);return}
  const self=this;this.decoding='async';
  resolve(v).then(u=>{if(self.__xvWant!==v)return;d.set.call(self,u||v)});
  this.__xvWant=v;return
 }
 this.__xvWant=null;d.set.call(this,v)
}});
// settings > Clear cache: covers, cached film details and the shelf layout go; accounts, keys and picks stay
window.xvClearCaches=async()=>{
 let freed=0;try{const e=await navigator.storage?.estimate?.();freed=e?.usage||0}catch{}
 for(const u of mem.values())try{URL.revokeObjectURL(u)}catch{}
 mem.clear();inflight.clear();backend=null;
 try{if(window.caches)for(const k of await caches.keys())await caches.delete(k)}catch{}
 try{await new Promise(r=>{const q=indexedDB.deleteDatabase(TV?'xv-posters-s':'xv-posters');q.onsuccess=q.onerror=q.onblocked=()=>r()})}catch{}
 try{indexedDB.deleteDatabase('xv-meta')}catch{}try{for(const k of ['xv:v3:shelfCacheV3','xv:v3:genreIndexV1','xv:v3:tmdbMetaV2'])localStorage.removeItem(k)}catch{}
 let after=0;try{const e=await navigator.storage?.estimate?.();after=e?.usage||0}catch{}
 return {before:freed,after}
};
/* a shelf taken off the floor: its covers are deleted from disk and memory to free space (they download again if it comes back) */
window.xvForget=async(list)=>{let n=0;const srcs=(list||[]).filter(s=>typeof s==='string'&&REMOTE.test(s));if(!srcs.length)return 0;
 for(const s of srcs){const u=mem.get(s);if(u){mem.delete(s);try{URL.revokeObjectURL(u)}catch{}}}
 try{if(window.caches){const c=await caches.open(NAME);for(const s of srcs)if(await c.delete(s))n++;return n}}catch{}
 try{const db=await idb();await new Promise(r=>{const t=db.transaction('p','readwrite'),st=t.objectStore('p');for(const s of srcs)st.delete(s);t.oncomplete=t.onerror=()=>r()});n=srcs.length}catch{}
 return n};
window.xvCacheUsage=async()=>{try{const e=await navigator.storage?.estimate?.();return e?e.usage:null}catch{return null}};
// warm the in-memory layer for covers likely to be seen soon
window.xvWarm=list=>{(list||[]).slice(0,60).forEach(s=>{if(typeof s==='string'&&REMOTE.test(s))resolve(s)})};
})();
