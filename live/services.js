(() => {
'use strict';
const box=Object.create(null), disk=window.xvNativePrefs, saveErrors=new Set();
const ls=(()=>{try{const t='__xvt';localStorage.setItem(t,'1');localStorage.removeItem(t);return localStorage}catch{return null}})();
const nm={get(){try{const o=JSON.parse(window.name||'null');return o&&o.xv===1?o:{xv:1}}catch{return {xv:1}}},set(k,v){try{const o=nm.get();o[k]=v;window.name=JSON.stringify(o)}catch{}}};
const MIRROR=new Set(['picks']);   // small, precious keys also ride along in window.name (survives a reload even when storage is blocked)
function read(k,def){
 if(Object.prototype.hasOwnProperty.call(box,k))return box[k]??def;
 try{const raw=disk?.get(k);if(raw){const value=JSON.parse(raw);if(value!==null){box[k]=value;return value}}}catch{}
 try{const raw=ls?.getItem('xv:v3:'+k);if(raw){const value=JSON.parse(raw);if(value!==null){box[k]=value;return value}}}catch{}
 if(MIRROR.has(k)){const value=nm.get()[k];if(value!=null){box[k]=value;return value}}
 return def
}
/* big caches that can always be fetched again: kept on the device only, never copied through the Android bridge.
   Sending the 3.6 MB film-details cache into SharedPreferences on every new film froze the shop for a moment each time (Dec 2026). */
const BIG=new Set(['tmdbMetaV2','tmdbStock','artOk','artless2','tmdbChecked']);
try{if(disk&&ls&&ls.getItem('xvBigOff')!=='1'){for(const k of BIG){if(k==='tmdbMetaV2')continue;const raw=disk.get(k);if(raw!=null){if(ls.getItem('xv:v3:'+k)==null)try{ls.setItem('xv:v3:'+k,raw)}catch{}disk.remove(k)}}ls.setItem('xvBigOff','1')}}catch{}   // one time: take the caches back out of the Android copy
function write(k,v){
 box[k]=v;
 if(k==='tmdbMetaV2'){metaSave();return true}
 if(BIG.has(k)){try{ls?.setItem('xv:v3:'+k,JSON.stringify(v))}catch{}return true}
 try{ls?.setItem('xv:v3:'+k,JSON.stringify(v))}catch{}
 if(MIRROR.has(k))nm.set(k,v);
 if(!disk)return false;
 try{if(disk.set(k,JSON.stringify(v))){saveErrors.delete(k);return true}}catch{}
 saveErrors.add(k);return false
}
// title matching normalises the same few thousand titles over and over (dedupe, lookups): remember the answers
const normalSeen=new Map();
const normal=s=>{s=String(s||'');let v=normalSeen.get(s);if(v===undefined){v=s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();if(normalSeen.size>20000)normalSeen.clear();normalSeen.set(s,v)}return v};
const typeOf=m=>m.type||'movie';
const alias=m=>`${typeOf(m)}:${normal(m.title)}:${m.year||''}`;
const stableKeys=m=>[m.id&&`${typeOf(m)}:imdb:${m.id}`,m.tmdb&&`${typeOf(m)}:tmdb:${m.tmdb}`].filter(Boolean);
const getId=m=>stableKeys(m)[0]||alias(m);
function sameMovie(a,b){
 if(typeOf(a)!==typeOf(b))return false;
 if(a.id&&b.id)return a.id===b.id;
 if(a.tmdb&&b.tmdb)return Number(a.tmdb)===Number(b.tmdb);
 return !!normal(a.title)&&alias(a)===alias(b);
}
const stock=[...(window.STOCK||[]),...(window.BARGAIN||[])];
function findKnown(m){return stock.find(x=>(m.id&&m.id===x.id)||(normal(m.title)===normal(x.title)&&String(m.year)===x.year&&(!m.type||m.type===x.type)))}
function dedupe(q){
 const ids=new Map(),aliases=new Map(),out=[];
 for(const m of q){
  const keys=stableKeys(m), a=alias(m), group=aliases.get(a)||[];
  const match=keys.map(k=>ids.get(k)).find(v=>v!==undefined&&sameMovie(out[v],m))??group.find(i=>sameMovie(out[i],m));
  if(match!==undefined){
   const prior=out[match];
   if((!prior.id&&m.id)||(!prior.tmdb&&m.tmdb))out[match]={...prior,id:prior.id||m.id,tmdb:prior.tmdb||m.tmdb};
   for(const k of stableKeys(out[match]))ids.set(k,match);continue
  }
  const i=out.push(m)-1;for(const k of keys)ids.set(k,i);group.push(i);aliases.set(a,group)
 }
 return out
}
function splitCsv(s){let row=[],part='',out=[],q=false;s=String(s).replace(/^\uFEFF/,'');for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(q&&s[i+1]==='"'){part+='"';i++}else if(q||!part)q=!q;else part+=c}else if(c===','&&!q){row.push(part);part=''}else if(c==='\n'&&!q){row.push(part.replace(/\r$/,''));out.push(row);row=[];part=''}else part+=c}row.push(part.replace(/\r$/,''));out.push(row);if(q)throw Error('A quoted CSV field was not closed.');return out}
function importCsv(text,filename='Pasted CSV'){
 const rows=splitCsv(text);const idx=rows.findIndex(r=>r.some(x=>/^(name|title|film title)$/i.test(x.trim()))&&r.some(x=>/^year$/i.test(x.trim())));
 if(idx<0)throw Error('No Name and Year columns found. Choose a Letterboxd CSV, not the ZIP.');
 const hdr=rows[idx].map(x=>x.trim().toLowerCase()),name=hdr.findIndex(x=>['name','title','film title'].includes(x)),year=hdr.indexOf('year'),rate=hdr.indexOf('rating'),group=filename.replace(/\.csv$/i,'').split(/[/\\]/).pop();
 const result=rows.slice(idx+1).flatMap(r=>{const title=r[name]?.trim(), y=r[year]?.trim();if(!title||title.length>210||!(/^\d{4}$/.test(y||'')||!y))return [];
 const m={title,year:y||'',type:'movie',rating:rate>=0?r[rate]:'',sourceNote:group};
 return [{...m,...findKnown(m),letterRating:m.rating,source:'Letterboxd',sourceNote:group}]});
 if(!result.length)throw Error('No film entries found.');return dedupe(result)
}
// Built-in service keys (keys.js is written at build time from the build's secrets, never committed). A key the user enters wins.
const XK=window.XV_KEYS||{};
const ownTmdb=()=>read('tmdb','');
let tmdbKey=ownTmdb()||XK.tmdb||'';
const TM='https://api.themoviedb.org/3',TI='https://image.tmdb.org/t/p/';
function setTmdb(k){k=k.trim();const eff=k||XK.tmdb||'';if(eff!==tmdbKey)write('tmdbChecked',false);tmdbKey=eff;write('tmdb',k)}   // empty = use the built-in key
async function request(url,init={}){
 const stop=new AbortController(), timer=setTimeout(()=>stop.abort(),14000);
 try{return await fetch(url,{...init,signal:stop.signal})}catch(e){await new Promise(r=>setTimeout(r,30));throw Error(policyBlock?BLOCKED_WHY:e.name==='AbortError'?'The service took too long. Please retry.':'Could not reach the service. Check your internet connection.')}finally{clearTimeout(timer)}
}
async function tmdb(route,params={},key=tmdbKey){
 if(!key)throw Error('Add a TMDB key in Settings first.');
 const qp=new URLSearchParams(params), headers={Accept:'application/json'};
 if(/^[a-f0-9]{32}$/i.test(key))qp.set('api_key',key);else headers.Authorization='Bearer '+key;
 const response=await request(`${TM}${route}?${qp}`,{headers});if(!response.ok)throw Object.assign(Error(`TMDB returned ${response.status}. Check the key or try again.`),{status:response.status});
 return response.json()
}
/* Film details live in IndexedDB on the device's storage: saving no longer stringifies megabytes on the main thread,
   and they no longer fill local storage (which is capped at a few MB; once full, new details silently stopped saving
   and were downloaded again on every start). One record per film, and only the films that changed are written, a few
   seconds after the last change and a couple of hundred at a time: writing the whole cache as one value took ~270 ms on the stick. */
