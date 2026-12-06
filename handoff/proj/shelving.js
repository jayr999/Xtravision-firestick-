(() => {
'use strict';
const bays={
 A:['Action','#9b552d'],E:['Adventure','#89643d'],W:['Animation','#505a95'],C:['Comedy','#8b5c30'],
 X:['Crime','#804631'],G:['Documentaries','#4e6a64'],D:['Drama','#854835'],F:['Family','#986333'],
 S:['Fantasy','#415b81'],B:['History','#705738'],H:['Horror','#753b54'],I:['Classics','#3f7659'],
 M:['Music & Musicals','#765282'],Y:['Mystery','#3b6475'],R:['Romance','#96435f'],N:['Sci-Fi','#435c83'],
 K:['Short Films','#81703a'],Z:['Thrillers','#78485d'],V:['TV Box Sets','#626289'],P:['TV Movies','#756244'],
 Q:['War','#5a6b3f'],J:['Westerns','#926c3d'],O:['World Cinema','#8c4e43'],
 c:['New Releases','#7a4a3c'],e:['80s & 90s','#5f6b3c'],d:['2000s Hits','#4c5f7a'],f:['Top Rated','#8a6a2c'],i:['Quick Watch','#6a4c7a'],
 '%':['Biography','#805c56'],'&':['Unclassified','#556071'],
 L:['Letterboxd','#397462'],T:['Trakt','#a23c40']
};
const genreId={28:'A',12:'E',16:'W',35:'C',80:'X',99:'G',18:'D',10751:'F',14:'S',36:'B',27:'H',10402:'M',9648:'Y',10749:'R',878:'N',53:'Z',10770:'P',10752:'Q',37:'J',10759:'A',10765:'N',10762:'F',10768:'Q'};
const genreName={action:'A',adventure:'E',animation:'W',comedy:'C',crime:'X',documentary:'G',drama:'D',family:'F',fantasy:'S',history:'B',horror:'H',music:'M',musical:'M',mystery:'Y',romance:'R','science fiction':'N','sci-fi':'N',short:'K',thriller:'Z',western:'J',war:'Q',biography:'%','tv movie':'P'};
const priority=['P','K','G','W','M','H','N','S','J','Q','B','%','Y','Z','R','X','C','F','A','E','D'];
const overseas=lang=>!!lang&&!['en','ga','und','xx'].includes(lang);
function labels(movie,record){
 const checked=Array.isArray(record?.genres)&&record.genres.length;
 const set=new Set(checked?record.genres.map(g=>genreId[g]).filter(Boolean):(movie.genre||[]).map(g=>genreName[String(g).toLowerCase()]).filter(Boolean));
 // Format and origin are store displays, distinct from a film's TMDB genre tags.
 if(movie.type==='series')set.add('V');
 else if(Number(movie.year)>0&&Number(movie.year)<1980)set.add('I');
 if(movie.type!=='series'&&(movie.s==='O'||overseas(record?.language||movie.db?.originalLanguage)))set.add('O');
 const length=parseInt(movie.runtime,10);if(movie.type!=='series'&&length>0&&length<40)set.add('K');
 let primary;
 for(const code of ['V','I','O','P','K'])if(set.has(code)){primary=code;break}
 if(!primary){
  const old={N:null,A:null,S:null,B:null,K:null,Z:null};
  const hint=Object.prototype.hasOwnProperty.call(old,movie.s)?old[movie.s]:movie.s;
  primary=(!checked&&set.has(hint)&&hint)||priority.find(code=>set.has(code))||'&';
 }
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
window.xvShelving={bays,labels,lists};
})();
