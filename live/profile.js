/* Xtra-Vision device profile.
   Works out what the shop is running on (Fire TV model, phone, computer) and picks starting settings that suit it:
   picture size, how much of the street outside is drawn, graphics path, box-art preloading, and whether the
   start-up speed test can be skipped. Anything you change yourself in Settings is never overwritten. */
(function () {
'use strict';
const ua = navigator.userAgent || '', q = new URLSearchParams(location.search);
const code = (ua.match(/\b(AFT[A-Z0-9]+)\b/) || [])[1] || '';
const FIRE = {
  AFTM: ['Fire TV Stick (1st gen)', 'low'], AFTT: ['Fire TV Stick (2nd gen)', 'low'], AFTSS: ['Fire TV Stick Lite', 'low'],
  AFTSSS: ['Fire TV Stick (3rd gen)', 'low'], AFTMM: ['Fire TV Stick 4K', 'low'], AFTKM: ['Fire TV Stick 4K', 'low'],
  AFTB: ['Fire TV (1st gen)', 'low'], AFTN: ['Fire TV (3rd gen)', 'low'], AFTS: ['Fire TV (2nd gen)', 'mid'],
  AFTKA: ['Fire TV Stick 4K Max', 'high'], AFTKRT: ['Fire TV Stick 4K Max (2nd gen)', 'high'],
  AFTGAZL: ['Fire TV Cube', 'high'], AFTR: ['Fire TV Cube (2nd gen)', 'high']
};
const mem = navigator.deviceMemory || 0, cores = navigator.hardwareConcurrency || 0;
const fire = !!window.FireTV || !!code || /Fire ?TV/i.test(ua) || q.get('tv') === '1' || q.get('remote') === '1';
let id, label, tier, kind;
if (fire) {
  kind = 'tv'; const f = FIRE[code];
  if (f) { label = f[0]; tier = f[1]; id = code; }
  else { id = code || 'firetv'; label = code ? 'Fire TV (' + code + ')' : 'Fire TV'; tier = (mem && mem <= 2) || (cores && cores <= 4) ? 'low' : 'mid'; }
} else if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
  kind = 'ios'; id = 'ios'; label = /iPad/.test(ua) ? 'iPad' : 'iPhone'; tier = 'high';
} else if (/Android/i.test(ua)) {
  kind = 'android'; id = 'android'; label = 'Android device'; tier = mem && mem <= 3 ? 'mid' : 'high';
} else { kind = 'desktop'; id = 'desktop'; label = 'Computer'; tier = 'high'; }
const PRESET = {
  low:  { scale: .55, outside: 'simple', gfx: 'soft', preload: '0', skipCal: true,  note: 'smaller picture, simple street outside' },
  mid:  { scale: .72, outside: 'auto',   gfx: 'soft', preload: '0', skipCal: false, note: 'medium picture' },
  high: { scale: 1,   outside: 'auto',   gfx: 'auto', preload: '0', skipCal: false, note: 'full detail' }
}[tier];
const P = { id, label, tier, kind, code, preset: PRESET, fresh: false, scale: kind === 'tv' ? PRESET.scale : 0, skipCal: kind === 'tv' && PRESET.skipCal, forced: false };
if (q.get('scale') || q.get('soft') || q.get('gl')) P.skipCal = false;
try {
  const ver = id + ':' + tier + ':1';
  const get = k => localStorage.getItem(k);
  if (get('xvProfile') !== ver) {
    // new or changed device: fill in only the settings you have never chosen yourself
    if (kind === 'tv') {
      if (get('xvOutside') == null) localStorage.setItem('xvOutside', PRESET.outside);
      if (get('xvGfx') == null) localStorage.setItem('xvGfx', PRESET.gfx);
      if (get('xvPreload') == null) localStorage.setItem('xvPreload', PRESET.preload);
    }
    localStorage.setItem('xvProfile', ver);
    P.fresh = true;
  }
} catch (e) { }
window.xvProfile = P;
})();
