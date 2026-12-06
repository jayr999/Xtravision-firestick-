/* Live high-street window: real local weather, a moving street, and quiet
   traffic sound. Nothing outside ever comes into the shop. */
(() => {
'use strict';
const PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const pick = arr => arr[(Math.random() * arr.length) | 0];

const WMO = {
  0: ['Clear sky', 'clear'], 1: ['Mainly clear', 'partly'], 2: ['Partly cloudy', 'partly'], 3: ['Overcast', 'cloudy'],
  45: ['Fog', 'fog'], 48: ['Freezing fog', 'fog'],
  51: ['Light drizzle', 'drizzle'], 53: ['Drizzle', 'drizzle'], 55: ['Heavy drizzle', 'drizzle'],
  56: ['Freezing drizzle', 'drizzle'], 57: ['Freezing drizzle', 'drizzle'],
  61: ['Light rain', 'rain'], 63: ['Rain', 'rain'], 65: ['Heavy rain', 'rain'],
  66: ['Freezing rain', 'rain'], 67: ['Freezing rain', 'rain'],
  71: ['Light snow', 'snow'], 73: ['Snow', 'snow'], 75: ['Heavy snow', 'snow'], 77: ['Snow grains', 'snow'],
  80: ['Light showers', 'rain'], 81: ['Showers', 'rain'], 82: ['Heavy showers', 'rain'],
  85: ['Snow showers', 'snow'], 86: ['Heavy snow showers', 'snow'],
  95: ['Thunderstorm', 'storm'], 96: ['Thunder and hail', 'storm'], 99: ['Thunder and hail', 'storm']
};
const PLACES = { dundalk: [54.009, -6.404, 'Dundalk'] };

const state = {
  code: 3, text: 'Overcast', kind: 'cloudy', temp: 8, feels: 6, wind: 12, gust: 22,
  cloud: 80, precip: 0, rain: 0, snow: 0, humidity: 84, isDay: 1,
  sunrise: '08:01', sunset: '16:18', updated: 0, source: 'waiting', place: 'Dundalk',
  lat: 54.009, lon: -6.404
};
let hourly = [], synced = false, loading = null, lastFetch = 0;
const listeners = new Set();

function readCache(){
  try {
    const raw = localStorage.getItem('xv:v3:weather');
    if (!raw) return null;
    const row = JSON.parse(raw);
    if (!row || Math.abs(row.lat - state.lat) > .02 || Math.abs(row.lon - state.lon) > .02) return null;
    if (Date.now() - row.ts > 1000 * 60 * 60 * 3) return null;
    return row;
  } catch { return null; }
}
function writeCache(row){
  try { localStorage.setItem('xv:v3:weather', JSON.stringify(row)); } catch {}
  try { window.xvCache?.set('weather', row, 'kv'); } catch {}
}
function applyRow(row){
  if (!row?.current) return false;
  Object.assign(state, {
    code: row.current.weather_code ?? state.code,
    temp: Math.round(row.current.temperature_2m ?? state.temp),
    feels: Math.round(row.current.apparent_temperature ?? state.feels),
    wind: Math.round(row.current.wind_speed_10m ?? state.wind),
    gust: Math.round(row.current.wind_gusts_10m ?? state.gust),
    humidity: Math.round(row.current.relative_humidity_2m ?? state.humidity),
    cloud: Math.round(row.current.cloud_cover ?? state.cloud),
    precip: row.current.precipitation ?? 0,
    rain: row.current.rain ?? 0,
    snow: row.current.snowfall ?? 0,
    isDay: row.current.is_day ?? state.isDay,
    sunrise: (row.daily?.sunrise?.[0] || '').slice(11, 16) || state.sunrise,
    sunset: (row.daily?.sunset?.[0] || '').slice(11, 16) || state.sunset,
    updated: Date.now(), source: 'Open-Meteo', place: row.place || state.place
  });
  const w = WMO[state.code] || WMO[3];
  state.text = w[0]; state.kind = w[1];
  hourly = (row.hourly?.time || []).map((time, i) => ({
    time, temp: Math.round(row.hourly.temperature_2m?.[i] ?? 0),
    code: row.hourly.weather_code?.[i] ?? 3,
    isDay: row.hourly.is_day?.[i] ?? 1
  })).slice(0, 18);
  listeners.forEach(fn => { try { fn(state); } catch {} });
  return true;
}
async function load(){
  if (loading) return loading;
  lastFetch = Date.now();
  loading = (async () => {
    const url = 'https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({
      latitude: state.lat.toFixed(3), longitude: state.lon.toFixed(3),
      current: 'temperature_2m,apparent_temperature,relative_humidity_2m,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,wind_speed_10m,wind_gusts_10m',
      hourly: 'temperature_2m,weather_code,precipitation_probability,is_day',
      daily: 'sunrise,sunset', forecast_days: '2', timezone: 'auto'
    });
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 9000);
      const r = await fetch(url, { signal: ctl.signal, cache: 'no-store' });
      clearTimeout(timer);
      if (!r.ok) throw Error('weather ' + r.status);
      const row = await r.json();
      row.ts = Date.now(); row.lat = state.lat; row.lon = state.lon; row.place = state.place;
      applyRow(row); writeCache(row); synced = true;
      try { await window.xvCache?.set('weather', row, 'kv'); } catch {}
    } catch {
      const cached = readCache();
      if (cached) applyRow(cached);
      else simulate();
      state.source = cached ? 'Saved forecast' : 'Offline estimate';
    } finally {
      loading = null;
    }
  })();
  return loading;
}
function simulate(){
  const now = new Date(), month = now.getMonth();
  const winter = month <= 1 || month >= 10, summer = month >= 5 && month <= 7;
  let code = pick(winter ? [3, 61, 63, 80, 45, 51] : summer ? [0, 1, 2, 3, 61] : [2, 3, 61, 80, 1]);
  const w = WMO[code];
  const hour = now.getHours() + now.getMinutes() / 60;
  Object.assign(state, {
    code, text: w[0], kind: w[1], temp: Math.round(winter ? 6 : summer ? 17 : 11),
    feels: Math.round(winter ? 4 : summer ? 16 : 10), wind: 11, gust: 21, cloud: code === 0 ? 8 : 74,
    precip: code >= 61 ? 1.2 : 0, rain: code >= 61 ? 1 : 0, snow: code === 71 ? .4 : 0,
    humidity: 82, isDay: hour > 8 && hour < 16.5 ? 1 : 0, sunrise: winter ? '08:02' : '05:42',
    sunset: winter ? '16:18' : '21:32', updated: Date.now(), place: 'Dundalk'
  });
}
function setLocation(lat, lon, name){
  state.lat = +lat; state.lon = +lon; state.place = name || 'Store location';
  synced = false; load();
}
function locate(){
  if (!navigator.geolocation) return Promise.reject(Error('Location is not available in this browser.'));
  return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(
    p => { setLocation(p.coords.latitude, p.coords.longitude, 'Current location'); resolve(state); },
    () => reject(Error('Location permission was not granted. Dundalk weather stays on.')),
    { timeout: 8000, maximumAge: 600000 }
  ));
}
function minuteOfDay(){
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}
function parseMinutes(s){ const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; }
function light(minute = minuteOfDay()){
  const rise = parseMinutes(state.sunrise) ?? 7 * 60, set = parseMinutes(state.sunset) ?? 20 * 60;
  const dawn = rise - 55, dusk = set + 55;
  if (minute < dawn || minute > dusk) return 0;
  if (minute < rise) return (minute - dawn) / 55;
  if (minute > set) return 1 - (minute - set) / 55;
  return 1;
}

/* ---------------- the street itself ---------------- */
const SW = 1960, SH = 360;
const scene = document.createElement('canvas'); scene.width = SW; scene.height = SH;
const sx = scene.getContext('2d');
const EYE_Y = 222, HOR = 150, FAR_Y = 214, ROAD_TOP = 222, ROAD_BOT = 316, NEAR_Y = 344;
const METRES = 68;
const cars = [], people = [], bikes = [], usedLooks = new Set();
let carsTimer = 2, peopleTimer = 1, bikeTimer = 9, busTimer = 22, flash = 0, last = 0, phase = 0;
let lightning = 0;

