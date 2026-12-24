/* Xtra-Vision Spotify link: PKCE login (you supply your own Spotify app Client ID), theme search for an inspected film,
   and now-playing / transport for the iPod by the tills. Needs Spotify Premium and an open Spotify app or device.
   Works where the page can reach api.spotify.com and accounts.spotify.com (your own hosting, the Fire TV / iOS wrapper).
   Sandboxed previews that block outside requests will show "offline". */
(function(){
'use strict';
const K={cid:'xvSpotClient',tok:'xvSpotToken',ver:'xvSpotVerifier'};
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const REDIRECT=location.origin+location.pathname;
const SCOPE='user-read-playback-state user-modify-playback-state user-read-currently-playing user-library-read playlist-read-private';   // playlists: for the iPod
// a Client ID entered in Settings wins; otherwise the app's built-in one (keys.js, written at build time)
const cidOf=()=>ls.get(K.cid)||(window.XV_KEYS&&window.XV_KEYS.spotifyId)||'';
let tok=null;try{tok=JSON.parse(ls.get(K.tok)||'null')}catch(e){}
let now=null,lis=new Set(),status='',seqId=0,searching=0;
const emit=()=>lis.forEach(f=>{try{f(now,status)}catch(e){}});
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const rand=n=>b64(crypto.getRandomValues(new Uint8Array(n)));
async function token(body){
  const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:cidOf(),...body})});
  if(!r.ok){const x=await r.json().catch(()=>({}));throw new Error(x.error_description||x.error||('error '+r.status))}const j=await r.json();
  tok={a:j.access_token,r:j.refresh_token||tok?.r,e:Date.now()+j.expires_in*1000-30000};ls.set(K.tok,JSON.stringify(tok));return tok;
}
async function auth(){
  if(!tok)throw new Error('not connected');
  if(Date.now()>tok.e&&tok.r)await token({grant_type:'refresh_token',refresh_token:tok.r});
  return tok.a;
}
async function api(path,opt={}){
  const a=await auth();
  const r=await fetch('https://api.spotify.com/v1'+path,{...opt,headers:{Authorization:'Bearer '+a,'Content-Type':'application/json'}});
  if(r.status===204)return null;
  const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch(e){}
  if(!r.ok){const e=new Error(j?.error?.message||('spotify '+r.status));e.status=r.status;throw e}
  return j;
}
async function connect(){
  try{
    const cid=cidOf();if(!cid){status='Enter your Spotify Client ID first.';emit();return}
    if(!(window.crypto&&crypto.subtle)){status='Spotify sign-in needs a secure page (https).';emit();return}
    const v=rand(48);ls.set(K.ver,v);
    const ch=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));
    const u='https://accounts.spotify.com/authorize?'+new URLSearchParams({client_id:cid,response_type:'code',redirect_uri:REDIRECT,scope:SCOPE,code_challenge_method:'S256',code_challenge:ch});
    status='Opening Spotify sign-in. If Spotify says the redirect URI is not matching, add '+REDIRECT+' under Redirect URIs in your app at developer.spotify.com/dashboard, then try again.';emit();
    let w=null;try{w=window.open(u,'_blank')}catch(e){}
    if(!w){try{location.href=u}catch(e){status='This screen cannot open the Spotify sign-in. Sign in on a phone or PC browser instead.';emit()}}
  }catch(e){status='Spotify sign-in could not start ('+(e&&e.message||'error')+'). Facebook login needs a normal browser, not this screen.';try{emit()}catch(_){}}
}
async function finishLogin(){
  const q=new URLSearchParams(location.search),code=q.get('code');
  if(q.get('error')&&ls.get(K.ver)){status=q.get('error')==='access_denied'?'Spotify sign-in was cancelled.':'Spotify sign-in failed ('+q.get('error')+').';ls.del(K.ver);history.replaceState(null,'',REDIRECT+(window.FireTV?'?tv=1':''));emit();return}
  if(!code||!ls.get(K.ver))return;
  try{await token({grant_type:'authorization_code',code,redirect_uri:REDIRECT,code_verifier:ls.get(K.ver)});status='Spotify connected.'}catch(e){status='Spotify sign-in failed: '+(/fetch|load failed/i.test(e?.message||'')?'could not reach Spotify.':(e?.message||'unknown error')+'.')}
  ls.del(K.ver);history.replaceState(null,'',REDIRECT+(window.FireTV?'?tv=1':''));emit();poll();   /* the Fire TV page keeps its TV flag */
}
function disconnect(){tok=null;now=null;ls.del(K.tok);status='Spotify disconnected.';emit()}
async function poll(){
  if(!tok)return;
  try{const j=await api('/me/player');
    now=j&&j.item?{title:j.item.name,artist:j.item.artists.map(a=>a.name).join(', '),album:j.item.album?.name||'',art:j.item.album.images?.[1]?.url||j.item.album.images?.[0]?.url,playing:j.is_playing,vol:j.device?.volume_percent,device:j.device?.name,pos:j.progress_ms||0,dur:j.item.duration_ms||0,at:Date.now()}:null;
    status=now?'':'Open Spotify on a device so it can be controlled.';
  }catch(e){status=e.status===401?'Spotify session expired. Connect again.':'Spotify offline or blocked here.'}
  emit();
}
const cmd=async(path,method='POST',body)=>{try{await api(path,{method,body:body?JSON.stringify(body):undefined});setTimeout(poll,500)}catch(e){status=e.status===404?'No active Spotify device. Open Spotify on your phone or TV.':e.status===403?'Spotify Premium is needed to control playback.':'Spotify offline or blocked here.';emit()}};
async function playLiked(){
  if(!tok)return false;
  const my=++seqId;searching++;emit();
  try{
    const j0=await api('/me/tracks?limit=1');const total=j0?.total||0;
    if(!total){status='No liked songs found on this Spotify account.';return false}
    const off=Math.max(0,Math.floor(Math.random()*Math.max(1,total-50)));
    const j=await api('/me/tracks?'+new URLSearchParams({limit:'50',offset:String(off)}));
    const uris=(j?.items||[]).map(i=>i.track&&i.track.uri).filter(Boolean);
    for(let i=uris.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[uris[i],uris[k]]=[uris[k],uris[i]]}
    if(my!==seqId||!uris.length)return false;
    await cmd('/me/player/play','PUT',{uris:uris.slice(0,40)});return 'your liked songs'
  }catch(e){status=e.status===403?'Reconnect Spotify once to allow your liked songs.':'Spotify offline or blocked here.';return false}
  finally{searching=Math.max(0,searching-1);emit()}
}
async function playTheme(m){
  if(!tok||!m)return false;
  const my=++seqId;searching++;emit();
  try{return await playTheme_(m,my)}finally{searching=Math.max(0,searching-1);emit()}
}
async function playTheme_(m,my){
  const terms=[`${m.title} theme`,`${m.title} main title ${m.year||''}`,`${m.title} soundtrack`];
  for(const t of terms){
    try{const j=await api('/search?'+new URLSearchParams({q:t,type:'track',limit:'5'}));
      const hit=j?.tracks?.items?.find(x=>/theme|main title|soundtrack|score|opening|overture/i.test(x.name+' '+x.album.name))||j?.tracks?.items?.[0];
      if(my!==seqId)return false;   // a newer search replaced this one: never start a second track
      if(hit){await cmd('/me/player/play','PUT',{uris:[hit.uri]});return hit.name}
    }catch(e){status='Spotify offline or blocked here.';emit();return false}
  }
  return false;
}
async function playQuery(q){
  if(!tok)return false;
  const my=++seqId;searching++;emit();
  try{return await playQuery_(q,my)}finally{searching=Math.max(0,searching-1);emit()}
}
async function playQuery_(q,my){
  try{const j=await api('/search?'+new URLSearchParams({q,type:'track',limit:'5'}));if(my!==seqId)return false;const hit=j?.tracks?.items?.[0];if(hit){await cmd('/me/player/play','PUT',{uris:[hit.uri]});return hit.name}}
  catch(e){status='Spotify offline or blocked here.';emit()}
  return false;
}
/* Shop-floor sound: Spotify plays on your Spotify device, so its sound cannot go through the shop's own speakers. Instead its
   volume follows how close you stand to a speaker (f = share of your chosen volume, 1 = as set). baseVol is the volume you
   chose on the iPod; the shop only ever turns it down from there, and puts it back when you leave the app. */
