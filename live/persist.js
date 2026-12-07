/* Keeps every setting, account and pick across updates and restarts of the Fire TV app.
   The app's own storage (SharedPreferences, via xvNativePrefs) holds a copy of the page's local storage; anything the web side loses is put back at start. */
(function () {
  const N = window.xvNativePrefs; if (!N) return;
  const KEY = 'xvls'; let saved = {};
  try { const raw = N.get(KEY); if (raw) saved = JSON.parse(raw) } catch (e) {}
  try { for (const k in saved) if (localStorage.getItem(k) === null) localStorage.setItem(k, saved[k]) } catch (e) {}
  let t = 0;
  const SKIP = /^xv:v3:(artOk|artless2|tmdbChecked|tmdbStock|tmdbMetaV2|shelfCacheV3|genreIndexV1)$/;   // caches the shop can fetch again: not worth copying every time something changes
  const snap = () => { try { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), v = localStorage.getItem(k); if (v != null && v.length < 300000 && !SKIP.test(k)) o[k] = v } N.set(KEY, JSON.stringify(o)) } catch (e) {} };
  // busy keys (crash note every 2s, walking position every 1.5s) are copied with everything else when the app is closed or paused, but never trigger a copy of their own:
  // copying all of local storage every few seconds was a steady drain on a Fire Stick
  const QUIET = { xvRun: 1, xvPos: 1 }; let lastSnap = 0;
  const sched = () => { clearTimeout(t); t = setTimeout(() => { lastSnap = Date.now(); snap() }, Math.max(4000, 20000 - (Date.now() - lastSnap))) };
  const P = Storage.prototype, si = P.setItem, ri = P.removeItem, ci = P.clear;
  P.setItem = function (k, v) { si.call(this, k, v); if (this === localStorage && !QUIET[k]) sched() };
  P.removeItem = function (k) { ri.call(this, k); if (this === localStorage) sched() };
  P.clear = function () { ci.call(this); if (this === localStorage) sched() };
  addEventListener('pagehide', snap);
  document.addEventListener('visibilitychange', () => { if (document.hidden) snap() });
  setTimeout(snap, 3000);
})();
