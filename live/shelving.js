(() => {
'use strict';
const bays={
 A:['Action','#9b552d'],E:['Adventure','#89643d'],W:['Animation','#505a95'],C:['Comedy','#8b5c30'],
 X:['Crime','#804631'],G:['Documentaries','#4e6a64'],D:['Drama','#854835'],F:['Family','#986333'],
 S:['Fantasy','#415b81'],B:['History','#705738'],H:['Horror','#753b54'],I:['Classics','#3f7659'],
 M:['Music & Musicals','#765282'],Y:['Mystery','#3b6475'],R:['Romance','#96435f'],N:['Sci-Fi','#435c83'],
 K:['Short Films','#81703a'],Z:['Thrillers','#78485d'],V:['TV Box Sets','#626289'],P:['TV Movies','#756244'],
 Q:['War','#5a6b3f'],J:['Westerns','#926c3d'],O:['World Cinema','#8c4e43'],
 c:['New Releases','#7a4a3c'],e:['80s & 90s','#5f6b3c'],d:['2000s Hits','#4c5f7a'],f:['Top Rated','#8a6a2c'],i:['Superheroes','#2f4f9a'],
 '%':['Biography','#805c56'],'&':['Unclassified','#556071'],
 L:['Letterboxd','#397462'],T:['Trakt','#a23c40'],
 n:['Anime','#a8344e'],
 /* TMDB's TV-only genres. Every single letter is already a floor tile in the world, so these bays use Greek letters */
 'κ':['Kids','#3f86a8'],'ν':['News','#5a6470'],'ρ':['Reality TV','#a0507a'],'σ':['Soaps','#8a4a6a'],'τ':['Talk Shows','#7a6a2a'],
 /* film series: every film with a sequel, in order of release, by kind (see series.js and seriesTogether in app.js) */
 'α':['Action Sequels','#8a3f2a'],'β':['Sci-Fi Sequels','#355a8c'],'γ':['Horror Sequels','#6a2a45'],'δ':['Comedy Sequels','#9a6a24'],'ε':['Family Sequels','#3f7d5a'],'ζ':['Crime & Drama Sequels','#4f4a63'],
 /* personal list bays (favourites, watching now, each Trakt / Letterboxd list): renamed to the list's name once it is known */
 h:['Your list','#4a6a8a'],l:['Your list','#6a4a7a'],o:['Your list','#3f6f5f'],p:['Your list','#7a5a3a'],r:['Your list','#5a4a8a'],t:['Your list','#7a3f4f'],y:['Your list','#4f6a3a']
};
const PERSONAL=['h','l','o','p','r','t','y'];
/* anime: animation made in Japan (a film or a series) */
const isAnimeRec=(movie,record)=>{const lang=record?.language||movie.lang||movie.db?.originalLanguage||'';const anim=(Array.isArray(record?.genres)&&record.genres.length?record.genres.includes(16):(movie.genre||[]).some(g=>/^animation$/i.test(g)));return anim&&lang==='ja'};
const genreId={28:'A',12:'E',16:'W',35:'C',80:'X',99:'G',18:'D',10751:'F',14:'S',36:'B',27:'H',10402:'M',9648:'Y',10749:'R',878:'N',53:'Z',10770:'P',10752:'Q',37:'J',10759:'A',10765:'N',10762:'κ',10763:'ν',10764:'ρ',10766:'σ',10767:'τ',10768:'Q'};
const genreName={kids:'κ',news:'ν',reality:'ρ',soap:'σ',talk:'τ',action:'A',adventure:'E',animation:'W',comedy:'C',crime:'X',documentary:'G',drama:'D',family:'F',fantasy:'S',history:'B',horror:'H',music:'M',musical:'M',mystery:'Y',romance:'R','science fiction':'N','sci-fi':'N',short:'K',thriller:'Z',western:'J',war:'Q',biography:'%','tv movie':'P'};
const priority=['P','K','G','W','M','H','N','S','J','Q','B','%','Y','Z','R','X','C','F','A','E','D'];
const overseas=lang=>!!lang&&!['en','ga','und','xx'].includes(lang);
function labels(movie,record){
 const checked=Array.isArray(record?.genres)&&record.genres.length;
 const order=checked?record.genres.map(g=>genreId[g]).filter(Boolean):(movie.genre||[]).map(g=>genreName[String(g).toLowerCase()]).filter(Boolean),set=new Set(order);
 /* a comedy that TMDB also tags sci-fi, fantasy, adventure or family (Smosh: The Movie, Paul, Galaxy Quest) is a comedy first:
    Comedy among its first two genres and none of the genres that make it something else (action, thriller, horror, crime...) */
 const has=ks=>ks.some(k=>set.has(k)),ci=order.indexOf('C'),fi=order.indexOf('F');
 const comedyFirst=ci>=0&&!has(['H','W','G','M','Q','J'])&&(ci===0||(ci<2&&!has(['A','Z','X','R'])));   /* listed first, it is a comedy even with action in it (spoofs, The World's End) */
 /* the same for children's films tagged sci-fi or adventure (Flight of the Navigator, Spy Kids): Family among the first two genres */
 const familyFirst=fi>=0&&fi<2&&!has(['H','Z','X','W','G','M','Q','J']);
 // Format and origin are store displays, distinct from a film's TMDB genre tags.
 if(movie.type==='series')set.add('V');
 else if(Number(movie.year)>0&&Number(movie.year)<1980)set.add('I');
 if(movie.type!=='series'&&(movie.s==='O'||overseas(record?.language||movie.db?.originalLanguage)))set.add('O');
 const length=parseInt(movie.runtime,10);if(movie.type!=='series'&&length>0&&length<40)set.add('K');
 if(isAnimeRec(movie,record))set.add('n');
 let primary;
 /* a cartoon stands with the cartoons, whatever its language or age (Peter Pan was going to Classics); Japanese animation, film or series, has its own Anime bay */
 for(const code of ['n','ν','τ','ρ','σ','κ','V','W','I','O','P','K'])if(set.has(code)){primary=code;break}
 if(!primary){
  const old={N:null,A:null,S:null,B:null,K:null,Z:null};
  const hint=Object.prototype.hasOwnProperty.call(old,movie.s)?old[movie.s]:movie.s;
  primary=(!checked&&set.has(hint)&&hint)||(comedyFirst&&'C')||(familyFirst&&'F')||priority.find(code=>set.has(code))||'&';
 }
 /* films whose genre tags put them in the wrong place are shelved by hand (shelf-fixes.js) */
 const byHand=window.XV_SHELF?.[movie.id];if(byHand&&bays[byHand])primary=byHand;
 set.add(primary);
 return {...movie,shelf:primary,shelves:[...set],genreProvider:checked?'TMDB':'Catalogue'};
}
const isFilm=m=>m.type!=='series', year=m=>Number(m.year)||0;
const lists={
 staff:['Staff picks','The original counter favourites',m=>m.s==='N'||m.s==='Z'],
 classics:['Classic films','Films released before 1980',m=>isFilm(m)&&year(m)>0&&year(m)<1980],
 tapes:['80s & 90s','The rental-era favourites',m=>isFilm(m)&&year(m)>=1980&&year(m)<2000],
 dvd:['2000s DVD night','Films from the first DVD decade',m=>isFilm(m)&&year(m)>=2000&&year(m)<2010],
 recent:['2010 and later','Newer additions to the collection',m=>isFilm(m)&&year(m)>=2010],
 afterDark:['After dark','Horror and thrillers',m=>m.shelves?.some(x=>x==='H'||x==='Z')],
 quick:['Under 100 minutes','A shorter movie night',m=>isFilm(m)&&parseInt(m.runtime,10)>0&&parseInt(m.runtime,10)<100],
 forEveryone:['Family night','Family films and animation',m=>isFilm(m)&&m.shelves?.some(x=>x==='F'||x==='W')]
};
/* does this film belong on that bay? Used after every restock so no film stands under a category it is not (a romance on Horror).
   Bays that are not genres (personal lists, Letterboxd / Trakt, bargain bin, the era and curated bays) are checked by the app. */
const GENRE_CODES=new Set([...'AEWCXGDFSBHIMYRNKZVPQJOn','κ','ν','ρ','σ','τ']);
function fits(m,code){
 if(!GENRE_CODES.has(code))return true;
 const sh=m.shelves||[];if(sh.includes(code))return true;
 if(code==='V')return m.type==='series';
 if(code==='D'&&(!sh.length||sh.every(s=>s==='&')))return true;   /* no genre known at all: Drama stays its home */
 return false
}
/* Extra shelves of a category you like: up to three bays of it in all. Each extra bay has a code of its own (a private character),
   saved with the shop layout as {code: category}; it wears the category's name, colour and icon, and shares its films. */
const EXTRA=Array.from({length:18},(_,i)=>String.fromCharCode(0xE100+i)),extra={},MORE=['More','Even More'];
const moreName=(base,k)=>`${MORE[k]||MORE[1]} ${(bays[base]||[base])[0]}`;
try{const j=JSON.parse(localStorage.getItem('xvLayout')||'null'),n={};
 for(const c of String(j?.slots||''))if(j.extra?.[c]&&EXTRA.includes(c)&&bays[j.extra[c]]&&!extra[c]&&(n[j.extra[c]]||0)<2){const b=j.extra[c],k=n[b]=(n[b]||0)+1;extra[c]=b;bays[c]=[moreName(b,k-1),bays[b][1]]}}catch(e){}
const baseOf=c=>extra[c]||c,extrasOf=b=>Object.keys(extra).filter(c=>extra[c]===b);
const SEQUELS=['α','β','γ','δ','ε','ζ'];
/* the sequel shelves wear the icon and lettering of the category they go with */
const ICON={'α':'A','β':'N','γ':'H','δ':'C','ε':'F','ζ':'X'},iconOf=c=>ICON[baseOf(c)]||baseOf(c);
window.xvShelving={SEQUELS,iconOf,EXTRA,extra,moreName,baseOf,extrasOf,bays,labels,lists,fits,PERSONAL,GENRE_CODES};
})();