let baseVol=+(ls.get('xvSpotVol')||0),volSent=-1,volAt=0,volHold=0;
const setBase=v=>{baseVol=Math.max(0,Math.min(100,Math.round(v)));ls.set('xvSpotVol',String(baseVol))};
async function spatial(f,force){
  if(!tok||!now||Date.now()<volHold)return;
  if(!baseVol&&now.vol!=null)setBase(now.vol);if(!baseVol)return;
  const v=Math.round(baseVol*Math.max(0,Math.min(1,f)));
  if(v===volSent||(!force&&(Math.abs(v-volSent)<4&&f<1||Date.now()-volAt<2000)))return;
  volAt=Date.now();volSent=v;
  try{await api('/me/player/volume?volume_percent='+v,{method:'PUT'})}catch(e){volSent=-1;volHold=Date.now()+(e.status===403?600000:30000)}   /* a device that refuses volume control (some phones) is left alone */
}
window.xvSpotify={playQuery,spatial,get baseVol(){return baseVol||now?.vol||50},
  get connected(){return !!tok},get searching(){return searching>0},get playing(){return !!now?.playing},get now(){return now},get status(){return status},clientId:()=>ls.get(K.cid)||'',builtIn:()=>!!(window.XV_KEYS&&window.XV_KEYS.spotifyId),setClientId:v=>ls.set(K.cid,String(v||'').trim()),redirect:REDIRECT,
  connect,disconnect,poll,playTheme,playLiked,
  // the iPod's Spotify player: your playlists, and playing one
  playlists:async()=>{if(!tok)return[];try{const j=await api('/me/playlists?limit=30');return (j?.items||[]).filter(Boolean).map(p=>({name:p.name,uri:p.uri,n:p.tracks?.total||0}))}catch(e){status=e.status===403||e.status===401?'Reconnect Spotify in Settings to show your playlists.':'Spotify offline or blocked here.';emit();return[]}},
  playUri:uri=>cmd('/me/player/play','PUT',{context_uri:uri}),
  toggle:()=>cmd(now?.playing?'/me/player/pause':'/me/player/play','PUT'),next:()=>cmd('/me/player/next'),prev:()=>cmd('/me/player/previous'),
  volume:v=>{setBase(v);volSent=baseVol;volAt=Date.now();return cmd('/me/player/volume?volume_percent='+baseVol,'PUT')},
  on:f=>{lis.add(f);return()=>lis.delete(f)}
};
/* closing or leaving the app stops the music it was playing: the pause request is sent with keepalive so it still goes
   out while the app is shutting down (an expired token is refreshed first, which may not finish in time) */
function stopOnLeave(){
  if(!tok||!now?.playing)return;now.playing=false;
  const send=a=>{try{fetch('https://api.spotify.com/v1/me/player/pause',{method:'PUT',keepalive:true,headers:{Authorization:'Bearer '+a}}).catch(()=>{})}catch(e){}};
  if(Date.now()<tok.e)send(tok.a);else auth().then(send).catch(()=>{});
}
{const back=()=>{try{spatial(1,true)}catch(e){}try{stopOnLeave()}catch(e){}};document.addEventListener('visibilitychange',()=>{if(document.hidden)back()});addEventListener('pagehide',back)}   /* leaving the app: your own volume again */
finishLogin();
setInterval(()=>{if(tok&&!document.hidden)poll()},6000);
if(tok)poll();
})();