const coats = ['#24344d', '#3f3040', '#1e3a33', '#513a2c', '#2b2b33', '#43331f', '#752f2c', '#2f4663', '#5c4b3a', '#1f2c3c', '#4b3c55', '#264d4d'];
const trousers = ['#1c2430', '#2b2b31', '#26323d', '#37302b', '#1b1f25', '#3a3430'];
const skins = ['#f1c6a3', '#d9a077', '#b97a52', '#8d5a3c', '#6a412c', '#f5d3b3', '#c98e65'];
const hairs = ['#231a16', '#4b3220', '#8a6136', '#c9b28a', '#6d6b68', '#2d2320', '#b34729'];
const hats = [null, null, null, '#8f2c28', '#1e2a3b', '#38312a', '#4f5b46'];
const bags = [null, null, '#2c2a28', '#6b3c2c', '#324650', '#7a6a4a'];
const umbrellas = ['#1d2836', '#2c2c30', '#7a2830', '#294338', '#3b3b60', '#5a4b32'];
const carCols = ['#b8bcc2', '#20242b', '#6d747d', '#842d2c', '#284a71', '#e4e2da', '#3d5c49', '#a58a4f', '#4a3a56', '#8a8f96'];

function lookKey(l){ return [l.coat, l.trouser, l.skin, l.hair, l.hat, l.bag, l.umbrella, l.h].join('|'); }
function newLook(){
  for (let n = 0; n < 60; n++) {
    const l = {
      coat: pick(coats), trouser: pick(trousers), skin: pick(skins), hair: pick(hairs),
      hat: pick(hats), bag: pick(bags), umbrella: pick(umbrellas),
      h: Math.round(rnd(1.92, 1.46) * 100) / 100, build: rnd(1.15, .82), gait: rnd(1.3, .8),
      kid: Math.random() < .12, dog: Math.random() < .08, phone: Math.random() < .2
    };
    const k = lookKey(l);
    if (!usedLooks.has(k)) { usedLooks.add(k); if (usedLooks.size > 80) usedLooks.clear(); return l; }
  }
  return { coat: pick(coats), trouser: pick(trousers), skin: pick(skins), hair: pick(hairs), hat: null, bag: null, umbrella: pick(umbrellas), h: 1.72, build: 1, gait: 1, kid: false, dog: false, phone: false };
}
function addPerson(far = Math.random() < .3){
  const dir = Math.random() < .5 ? 1 : -1;
  people.push({
    x: dir > 0 ? -4 : METRES + 4, far, dir, speed: rnd(1.75, 1.15) * (far ? .9 : 1), close: !far,
    look: newLook(), phase: rnd(PI * 2), y: far ? FAR_Y : NEAR_Y, life: 0
  });
}
/* A fleet that matches what is actually on Irish roads: Toyota Corolla/Yaris, Hyundai Tucson/i20, Kia Sportage,
   Nissan Qashqai, VW Golf/Polo, Skoda Octavia, Ford Focus, Ford Transit vans, taxis (Corolla/Prius). */
const CARS = {
  hatch:  { len: 4.0, H: 27, w: 24, fast: 1.0,  label: 'Yaris / Golf / i20 / Polo' },
  saloon: { len: 4.7, H: 27, w: 20, fast: 1.05, label: 'Corolla / Octavia / Focus' },
  suv:    { len: 4.5, H: 35, w: 34, fast: .95,  label: 'Tucson / Sportage / Qashqai' },
  van:    { len: 5.4, H: 42, w: 8,  fast: .9,   label: 'Ford Transit' },
  taxi:   { len: 4.7, H: 28, w: 4,  fast: 1.0,  label: 'Corolla taxi' }
};
function plate(){ const yr = pick(['19','20','21','22','23','24','25','25','25']); return `${yr}-LH-${Math.floor(rnd(9999, 100))}`; }
function addCar(){
  const lane = Math.random() < .55 ? 0 : 1;
  let r = Math.random() * 71, type = 'hatch';
  for (const [k, v] of Object.entries(CARS)) { r -= v.w; if (r <= 0) { type = k; break; } }
  const dir = lane === 0 ? 1 : -1;
  cars.push({
    x: dir > 0 ? -10 : METRES + 10, dir, lane, type, speed: rnd(20, 12) * (lane ? .9 : 1) * CARS[type].fast,
    colour: type === 'taxi' ? '#e9e7e0' : pick(carCols), len: CARS[type].len, H: CARS[type].H, plate: plate(), life: 0
  });
  if (Math.random() < .22) cars[cars.length - 1].beep = rnd(1.6, .4);
}
function addBus(){
  const dir = Math.random() < .5 ? 1 : -1;
  cars.push({ x: dir > 0 ? -14 : METRES + 14, dir, lane: dir > 0 ? 0 : 1, type: 'bus', speed: 11, colour: '#d8b13c', len: 10.5, life: 0 });
}
function addBike(){
  const dir = Math.random() < .5 ? 1 : -1;
  // Prefer the marked cycle lane (just above the near pavement)
  const y = ROAD_BOT - 18 + rnd(4, -2);
  bikes.push({ x: dir > 0 ? -4 : METRES + 4, dir, speed: rnd(8.5, 5.5), y, look: newLook(), life: 0, phase: rnd(6) });
}

function cloudLayer(t, amount){
  const n = Math.round(amount / 100 * 9);
  for (let i = 0; i < n; i++) {
    const x = ((i * 147 + t * (3 + i % 4)) % (SW + 260)) - 130;
    const y = 40 + (i * 37) % 88, w = 130 + (i * 53) % 130, h = 28 + (i * 17) % 30;
    const g = sx.createRadialGradient(x, y, 2, x, y, w * .6);
    const dark = state.kind === 'storm' ? .34 : state.kind === 'rain' ? .45 : .62;
    g.addColorStop(0, `rgba(${210 - dark * 90},${216 - dark * 86},${222 - dark * 80},${.30 + amount / 500})`);
    g.addColorStop(1, 'rgba(180,190,200,0)');
    sx.fillStyle = g; sx.beginPath(); sx.ellipse(x, y, w, h, 0, 0, PI * 2); sx.fill();
  }
}

