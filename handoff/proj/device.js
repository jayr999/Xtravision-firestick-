/* Xtra-Vision device detection and control glyphs.
   Works out whether the shop is running on a Fire TV (remote / D-pad), an iPhone or iPad (touch gestures),
   another touch device, or a computer (keyboard + mouse), and draws the matching control icons.
   Override: ?device=firetv|ios|android|desktop, or Settings > Controls shown (stored here, applied on reload). */
(function () {
'use strict';
const KEY = 'xvDevice';
const ua = navigator.userAgent || '';
const q = new URLSearchParams(location.search);
const read = () => { try { return localStorage.getItem(KEY) || 'auto'; } catch (e) { return 'auto'; } };

function detect() {
  if (window.FireTV || q.get('tv') === '1' || q.get('remote') === '1') return 'firetv';
  if (/\bAFT[A-Z0-9]*\b/.test(ua) || /Fire ?TV/i.test(ua)) return 'firetv';          // Fire TV sticks and cubes report AFT*
  if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';   // iPadOS poses as a Mac
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}
const wanted = q.get('device') || read();
const kind = ['firetv', 'ios', 'android', 'desktop'].includes(wanted) ? wanted : detect();
const LABEL = { firetv: 'Fire TV remote', ios: 'iPhone / iPad touch', android: 'Touch screen', desktop: 'Keyboard and mouse' };
const touch = kind === 'ios' || kind === 'android';

/* ---- glyphs: 24px, drawn with currentColor; the active part is gold ---- */
const svg = (body, cls = '') => `<svg class="dv ${cls}" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">${body}</svg>`;
const PLUS = 'M9 2.5h6V9h6.5v6H15v6.5H9V15H2.5V9H9z';
const dpad = arm => svg(
  `<path d="${PLUS}" fill="#0000" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>` +
  (arm === 'l' ? '<path class="hl" d="M2.5 9H9v6H2.5z"/>' : arm === 'r' ? '<path class="hl" d="M15 9h6.5v6H15z"/>' : '<circle class="hl" cx="12" cy="12" r="3.4"/>'), 'remote');
const backKey = () => svg('<circle cx="12" cy="12" r="9.3" fill="#0000" stroke="currentColor" stroke-width="1.4"/><path d="M8 10.5h6.2a2.8 2.8 0 0 1 0 5.6H10" fill="#0000" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M10.2 7.8 7.6 10.5l2.6 2.7" fill="#0000" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>', 'remote');
const swipe = dir => svg(                                              // finger dot + motion trail + arrowhead
  (dir < 0
    ? '<path d="M20 12H8.5M12 7.5 7.5 12l4.5 4.5" fill="#0000" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle class="hl" cx="19" cy="12" r="3"/>'
    : '<path d="M4 12h11.5M12 7.5l4.5 4.5-4.5 4.5" fill="#0000" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle class="hl" cx="5" cy="12" r="3"/>'), 'touch');
const tap = () => svg('<circle class="hl" cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="6.4" fill="#0000" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="12" r="9.6" fill="#0000" stroke="currentColor" stroke-width="1" opacity=".55"/>', 'touch');
const drag = () => svg('<circle class="hl" cx="12" cy="12" r="3"/><path d="M3.5 12h4M16.5 12h4M5.5 9.8 3.3 12l2.2 2.2M18.5 9.8l2.2 2.2-2.2 2.2" fill="#0000" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>', 'touch');
const kbd = t => `<kbd>${t}</kbd>`;

/* Everything the inspect screen needs, in this device's language. */
function inspect() {
  if (kind === 'firetv') return {
    left: dpad('l') + ' Turn', open: dpad('c') + ' Open case', right: 'Turn ' + dpad('r'),
    hint: `${dpad('l')}${dpad('r')} turn the case`,
    aria: { left: 'Turn case left (D-pad left)', right: 'Turn case right (D-pad right)' }
  };
  if (touch) return {
    left: swipe(-1) + ' Turn', open: tap() + ' Open case', right: 'Turn ' + swipe(1),
    hint: `${drag()} drag the case to turn it · ${tap()} tap Open case`,
    aria: { left: 'Turn case left', right: 'Turn case right' }
  };
  return {
    left: kbd('Q') + ' Turn', open: kbd('Enter') + ' Open case', right: 'Turn ' + kbd('E'),
    hint: `${drag()} drag or press ${kbd('Q')} ${kbd('E')} to turn · ${kbd('Esc')} back`,
    aria: { left: 'Turn case left (Q)', right: 'Turn case right (E)' }
  };
}
/* footer strip on the inspect screen and the key hints in the shop HUD */
function bar() {
  if (kind === 'firetv') return `<span>${dpad('l')}${dpad('r')} turn disc</span><span>${dpad('c')} open case</span><span>${backKey()} shelf</span>`;
  if (touch) return `<span>${drag()} drag to turn</span><span>${tap()} tap Open case</span><span>${swipe(-1)} Back button for shelf</span>`;
  return `<span>${kbd('Q')}${kbd('E')} turn disc</span><span>${kbd('Enter')} open case</span><span>${kbd('Esc')} shelf</span>`;
}
function hud() {
  if (kind === 'firetv') return `<span>${dpad('c')} walk</span><span>${dpad('c')} browse discs</span><span><kbd>◀◀ ▶▶</kbd> turn disc</span><span>${backKey()} store menu</span>`;
  if (touch) return `<span>${drag()} drag to look</span><span>Left stick: walk</span><span>${tap()} Select: browse discs</span><span>Menu: store menu</span>`;
  return `<span>${kbd('WASD')} walk</span><span>${kbd('Enter')} browse discs</span><span>${kbd('Q')}${kbd('E')} turn disc</span><span>${kbd('Esc')} store menu</span>`;
}
function override(v) { try { if (v === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, v); } catch (e) { } }

window.xvDevice = { kind, label: LABEL[kind], detected: detect(), touch, tv: kind === 'firetv', inspect, bar, hud, override, current: read, glyph: { dpad, backKey, swipe, tap, drag, kbd } };
document.documentElement.dataset.device = kind;
})();
