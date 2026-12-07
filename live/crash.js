/* Crash diagnostics. While the shop runs it notes what it is doing every couple of seconds.
   A clean exit (Home, Back-hold, pause) stamps the note as finished. If the next launch finds a note that was never finished,
   the last run ended in a crash and a report opens by itself explaining the likely cause and how to get a smoother frame rate. */
(function () {
  'use strict';
  const KEY = 'xvRun', ls = (() => { try { return window.localStorage } catch (e) { return null } })();
  const get = k => { try { return ls.getItem(k) } catch (e) { return null } }, set = (k, v) => { try { ls.setItem(k, v) } catch (e) {} };
  let prev = null;
  try { const raw = get(KEY); if (raw) prev = JSON.parse(raw) } catch (e) {}
  // SAFE MODE: one switch that makes the shop as light as it can be. It is applied while the app runs and never rewrites your own settings,
  // so turning it off puts everything back exactly as you had it. It switches itself on after a crash while loading or two unexpected closes in a row.
  let safe = get('xvSafe') === '1', autoSafe = false, why = get('xvSafeWhy') || '';
  try {
    const q = new URLSearchParams(location.search).get('safe');
    if (q === '1') { safe = true; set('xvSafe', '1'); set('xvSafeWhy', 'You asked for it.'); why = 'You asked for it.' }
    if (q === '0') { safe = false; set('xvSafe', '0'); set('xvStrikes', '0'); why = '' }
    const unclean = prev && !prev.clean && prev.t && Date.now() - prev.t < 864e5;
    let strikes = Number(get('xvStrikes') || 0);
    if (unclean) strikes++; else if (prev) strikes = 0;
    set('xvStrikes', String(strikes));
    // Phones and computers close pages without any warning (swipe away, tap X), so a missing 'clean exit' means nothing there: automatic safe mode is for the Fire TV only.
    const tv = !!window.FireTV || /AFT[A-Z0-9]+|Fire ?TV/i.test(navigator.userAgent || '') || /[?&](tv|remote)=1/.test(location.search);
    if (!tv && safe && get('xvSafe') === '1' && !/^You (turned it on|asked for it)/.test(why)) { safe = false; set('xvSafe', '0'); set('xvStrikes', '0'); why = ''; set('xvSafeWhy', '') }
    if (!tv) { strikes = 0; set('xvStrikes', '0') }
    // automatic safe mode is a stop-gap, not a setting: it used to stay on for good after one memory kill while loading, leaving the stick
    // locked at 30 fps with no box art. It now clears after a clean run of a couple of minutes (and once with this update). Safe mode you turned on yourself stays.
    const mine = /^You (turned it on|asked for it)/.test(why);
    if (safe && !mine && (get('xvSafeV2') !== '1' || (prev && prev.clean && (prev.up || 0) >= 120))) { safe = false; set('xvSafe', '0'); set('xvStrikes', '0'); set('xvSafeWhy', ''); why = ''; strikes = 0 }
    set('xvSafeV2', '1');
    if (tv && !safe && unclean && (prev.phase === 'loading' || strikes >= 2)) {
      safe = autoSafe = true; why = prev.phase === 'loading' ? 'The app closed while the shop was loading.' : 'The app closed unexpectedly twice in a row.';
      set('xvSafe', '1'); set('xvSafeWhy', why);
    }
  } catch (e) {}
  window.xvSafe = safe; window.xvSafeWhy = why;
  // box art was only switched off automatically: if the last run then ended cleanly, try the pictures again
  try { if (get('xvNoArt') === '1' && get('xvNoArtAuto') !== '0' && prev && prev.clean && !safe) { set('xvNoArt', '0') } } catch (e) {}
  window.xvNoArt = get('xvNoArt') === '1' || safe; window.xvAutoSafe = autoSafe;
  const startT = Date.now();
  const rec = { stage: 'start', t: startT, ua: navigator.userAgent, phase: 'loading', screen: 'loading', clean: 0, errors: [], gpu: null, gpuFrames: 0, size: null, ms: 0, heapMB: 0, fps: 0, pre: get('xvPreload') === '1' ? 1 : 0, gfx: get('xvGfx') || 'auto', out: get('xvOutside') || 'auto', up: 0, sess: 0 };
  // ---- crash log: a trail of what was happening, saved every 2 s; after an unclean exit it becomes a crash-log entry
  // together with Android's own reason for the exit (low memory, crash, not responding...), for analysis.
  const crumbs = [];
  window.xvCrumb = s => { try { crumbs.push(Math.round((Date.now() - startT) / 1000) + 's ' + String(s).slice(0, 70)); if (crumbs.length > 30) crumbs.shift(); rec.crumbs = crumbs.slice() } catch (e) {} };
  try {
    const unclean = prev && !prev.clean && prev.t && Date.now() - prev.t < 7 * 864e5;
    if (unclean && window.FireTV) {
      let native = null; try { const r = window.prompt('xv:exits', ''); if (r) native = JSON.parse(r) } catch (e) {}
      prev.native = native;
      const log = (() => { try { return JSON.parse(get('xvCrashLog') || '[]') } catch (e) { return [] } })();
      const ex = native && native.exits && native.exits[0];
      log.push({ when: new Date(prev.t).toISOString(), upSec: prev.up, stage: prev.stage, phase: prev.phase, screen: prev.screen, pos: prev.pos, zone: prev.zone, facing: prev.facing,
        fps: prev.fps, drawMs: prev.ms, render: prev.size, gpu: prev.gpu, gpuFrames: prev.gpuFrames, heapMB: prev.heapMB, covers: prev.art, detail: prev.cfg, lock: prev.lock,
        errors: prev.errors, trail: prev.crumbs, android: ex ? { reason: ex.reason, desc: ex.desc, pssMB: ex.pssMB, rssMB: ex.rssMB, at: new Date(ex.t).toISOString() } : null,
        renderer: native && native.renderer || null, deviceFreeMB: native && native.availMB, deviceLowMem: native && native.lowMem });
      while (log.length > 10) log.shift();
      set('xvCrashLog', JSON.stringify(log));
    }
  } catch (e) {}
  let frames = 0, f0 = 0, t0 = performance.now(), fpsEma = 0;
  (function pump() { frames++; requestAnimationFrame(pump) })();
  const note = () => {
    try {
      const now = performance.now(), n = frames - f0; if (now - t0 > 500) { const v = n * 1000 / (now - t0); fpsEma = fpsEma ? fpsEma * .7 + v * .3 : v; f0 = frames; t0 = now }
      rec.up = Math.round((Date.now() - startT) / 1000); rec.fps = Math.round(fpsEma);
      const w = window.shopWorld; if (w) { rec.gpu = w.gpu ? !!w.gpu() : null; rec.gpuFrames = w.glFrames ? w.glFrames() : 0; rec.size = w.buffer ? w.buffer() : null; rec.ms = Math.round((window.__xvMs || 0) * 10) / 10 }
      if (window.xvScreen) rec.screen = window.xvScreen();
      if (window.__xvCache) { const k = window.__xvCache(); rec.cacheMB = k[0]; rec.cacheN = k[1] }
      if (performance.memory) rec.heapMB = Math.round(performance.memory.usedJSHeapSize / 1048576);
      if (w && w.p) { rec.pos = [+w.p.x.toFixed(1), +w.p.y.toFixed(1)]; rec.zone = w.p.zone || ''; rec.facing = w.p.hit ? w.p.hit.kind + (w.p.hit.m ? ': ' + w.p.hit.m.title : '') : '' }
      if (w && w.artDebug) { const d = w.artDebug(); rec.art = { queued: d.queued, loading: d.busy, ready: d.shrunk } }
      try { rec.cfg = JSON.parse(get('xv:v3:config') || '{}').detail || ''; rec.lock = get('xvLock') || 'auto' } catch (e) {}
      if (window.xvTest && window.xvTest.screen) rec.screen = window.xvTest.screen();
      rec.clean = 0; set(KEY, JSON.stringify(rec));
    } catch (e) {}
  };
  const finish = () => { try { note(); rec.clean = 1; set(KEY, JSON.stringify(rec)) } catch (e) {} };
  addEventListener('error', e => { try { rec.errors.push(String(e.message || e).slice(0, 160)); if (rec.errors.length > 3) rec.errors.shift() } catch (x) {} });
  addEventListener('unhandledrejection', e => { try { rec.errors.push('promise: ' + String((e.reason && e.reason.message) || e.reason).slice(0, 140)); if (rec.errors.length > 3) rec.errors.shift() } catch (x) {} });
  addEventListener('pagehide', finish);
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); else { rec.clean = 0; note() } });
  setInterval(note, 2000); note();

  function specs() {
    const s = {};
    const ua = navigator.userAgent;
    const m = ua.match(/Android ([\d.]+)/), mod = ua.match(/;\s*([A-Za-z0-9_\- ]+) Build/), cr = ua.match(/Chrome\/([\d.]+)/);
    s.android = m ? m[1] : '?'; s.model = mod ? mod[1].trim() : '?'; s.webview = cr ? cr[1] : '?';
    s.cores = navigator.hardwareConcurrency || '?'; s.ram = navigator.deviceMemory ? navigator.deviceMemory + ' GB' : '?';
    s.screen = (screen.width || '?') + '×' + (screen.height || '?') + ' @' + (window.devicePixelRatio || 1) + 'x'; s.window = innerWidth + '×' + innerHeight;
    if (performance.memory) s.heapLimit = Math.round(performance.memory.jsHeapSizeLimit / 1048576) + ' MB';
    try {
      if (!/[?&]gpuinfo=1/.test(location.search)) throw 'skip';   // creating a graphics context just to read its name crashed the page on the Fire Stick, so it is not done unless asked for
      const c = document.createElement('canvas'), gl = c.getContext('webgl') || c.getContext('experimental-webgl');
      if (gl) { const e = gl.getExtension('WEBGL_debug_renderer_info'); s.gpu = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); s.gl = gl.getParameter(gl.VERSION); s.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE); s.units = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS); const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); s.highp = hp && hp.precision > 0 ? 'yes' : 'no'; const l = gl.getExtension('WEBGL_lose_context'); if (l) l.loseContext() }
      else s.gpu = 'WebGL not available';
    } catch (e) { s.gpu = e === 'skip' ? 'not probed (it can crash this device)' : 'WebGL error' }
    s.fire = /AFT|Fire/i.test(ua) ? 'Fire TV device' : 'not detected as Fire TV';
    return s;
  }
  function specLines(s) {
    return ['Device: ' + s.model + ' (' + s.fire + ')', window.xvProfile ? 'Detected as: ' + window.xvProfile.label + ' · tuned for ' + window.xvProfile.tier + ' power (' + window.xvProfile.preset.note + ')' : '', 'Android: ' + s.android + ' · Web engine: Chrome ' + s.webview, 'Processor cores: ' + s.cores + ' · Memory: ' + s.ram + (s.heapLimit ? ' · Page memory limit: ' + s.heapLimit : ''),
      'Screen: ' + s.screen + ' (window ' + s.window + ')', 'Graphics chip: ' + s.gpu + (s.gl ? ' · ' + s.gl : ''), s.maxTex ? 'Largest texture: ' + s.maxTex + ' · Texture units: ' + s.units + ' · High precision shaders: ' + s.highp : ''].filter(Boolean);
  }
  function explain(r) {
    const why = [], tips = [];
    const mb = r.heapMB || 0;
    const ex = r.native && r.native.exits && r.native.exits[0];   // Android's own record of why the app stopped
    if (ex) why.push('Android says the app stopped because of: ' + ex.reason + (ex.pssMB ? ' (it was using ' + ex.pssMB + ' MB)' : '') + '.' + (r.native.lowMem ? ' The stick was low on memory.' : ''));
    if (r.phase === 'loading' || r.screen === 'loading') {
      if (window.xvAutoSafe) why.push('Safe mode switched itself on so the shop can start: smallest picture, simple street, no box-art pictures (drawn covers instead) and a steady 30 frames a second. Your own settings are untouched. Turn Safe mode off in Settings once it runs well.');
      why.push('The app closed while it was still loading the shop' + (r.stage ? ' (last step reached: "' + r.stage + '")' : '') + '. On a Fire Stick the shop can take a minute or two to build, so closing early can look like a freeze.');
      if (r.pre) why.push('"Load all box art before I enter" was on. It loads every poster at once, which uses a lot of memory on a Fire Stick.');
      tips.push('Set Settings → Box art loading to "Load as I walk".');
    } else if (r.gpu && r.gpuFrames < 400) {
      why.push('The app closed within a few seconds of starting the GPU graphics (' + (r.gpuFrames || 0) + ' frames drawn).');
      why.push('That usually means this stick ran out of video memory or its graphics driver gave up.');
      tips.push('Set Settings → Graphics to "Software". The next launch has already switched to it for you.');
    }
    if (mb > 300) why.push('Memory use was high (' + mb + ' MB in the page). Fire Sticks close apps that use too much memory.');
    if (r.errors && r.errors.length) why.push('The last error the app saw: "' + r.errors[r.errors.length - 1] + '".');
    if (r.fps && r.fps < 24) why.push('It was running slowly before it closed (about ' + r.fps + ' fps), which makes a crash more likely.');
    if (!why.length) why.push('The app closed without an error message. On a Fire Stick that almost always means the system shut it down to free memory.');
    tips.push('Settings → Render detail → "Performance" draws the shop at a lower resolution for a much higher frame rate.');
    tips.push('Settings → Outside the window → "Simple and fast" saves about a third of the work when you face the street.');
    tips.push('Settings → FPS counter → "Show in the top right" lets you see which setting helps.');
    tips.push('Settings → Graphics: try both "GPU" and "Software" and keep whichever reads the higher fps.');
    tips.push('Restart the stick now and then and close other apps. A Fire Stick has very little memory to share.');
    return { why, tips };
  }
  function style() {
    if (document.getElementById('xvCrashCss')) return;
    const s = document.createElement('style'); s.id = 'xvCrashCss';
    s.textContent = '#xvCrash{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;background:rgba(5,7,10,.88);font-family:Inter,system-ui,sans-serif;color:#f4efe0}' +
      '#xvCrash .box{width:min(92vw,880px);max-height:92vh;overflow:auto;background:#161a21;border:2px solid #c9a247;border-radius:10px;padding:clamp(16px,3vmin,34px);box-shadow:0 18px 60px #000}' +
      '#xvCrash h2{margin:0 0 6px;font-size:clamp(22px,4vmin,40px);color:#f0c75c}#xvCrash h3{margin:16px 0 6px;font-size:clamp(15px,2.4vmin,24px);color:#f0c75c}' +
      '#xvCrash p,#xvCrash li{font-size:clamp(14px,2.3vmin,23px);line-height:1.35;margin:.3em 0}#xvCrash ul{padding-left:1.2em;margin:0}' +
      '#xvCrash .stat{font:600 clamp(12px,1.9vmin,19px)/1.4 ui-monospace,Menlo,monospace;color:#b9b19a;margin-top:12px}' +
      '#xvCrash .row{display:flex;gap:12px;flex-wrap:wrap;margin-top:18px}#xvCrash button{font:700 clamp(15px,2.4vmin,24px) inherit;padding:.7em 1.1em;border-radius:6px;border:2px solid #6b5a2e;background:#232832;color:#f4efe0;cursor:pointer}' +
      '#xvCrash button.main{background:#f0c75c;color:#1a1405;border-color:#f0c75c}#xvCrash button:focus{outline:3px solid #fff;outline-offset:2px}';
    document.head.appendChild(s);
  }
  function show(r, info) {
    style();
    const ex = explain(r), d = document.createElement('div'); d.id = 'xvCrash'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-label', 'Crash report');
    const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const when = new Date(r.t).toLocaleString();
    d.innerHTML = '<div class="box"><h2>' + (info ? 'Device info' : 'The app closed unexpectedly') + '</h2><p>' + (info ? 'What this device is and how the game is running on it right now.' : 'Last time (' + esc(when) + ') Xtravision stopped after ' + (r.up || 0) + ' seconds.') + '</p>' +
      (info ? '' : '<h3>What went wrong</h3><ul>' + ex.why.map(w => '<li>' + esc(w) + '</li>').join('') + '</ul>') +
      '<h3>How to get a smoother frame rate</h3><ul>' + ex.tips.map(w => '<li>' + esc(w) + '</li>').join('') + '</ul>' +
      '<h3>This device</h3><div class="stat">' + specLines(specs()).map(esc).join('<br>') + '</div><div class="stat">Screen: ' + esc(r.screen) + ' · Graphics: ' + (r.gpu ? 'GPU' : 'Software') + ' · Picture: ' + (r.size ? r.size[0] + '×' + r.size[1] : '?') + ' · Speed: ' + (r.fps || '?') + ' fps · Memory: ' + (r.heapMB || '?') + ' MB</div>' +
      '<div class="row"><button class="main" id="xcSafe">Apply the safe settings</button><button id="xcClose">Close</button></div></div>';
    document.body.appendChild(d);
    const btns = [d.querySelector('#xcSafe'), d.querySelector('#xcClose')];
    const close = () => { d.remove(); document.removeEventListener('keydown', keys, true); try { document.querySelector('canvas#view')?.focus() } catch (e) {} };
    d.querySelector('#xcClose').onclick = close;
    d.querySelector('#xcSafe').onclick = () => {
      set('xvPreload', '0'); set('xvOutside', 'simple'); if (r.gpu && r.gpuFrames < 400) set('xvGfx', 'soft');
      try { const c = JSON.parse(get('xv:v3:config') || '{}'); c.detail = 'lite'; set('xv:v3:config', JSON.stringify(c)) } catch (e) {}
      d.querySelector('.box').innerHTML = '<h2>Settings applied</h2><p>Restarting the shop with the safe settings…</p>'; setTimeout(() => location.reload(), 900);
    };
    const keys = e => {
      const k = e.key, isBack = ['Escape', 'Backspace', 'Back', 'GoBack', 'BrowserBack'].includes(k);   // the remote's Back button arrives as Escape
      if (!isBack && !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' '].includes(k)) { e.stopPropagation(); return }
      e.stopPropagation();
      if (isBack) { e.preventDefault(); close(); return }
      const i = btns.indexOf(document.activeElement);
      const bx = d.querySelector('.box');
      if (k === 'ArrowRight') { e.preventDefault(); btns[Math.min(btns.length - 1, i + 1)].focus({ preventScroll: true }) }
      else if (k === 'ArrowLeft') { e.preventDefault(); btns[Math.max(0, i - 1)].focus({ preventScroll: true }) }
      else if (k === 'ArrowDown') { e.preventDefault(); bx.scrollBy(0, 140) }
      else if (k === 'ArrowUp') { e.preventDefault(); bx.scrollBy(0, -140) }
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); (document.activeElement.click || (() => {})).call(document.activeElement) }
    };
    document.addEventListener('keydown', keys, true);
    btns[0].focus({ preventScroll: true });
  }
  function showSpecs() {
    show({ t: Date.now(), up: Math.round((Date.now() - startT) / 1000), screen: rec.screen, gpu: rec.gpu, gpuFrames: rec.gpuFrames, size: rec.size, fps: rec.fps, heapMB: rec.heapMB, errors: rec.errors, phase: rec.phase, pre: rec.pre }, true);
  }
  window.xvStage = s => { try { rec.stage = String(s).slice(0, 60); rec.clean = 0; set(KEY, JSON.stringify(rec)) } catch (e) {} };
  window.xvCrash = {
    specs: showSpecs,
    ready() { rec.phase = 'shop'; note() },
    report() {
      if (!window.XV_OWNER) return;   /* the report is for the owner's stick only; everyone else still gets the silent safe-mode protection */
      if (!prev || prev.clean || !prev.t || Date.now() - prev.t > 7 * 864e5) return;
      const r = prev; prev = null; show(r);
    },
    last: () => rec
  };
})();