/* ---- Real Dundalk photograph as the skyline (sky is cut out so live weather/clouds still show) ---- */
const realSky={ready:false,v:{}};
(function loadRealSkyline(){
 // Real Long Walk, Dundalk street-view frontages (cleaned of vehicles, seams feathered, sky faded into the live sky) prebuilt as one strip.
 const im=new Image();
 im.onload=()=>{try{
  const hh=im.naturalHeight,c=document.createElement('canvas');c.width=SW;c.height=hh;const g=c.getContext('2d');g.drawImage(im,0,0,SW,hh);
  g.globalCompositeOperation='destination-out';const fade=g.createLinearGradient(0,hh-9,0,hh);fade.addColorStop(0,'rgba(0,0,0,0)');fade.addColorStop(1,'rgba(0,0,0,1)');g.fillStyle=fade;g.fillRect(0,hh-9,SW,9);g.globalCompositeOperation='source-over';
  const make=(fn)=>{const v=document.createElement('canvas');v.width=SW;v.height=hh;const q=v.getContext('2d');q.drawImage(c,0,0);q.globalCompositeOperation='source-atop';fn(q);q.globalCompositeOperation='source-over';return v};
  realSky.v.day=c;
  realSky.v.dim=make(q=>{q.fillStyle='rgba(118,128,138,.34)';q.fillRect(0,0,SW,hh)});
  realSky.v.night=make(q=>{q.fillStyle='rgba(8,16,36,.74)';q.fillRect(0,0,SW,hh);
   let sd=11;const rr=()=>(sd=(sd*16807)%2147483647)/2147483647;
   for(let i=0;i<280;i++){const x=rr()*SW,y=hh*.22+rr()*hh*.55;q.fillStyle=`rgba(255,${200+rr()*40|0},${120+rr()*50|0},${.35+rr()*.4})`;q.fillRect(x,y,4,6)}});
  realSky.h=hh;realSky.ready=true;
 }catch(e){realSky.ready=false}};
 im.src='art/lw-strip.png';
})();
function realBuildings(night,wet){
 // far pavement first (kept from the original scene), then the photograph standing on it
 sx.fillStyle = night ? '#222a32' : '#8c887c'; sx.fillRect(0, HOR, SW, ROAD_TOP - HOR);
 sx.fillStyle = 'rgba(0,0,0,.13)'; for (let x = 0; x < SW; x += 26) sx.fillRect(x, HOR, 1, ROAD_TOP - HOR);
 sx.fillStyle = night ? '#434546' : '#b9b2a1'; sx.fillRect(0, ROAD_TOP - 5, SW, 5);
 sx.fillStyle = night ? '#3a3e42' : '#a8a090'; for (let x = 0; x < SW; x += 14) sx.fillRect(x, ROAD_TOP - 4, 10, 3);
 const key=night?'night':(wet||['cloudy','fog'].includes(state.kind))?'dim':'day';
 sx.drawImage(realSky.v[key],0,ROAD_TOP-12-realSky.h);
}
function buildings(night){
  // Varied Irish town frontage (Dundalk-style): shops of different heights, a church,
  // newsagent, bookies, chipper, pharmacy, post office, and a green/orange accent here and there.
  const shopDefs = [
    { name: 'CENTRA',     col: night ? '#1a242c' : '#6e7a68', sign: '#2e5a3a', awning: '#3d6b4a' },
    { name: 'BOOTS',      col: night ? '#141a22' : '#8a7a6c', sign: '#1a4a7a', awning: '#c8d4e0' },
    { name: 'PADDY POWER',col: night ? '#1c1218' : '#7a5a48', sign: '#2a8a2a', awning: '#1a5a1a' },
    { name: 'AN POST',    col: night ? '#12181f' : '#8c7e6b', sign: '#c45a1a', awning: '#e8a050' },
    { name: 'SUPERMAC\'S',col: night ? '#18120e' : '#9a6a48', sign: '#c42a1a', awning: '#e8c878' },
    { name: 'NEWSAGENT',  col: night ? '#161c24' : '#7d7161', sign: '#3a4a5a', awning: '#5a6a7a' },
    { name: 'CHIPPER',    col: night ? '#1a1410' : '#8a6a50', sign: '#c47820', awning: '#e8b060' }
  ];
  for (let b = 0; b < 7; b++) {
    const def = shopDefs[b % shopDefs.length];
    const x = b * 146 - 18, w = 118 + (b * 37) % 70;
    // Church steeple on building 1
    let top = 34 + (b * 53) % 66;
    if (b === 1) {
      top = 18;
      // steeple
      sx.fillStyle = night ? '#0e141c' : '#6a6258';
      sx.fillRect(x + w * .38, 8, w * .24, top + 12);
      sx.beginPath(); sx.moveTo(x + w * .38 - 4, 12); sx.lineTo(x + w * .5, -6); sx.lineTo(x + w * .62 + 4, 12); sx.closePath(); sx.fill();
      // cross
      sx.fillStyle = night ? '#c8b898' : '#e8d8b0';
      sx.fillRect(x + w * .5 - 1, -2, 2, 10); sx.fillRect(x + w * .5 - 4, 1, 8, 2);
      // church body label
      sx.fillStyle = night ? '#1a222c' : '#7a7268';
      sx.fillRect(x, top, w, HOR - top + 8);
      sx.fillStyle = night ? '#2a323c' : '#9a9288';
      sx.fillRect(x + 8, top + 8, w - 16, 18);
      sx.fillStyle = '#e8dcc0'; sx.font = '700 11px "Barlow Condensed",sans-serif'; sx.textAlign = 'center';
      sx.fillText('ST. NICHOLAS', x + w / 2, top + 21);
      // arched windows
      sx.fillStyle = night ? '#0a1018' : 'rgba(40,35,30,.5)';
      for (let i = 0; i < 3; i++) {
        const wx = x + 18 + i * 32;
        sx.beginPath(); sx.moveTo(wx, top + 48); sx.lineTo(wx, top + 68); sx.quadraticCurveTo(wx + 10, top + 78, wx + 20, top + 68); sx.lineTo(wx + 20, top + 48); sx.closePath(); sx.fill();
      }
      // door
      sx.fillStyle = night ? '#0a0e14' : 'rgba(40,30,25,.6)';
      sx.fillRect(x + w / 2 - 12, HOR - 32, 24, 32);
      continue;
    }
    sx.fillStyle = def.col; sx.fillRect(x, top, w, HOR - top + 8);
    sx.fillStyle = 'rgba(255,255,255,.07)'; sx.fillRect(x, top, w, 5);
    // shop sign band
    sx.fillStyle = def.sign; sx.fillRect(x + 4, top + 6, w - 8, 16);
    sx.fillStyle = '#f2e6c8'; sx.font = '700 11px "Barlow Condensed",sans-serif'; sx.textAlign = 'center';
    sx.fillText(def.name, x + w / 2, top + 18, w - 16);
    // awning
    sx.fillStyle = def.awning; sx.fillRect(x + 2, top + 22, w - 4, 8);
    sx.fillStyle = 'rgba(0,0,0,.18)'; sx.fillRect(x + 2, top + 28, w - 4, 2);
    // windows
    sx.fillStyle = night ? '#0a0e14' : 'rgba(60,55,48,.35)';
    for (let wy = top + 38; wy < HOR - 28; wy += 20) {
      for (let wx = x + 10; wx < x + w - 14; wx += 18) {
        sx.fillRect(wx, wy, 12, 14);
        if (night && ((wx * 7 + wy * 3 + b) % 11 < 3)) {
          sx.fillStyle = 'rgba(255,214,130,.72)'; sx.fillRect(wx + 1, wy + 1, 10, 12);
          sx.fillStyle = night ? '#0a0e14' : 'rgba(60,55,48,.35)';
        }
      }
    }
    // shop doors
    sx.fillStyle = night ? '#0a0e14' : 'rgba(50,46,40,.45)';
    sx.fillRect(x + 10, HOR - 28, 22, 28); sx.fillRect(x + w - 34, HOR - 28, 22, 28);
    // small Irish-flag accent on a couple of shops
    if (b === 0 || b === 4) {
      sx.fillStyle = '#169b62'; sx.fillRect(x + w - 28, top + 8, 6, 10);
      sx.fillStyle = '#ffffff'; sx.fillRect(x + w - 22, top + 8, 6, 10);
      sx.fillStyle = '#ff883e'; sx.fillRect(x + w - 16, top + 8, 6, 10);
    }
  }
  /* far pavement — Irish-style concrete slabs */
  sx.fillStyle = night ? '#222a32' : '#8c887c'; sx.fillRect(0, HOR, SW, ROAD_TOP - HOR);
  sx.fillStyle = 'rgba(0,0,0,.13)'; for (let x = 0; x < SW; x += 26) sx.fillRect(x, HOR, 1, ROAD_TOP - HOR);
  sx.fillStyle = night ? '#434546' : '#b9b2a1'; sx.fillRect(0, ROAD_TOP - 5, SW, 5);
  // kerb stones
  sx.fillStyle = night ? '#3a3e42' : '#a8a090'; for (let x = 0; x < SW; x += 14) sx.fillRect(x, ROAD_TOP - 4, 10, 3);
}
function road(night, wet){
  const g = sx.createLinearGradient(0, ROAD_TOP, 0, ROAD_BOT);
  g.addColorStop(0, night ? '#1a1e23' : wet ? '#4d555b' : '#5b5b58');
  g.addColorStop(1, night ? '#262b30' : wet ? '#5d656a' : '#6d6b64');
  sx.fillStyle = g; sx.fillRect(0, ROAD_TOP, SW, ROAD_BOT - ROAD_TOP);
  // centre line (dashed)
  sx.fillStyle = wet ? 'rgba(190,215,230,.13)' : 'rgba(255,255,255,.13)';
  for (let x = 0; x < SW; x += 34) sx.fillRect(x, 268, 18, 2);
  // lane edge
  sx.fillStyle = wet ? 'rgba(210,230,240,.22)' : 'rgba(245,240,220,.4)';
  for (let x = 10; x < SW; x += 80) sx.fillRect(x, ROAD_TOP + 29, 28, 2);
  // Cycle lane (Irish-style green dashed band on the near side of the carriageway)
  const cycleY = ROAD_BOT - 28;
  sx.fillStyle = night ? 'rgba(40,90,55,.28)' : 'rgba(60,140,80,.22)';
  sx.fillRect(0, cycleY, SW, 18);
  sx.fillStyle = night ? 'rgba(90,180,110,.45)' : 'rgba(80,160,90,.55)';
  for (let x = 0; x < SW; x += 28) sx.fillRect(x, cycleY + 2, 16, 2);
  for (let x = 8; x < SW; x += 28) sx.fillRect(x, cycleY + 14, 16, 2);
  // cycle symbol occasionally
  sx.fillStyle = night ? 'rgba(140,210,160,.5)' : 'rgba(50,120,70,.6)';
  sx.font = '10px sans-serif'; sx.textAlign = 'center';
  for (let x = 60; x < SW; x += 220) sx.fillText('🚲', x, cycleY + 13);
  sx.fillStyle = 'rgba(245,240,220,.5)'; sx.fillRect(0, ROAD_BOT - 5, SW, 3);
  // near pavement
  sx.fillStyle = night ? '#2d3135' : '#a49d8c'; sx.fillRect(0, ROAD_BOT - 2, SW, NEAR_Y - ROAD_BOT + 2);
  sx.fillStyle = 'rgba(0,0,0,.14)'; for (let x = 0; x < SW; x += 20) sx.fillRect(x, ROAD_BOT, 1, NEAR_Y - ROAD_BOT);
  sx.fillStyle = night ? '#45484a' : '#c1baa7'; sx.fillRect(0, NEAR_Y - 3, SW, 3);
  if (wet) {
    sx.fillStyle = 'rgba(180,205,220,.10)';
    for (let i = 0; i < 20; i++) sx.beginPath(), sx.ellipse((i * 83) % SW, ROAD_TOP + 18 + (i * 31) % 70, 22 + i % 4 * 8, 3, 0, 0, PI * 2), sx.fill();
  }
}
function lampPosts(night){
  // Irish street lighting: tall poles with a curved arm over the road and the
  // deep orange of a sodium lamp. They strike at dusk and only glow after dark.
  // Lamps strike one after another as the daylight fades, well before full dark.
  const L = Math.max(0, Math.min(1, (.8 - light()) / .45));
  for (let i = 0, x = 40; i < 6; i++, x += 250) {
    const st = Math.max(0, Math.min(1, (L - i * .09) / .22)), warm = st > .02 ? 1 : 0;
    const pole = night ? '#20262b' : '#4b4a44';
    const flick = warm ? (.72 + .28 * Math.abs(Math.sin(phase * 5.3 + i * 2.1))) * st * (st < 1 ? (.6 + .4 * Math.abs(Math.sin(phase * 17 + i))) : 1) : 1;
    const lit = warm && ((phase * .21 + i * .37) % 7.5 > .22);
    sx.fillStyle = pole; sx.fillRect(x, 92, 6, NEAR_Y - 92);
    sx.fillStyle = 'rgba(255,255,255,.09)'; sx.fillRect(x, 92, 2, NEAR_Y - 92);
    sx.fillStyle = night ? '#2b3036' : '#807b6c'; sx.fillRect(x - 2, NEAR_Y - 10, 10, 10);
    sx.strokeStyle = pole; sx.lineWidth = 5; sx.lineCap = 'round';
    sx.beginPath(); sx.moveTo(x + 3, 97); sx.quadraticCurveTo(x + 26, 86, x + 56, 103); sx.stroke();
    const gx = x + 58, gy = 106;
    sx.fillStyle = night ? '#33383d' : '#8b8778';
    if (sx.roundRect) { sx.beginPath(); sx.roundRect(gx - 14, gy - 8, 28, 13, 4); sx.fill(); }
    else sx.fillRect(gx - 14, gy - 8, 28, 13);
    if (warm) {
      // lamp glass and the cone of sodium light under it
      const a = .50 * flick;
      const halo = sx.createRadialGradient(gx, gy + 3, 2, gx, gy + 3, 92);
      halo.addColorStop(0, `rgba(255,196,128,${.62 * flick})`);
      halo.addColorStop(.34, `rgba(255,150,58,${.30 * flick})`);
      halo.addColorStop(1, 'rgba(255,120,30,0)');
      sx.fillStyle = halo; sx.beginPath(); sx.arc(gx, gy + 3, 92, 0, PI * 2); sx.fill();
      const cone = sx.createLinearGradient(0, gy, 0, NEAR_Y);
      cone.addColorStop(0, `rgba(255,178,92,${.24 * flick})`);
      cone.addColorStop(.6, `rgba(255,146,52,${.10 * flick})`);
      cone.addColorStop(1, 'rgba(255,130,40,0)');
      sx.fillStyle = cone; sx.beginPath();
      sx.moveTo(gx - 12, gy); sx.lineTo(gx + 12, gy); sx.lineTo(gx + 62, NEAR_Y); sx.lineTo(gx - 62, NEAR_Y); sx.closePath(); sx.fill();
      // pool of light on the road
      const pool = sx.createRadialGradient(gx, ROAD_BOT - 4, 3, gx, ROAD_BOT - 4, 78);
      pool.addColorStop(0, `rgba(255,178,96,${.30 * a * 2})`);
      pool.addColorStop(1, 'rgba(255,150,60,0)');
      sx.fillStyle = pool; sx.beginPath(); sx.ellipse(gx, ROAD_BOT - 2, 78, 22, 0, 0, PI * 2); sx.fill();
      if (['rain', 'drizzle', 'storm'].includes(state.kind)) {
        sx.fillStyle = `rgba(255,186,110,${.16 * flick})`;
        sx.fillRect(gx - 30, ROAD_BOT + 4, 60, 10);
      }
    }
    sx.fillStyle = lit ? '#ffd9a0' : (night ? '#4a4034' : '#ded7c2');
    if (sx.roundRect) { sx.beginPath(); sx.roundRect(gx - 11, gy - 6, 22, 7, 3); sx.fill(); }
    else sx.fillRect(gx - 11, gy - 6, 22, 7);
  }
}
function roundPoly(c, pts, r) {                       // closed polygon with softened corners
  const n = pts.length; c.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; c.arcTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, r); }
  c.closePath();
}
function drawPerson(p, night){
  const l = p.look, scale = (l.h / 1.75) * (p.far ? .8 : 2.6);
  const h = 74 * scale, x = p.x * (SW / METRES), base = p.y;
  const bob = Math.abs(Math.sin(p.phase)) * -2.4 * scale, step = Math.sin(p.phase) * 14 * scale;   // big, driving locomotive stride
  const SIL = night ? '#06080c' : null;
  const skin = SIL || l.skin, coat = SIL || l.coat, trouser = SIL || l.trouser;
  sx.save(); sx.globalAlpha = p.far ? .83 : 1;
  sx.fillStyle = night ? 'rgba(0,0,0,.36)' : 'rgba(40,35,30,.22)';
  sx.beginPath(); sx.ellipse(x, base + 1, 11 * scale, 3.2 * scale, 0, 0, PI * 2); sx.fill();
  sx.lineCap = 'round'; sx.lineJoin = 'round';
  // each leg: hip -> knee (driven forward and up like a piston rod) -> foot, the two legs half a cycle apart
  const hipY = base - h * .43 + bob, dirx = p.dir;
  for (const ph of [0, PI]) {
    const a = Math.sin(p.phase + ph), c = Math.cos(p.phase + ph);
    const lift = Math.max(0, c) * 7 * scale;                    // foot comes off the ground on the forward swing
    const fx = x + a * 14 * scale * dirx * .0 + a * 14 * scale, fy = base - 1 - lift;
    const kx = x + (a * .5 + .35 * dirx * Math.max(0, c)) * 14 * scale + dirx * 2 * scale * Math.max(0, c), ky = hipY + (fy - hipY) * .52 - Math.max(0, c) * 3 * scale;
    sx.strokeStyle = trouser; sx.lineWidth = 3.9 * scale;
    sx.beginPath(); sx.moveTo(x, hipY); sx.lineTo(kx, ky); sx.lineTo(fx, fy); sx.stroke();
    sx.fillStyle = '#151719'; sx.beginPath(); sx.ellipse(fx + 1.8 * dirx * scale, fy, 3 * scale, 1.7 * scale, 0, 0, PI * 2); sx.fill();
  }
  const bw = 8 * scale * l.build;
  {
    const y0 = base - h * .80 + bob, y1 = y0 + h * .40, dy = y1 - y0;                 // shoulders narrower than the hem, rounded in at the waist
    sx.fillStyle = coat; sx.beginPath();
    sx.moveTo(x - bw * .75, y0);
    sx.quadraticCurveTo(x - bw * 1.2, y0 + 1, x - bw * 1.1, y0 + dy * .4);
    sx.quadraticCurveTo(x - bw * 1.0, y0 + dy * .75, x - bw * 1.2, y1);
    sx.lineTo(x + bw * 1.2, y1);
    sx.quadraticCurveTo(x + bw * 1.0, y0 + dy * .75, x + bw * 1.1, y0 + dy * .4);
    sx.quadraticCurveTo(x + bw * 1.2, y0 + 1, x + bw * .75, y0);
    sx.quadraticCurveTo(x, y0 - 2 * scale, x - bw * .75, y0);
    sx.fill();
    sx.fillStyle = skin; sx.fillRect(x - 1.5 * scale, y0 - 3 * scale, 3 * scale, 4 * scale);   // neck
  }
  if (l.kid) { sx.fillStyle = 'rgba(255,255,255,.15)'; sx.fillRect(x - bw, base - h * .54, bw * 2, 2); }
  sx.strokeStyle = coat; sx.lineWidth = 2.8 * scale;
  const swing = Math.sin(p.phase + PI) * 7 * scale;   // arms pump like connecting rods
  sx.lineWidth = 3.3 * scale;
  sx.beginPath(); sx.moveTo(x - bw, base - h * .77 + bob); sx.lineTo(x - bw - 2 + swing * .9, base - h * .53 - Math.abs(swing) * .5); sx.stroke();
  sx.beginPath(); sx.moveTo(x + bw, base - h * .77 + bob); sx.lineTo(x + bw + 2 - swing * .9, base - h * .53 - Math.abs(swing) * .5); sx.stroke();
  sx.fillStyle = skin;
  sx.beginPath(); sx.arc(x - bw - 2 + swing * .9, base - h * .53 - Math.abs(swing) * .5, 1.9 * scale, 0, PI * 2); sx.fill();
  sx.beginPath(); sx.arc(x + bw + 2 - swing * .9, base - h * .53 - Math.abs(swing) * .5, 1.9 * scale, 0, PI * 2); sx.fill();
  sx.fillStyle = skin; sx.beginPath(); sx.ellipse(x, base - h * .865 + bob, 4.2 * scale, 4.9 * scale, 0, 0, PI * 2); sx.fill();
  sx.fillStyle = SIL || l.hair;
  sx.beginPath(); sx.arc(x, base - h * .885 + bob, 4.6 * scale, PI * 1.03, PI * 1.96); sx.fill();
  if (l.hat) { sx.fillStyle = SIL || l.hat; sx.fillRect(x - 5 * scale, base - h * .915 + bob, 10 * scale, 2.6 * scale); sx.fillRect(x - 3 * scale, base - h * .96 + bob, 6 * scale, 3.4 * scale); }
  if (l.phone) { sx.fillStyle = SIL || '#bcd6e6'; sx.fillRect(x + bw - 1, base - h * .58, 2.6, 3.6); }
  if (l.bag) { sx.fillStyle = SIL || l.bag; sx.fillRect(x + bw + 1, base - h * .52, 5 * scale, 8 * scale); }
  if (l.dog) {
    sx.fillStyle = '#6b4c33'; sx.fillRect(x - 13 * scale, base - 8 * scale, 10 * scale, 5 * scale);
    sx.fillRect(x - 15 * scale, base - 10 * scale, 4 * scale, 3 * scale);
    sx.strokeStyle = '#6b4c33'; sx.lineWidth = 1.4 * scale; sx.beginPath(); sx.moveTo(x - 4 * scale, base - 7 * scale); sx.lineTo(x + 1, base - 7 * scale); sx.stroke();
  }
  if (p.look.umbrella && (state.kind === 'rain' || state.kind === 'drizzle' || state.kind === 'storm')) {
    const ux = x + (p.dir > 0 ? 2 : -2), uy = base - h * .97 + bob;
    sx.strokeStyle = '#26292e'; sx.lineWidth = 1.5; sx.beginPath(); sx.moveTo(ux, uy); sx.lineTo(ux, uy + h * .12); sx.stroke();
    sx.fillStyle = p.look.umbrella; sx.beginPath(); sx.arc(ux, uy, 13 * scale, PI, PI * 2); sx.fill();
    sx.fillStyle = 'rgba(255,255,255,.16)'; sx.beginPath(); sx.arc(ux - 4 * scale, uy - 2, 5 * scale, PI, PI * 2); sx.fill();
  }
  sx.restore();
}
function drawCar(c, night){
  const x = c.x * (SW / METRES), y = c.lane === 0 ? 296 : 254;
  const BIG = 1.38, L = c.len * (SW / METRES) * BIG, H = (c.type === 'bus' ? 58 : (c.H || 30)) * BIG, f = c.dir;
  sx.save();
  sx.fillStyle = 'rgba(0,0,0,.24)'; sx.beginPath(); sx.ellipse(x, y + 5, L * .5, 4, 0, 0, PI * 2); sx.fill();
  sx.fillStyle = c.colour;
  sx.beginPath();
  const X = (u) => x + f * u * L;                    // u: -.5 rear .. +.5 front, mirrored by direction
  const P = (list) => list.map(([u, k]) => [X(u), y - H * k]);
  if (c.type === 'bus') {
    sx.roundRect(x - L / 2, y - H, L, H, 10);
  } else if (c.type === 'van') {
    roundPoly(sx, P([[-.5, 0], [-.5, 1], [.12, 1], [.38, .62], [.5, .52], [.5, 0]]), 7);
  } else if (c.type === 'suv') {                      // tall, near-vertical tailgate, short bonnet
    roundPoly(sx, P([[-.5, 0], [-.5, .66], [-.44, 1], [.12, 1], [.32, .62], [.5, .52], [.5, 0]]), 8);
  } else if (c.type === 'hatch') {                    // short, stubby, sloping hatch
    roundPoly(sx, P([[-.5, 0], [-.5, .52], [-.34, 1], [.1, 1], [.32, .6], [.5, .5], [.5, 0]]), 8);
  } else {                                            // saloon / taxi: boot, long bonnet
    roundPoly(sx, P([[-.5, 0], [-.5, .56], [-.36, .6], [-.24, 1], [.12, 1], [.32, .6], [.5, .5], [.5, 0]]), 8);
  }
  sx.fill();
  sx.save(); sx.clip();                               // soft top light and darker underside so the body reads as a curved shell
  const bg = sx.createLinearGradient(0, y - H, 0, y); bg.addColorStop(0, 'rgba(255,255,255,.22)'); bg.addColorStop(.45, 'rgba(255,255,255,0)'); bg.addColorStop(1, 'rgba(0,0,0,.28)');
  sx.fillStyle = bg; sx.fillRect(x - L, y - H - 2, L * 2, H + 4); sx.restore();
  if (c.type !== 'bus') { sx.fillStyle = 'rgba(0,0,0,.18)'; sx.fillRect(Math.min(X(-.5), X(.5)), y - H * .22, L, H * .06); }   // sill shadow
  const glass = night ? 'rgba(150,190,215,.32)' : 'rgba(185,215,230,.8)';
  sx.fillStyle = glass;
  if (c.type === 'bus') {
    for (let i = 0; i < 6; i++) { sx.beginPath(); sx.roundRect(x - L / 2 + 8 + i * (L - 16) / 6, y - H + 9, (L - 22) / 6 - 4, 17, 4); sx.fill(); }
    sx.fillStyle = night ? '#ffe9b0' : '#f4efdc'; sx.fillRect(x - L / 2 + 6, y - 13, L - 12, 7);
  } else {
    if (c.type !== 'van') {
      const gt = c.type === 'suv' ? .9 : .86, gb = .5;
      sx.beginPath(); roundPoly(sx, P([[-.4, gb], [c.type === 'saloon' || c.type === 'taxi' ? -.2 : -.32, gt], [.1, gt], [.27, gb]]), 4); sx.fill();
      sx.fillStyle = 'rgba(0,0,0,.35)'; sx.fillRect(X(-.04) - 1, y - H * gt, 2, H * (gt - gb));
    } else { sx.beginPath(); roundPoly(sx, P([[.14, .94], [.32, .62], [.14, .62]]), 3); sx.fill(); }
    // Irish number plates: white at the front, yellow at the back
    sx.fillStyle = '#f6f3e4'; sx.fillRect(f > 0 ? X(.5) - 4 : X(.5), y - H * .28, 4, 2.2);
    sx.fillStyle = '#e9c93a'; sx.fillRect(f > 0 ? X(-.5) : X(-.5) - 4, y - H * .28, 4, 2.2);
  }
  sx.fillStyle = '#141619';
  const wheels = c.type === 'bus' ? [-L * .34, L * .34] : [-L * .3, L * .3];
  for (const wx of wheels) {
    sx.fillStyle = '#0c0d0f'; sx.beginPath(); sx.arc(x + wx, y - 1, 7.4, PI, PI * 2); sx.fill();      // wheel arch
    sx.fillStyle = '#141619'; sx.beginPath(); sx.arc(x + wx, y, 5.6, 0, PI * 2); sx.fill();
    sx.fillStyle = '#9ea3a9'; sx.beginPath(); sx.arc(x + wx, y, 2.6, 0, PI * 2); sx.fill();
    sx.fillStyle = '#5c6066'; sx.beginPath(); sx.arc(x + wx, y, 1, 0, PI * 2); sx.fill();
  }
  const front = c.dir > 0 ? x + L / 2 : x - L / 2;
  sx.fillStyle = night ? '#fff2bd' : '#e9e2c6';
  sx.beginPath(); sx.roundRect(c.dir > 0 ? front - 5 : front, y - H * .45, 4, 3, 1.4); sx.fill();
  if (night) {
    const g = sx.createRadialGradient(front + (c.dir > 0 ? 10 : -10), y - H * .45, 1, front + (c.dir > 0 ? 10 : -10), y - H * .45, 38);
    g.addColorStop(0, 'rgba(255,235,180,.34)'); g.addColorStop(1, 'rgba(255,235,180,0)');
    sx.fillStyle = g; sx.beginPath(); sx.arc(front + (c.dir > 0 ? 10 : -10), y - H * .45, 38, 0, PI * 2); sx.fill();
  }
  sx.fillStyle = '#a02b28'; sx.beginPath(); sx.roundRect(c.dir > 0 ? x - L / 2 + 2 : x + L / 2 - 6, y - H * .48, 4, 3, 1.4); sx.fill();
  if (c.type === 'taxi') { sx.fillStyle = '#f3d45c'; sx.fillRect(x - 9, y - H - 5, 18, 5); }
  if (c.type === 'bus') { sx.fillStyle = '#1b1f24'; sx.font = '700 7px sans-serif'; sx.textAlign = 'center'; sx.fillText('DUNDALK  •  100', x, y - H + 6); }
  sx.restore();
}
function drawBike(b, night){
  const x = b.x * (SW / METRES), y = b.y, s = .9;
  sx.save();
  // shadow
  sx.fillStyle = night ? 'rgba(0,0,0,.3)' : 'rgba(30,25,20,.18)';
  sx.beginPath(); sx.ellipse(x, y + 1, 14, 3, 0, 0, PI * 2); sx.fill();
  // wheels
  sx.strokeStyle = night ? '#9aa2a8' : '#3a3e42'; sx.lineWidth = 1.5;
  for (const dx of [-10, 10]) { sx.beginPath(); sx.arc(x + dx, y - 8, 7.5, 0, PI * 2); sx.stroke(); }
  // frame
  sx.strokeStyle = '#2f6b78'; sx.lineWidth = 1.8; sx.lineJoin = 'round';
  sx.beginPath(); sx.moveTo(x - 10, y - 8); sx.lineTo(x, y - 17); sx.lineTo(x + 10, y - 8); sx.lineTo(x, y - 8); sx.closePath(); sx.stroke();
  sx.beginPath(); sx.moveTo(x, y - 17); sx.lineTo(x, y - 22); sx.stroke();
  // rider
  sx.strokeStyle = b.look.coat; sx.lineWidth = 4.2; sx.lineCap = 'round';
  sx.beginPath(); sx.moveTo(x - 1, y - 18); sx.lineTo(x, y - 30); sx.stroke();
  // legs pedalling
  const leg = Math.sin(b.phase) * 5;
  sx.strokeStyle = b.look.trouser || '#2a3038'; sx.lineWidth = 2.4;
  sx.beginPath(); sx.moveTo(x, y - 18); sx.lineTo(x - 6, y - 6 + leg); sx.stroke();
  sx.beginPath(); sx.moveTo(x, y - 18); sx.lineTo(x + 6, y - 6 - leg); sx.stroke();
  sx.fillStyle = b.look.skin; sx.beginPath(); sx.arc(x, y - 33, 4.2, 0, PI * 2); sx.fill();
  sx.fillStyle = b.look.hat || b.look.hair; sx.beginPath(); sx.arc(x, y - 34, 4.4, PI, PI * 2); sx.fill();
  sx.restore();
}
function weatherFX(t){
  const k = state.kind, night = !state.isDay;
  if (k === 'rain' || k === 'drizzle' || k === 'storm') {
    const heavy = k === 'storm';
    sx.strokeStyle = night ? 'rgba(190,215,235,.40)' : 'rgba(205,228,244,.55)';
    sx.lineWidth = heavy ? 1.3 : 1;
    for (let i = 0; i < (heavy ? 170 : 90); i++) {
      const x = (i * 71 + t * (260 + i % 7 * 8)) % (SW + 60) - 30;
      const y = (i * 43 + t * (330 + i % 5 * 10)) % (SH + 40) - 20;
      sx.beginPath(); sx.moveTo(x, y); sx.lineTo(x - 4, y + (heavy ? 15 : 9)); sx.stroke();
    }
    if (k === 'storm' && lightning > .55) { sx.fillStyle = `rgba(220,235,255,${(lightning - .55) * .55})`; sx.fillRect(0, 0, SW, SH); }
  }
  if (k === 'snow') {
    sx.fillStyle = 'rgba(245,250,255,.78)';
    for (let i = 0; i < 95; i++) {
      const x = (i * 61 + Math.sin(t * .5 + i) * 18 + t * 8) % SW;
      const y = (i * 47 + t * (26 + i % 6 * 4)) % SH;
      sx.beginPath(); sx.arc(x, y, .9 + i % 3 * .6, 0, PI * 2); sx.fill();
    }
  }
  if (k === 'fog' || state.cloud > 88) {
    const a = k === 'fog' ? .30 : .08;
    const g = sx.createLinearGradient(0, 90, 0, 330);
    g.addColorStop(0, `rgba(210,216,220,0)`); g.addColorStop(.5, `rgba(210,216,220,${a})`); g.addColorStop(1, `rgba(198,204,208,${a * .5})`);
    sx.fillStyle = g; sx.fillRect(0, 90, SW, 260);
  }
}
function draw(t){
  const night = !state.isDay, k = state.kind, wet = ['rain', 'drizzle', 'storm'].includes(k);
  const sky = sx.createLinearGradient(0, 0, 0, HOR);
  if (night) { sky.addColorStop(0, '#0a1220'); sky.addColorStop(.7, '#1b2939'); sky.addColorStop(1, '#37404b'); }
  else if (k === 'clear') { sky.addColorStop(0, '#7fb5df'); sky.addColorStop(.72, '#c7dfe9'); sky.addColorStop(1, '#eee8d6'); }
  else if (k === 'partly') { sky.addColorStop(0, '#8faec6'); sky.addColorStop(1, '#dad8c9'); }
  else if (k === 'storm') { sky.addColorStop(0, '#333b46'); sky.addColorStop(1, '#6e7377'); }
  else { sky.addColorStop(0, '#7f8b96'); sky.addColorStop(1, '#c2c1b4'); }
  sx.fillStyle = sky; sx.fillRect(0, 0, SW, HOR + 4);
  if (state.isDay && k === 'clear') {
    const g = sx.createRadialGradient(790, 52, 2, 790, 52, 90);
    g.addColorStop(0, 'rgba(255,248,214,.95)'); g.addColorStop(1, 'rgba(255,244,200,0)');
    sx.fillStyle = g; sx.beginPath(); sx.arc(790, 52, 90, 0, PI * 2); sx.fill();
  }
  if (night) { sx.fillStyle = 'rgba(238,240,220,.82)'; sx.beginPath(); sx.arc(795, 46, 9, 0, PI * 2); sx.fill(); }
  cloudLayer(t, state.cloud);
  if (realSky.ready) realBuildings(night, wet); else buildings(night);
  road(night, wet);
  lampPosts(night);
  /* fixed street furniture */
  sx.fillStyle = night ? '#23282c' : '#5a5f5c'; sx.fillRect(120, 184, 26, 38); sx.fillRect(124, 178, 18, 7);
  sx.fillStyle = night ? '#2f5a43' : '#3d7a57'; sx.fillRect(121, 187, 24, 4);
  sx.fillStyle = night ? '#3a3d3e' : '#8f8b7d'; sx.fillRect(690, 321, 34, 16); sx.fillRect(696, 315, 22, 6);
  sx.fillStyle = night ? '#274238' : '#426e57'; sx.fillRect(700, 318, 14, 3);
  // painter's order by where each thing stands: far pavement, far lane, near lane, then the near pavement in front
  for (const o of people) if (o.y < 250) drawPerson(o, night);
  for (const c of cars) if (c.lane === 1) drawCar(c, night);
  for (const c of cars) if (c.lane === 0) drawCar(c, night);
  for (const b of bikes) drawBike(b, night);
  for (const o of people) if (o.y >= 250) drawPerson(o, night);
  weatherFX(t);
  if (wet && night) { sx.fillStyle = 'rgba(120,150,170,.08)'; sx.fillRect(0, ROAD_BOT - 18, SW, 18); }
}