const metaDB=(()=>{let op=null;const open=()=>op||(op=new Promise((res,rej)=>{const r=indexedDB.open('xv-meta',2);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv');if(!d.objectStoreNames.contains('d'))d.createObjectStore('d')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
 const req=(st,mode,f)=>open().then(db=>new Promise(r=>{const t=db.transaction(st,mode),s=t.objectStore(st);let out;const q=f(s);if(q)q.onsuccess=()=>{out=q.result};t.oncomplete=()=>r(mode==='readonly'?out:true);t.onerror=t.onabort=()=>r(mode==='readonly'?undefined:false)})).catch(()=>mode==='readonly'?undefined:false);
 return{
  legacy:()=>req('kv','readonly',s=>s.get('tmdbMetaV2')),dropLegacy:()=>req('kv','readwrite',s=>{s.delete('tmdbMetaV2')}),
  all:()=>Promise.all([req('d','readonly',s=>s.getAllKeys()),req('d','readonly',s=>s.getAll())]).then(([k,v])=>k&&v&&k.length===v.length?[k,v]:null),
  putMany:list=>req('d','readwrite',s=>{for(const [k,v] of list)s.put(v,k)})}})();
const legacyMeta=read('tmdbMetaV2',null);delete box.tmdbMetaV2;
const dbCache=Object.assign(Object.create(null),legacyMeta||{}), pending=new Map(), dbAliases=new Map();
let metaT=0,metaLoaded=false,metaAll=!!legacyMeta,metaBusy=false,metaLegacyKV=false;const metaDirty=new Set();
function metaSave(slot){if(slot)metaDirty.add(slot);else metaAll=true;if(!metaLoaded)return;clearTimeout(metaT);metaT=setTimeout(metaFlush,4000)}
async function metaFlush(){if(!metaLoaded||metaBusy||(!metaAll&&!metaDirty.size))return;metaBusy=true;clearTimeout(metaT);
 const slots=metaAll?Object.keys(dbCache):[...metaDirty];metaAll=false;metaDirty.clear();let ok=true;
 try{for(let i=0;i<slots.length;i+=200){ok=(await metaDB.putMany(slots.slice(i,i+200).filter(s=>dbCache[s]).map(s=>[s,dbCache[s]])))&&ok;if(i+200<slots.length)await new Promise(r=>setTimeout(r,40))}}catch{ok=false}
 if(ok){try{ls?.removeItem('xv:v3:tmdbMetaV2')}catch{}try{disk?.remove?.('tmdbMetaV2')}catch{}if(metaLegacyKV){metaLegacyKV=false;metaDB.dropLegacy()}}
 else{try{ls?.setItem('xv:v3:tmdbMetaV2',JSON.stringify(dbCache))}catch{}}
 metaBusy=false;if(metaAll||metaDirty.size)metaSave()}
addEventListener('pagehide',()=>{metaFlush()});document.addEventListener('visibilitychange',()=>{if(document.hidden)metaFlush()});
const metaReady=Promise.all([metaDB.all(),metaDB.legacy()]).then(([rows,old])=>{
 if(rows)for(let i=0;i<rows[0].length;i++){const s=rows[0][i];if(!dbCache[s]){dbCache[s]=rows[1][i];indexRecord(s,rows[1][i])}}
 if(old&&typeof old==='object'){metaLegacyKV=true;metaAll=true;for(const s in old)if(!dbCache[s]){dbCache[s]=old[s];indexRecord(s,old[s])}}   // the one-value copy an earlier test build wrote
 metaLoaded=true;if(metaAll||metaDirty.size)metaFlush();   // first run of this version: move the old copy across, then free local storage and the Android copy
 try{window.dispatchEvent(new Event('xvmeta'))}catch{}});
function indexRecord(slot,record){
 if(!record?.db)return;
 const type=slot.split(':',1)[0];
 if(record.imdb)dbAliases.set(`${type}:imdb:${record.imdb}`,slot);
 if(record.id)dbAliases.set(`${type}:tmdb:${record.id}`,slot)
}
for(const [slot,record] of Object.entries(dbCache))indexRecord(slot,record);
function cacheSlot(m,hint){
 const keys=[...stableKeys(m),...(hint?[`${typeOf(m)}:tmdb:${hint}`]:[])];
 for(const k of keys){const slot=dbAliases.get(k)||k;if(dbCache[slot]?.db)return slot}
 const name=alias(m), record=dbCache[name];
 if(record?.db&&(!m.id||!record.imdb||record.imdb===m.id)&&(!m.tmdb||!record.id||Number(record.id)===Number(m.tmdb)))return name;
 return keys.find(k=>dbCache[k])||(!keys.length&&record?name:getId(m));
}
const lookup=(m,hint)=>dbCache[cacheSlot(m,hint)]||null;
function saveDetails(){if(metaDirty.size)metaSave(metaDirty.values().next().value);return true}   // only the films that changed are written
function cacheMovie(m,record=lookup(m)){
 if(!record?.db)return m;
 return {...m,...(m.type!=='series'&&record.db.seasons>0?{type:'series'}:{}),id:record.imdb||m.id,tmdb:record.id,db:record.db,   /* logged as a film but TMDB knows it as a show (Cowboy Bebop): a TV box set */
  desc:record.db.overview||m.desc,
  poster:record.poster||m.poster,localPoster:m.localPoster||m.poster,bg:record.backdrop||m.bg,
  genre:record.names?.length?record.names:m.genre,runtime:record.runtime||m.runtime,trailer:record.trailer||m.trailer}
}
async function tmdbMatch(m,type,key){
 if(/^tt\d{5,12}$/.test(m.id||'')){
  const j=await tmdb('/find/'+m.id,{external_source:'imdb_id'},key);
  const hit=j[type+'_results']?.[0];if(hit)return hit   /* nothing under that IMDb number: fall through to the title search */
 }
 /* same title, same year (or a year either side: Letterboxd and TMDB often disagree by one); several matches (shorts, re-releases)
    no longer count as none: the best known one wins */
 /* edition tags such as "(Extended)" or "- Director's Cut" are not part of the TMDB title */
 const T=String(m.title||'').replace(/\s*[\(\[][^\)\]]*\b(extended|cut|edition|version|remaster(ed)?|unrated|theatrical|uncut|restored|imax|3d)\b[^\)\]]*[\)\]]\s*$/i,'').replace(/\s*[-:]\s*(extended( edition)?|director'?s cut|special edition|theatrical cut|unrated|remastered)\s*$/i,'').trim()||m.title;
 const same=x=>[x.title,x.name,x.original_title,x.original_name].some(v=>v&&normal(v)===normal(T)),yr=x=>Number(String(x.release_date||x.first_air_date||'').slice(0,4))||0,Y=Number(m.year)||0;
 const pick=list=>{const a=(list||[]).filter(same),best=f=>a.filter(f).sort((p,q)=>(q.vote_count||0)-(p.vote_count||0))[0];return Y?best(x=>yr(x)===Y)||best(x=>Math.abs(yr(x)-Y)<=1):best(()=>true)};
 const j=await tmdb('/search/'+type,{query:T,...(Y?{[type==='tv'?'first_air_date_year':'year']:Y}:{})},key);
 let hit=pick(j.results);
 /* TMDB's main date can be a later release (The Evil Dead: 1983 in the US, 1981 on Letterboxd), but its year filter counts every release:
    an exact title from the year-filtered search is the film */
 if(!hit&&Y){const a=(j.results||[]).filter(same).sort((p,q)=>(q.vote_count||0)-(p.vote_count||0));if(a[0]&&Math.abs(yr(a[0])-Y)<=4)hit=a[0]}
 /* one well-known film is all TMDB finds for that title and year, under another name (Nausicaa is listed as its old dub, Warriors of the Wind): that is the film */
 if(!hit&&Y&&j.results?.length===1&&(j.results[0].vote_count||0)>=20&&Math.abs(yr(j.results[0])-Y)<=1)hit=j.results[0]
 if(!hit&&Y){const k=await tmdb('/search/'+type,{query:T},key);hit=pick(k.results)}
 return hit||null
}
async function fetchDetails(m,key,knownId){
let type=typeOf(m)==='series'?'tv':'movie';const direct=Number(knownId||m.tmdb)>0?Number(knownId||m.tmdb):null;
 const get=(t,i)=>tmdb(`/${t}/${i}`,{append_to_response:`external_ids,videos,credits,${t==='movie'?'release_dates':'content_ratings'}`},key);
 let match=direct?{id:direct}:await tmdbMatch(m,type,key),id=match?.id,j;
 if(!id&&!direct){const other=type==='tv'?'movie':'tv',alt=await tmdbMatch(m,other,key);if(alt?.id){type=other;match=alt;id=alt.id}}   /* a Letterboxd 'film' that TMDB lists as a TV show (miniseries, anime), or the other way round */
 if(!id&&!direct){   /* a special or an episode logged as a film ("Adventure Time: Islands", "Todd McFarlane's Spawn"): the show it belongs to */
  const T=String(m.title||''),tries=[T.split(/:\s| - /)[0].trim(),T.replace(/^[A-Z][\w.]*(?:\s[A-Z][\w.]*)?['’]s\s+/,'').trim()].filter((q,i,a)=>q&&q!==T&&q.length>2&&a.indexOf(q)===i);
  for(const q of tries){const alt=await tmdbMatch({...m,title:q,id:'',year:''},'tv',key);if(alt?.id){type='tv';match=alt;id=alt.id;break}}}
 if(!id)return {missing:true,v:7};   /* v6: also the show a special or episode belongs to */   /* v5: release-year tolerance; v4: also tried as the other type, and by title when the IMDb number finds nothing (older misses are tried once more) */
 try{j=await get(type,id)}catch(e){
  /* a list's stored TMDB number can point at nothing (or at the TV entry of a film that's also a show): look it up by title instead */
  if(!direct||!/404/.test(e?.message||''))throw e;
  const alt=await tmdbMatch(m,type,key);if(!alt?.id||alt.id===id)return {missing:true,v:7};match=alt;id=alt.id;j=await get(type,id)}
 const movie=type==='movie';
 if(!j.title&&!j.name)throw Error('TMDB returned no usable details.');
 const trailers=(j.videos?.results||[]).filter(v=>v.site==='YouTube'&&v.type==='Trailer');
 const ratings=movie?j.release_dates?.results:j.content_ratings?.results;
 const certificate=reg=>{const r=ratings?.find(x=>x.iso_3166_1===reg);return movie?r?.release_dates?.find(x=>x.certification&&[2,3].includes(x.type))?.certification||r?.release_dates?.find(x=>x.certification)?.certification:r?.rating};
 const region=['IE','US'].find(c=>certificate(c));
 const db={
  name:j.title||j.name,original:j.original_title||j.original_name,overview:typeof j.overview==='string'?j.overview:'',tagline:j.tagline,date:j.release_date||j.first_air_date,lastAir:j.last_air_date,status:j.status,
  rating:j.vote_count>0&&Number.isFinite(j.vote_average)?j.vote_average:null,votes:j.vote_count,
  certificate:region?`${certificate(region)} (${region})`:'',
  studios:j.production_companies?.map(x=>x.name),networks:j.networks?.map(x=>x.name),
  countries:j.production_countries?.map(x=>x.name).filter(Boolean)||j.origin_country,originCountries:j.origin_country,
  languages:j.spoken_languages?.map(x=>x.english_name||x.name).filter(Boolean),originalLanguage:j.original_language,
  people:movie?j.credits?.crew?.filter(x=>x.job==='Director').map(x=>x.name):j.created_by?.map(x=>x.name),
  cast:j.credits?.cast?.slice(0,8).map(x=>x.character?`${x.name} (${x.character})`:x.name),
  seasons:j.number_of_seasons,episodes:j.number_of_episodes,budget:j.budget,revenue:j.revenue
 };
 const genres=(j.genres?.map(g=>g.id)||match.genre_ids||[]).filter(Number.isInteger);
 const file=(size,path)=>/^\/[a-z0-9_.-]+\.(?:jpg|png|webp)$/i.test(path||'')?TI+size+path:'';
 return {id,imdb:j.external_ids?.imdb_id||j.imdb_id||m.id,poster:file('w500',j.poster_path),
  backdrop:file('w780',j.backdrop_path),names:j.genres?.map(x=>x.name).filter(Boolean),
  runtime:(j.runtime||j.episode_run_time?.[0])?`${j.runtime||j.episode_run_time[0]} min${movie?'':' / episode'}`:'',
  db,trailer:trailers.find(v=>v.official)?.key||trailers[0]?.key||'',
  genre:{id,genres,language:j.original_language||match.original_language||'',origin:j.origin_country||j.production_countries?.map(x=>x.iso_3166_1)||match.origin_country||[]}};
}
async function loadDetails(m,{refresh=false,knownId,persist=true}={}){
 if(!metaLoaded)await metaReady;   // saved details first: never download what is already on the device
 const key=tmdbKey, slot=cacheSlot(m,knownId), before=dbCache[slot];
 if(!refresh&&before)return before;
 if(!key)throw Error('Add a TMDB key in Settings first.');
 if(pending.get(slot)?.key===key)return pending.get(slot).promise;
 const promise=(async()=>{
  const result=await fetchDetails(m,key,before?.id||knownId);
  if(key!==tmdbKey)throw Error('The TMDB key changed. Load again when ready.');
  if(result.missing&&before?.db)return before; // a failed refresh must not erase a saved title
  if(before?.db){for(const [alias,s] of dbAliases)if(s===slot)dbAliases.delete(alias)}
  dbCache[slot]=result;indexRecord(slot,result);metaDirty.add(slot);
  if(persist)metaSave(slot);
  return result
 })();
 pending.set(slot,{key,promise});
 try{return await promise}finally{if(pending.get(slot)?.promise===promise)pending.delete(slot)}
}
const TRAKT='https://api.trakt.tv',TRAKT_AUTH='https://auth.trakt.tv';   /* Trakt: every OAuth call (device code, token, refresh, revoke) goes to auth.trakt.tv */
// The built-in Trakt app: its secret ships only if no proxy is set up; with XK.traktProxy the secret stays on the proxy.
const builtInSecret=c=>c&&c===XK.traktId&&!XK.traktProxy?(XK.traktSecret||''):'';
let client=read('traktClient','')||XK.traktId||'',secret=read('traktSecret','')||builtInSecret(client),token=read('traktToken',null);
const viaProxy=()=>!!(XK.traktProxy&&client&&client===XK.traktId);
function setTrakt(c,s){
 c=c.trim()||XK.traktId||'';s=s.trim();   // empty Client ID = the built-in Trakt app
 if(client!==c){token=null;secret='';write('traktToken',null);write('traktSecret','')}
 if(s){secret=s;write('traktSecret',secret)}else if(!secret)secret=builtInSecret(c);
 client=c;write('traktClient',c===XK.traktId?'':c)
}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function trakt(path,opt={}){
 /* auth.trakt.tv allows only Content-Type, Authorization and Accept from a web page. Sending it the API's own trakt-api-* headers made the
    browser refuse every sign-in and every weekly renewal before it left the device, which then looked like "no internet". */
 const oauth=path.startsWith('/oauth/'),headers=oauth?{'Content-Type':'application/json'}:{'Content-Type':'application/json','trakt-api-key':client,'trakt-api-version':'2'};
 if(!oauth&&opt.auth&&token?.access_token)headers.Authorization='Bearer '+token.access_token;
 // token exchanges for the built-in app go through the proxy, which adds the client secret
 const base=opt.secretCall&&viaProxy()?String(XK.traktProxy).replace(/\/+$/,''):path.startsWith('/oauth/')?TRAKT_AUTH:TRAKT;
 try{return await request(base+path,{headers,cache:'no-store',method:opt.data?'POST':'GET',...(opt.data?{body:JSON.stringify(opt.data)}:{})})}
 catch(e){if(/reach the service/.test(e?.message||''))throw Error((oauth?'Trakt’s sign-in server':'Trakt')+' did not answer. This is a Trakt problem, not your Wi-Fi. Try again in a minute.');throw e}   /* always fresh: a cached answer hid films just added on Trakt */
}
const authData=()=>({client_id:client,...(secret&&!viaProxy()?{client_secret:secret}:{})});
async function deviceLink(onCode,live){
 if(!client)throw Error('Enter a Trakt Client ID first.');
 const r=await trakt('/oauth/device/code',{data:{client_id:client}});
 if(!r.ok)throw Error(`Trakt could not start sign-in (${r.status}). Check the Client ID.`);
 const d=await r.json();if(!d.device_code||!d.user_code)throw Error('Trakt did not return a device code.');
 const interval=Math.max(2,d.interval||5)*1000, expiry=Date.now()+1000*(d.expires_in||600);let pause=interval;
 if(!live())return false;
 let verification='https://trakt.tv/activate';
 try{const u=new URL(d.verification_url);if(u.origin==='https://trakt.tv'&&u.pathname==='/activate'&&!u.username&&!u.password&&!u.search&&!u.hash)verification=u.href}catch{}
 onCode({code:d.user_code,url:verification});
 while(live()&&Date.now()<expiry){
  await delay(pause);if(!live()||Date.now()>=expiry)break;
  const a=await trakt('/oauth/device/token',{secretCall:true,data:{...authData(),code:d.device_code}});
  if(!live())return false;
  if(a.ok){const next=await a.json();if(!live())return false;token=next;write('traktToken',token);return true}
  const body=await a.json().catch(()=>({}));
  if(a.status===429||body.error==='slow_down'){pause+=5000;continue}
  if([404,409,410,418].includes(a.status)||['expired_token','access_denied','invalid_client'].includes(body.error))throw Error('The Trakt code was declined, invalid or expired. Start again.');
  if(a.status!==400&&a.status!==425)throw Error('Trakt sign-in failed ('+a.status+').');
  if(body.error&&!['authorization_pending','invalid_grant'].includes(body.error))throw Error('Trakt would not authorize this client. Check its app settings.');
 }
 if(live())throw Error('The Trakt code expired. Start again.');return false
}
async function refresh(){
 if(!token?.refresh_token)throw Error('Link Trakt before syncing.');
 const prior=token,id=client;
 const r=await trakt('/oauth/token',{secretCall:true,data:{...authData(),grant_type:'refresh_token',refresh_token:token.refresh_token,redirect_uri:'urn:ietf:wg:oauth:2.0:oob'}});
 if(!r.ok)throw Error('Trakt authorization needs to be renewed. Link again.');
 const next=await r.json();if(token!==prior||client!==id)throw Error('The Trakt account changed. Sync again.');
 token=next;write('traktToken',token);
}
/* Trakt sign-ins last a week. Renew quietly once half of that has passed (at start and every few hours), so the app never
   reaches the point where Trakt asks you to link again. A failed renewal keeps the current sign-in. */
let keepNote='';
async function traktKeepAlive(force){
 if(!token?.refresh_token||!client)return 'none';
 const life=Number(token.expires_in)||604800,age=Date.now()/1000-(Number(token.created_at)||0);
 if(!force&&age<life*.5)return 'fresh';
 try{await refresh();keepNote='';return 'renewed'}
 catch(e){keepNote=age>life?'Trakt could not renew the sign-in. Link Trakt once more; it renews itself from then on.':'';return 'failed'}   /* not yet expired: simply tried again later (offline etc.) */
}
async function pages(path,paginated){
 let out=[];
 for(let page=1;page<=20;page++){
  let r=await trakt(path+(paginated?`?page=${page}&limit=100`:''),{auth:true});
  if(r.status===401&&page===1){await refresh();r=await trakt(path+(paginated?'?page=1&limit=100':''),{auth:true})}
  if(!r.ok)throw Error('Trakt sync returned '+r.status+'. Try reconnecting or syncing again.');
  const rows=await r.json();if(!Array.isArray(rows))throw Error('Trakt returned an unexpected shelf format.');out.push(...rows);
  if(!paginated||page>=Number(r.headers.get('X-Pagination-Page-Count')||1))break;
 }return out
}
const list=(arr,note)=>arr.flatMap(e=>{
 const b=e.movie||e.show;if(!b)return [];
 const m={title:b.title,year:String(b.year||''),type:e.movie?'movie':'series',id:b.ids?.imdb||undefined,tmdb:b.ids?.tmdb||undefined};
 return [{...m,...findKnown(m),source:'Trakt',sourceNote:note}];
});
// Public Trakt charts: no account needed beyond a Client ID, so the shop still
// has proper "best of" shelves before anyone links their own profile.
const CHART_ROUTES={
 trending:['/movies/trending','Trending this week'],
 popular:['/movies/popular','Most popular on Trakt'],
 watched:['/movies/watched/weekly','Most watched this week'],
 anticipated:['/movies/anticipated','Most anticipated'],
 top:['/movies/played/weekly','Most played this week']
};
async function traktCharts(){
 if(!client)throw Error('Enter a Trakt Client ID first.');
 const out=[];
 for(const [key,[path,note]] of Object.entries(CHART_ROUTES)){
  let r=await trakt(path+'?limit=40&extended=full');
  if(r.status===401||r.status===403)throw Error('Trakt rejected the Client ID for its charts.');
  if(!r.ok)continue;
  const rows=await r.json();
  out.push(...list(rows,note).map(m=>({...m,listKey:key})));
 }
 if(!out.length)throw Error('Trakt returned no chart titles. Check the Client ID and try again.');
 return dedupe(out)
}
async function myLists(){
 const meta=await pages('/users/me/lists',true);
 const picked=meta.filter(l=>l?.ids?.trakt&&(l.item_count===undefined||l.item_count>0)).slice(0,8);
 const out=[];
 for(const l of picked){
  for(const kind of ['movies','shows']){
   try{
    const rows=await pages(`/users/me/lists/${l.ids.trakt}/items/${kind}`,true);
    out.push(...list(rows,l.name||'My list').map(m=>({...m,listKey:`list:${l.ids.trakt}`})));
   }catch{}
  }
 }
 return {items:dedupe(out),lists:picked.map(l=>({id:l.ids.trakt,name:l.name||'My list',count:l.item_count||0}))}
}

// "Watching now" is Trakt playback progress: the film you paused and the shows
// you are part-way through. Shows come back as series so the shop can shelve
// them as box sets.
async function watchingNow(){
 if(!token?.access_token)throw Error('Link Trakt to see what you are watching.');
 const rows=await pages('/sync/playback',true).catch(async()=>pages('/users/me/watching',false));
 const out=[];
 for(const row of rows){
  const b=row.movie||row.show;if(!b)continue;
  const m={title:b.title,year:String(b.year||''),type:row.movie?'movie':'series',id:b.ids?.imdb||undefined,tmdb:b.ids?.tmdb||undefined};
  out.push({...m,...findKnown(m),source:'Trakt',sourceNote:'Watching now',progress:row.progress!=null?Math.round(row.progress):null,
   episode:row.episode?{season:row.episode.season,number:row.episode.number,title:row.episode.title}:null});
 }
 return dedupe(out)
}

async function syncTrakt(){
 if(!token?.access_token)throw Error('Link Trakt before syncing.');
 // Sequence avoids two concurrent refreshes of a single-use token.
 const watching=await pages('/sync/watchlist',true), movies=await pages('/sync/watched/movies',false),shows=await pages('/sync/watched/shows',false);
 const mine=await myLists().catch(()=>({items:[],lists:[]}));
 const now=await watchingNow().catch(()=>[]);
 // personal shelves: your Trakt favourites, suggestions from what you watch, and the lists you have liked
 const favs=await pages('/sync/favorites',false).catch(()=>[]);
 const rec=async kind=>{try{const r=await trakt(`/recommendations/${kind}?limit=24&ignore_collected=true`,{auth:true});return r.ok?(await r.json()).map(b=>kind==='movies'?{movie:b}:{show:b}):[]}catch{return[]}};
 const sugg=[...await rec('movies'),...await rec('shows')];
 const liked=[];
 try{const likes=(await pages('/users/likes/lists',false)).filter(r=>r?.list?.ids?.trakt).slice(0,6);
  for(const r of likes){for(const kind of ['movies','shows']){try{const rows=await pages(`/lists/${r.list.ids.trakt}/items/${kind}`,true);liked.push(...list(rows,r.list.name||'Liked list').map(m=>({...m,likedList:r.list.name||'Liked list'})))}catch{}}}}catch{}
 if(mine.lists.length)write('traktLists',mine.lists);
 // Keep list membership so each of the user's Trakt lists can become its own shelf.
 const belongs=new Map();
 for(const m of mine.items){const k=alias(m);(belongs.get(k)||belongs.set(k,new Set()).get(k)).add(m.sourceNote)}
 for(const m of liked){const k=alias(m);(belongs.get(k)||belongs.set(k,new Set()).get(k)).add(m.likedList)}
 const favKeys=new Set(list(favs,'Favourites').map(alias)),suggKeys=new Set(list(sugg,'Suggested').map(alias)),nowKeys=new Set(now.map(alias));
 const all=dedupe([...list(watching,'Trakt watchlist'),...list(movies,'Watched films'),...list(shows,'Watched shows'),...now,...mine.items,...list(favs,'Favourites'),...list(sugg,'Suggested'),...liked]);
 for(const m of all){const k=alias(m),tags=belongs.get(k);if(tags)m.lists=[...tags];if(favKeys.has(k))m.fav=true;if(suggKeys.has(k))m.suggested=true;if(nowKeys.has(k))m.watching=true}
 return all
}
function disconnect(){token=null;write('traktToken',null)}   /* signing out keeps the Client ID, so signing in again is just the QR code */
function stremioURL(m){
 // always open Stremio's search for the title, so the right film is one press away on any version of the app
 return `stremio:///search?search=${encodeURIComponent(`${m.title}${m.year?' '+m.year:''}`)}`;
}

/* ---- browse screen: public Trakt reviews/lists, Letterboxd RSS, and a connection probe ---- */
async function tj(path){
 if(!client)throw Error('NOCLIENT');
 const r=await trakt(path);
 if(r.status===404)throw Error('Not found. Check the username (and that the profile is public).');
 if(r.status===401||r.status===403)throw Error('That profile is private.');
 if(!r.ok)throw Error('Trakt answered '+r.status+'. Try again in a moment.');
 return r.json()
}
/* "Not reachable" has three different causes and only one of them is Wi-Fi: no connection, Trakt itself being down, or this page not
   being allowed to talk to other sites (a page opened inside Claude never is). The browser says so with a policy event, so the shop
   can give the real reason instead of blaming the Wi-Fi. */
let policyBlock=/(^|\.)(claudeusercontent\.com|claude\.ai|claude\.site)$/.test(location.hostname);
document.addEventListener('securitypolicyviolation',e=>{if(/^(connect|default)-src/.test(e.effectiveDirective||e.violatedDirective||''))policyBlock=true});
const BLOCKED_WHY='Your Wi-Fi is fine. This copy runs inside Claude, and Claude pages are not allowed to contact Trakt, TMDB or Spotify. Import your Trakt export in Settings instead, or use the Fire Stick app for live syncing.';
const hit=async(url,ms)=>{const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),ms);try{await fetch(url,{mode:'no-cors',cache:'no-store',signal:stop.signal});return true}catch{return false}finally{clearTimeout(timer)}};
async function netProbe(){
 const conn=navigator.connection||{};
 if(navigator.onLine===false)return {online:false,why:'No Wi-Fi or network connection detected. Live reviews, lists, posters and trailers will not load until you reconnect.'};
 const t0=Date.now();
 if(await hit('https://api.trakt.tv/',5000)||(!policyBlock&&(await new Promise(r=>setTimeout(r,700)),!policyBlock)&&await hit('https://api.trakt.tv/',8000))){   /* a second try: the first request after the TV wakes often fails */
  const ms=Date.now()-t0,slow=ms>2500||/(^|-)2g$/.test(conn.effectiveType||'')||conn.saveData;
  return {online:true,slow,ms,why:slow?'Connected, but the connection is slow. Lists and posters may take a while to load.':''}}
 if(policyBlock)return {online:false,blocked:true,why:BLOCKED_WHY};
 if(await hit('https://api.themoviedb.org/',5000)||await hit('https://www.gstatic.com/generate_204',5000))return {online:true,slow:true,traktDown:true,why:'Your internet works, but Trakt is not answering right now. Trakt lists and reviews may not load until it is back.'};
 return {online:false,why:'The device says it is connected, but nothing on the internet answered. Check that the Wi-Fi has internet access.'}
}
/* a Trakt data export (Trakt website, Settings, Data): a ZIP of JSON files, or any one of those files */
async function unzipJson(buf){
 const d=new DataView(buf),u=new Uint8Array(buf),out=[],dec=new TextDecoder();let e=u.length-22;while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;
 if(e<0)throw Error('That ZIP could not be read.');let o=d.getUint32(e+16,true);const n=d.getUint16(e+10,true);
 for(let i=0;i<n&&o+46<=u.length&&d.getUint32(o,true)===0x02014b50;i++){const how=d.getUint16(o+10,true),cs=d.getUint32(o+20,true),nl=d.getUint16(o+28,true),xl=d.getUint16(o+30,true),cl=d.getUint16(o+32,true),lo=d.getUint32(o+42,true),name=dec.decode(u.subarray(o+46,o+46+nl));o+=46+nl+xl+cl;
  if(!/\.json$/i.test(name)||/__MACOSX/.test(name)||cs>40e6)continue;const st=lo+30+d.getUint16(lo+26,true)+d.getUint16(lo+28,true),raw=u.subarray(st,st+cs);
  let bytes=raw;if(how===8){if(!window.DecompressionStream)throw Error('This browser cannot open ZIP files. Unzip it first and choose the JSON files.');bytes=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}else if(how!==0)continue;
  out.push([name,dec.decode(bytes)])}
 return out}
async function importTrakt(files){
 const texts=[];for(const f of files){if(f.size>60e6)throw Error(f.name+' is too large.');if(/\.zip$/i.test(f.name)||/zip/.test(f.type||''))texts.push(...await unzipJson(await f.arrayBuffer()));else texts.push([f.name,await f.text()])}
 const groups=[],tidy=n=>n.replace(/[-_]+/g,' ').replace(/\b\w/g,c=>c.toUpperCase()).trim();let bad=0;
 const rowsOf=j=>Array.isArray(j)?j:Array.isArray(j?.items)?j.items:[];
 for(const [name,text] of texts){let j;try{j=JSON.parse(text)}catch{bad++;continue}
  const rows=rowsOf(j).filter(r=>r&&(r.movie?.title||r.show?.title)).map(r=>r.movie?{movie:r.movie}:{show:r.show});if(!rows.length)continue;
  const path=name.toLowerCase(),base=path.split('/').pop().replace(/\.json$/,'');if(/hidden|dropped|comment|likes|follower|friend/.test(path))continue;
  const kind=/watchlist/.test(base)?'watchlist':/favou?rite/.test(base)?'fav':/watching|playback|progress/.test(base)?'now':/(^|\/)lists?\//.test(path)||/^list/.test(base)?'list':/show/.test(base)?'shows':'films';
  const note=kind==='watchlist'?'Trakt watchlist':kind==='fav'?'Favourites':kind==='now'?'Watching now':kind==='list'?tidy(j.name||base.replace(/^lists?[-_]?/,''))||'My list':kind==='shows'?'Watched shows':'Watched films';
  groups.push([{watchlist:0,now:1,fav:2,list:3,films:4,shows:5}[kind],kind,note,list(rows,note)])}
 if(!groups.length)throw Error(bad?'Those files could not be read as a Trakt export.':'No films or shows found in there. Choose the ZIP from your Trakt data export, or its watchlist and watched JSON files.');
 groups.sort((a,b)=>a[0]-b[0]);const all=dedupe(groups.flatMap(g=>g[3])),tags=new Map(),fav=new Set(),now=new Set();
 for(const [,kind,note,ms] of groups)for(const m of ms){const k=alias(m);if(kind==='list')(tags.get(k)||tags.set(k,new Set()).get(k)).add(note);if(kind==='fav')fav.add(k);if(kind==='now')now.add(k)}
 for(const m of all){const k=alias(m);if(tags.has(k))m.lists=[...tags.get(k)];if(fav.has(k))m.fav=true;if(now.has(k))m.watching=true}
 return all}
const clip=(t,n=380)=>{t=String(t||'').replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n).replace(/\s\S*$/,'')+'…':t};
const traktReviews=async()=>(await tj('/comments/trending/reviews/movies?limit=20')).map(r=>({user:r.comment?.user?.username,rating:r.comment?.user_rating,text:clip(r.comment?.comment),spoiler:!!r.comment?.spoiler,film:r.movie?.title,year:r.movie?.year,url:r.movie?.ids?.slug?`https://trakt.tv/movies/${r.movie.ids.slug}`:''}));
const traktPopularLists=async()=>(await tj('/lists/popular?limit=20')).map(r=>({id:r.list?.ids?.trakt,name:r.list?.name,user:r.list?.user?.ids?.slug||r.list?.user?.username,count:r.list?.item_count,likes:r.list?.likes,desc:clip(r.list?.description,160)}));
const traktUserLists=async u=>(await tj(`/users/${encodeURIComponent(u)}/lists`)).map(l=>({id:l.ids?.trakt,name:l.name,user:u,count:l.item_count,likes:l.likes,desc:clip(l.description,160)}));
const traktListItems=async(u,id)=>(await tj(`/users/${encodeURIComponent(u)}/lists/${id}/items/movies,shows?limit=60`)).map(r=>{const m=r.movie||r.show||{};return {title:m.title,year:m.year,kind:r.type}});
const traktUserReviews=async u=>(await tj(`/users/${encodeURIComponent(u)}/comments/reviews/movies?limit=20`)).map(r=>({user:u,rating:r.comment?.user_rating,text:clip(r.comment?.comment),spoiler:!!r.comment?.spoiler,film:r.movie?.title,year:r.movie?.year,url:r.movie?.ids?.slug?`https://trakt.tv/movies/${r.movie.ids.slug}`:''}));
async function letterboxdFeed(u){
 const r=await request(`https://letterboxd.com/${encodeURIComponent(u)}/rss/`);
 if(!r.ok)throw Error(r.status===404?'No Letterboxd user with that name.':'Letterboxd answered '+r.status+'.');
 const doc=new DOMParser().parseFromString(await r.text(),'text/xml');
 const g=(el,tag)=>el.getElementsByTagName(tag)[0]?.textContent||'';
 return [...doc.getElementsByTagName('item')].slice(0,25).map(it=>{
  const body=new DOMParser().parseFromString(g(it,'description'),'text/html').body.textContent||'';
  return {film:g(it,'letterboxd:filmTitle')||g(it,'title'),year:g(it,'letterboxd:filmYear'),rating:g(it,'letterboxd:memberRating'),text:clip(body.replace(/^\s*Watched on .*?\.\s*/i,'')),url:g(it,'link'),date:g(it,'letterboxd:watchedDate')}
 })
}
window.xvs={netProbe,blocked:()=>policyBlock,blockedWhy:BLOCKED_WHY,importTrakt,traktReviews,traktPopularLists,traktUserLists,traktListItems,traktUserReviews,letterboxdFeed,read,write,saves:()=>({native:!!disk,errors:saveErrors.size}),getId,sameMovie,dedupe,importCsv,lookup,cacheMovie,loadDetails,saveDetails,stremioURL,setTmdb,tmdb,tmdbKey:()=>tmdbKey,ownTmdb,traktOwnClient:()=>read('traktClient',''),traktBuiltIn:()=>!!XK.traktId&&client===XK.traktId,builtIn:{tmdb:!!XK.tmdb,trakt:!!XK.traktId,spotify:!!XK.spotifyId},setTrakt,deviceLink,syncTrakt,watchingNow,traktCharts,myLists,traktLists:()=>read('traktLists',[]),disconnect,traktClient:()=>client,traktHasSecret:()=>!!secret,traktLinked:()=>!!token?.access_token,traktKeepAlive,traktKeepNote:()=>keepNote};
})();
