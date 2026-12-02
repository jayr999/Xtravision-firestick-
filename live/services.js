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
function write(k,v){
 box[k]=v;
 try{ls?.setItem('xv:v3:'+k,JSON.stringify(v))}catch{}
 if(MIRROR.has(k))nm.set(k,v);
 if(!disk)return false;
 try{if(disk.set(k,JSON.stringify(v))){saveErrors.delete(k);return true}}catch{}
 saveErrors.add(k);return false
}
const normal=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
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
let tmdbKey=read('tmdb','');
const TM='https://api.themoviedb.org/3',TI='https://image.tmdb.org/t/p/';
function setTmdb(k){k=k.trim();if(k!==tmdbKey)write('tmdbChecked',false);tmdbKey=k;write('tmdb',tmdbKey)}
async function request(url,init={}){
 const stop=new AbortController(), timer=setTimeout(()=>stop.abort(),14000);
 try{return await fetch(url,{...init,signal:stop.signal})}catch(e){throw Error(e.name==='AbortError'?'The service took too long. Please retry.':'Could not reach the service. Check your internet connection.')}finally{clearTimeout(timer)}
}
async function tmdb(route,params={},key=tmdbKey){
 if(!key)throw Error('Add a TMDB key in Settings first.');
 const qp=new URLSearchParams(params), headers={Accept:'application/json'};
 if(/^[a-f0-9]{32}$/i.test(key))qp.set('api_key',key);else headers.Authorization='Bearer '+key;
 const response=await request(`${TM}${route}?${qp}`,{headers});if(!response.ok)throw Object.assign(Error(`TMDB returned ${response.status}. Check the key or try again.`),{status:response.status});
 return response.json()
}
const dbCache=Object.assign(Object.create(null),read('tmdbMetaV2',{})), pending=new Map(), dbAliases=new Map();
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
function saveDetails(){return write('tmdbMetaV2',dbCache)}
function cacheMovie(m,record=lookup(m)){
 if(!record?.db)return m;
 return {...m,id:record.imdb||m.id,tmdb:record.id,db:record.db,desc:record.db.overview||m.desc,
  poster:record.poster||m.poster,localPoster:m.localPoster||m.poster,bg:record.backdrop||m.bg,
  genre:record.names?.length?record.names:m.genre,runtime:record.runtime||m.runtime,trailer:record.trailer||m.trailer}
}
async function tmdbMatch(m,type,key){
 if(/^tt\d{5,12}$/.test(m.id||'')){
  const j=await tmdb('/find/'+m.id,{external_source:'imdb_id'},key);
  return j[type+'_results']?.[0]||null
 }
 const j=await tmdb('/search/'+type,{query:m.title,...(m.year?{[type==='tv'?'first_air_date_year':'year']:m.year}:{})},key);
 const exact=j.results?.filter(x=>[x.title,x.name,x.original_title,x.original_name].some(v=>v&&normal(v)===normal(m.title))&&(!m.year||String(x.release_date||x.first_air_date).slice(0,4)===String(m.year)));
 return exact?.length===1?exact[0]:null
}
async function fetchDetails(m,key,knownId){
 const type=typeOf(m)==='series'?'tv':'movie', direct=Number(knownId||m.tmdb)>0?Number(knownId||m.tmdb):null;
 const match=direct?{id:direct}:await tmdbMatch(m,type,key), id=match?.id;
 if(!id)return {missing:true};
 const movie=type==='movie', j=await tmdb(`/${type}/${id}`,{append_to_response:`external_ids,videos,credits,${movie?'release_dates':'content_ratings'}`},key);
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
 const key=tmdbKey, slot=cacheSlot(m,knownId), before=dbCache[slot];
 if(!refresh&&before)return before;
 if(!key)throw Error('Add a TMDB key in Settings first.');
 if(pending.get(slot)?.key===key)return pending.get(slot).promise;
 const promise=(async()=>{
  const result=await fetchDetails(m,key,before?.id||knownId);
  if(key!==tmdbKey)throw Error('The TMDB key changed. Load again when ready.');
  if(result.missing&&before?.db)return before; // a failed refresh must not erase a saved title
  if(before?.db){for(const [alias,s] of dbAliases)if(s===slot)dbAliases.delete(alias)}
  dbCache[slot]=result;indexRecord(slot,result);
  if(persist)saveDetails();
  return result
 })();
 pending.set(slot,{key,promise});
 try{return await promise}finally{if(pending.get(slot)?.promise===promise)pending.delete(slot)}
}
const TRAKT='https://api.trakt.tv';let secret=read('traktSecret',''),client=read('traktClient',''),token=read('traktToken',null);
function setTrakt(c,s){
 c=c.trim();s=s.trim();
 if(client!==c){token=null;secret='';write('traktToken',null);write('traktSecret','')}
 if(s){secret=s;write('traktSecret',secret)}
 client=c;write('traktClient',c)
}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function trakt(path,opt={}){
 const headers={'Content-Type':'application/json','trakt-api-key':client,'trakt-api-version':'2'};
 if(opt.auth&&token?.access_token)headers.Authorization='Bearer '+token.access_token;
 return request(TRAKT+path,{headers,method:opt.data?'POST':'GET',...(opt.data?{body:JSON.stringify(opt.data)}:{})})
}
const authData=()=>({client_id:client,...(secret?{client_secret:secret}:{})});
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
  const a=await trakt('/oauth/device/token',{data:{...authData(),code:d.device_code}});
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
 const r=await trakt('/oauth/token',{data:{...authData(),grant_type:'refresh_token',refresh_token:token.refresh_token,redirect_uri:'urn:ietf:wg:oauth:2.0:oob'}});
 if(!r.ok)throw Error('Trakt authorization needs to be renewed. Link again.');
 const next=await r.json();if(token!==prior||client!==id)throw Error('The Trakt account changed. Sync again.');
 token=next;write('traktToken',token);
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
 if(mine.lists.length)write('traktLists',mine.lists);
 // Keep list membership so each of the user's Trakt lists can become its own shelf.
 const belongs=new Map();
 for(const m of mine.items){const k=alias(m);(belongs.get(k)||belongs.set(k,new Set()).get(k)).add(m.sourceNote)}
 const all=dedupe([...list(watching,'Trakt watchlist'),...list(movies,'Watched films'),...list(shows,'Watched shows'),...now,...mine.items]);
 for(const m of all){const tags=belongs.get(alias(m));if(tags)m.lists=[...tags]}
 return all
}
function disconnect(){token=null;client='';secret='';write('traktToken',null);write('traktClient','');write('traktSecret','')}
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
async function netProbe(){
 const conn=navigator.connection||{};
 if(navigator.onLine===false)return {online:false,why:'No Wi-Fi or network connection detected. Live reviews, lists, posters and trailers will not load until you reconnect.'};
 const t0=Date.now();
 try{
  const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),5000);
  try{await fetch('https://api.trakt.tv/',{mode:'no-cors',cache:'no-store',signal:stop.signal})}finally{clearTimeout(timer)}
  const ms=Date.now()-t0,slow=ms>2500||/(^|-)2g$/.test(conn.effectiveType||'')||conn.saveData;
  return {online:true,slow,ms,why:slow?'Connected, but the connection is slow. Lists and posters may take a while to load.':''}
 }catch{
  return {online:false,why:'The device says it is connected, but the film services could not be reached. The Wi-Fi may have no internet access, or this page is blocked from reaching outside sites.'}
 }
}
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
window.xvs={netProbe,traktReviews,traktPopularLists,traktUserLists,traktListItems,traktUserReviews,letterboxdFeed,read,write,saves:()=>({native:!!disk,errors:saveErrors.size}),getId,sameMovie,dedupe,importCsv,lookup,cacheMovie,loadDetails,saveDetails,stremioURL,setTmdb,tmdb,tmdbKey:()=>tmdbKey,setTrakt,deviceLink,syncTrakt,watchingNow,traktCharts,myLists,traktLists:()=>read('traktLists',[]),disconnect,traktClient:()=>client,traktHasSecret:()=>!!secret,traktLinked:()=>!!token?.access_token};
})();