/* how busy the street is at this hour (1 = a normal daytime) */
function busy(){
  const h = minuteOfDay() / 60, at = (a, b, v) => h >= a && h < b ? v : null;
  const car = at(0, 5, .06) ?? at(5, 7, .45) ?? at(7, 9.5, 1.9) ?? at(9.5, 12, 1.0) ?? at(12, 14, 1.2) ?? at(14, 16, 1.0) ?? at(16, 18.5, 2.0) ?? at(18.5, 21, .8) ?? at(21, 23, .25) ?? .08;
  const ppl = at(0, 5, .03) ?? at(5, 7, .3) ?? at(7, 9.5, 1.7) ?? at(9.5, 12, 1.0) ?? at(12, 14.5, 1.7) ?? at(14.5, 16, 1.1) ?? at(16, 18.5, 1.8) ?? at(18.5, 21, 1.0) ?? at(21, 23, .35) ?? .06;
  return { car, ppl };
}
function step(dt){
  const t = performance.now() / 1000;
  phase = t;
  carsTimer -= dt; peopleTimer -= dt; bikeTimer -= dt; busTimer -= dt;
  const B = busy();
  if (carsTimer <= 0) { addCar(); carsTimer = rnd(5.5, 2.4) / B.car; if (Math.random() < .4 * Math.min(1, B.car)) setTimeout(addCar, 700); }
  if (peopleTimer <= 0) { if (people.length < 4) addPerson(); peopleTimer = rnd(24, 11) / Math.max(.4, B.ppl); if (people.length < 3 && Math.random() < .1 * Math.min(1.4, B.ppl)) setTimeout(addPerson, 800); }
  if (bikeTimer <= 0) { addBike(); bikeTimer = rnd(14, 7); if (Math.random() < .3) setTimeout(addBike, 1800); }
  if (busTimer <= 0) { addBus(); busTimer = rnd(75, 38) / Math.max(.4, B.car); }
  for (const p of people) { p.x += p.dir * p.speed * dt; p.phase += dt * p.speed * 4.2; }
  for (const c of cars) { c.x += c.dir * c.speed * dt; c.life += dt; if (c.beep !== undefined) { c.beep -= dt; if (c.beep <= 0) { delete c.beep; streetAudio.beep(c.lane === 0); } } }
  for (const b of bikes) { b.x += b.dir * b.speed * dt; b.phase += dt * 8; }
  for (let i = people.length - 1; i >= 0; i--) if (people[i].x < -7 || people[i].x > METRES + 7) people.splice(i, 1);
  for (let i = cars.length - 1; i >= 0; i--) if (cars[i].x < -22 || cars[i].x > METRES + 22) cars.splice(i, 1);
  for (let i = bikes.length - 1; i >= 0; i--) if (bikes[i].x < -7 || bikes[i].x > METRES + 7) bikes.splice(i, 1);
  if (lightning > 0) lightning = Math.max(0, lightning - dt * 1.8);
  if (state.kind === 'storm' && Math.random() < dt * .035) lightning = 1;
  streetAudio.tick(dt);
}

/* ---------------- audio ---------------- */
const streetAudio = (() => {
  let ctx = null, out = null, noise = null, timer = 6, sirenTimer = 60 * 9, mute = false, enabled = true;
  let bedRoad = null, bedRain = null, houseT = 60 * 22, carT = 60 * 17, catT = 60 * 6, prox = 0;
  function init(ac, dest) {
    if (ctx) return;
    ctx = ac; out = ctx.createGain(); out.gain.value = .3;
    const muffle = ctx.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 620; muffle.Q.value = .3; const glass = ctx.createBiquadFilter(); glass.type = 'highshelf'; glass.frequency.value = 1800; glass.gain.value = -14; muffle.connect(glass);
    out.connect(muffle); glass.connect(dest);
    const len = ctx.sampleRate * 2; noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // constant bed: distant road wash + rain on the glass (level follows the weather)
    const mk = (type, f, q) => { const s2 = ctx.createBufferSource(); s2.buffer = noise; s2.loop = true; const bq = ctx.createBiquadFilter(); bq.type = type; bq.frequency.value = f; bq.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s2.connect(bq); bq.connect(g); g.connect(out); s2.start(); return g; };
    bedRoad = mk('bandpass', 380, .6); bedRain = mk('highpass', 2400, .4);
  }
  function env(g, t, a, hold, r, vol) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol, t + a + hold); g.gain.exponentialRampToValueAtTime(.0001, t + a + hold + r); }
  function houseAlarm() {   // shrill two-tone bell, a few seconds, from a house across the road
    const t = ctx.currentTime + .2, g = ctx.createGain(), pn = ctx.createStereoPanner?.(), p = rnd(.7, -.7);
    env(g, t, .05, 9, .6, .05);
    for (let i = 0; i < 18; i++) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = i % 2 ? 2350 : 1850; const og = ctx.createGain(); og.gain.setValueAtTime(.0001, t + i * .5); og.gain.setValueAtTime(.2, t + i * .5 + .02); og.gain.setValueAtTime(.0001, t + i * .5 + .44); o.connect(og); og.connect(g); o.start(t + i * .5); o.stop(t + i * .5 + .5); }
    if (pn) { pn.pan.value = p; g.connect(pn); pn.connect(out); } else g.connect(out);
  }
  function carAlarm() {     // whooping sweeps, chirps, then silence
    const t = ctx.currentTime + .2, g = ctx.createGain(), pn = ctx.createStereoPanner?.(), p = rnd(.7, -.7);
    env(g, t, .05, 7, .5, .05);
    for (let i = 0; i < 6; i++) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(700, t + i * 1.2); o.frequency.exponentialRampToValueAtTime(1500, t + i * 1.2 + .55); o.frequency.exponentialRampToValueAtTime(700, t + i * 1.2 + 1.1); const og = ctx.createGain(); og.gain.value = .16; o.connect(og); og.connect(g); o.start(t + i * 1.2); o.stop(t + i * 1.2 + 1.2); }
    for (const k of [7.6, 7.85]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 1800; const og = ctx.createGain(); og.gain.setValueAtTime(.12, t + k); og.gain.setValueAtTime(.0001, t + k + .1); o.connect(og); og.connect(g); o.start(t + k); o.stop(t + k + .12); }
    if (pn) { pn.pan.value = p; g.connect(pn); pn.connect(out); } else g.connect(out);
  }
  function catFight() {     // two rising yowls and a hiss
    const t = ctx.currentTime + .2, pn = ctx.createStereoPanner?.(), p = rnd(.8, -.8), g = ctx.createGain();
    env(g, t, .05, 3.2, .6, .07);
    const yowl = (t0, f0, f1, dur) => { const o = ctx.createOscillator(), vib = ctx.createOscillator(), vg = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t0); o.frequency.linearRampToValueAtTime(f1, t0 + dur * .7); o.frequency.linearRampToValueAtTime(f0 * .8, t0 + dur); vib.frequency.value = 7; vg.gain.value = 28; vib.connect(vg); vg.connect(o.frequency); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 3; const og = ctx.createGain(); og.gain.setValueAtTime(.0001, t0); og.gain.linearRampToValueAtTime(.5, t0 + dur * .25); og.gain.linearRampToValueAtTime(.0001, t0 + dur); o.connect(bp); bp.connect(og); og.connect(g); o.start(t0); vib.start(t0); o.stop(t0 + dur); vib.stop(t0 + dur); };
    yowl(t, 420, 820, 1.1); yowl(t + .9, 520, 980, 1.3); yowl(t + 2.1, 380, 700, 1.0);
    const hs = ctx.createBufferSource(); hs.buffer = noise; const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 4500; const hg = ctx.createGain(); hg.gain.setValueAtTime(.0001, t + .5); hg.gain.linearRampToValueAtTime(.3, t + .65); hg.gain.linearRampToValueAtTime(.0001, t + 1.1); hs.connect(hp); hp.connect(hg); hg.connect(g); hs.start(t + .5); hs.stop(t + 1.2);
    if (pn) { pn.pan.value = p; g.connect(pn); pn.connect(out); } else g.connect(out);
  }
  function pass(pan, vol, dur, filt) {
    if (!ctx || mute || !enabled) return;
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = filt; bp.Q.value = .8;
    const g = ctx.createGain(); const p = ctx.createStereoPanner?.();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .32);
    g.gain.exponentialRampToValueAtTime(vol * .45, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    src.connect(bp); bp.connect(g);
    if (p) { p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out);
    src.start(t); src.stop(t + dur + .05);
  }
  function tonePair(hi, lo, t0, dur, vol, pan) {
    if (!ctx || mute || !enabled) return;
    const p = ctx.createStereoPanner?.(); p && (p.pan.value = pan);
    for (let i = 0; i < 2; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = i ? lo : hi;
      g.gain.setValueAtTime(.0001, t0 + i * dur / 2); g.gain.exponentialRampToValueAtTime(vol, t0 + i * dur / 2 + .02);
      g.gain.exponentialRampToValueAtTime(.0001, t0 + (i + 1) * dur / 2);
      o.connect(g); p ? (g.connect(p), p.connect(out)) : g.connect(out);
      o.start(t0 + i * dur / 2); o.stop(t0 + (i + 1) * dur / 2 + .03);
    }
  }
  function beep(left) { if (ctx && !mute && enabled) { const t = ctx.currentTime + .05; tonePair(392, 330, t, .34, .028, left ? -.55 : .55); } }
  function tick(dt) {
    if (!ctx) return;
    // Everything out there is only audible near the shop window.
    const py = window.shopWorld?.p?.y ?? 99, near = Math.max(0, Math.min(1, 1 - (py - 2) / 4.2));
    prox += (near * near - prox) * Math.min(1, dt * 3);
    const on = !mute && enabled ? prox : 0, wet = ['rain', 'drizzle', 'storm'].includes(state.kind) ? (state.kind === 'drizzle' ? .5 : 1) : 0;
    out.gain.setTargetAtTime(.3 * on, ctx.currentTime, .25);
    bedRoad.gain.setTargetAtTime(.07, ctx.currentTime, .5); bedRain.gain.setTargetAtTime(wet * .09, ctx.currentTime, .8);
    if (mute || !enabled) return;
    houseT -= dt; carT -= dt; catT -= dt;
    if (houseT <= 0) { houseT = rnd(60 * 40, 60 * 20); houseAlarm(); }
    if (carT <= 0) { carT = rnd(60 * 35, 60 * 15); carAlarm(); }
    if (catT <= 0) { catT = rnd(60 * 12, 60 * 5); catFight(); }
    timer -= dt;
    if (timer <= 0) {
      timer = rnd(13, 5);
      const pan = rnd(.85, -.85), vol = rnd(.055, .018);
      pass(pan, vol, rnd(3.4, 1.9), pan < 0 ? 680 : 920);
      if (Math.random() < .38) setTimeout(() => beep(pan < 0), rnd(1400, 500));
    }
    sirenTimer -= dt;
    if (sirenTimer <= 0) {
      sirenTimer = rnd(60 * 16, 60 * 7);
      const t = ctx.currentTime + .3, p = rnd(.6, -.6);
      const pn = ctx.createStereoPanner?.(); pn && (pn.pan.value = p);
      const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.030, t + 1.2);
      g.gain.setValueAtTime(.030, t + 4.5); g.gain.exponentialRampToValueAtTime(.0001, t + 7.2);
      for (let i = 0; i < 7; i++) {
        const o = ctx.createOscillator(); o.type = 'sine';
        o.frequency.setValueAtTime(i % 2 ? 660 : 880, t + i * 1.05);
        o.frequency.linearRampToValueAtTime(i % 2 ? 880 : 660, t + i * 1.05 + .8);
        const og = ctx.createGain(); og.gain.value = .18; o.connect(og); og.connect(g);
        o.start(t); o.stop(t + 7.3);
      }
      pn ? (g.connect(pn), pn.connect(out)) : g.connect(out);
    }
  }
  return { init, tick, beep, setMute(v) { mute = !!v; }, setEnabled(v) { enabled = !!v; }, get ready() { return !!ctx; } };
})();

/* The street is a flat backdrop standing 2.8 units outside the front wall. It used to be stretched to
   whatever height the glass happened to be, but sampled sideways by true distance, so the picture was
   squashed ~10x more vertically than horizontally and swam as you walked. Now it is projected as a real
   billboard: the same scale in both directions (WIN_BH world units tall), horizon locked to eye level. */
const PLANE = .8;                                 // street backdrop distance outside the glass (was 2.8: pulled in so the footpath and road feel close)
const WIN_BH = 2.81, WIN_BW = WIN_BH * SW / SH;   // 2.81 puts the far pavement edge exactly on the floor plane
const SLAB = .9;                                    // paving slab size in world units
let skyC = '#8b99a8', skyT = 0; const skyCv = document.createElement('canvas'); skyCv.width = skyCv.height = 1;
function skyColour(){
  const now = performance.now();
  if (now - skyT > 250) {
    skyT = now; const q = skyCv.getContext('2d', { willReadFrequently: true });
    q.drawImage(scene, 0, 10, SW, 24, 0, 0, 1, 1);               // average of the real sky band
    const d = q.getImageData(0, 0, 1, 1).data; skyC = `rgb(${d[0]},${d[1]},${d[2]})`;
  }
  return skyC;
}
function drawWindow(ctx, x, y, h, rx, ry, camX, camY, cw){
  cw = cw || 1;
  const D = (camY + PLANE) / Math.max(.06, -ry);              // distance to the backdrop along this ray
  const wx = camX + rx * D;
  let u = (wx - 11.5) / WIN_BW + .5;
  u = ((u % 1) + 1) % 1;
  const col = Math.floor(u * SW) % SW;
  const H = ctx.canvas.height, sp = H * WIN_BH / (D * SH), s0 = H * WIN_BH / ((camY + PLANE) * SH);
  const s = s0 + (sp - s0) * .22;      // mostly constant scale across the window so rooflines stay level instead of sloping with the viewing angle
  const top = H * .5 - EYE_Y * s, bottom = top + NEAR_Y * s, y1 = y + h;
  if (y < top) { ctx.fillStyle = skyColour(); ctx.fillRect(x, y, cw, Math.min(y1, top) - y); }      // sky above the picture: one smooth colour, no per-column streaks
  const a = Math.max(y, top), b = Math.min(y1, bottom);
  if (b > a) ctx.drawImage(scene, col, Math.max(0, (a - top) / s), 1, Math.min(NEAR_Y, (b - a) / s), x, a, cw, b - a);
  if (y1 > bottom) {
    // ground nearer than the scene's last row: real paving laid on the floor plane (slab joints converge correctly)
    const from = Math.max(y, bottom), day = state.isDay, half = H * .5;
    ctx.fillStyle = day ? '#a49d8c' : '#2d3135'; ctx.fillRect(x, from, cw, y1 - from);
    ctx.fillStyle = day ? 'rgba(70,64,52,.55)' : 'rgba(0,0,0,.5)';
    const ny = Math.max(.06, -ry);
    // rows: joint j sits at image depth Z = j * SLAB, i.e. t = Z / ny, screen y = half + .5H / t
    const zNear = ny * (.5 * H) / Math.max(1, y1 - half), zFar = ny * (.5 * H) / Math.max(1, from - half);
    // joints are pinned to the world (measured back from the backdrop's base), so walking toward the glass no longer drags the footpath with you
    const C = camY + PLANE;
    for (let j = Math.max(0, Math.ceil((C - zFar) / SLAB)); j < 200; j++) {
      const Z = C - j * SLAB; if (Z < zNear) break; if (Z <= 0) break;
      const yy = half + .5 * H * ny / Z;
      if (yy >= from && yy < y1) ctx.fillRect(x, yy | 0, cw, 1 + (yy > half * 1.6));
    }
    // vertical joints: world x = camX + rx * t crosses a multiple of SLAB
    if (Math.abs(rx) > 1e-4) {
      const tNear = (.5 * H) / Math.max(1, y1 - half), tFar = (.5 * H) / Math.max(1, from - half);
      const x0 = camX + rx * tNear, x1 = camX + rx * tFar, lo = Math.min(x0, x1), hi = Math.max(x0, x1);
      for (let k = Math.ceil(lo / SLAB); k * SLAB <= hi && k < 4000; k++) {
        const t = (k * SLAB - camX) / rx, yy = half + .5 * H / t;
        if (yy >= from && yy < y1) ctx.fillRect(x, yy | 0, 1, 2);
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,.035)'; ctx.fillRect(x, from, cw, y1 - from);
  }
  const tint = state.isDay ? .06 : .30;
  if (tint) { ctx.fillStyle = `rgba(18,26,40,${tint})`; ctx.fillRect(x, y, cw, h); }
}
function drawGlass(ctx, x, y, h, amount){
  if (!amount) return;
  const rows = Math.min(30, Math.round(h / 5));
  ctx.fillStyle = `rgba(210,232,244,${.10 * amount})`;
  for (let i = 0; i < rows; i++) {
    const px = x, py = y + ((i * 37 + phase * 6) % h);
    ctx.fillRect(px, py, 1, 1);
  }
}

let raf = 0, lastDraw = 0;
function init(){
  const cached = readCache();
  if (cached) applyRow(cached);
  else simulate();
  load();
  setInterval(() => { if (Date.now() - lastFetch > 1000 * 60 * 9) load(); }, 1000 * 60 * 4);
  const tickLoop = now => {
    raf = requestAnimationFrame(tickLoop);
    if (document.hidden) { last = now; return; }
    // nothing to show behind a menu or the idle screen: the shop view is frozen then, so the street waits too
    const scr = window.xvTest && window.xvTest.screen && window.xvTest.screen();
    if (window.xvIdle || (scr && scr !== 'shop')) { last = now; return; }
    const dt = Math.min(.06, (now - (last || now)) / 1000); last = now;
    step(dt);
    // the backdrop only matters when the shop window is on screen
    const sp = window.shopWorld && window.shopWorld.p, seen = !sp || sp.y < 6 || Math.sin(sp.a) < -.3;
    if (seen && now - lastDraw > (window.FireTV ? 120 : 72)) { lastDraw = now; draw(now / 1000); }
    if (now - lastDraw < 0) { /* noop */ }
  };
  raf = requestAnimationFrame(tickLoop);
}
window.xvStreet = {
  scene, realSky, state, hourly: () => hourly, load, refresh: () => { lastFetch = 0; return load(); }, locate, setLocation, light,
  drawWindow, drawGlass, init,
  audio: streetAudio.init, mute: v => streetAudio.setMute(v), enabled: v => streetAudio.setEnabled(v),
  onChange(fn){ listeners.add(fn); return () => listeners.delete(fn); },
  sceneInfo: () => ({ cars: cars.length, people: people.length, bikes: bikes.length }),
  get ready(){ return synced; }
};
init();
})();
