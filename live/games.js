/* Xtra-Vision arcade: spinning-top battles, coin flip and a claw machine with
   real momentum. Everything is drawn here on a 2D canvas with a small fake
   perspective camera, because the shop already owns the WebGL context. */
(() => {
'use strict';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const posters = new Map();

function poster(m) {
  const key = m?.poster || m?.localPoster || m?.title || 'x';
  if (!posters.has(key)) {
    const img = new Image();
    img.decoding = 'async';
    img.src = m?.poster || m?.localPoster || '';
    img.__ready = false;
    img.onload = () => { img.__ready = true; };
    img.onerror = () => { img.__ready = false; };
    posters.set(key, img);
  }
  return posters.get(key);
}

/* A round "disc" print of the film, used as the top face of a bey and the
   face of the coin. Spokes make the spin readable. */
const discs = new Map();
function disc(m, size = 256) {
  const key = `${m?.poster || m?.localPoster || m?.title}|${size}`;
  if (discs.has(key)) { const d = discs.get(key); if (!d.__blank || !poster(m).__ready) return d; }
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  const r = size / 2;
  x.fillStyle = '#141a22'; x.beginPath(); x.arc(r, r, r, 0, TAU); x.fill();
  const img = poster(m);
  x.save(); x.beginPath(); x.arc(r, r, r * .93, 0, TAU); x.clip();
  if (img.__ready) x.drawImage(img, r - r * .93, r - r * .93, r * 1.86, r * 1.86);
  else { const g = x.createLinearGradient(0, 0, size, size); g.addColorStop(0, '#37415a'); g.addColorStop(1, '#191d27'); x.fillStyle = g; x.fillRect(0, 0, size, size); }
  const sh = x.createLinearGradient(0, 0, 0, size);
  sh.addColorStop(0, '#ffffff20'); sh.addColorStop(.55, '#00000018'); sh.addColorStop(1, '#0000008c');
  x.fillStyle = sh; x.fillRect(0, 0, size, size);
  x.restore();
  x.strokeStyle = '#c9a860'; x.lineWidth = size * .028; x.beginPath(); x.arc(r, r, r * .93, 0, TAU); x.stroke();
  x.strokeStyle = '#f2e2b066'; x.lineWidth = size * .012;
  for (let i = 0; i < 6; i++) {
    x.beginPath(); x.moveTo(r, r);
    const a = i / 6 * TAU;
    x.lineTo(r + Math.cos(a) * r * .9, r + Math.sin(a) * r * .9); x.stroke();
  }
  x.fillStyle = '#0e1218'; x.beginPath(); x.arc(r, r, r * .13, 0, TAU); x.fill();
  x.strokeStyle = '#e6c47c'; x.lineWidth = size * .02; x.beginPath(); x.arc(r, r, r * .13, 0, TAU); x.stroke();
  c.__blank = !img.__ready; discs.set(key, c);   /* a print made before the poster arrived is redone once it has (it used to stay blank for good) */
  return c;
}

/* claw cases are redrawn every frame as many thin strips; shrink each poster once so those draws stay cheap */
const SMALLP = new WeakMap();
function smallPoster(img) {
  let c = SMALLP.get(img);
  if (c) return c;
  const w0 = img.naturalWidth || img.width || 200, h0 = img.naturalHeight || img.height || 300, k = Math.min(1, 150 / w0);
  try {
    c = document.createElement('canvas'); c.width = Math.max(8, Math.round(w0 * k)); c.height = Math.max(8, Math.round(h0 * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  } catch (e) { c = img; }
  SMALLP.set(img, c); return c;
}

function frame(canvas) {
  const dpr = Math.min(window.FireTV ? 1 : 2, window.devicePixelRatio || 1);
  const r = canvas.getBoundingClientRect();
  const w = Math.max(240, Math.round(r.width)), h = Math.max(180, Math.round(r.height));
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  }
  const x = canvas.getContext('2d');
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { x, w, h };
}

const live = new Map();
function stop(canvas) {
  const h = live.get(canvas);
  if (h) { cancelAnimationFrame(h); live.delete(canvas); }
}
function loop(canvas, tick) {
  stop(canvas);
  let prev = performance.now();
  const run = t => {
    if (!canvas.isConnected) { live.delete(canvas); return }
    const dt = clamp((t - prev) / 1000, 0, .05); prev = t;
    tick(dt, t);
    live.set(canvas, requestAnimationFrame(run));
  };
  live.set(canvas, requestAnimationFrame(run));
}

/* ---------------------------------------------------------------- bey battle */
function battle(canvas, opts) {
  const films = opts.films;
  const power = [clamp(opts.power?.[0] ?? .78, .35, 1), clamp(opts.power?.[1] ?? .78, .35, 1)];
  const R = 1;                       // arena radius, world units
  const rad = .105;                  // bey radius
  const RIP = 1.95, DROP = .32, LOCK = .5;      // ripcord wind-up, then the drop into the bowl
  const TINT = ['#ffb35c', '#8fd3ff'];
  const tops = films.map((m, i) => ({
    m, i, x: i ? .34 : -.34, z: 0, vx: 0, vz: 0,
    angle: Math.random() * TAU, spin: 1, alive: true, tilt: 0, hits: 0,
    dir: i ? -1 : 1, clash: 0, wall: 0, omega: 0, glow: 1
  }));
  const parts = [], rings = [], flames = [], bolts = [], flashes = [], ripFx = [];
  let t0 = 0, over = false, winner = null, launched = false, shake = 0, lockFired = false, ripLast = 0;
  const fireAcc = [0, 0], sfx = (n, a, b) => { try { opts.sfx?.(n, a, b) } catch {} }, sfxDone = {};
  const TV = !!window.FireTV, heads = [];
  function head(row) { if (heads[row]) return heads[row]; const c = document.createElement('canvas'); c.width = c.height = 20; const d = c.getContext('2d'); d.fillStyle = OUTL; d.beginPath(); d.arc(10, 10, 9, 0, TAU); d.fill(); d.fillStyle = row ? '#2b1668' : '#3a1d8a'; d.beginPath(); d.arc(10, 10, 7, 0, TAU); d.fill(); return heads[row] = c; }
  /* the stadium (floor glow, pedestal, wall, rim, hex floor, bullseye, launch arcs) never changes during a fight: painted once per size */
  let dishC = null, dishK = 0;
  function dish(S) {
    const k = Math.round(S); if (dishC && dishK === k) return dishC; dishK = k;
    const ox = 1.7 * S + 4, oy = .7 * S + 4, c = document.createElement('canvas'); c.width = Math.ceil(3.4 * S + 8); c.height = Math.ceil(2 * S + 8);
    const x = c.getContext('2d'); x.translate(ox, oy); x.scale(1, .58);
    const ug = x.createRadialGradient(0, S * .5, S * .3, 0, S * .5, S * 1.7); ug.addColorStop(0, 'rgba(120,255,240,.35)'); ug.addColorStop(1, 'rgba(120,255,240,0)'); x.fillStyle = ug; x.beginPath(); x.arc(0, S * .5, S * 1.7, 0, TAU); x.fill();
    x.fillStyle = OUTL; x.beginPath(); x.ellipse(0, S * .52, S * .95, S * .5, 0, 0, TAU); x.fill();
    x.fillStyle = '#242a40'; x.beginPath(); x.ellipse(0, S * .46, S * .88, S * .44, 0, 0, TAU); x.fill();
    const D = S * .3, wl = x.createLinearGradient(-S * 1.2, 0, S * 1.2, 0); wl.addColorStop(0, '#171b2c'); wl.addColorStop(.35, '#6a7596'); wl.addColorStop(.6, '#38405c'); wl.addColorStop(1, '#0f1220');
    x.fillStyle = OUTL; x.beginPath(); x.ellipse(0, D + 4, S * 1.2, S * 1.2, 0, 0, TAU); x.fill();
    x.fillStyle = wl; x.beginPath(); x.ellipse(0, D, S * 1.16, S * 1.16, 0, 0, TAU); x.fill(); x.fillRect(-S * 1.16, 0, S * 2.32, D);
    x.fillStyle = 'rgba(255,255,255,.13)'; for (let i = -5; i <= 5; i++) x.fillRect(i * S * .22 - 2, 4, 4, D - 4);
    x.fillStyle = '#2a2f45'; x.strokeStyle = OUTL; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, S * 1.16, 0, TAU); x.fill(); x.stroke();
    const rimG = x.createLinearGradient(0, -S, 0, S); rimG.addColorStop(0, '#f1f6ff'); rimG.addColorStop(.5, '#8a96ad'); rimG.addColorStop(1, '#3d4660');
    x.fillStyle = rimG; x.beginPath(); x.arc(0, 0, S * 1.1, 0, TAU); x.fill(); x.stroke();
    const flo = x.createRadialGradient(0, -S * .1, S * .1, 0, 0, S); flo.addColorStop(0, '#5ec0ff'); flo.addColorStop(.7, '#2a7fe8'); flo.addColorStop(1, '#1b46b0');
    x.fillStyle = flo; x.beginPath(); x.arc(0, 0, S, 0, TAU); x.fill(); x.stroke();
    x.save(); x.beginPath(); x.arc(0, 0, S, 0, TAU); x.clip();
    x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 1.4; const hs = S * .17;
    for (let r = -7; r <= 7; r++) for (let q = -8; q <= 8; q++) { const hx = hs * 1.5 * q, hy = hs * Math.sqrt(3) * (r + (q & 1) * .5); x.beginPath(); for (let k2 = 0; k2 < 6; k2++) { const an = k2 / 6 * TAU; x[k2 ? 'lineTo' : 'moveTo'](hx + Math.cos(an) * hs, hy + Math.sin(an) * hs); } x.closePath(); x.stroke(); }
    x.restore();
    { const sl = x.createRadialGradient(0, S * .14, S * .6, 0, 0, S); sl.addColorStop(0, 'rgba(0,10,50,0)'); sl.addColorStop(.8, 'rgba(0,10,50,.28)'); sl.addColorStop(1, 'rgba(0,10,50,.6)'); x.fillStyle = sl; x.beginPath(); x.arc(0, 0, S, 0, TAU); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, S * .93, Math.PI * 1.12, Math.PI * 1.88); x.stroke(); }
    for (const [rr, col] of [[.5, '#ffd23a'], [.34, '#ff4f6a'], [.18, '#fff6dc']]) { x.fillStyle = col; x.strokeStyle = OUTL; x.lineWidth = 3.5; x.beginPath(); x.arc(0, 0, S * rr, 0, TAU); x.fill(); x.stroke(); }
    for (let k2 = 0; k2 < 2; k2++) { x.strokeStyle = TINT[k2]; x.lineWidth = 7; x.beginPath(); x.arc(0, 0, S * .86, k2 ? -.55 : Math.PI - .55, k2 ? .55 : Math.PI + .55); x.stroke(); x.strokeStyle = OUTL; x.lineWidth = 2; x.stroke(); }
    return dishC = { c, ox, oy };
  }

  function sparks(t, n) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * TAU, sp = .35 + Math.random() * 1.05;
      parts.push({ x: t.x, z: t.z, y: .05, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: .5 + Math.random() * .9,
        life: .28 + Math.random() * .4, max: .7, c: Math.random() < .55 ? TINT[t.i] : '#fff6dc' });
    }
  }
  function ring(x, z, big) { rings.push({ x, z, r: .04, life: big ? .6 : .38, max: big ? .6 : .38, big }); if (big) flashes.push({ x, z, life: .3, max: .3 }); }
  function bolt(ax, az, bx, bz, col, life = .2) { bolts.push({ ax, az, bx, bz, col, life, max: life, seed: Math.random() * 999 }); }
  function arcs(x0, z0, n, col, len = .5) { for (let k = 0; k < n; k++) { const a = Math.random() * TAU, l = len * (.5 + Math.random() * .7); bolt(x0, z0, x0 + Math.cos(a) * l, z0 + Math.sin(a) * l * .8, col, .14 + Math.random() * .16); } }
  function fireBurst(x0, z0, n, col) { for (let k = 0; k < n; k++) { const a = Math.random() * TAU, sp = .45 + Math.random() * 1.3; flames.push({ x: x0, z: z0, y: .04, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp * .8, vy: .3 + Math.random() * .9, life: .4 + Math.random() * .45, max: .85, r: .04 + Math.random() * .05, i: col }); } }

  function launch() {
    tops.forEach(t => {
      // Angled launches, so the two tops orbit the bowl and keep meeting.
      const aim = (.10 + Math.random() * .22) * (t.i ? 1 : -1);
      const v = .58 + .95 * power[t.i];
      t.vx = -t.dir * v * Math.cos(aim);
      t.vz = v * Math.sin(aim);
      t.omega = (9 + 12 * power[t.i]) * t.dir;
      t.spin = .62 + .38 * power[t.i];
      t.glow = 1;
      sparks(t, 14);
    });
    shake = .5; ring(0, 0, true); sfx('launch');
    tops.forEach(t => { fireBurst(t.x, t.z, 18, t.i); arcs(t.x, t.z, 3, 2, .6); });
  }

  function step(dt) {
    t0 += dt;
    shake = Math.max(0, shake - dt * 2.3);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt; p.x += p.vx * dt; p.z += p.vz * dt;
      p.vy -= dt * 2.6; p.y = Math.max(0, p.y + p.vy * dt); p.vx *= .96; p.vz *= .96;
      if (p.life <= 0) parts.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i]; r.life -= dt; r.r += dt * (r.big ? 3.2 : 2.2);
      if (r.life <= 0) rings.splice(i, 1);
    }
    for (let i = flames.length - 1; i >= 0; i--) { const f = flames[i]; f.life -= dt; f.x += f.vx * dt; f.z += f.vz * dt; f.y += f.vy * dt; f.vx *= .95; f.vz *= .95; f.vy *= .97; if (f.life <= 0) flames.splice(i, 1); }
    for (let i = bolts.length - 1; i >= 0; i--) { bolts[i].life -= dt; if (bolts[i].life <= 0) bolts.splice(i, 1); }
    for (let i = flashes.length - 1; i >= 0; i--) { flashes[i].life -= dt; if (flashes[i].life <= 0) flashes.splice(i, 1); }
    for (const t of tops) t.glow = Math.max(0, t.glow - dt * 2.2);
    // The ripcord wind-up: beys scream in the launchers, then drop in.
    if (t0 < RIP) {
      if (t0 >= LOCK && !sfxDone.lock) { sfxDone.lock = 1; sfx('lock') }
      if (t0 >= LOCK + .15 && !sfxDone.pull) { sfxDone.pull = 1; sfx('ripPull') }
      if (t0 >= RIP - .35 && !sfxDone.snap) { sfxDone.snap = 1; sfx('ripSnap') }
      for (const t of tops) { t.angle += dt * (14 + 22 * power[t.i]) * t.dir; }
      return
    }
    if (!launched) { launched = true; launch() }
    for (const t of tops) {
      if (!t.alive) continue;
      t.x += t.vx * dt; t.z += t.vz * dt;
      const damp = Math.exp(-.52 * dt);
      t.vx *= damp; t.vz *= damp;
      // Keep them circling the bowl and hunting each other, the way two real
      // tops trade hits instead of drifting apart for the whole round.
      const pull = .6 * (.3 + t.spin);
      t.vx -= t.x * pull * dt; t.vz -= t.z * pull * dt;
      const o = tops[t.i ? 0 : 1], ox = o.x - t.x, oz = o.z - t.z, od = Math.hypot(ox, oz) || 1;
      const seek = (.42 + t.spin) * 1.3;
      t.vx += ox / od * seek * dt; t.vz += oz / od * seek * dt;
      t.angle += t.omega * dt * (.35 + t.spin);
      fireAcc[t.i] += dt * (22 * t.spin + 6);
      while (fireAcc[t.i] >= 1) { fireAcc[t.i]--; flames.push({ x: t.x - t.vx * .03 + (Math.random() - .5) * .04, z: t.z - t.vz * .03 + (Math.random() - .5) * .04, y: .04 + Math.random() * .05, vx: -t.vx * .12 + (Math.random() - .5) * .25, vz: -t.vz * .12 + (Math.random() - .5) * .25, vy: .3 + Math.random() * .5, life: .28 + Math.random() * .25, max: .53, r: .032 + Math.random() * .03, i: t.i }); }
      t.spin -= dt * (.062 + .035 * (1 - power[t.i]));
      if (Math.random() < dt * 5 * t.spin) arcs(t.x, t.z, 1, t.i, .22);
      if (t.spin < .34) t.tilt = lerp(t.tilt, (1 - t.spin) * .6, dt * 3.4);
      const d = Math.hypot(t.x, t.z), lim = R - rad;
      if (d > lim) {
        const nx = t.x / d, nz = t.z / d, dot = t.vx * nx + t.vz * nz;
        const speed = Math.hypot(t.vx, t.vz);
        t.vx -= 2 * dot * nx; t.vz -= 2 * dot * nz;
        // smash off the rim: the wall gives a lot back, and it costs spin
        t.vx *= .94; t.vz *= .94;
        t.spin -= .035 + Math.min(.07, speed * .06);
        t.x = nx * lim; t.z = nz * lim; t.wall = .18;
        if (speed > .22) { sfx('hit', clamp(speed * 1.1, .3, 1)); sparks(t, 8); ring(t.x * .98, t.z * .98, false); shake = Math.min(1, shake + .18 + speed * .18); arcs(t.x, t.z, 2, t.i, .45); fireBurst(t.x, t.z, 5, t.i) }
      }
      if (t.wall > 0) t.wall -= dt;
      if (t.spin <= .02) { sfx('clash', 1); t.alive = false; t.spin = 0; sparks(t, 10); ring(t.x, t.z, true); shake = Math.min(1, shake + .5); fireBurst(t.x, t.z, 26, t.i); arcs(t.x, t.z, 6, 2, .7) }
    }
    const [a, b] = tops;
    if (a.alive && b.alive) {
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      if (d < rad * 2 && d > 1e-5) {
        const nx = dx / d, nz = dz / d, overlap = rad * 2 - d;
        a.x -= nx * overlap / 2; a.z -= nz * overlap / 2;
        b.x += nx * overlap / 2; b.z += nz * overlap / 2;
        const va = a.vx * nx + a.vz * nz, vb = b.vx * nx + b.vz * nz;
        const rel = Math.abs(vb - va);
        // Steel on steel: they really do smash apart off each other.
        const imp = (vb - va) * 1.1 + (vb > va ? .04 : -.04);
        a.vx += nx * imp; a.vz += nz * imp;
        b.vx -= nx * imp; b.vz -= nz * imp;
        // Every clash costs both tops, but the one with the edge in spin takes
        // noticeably less: that is what separates them instead of a double KO.
        const bite = .02 + Math.min(.05, rel * .04);
        const edge = a.spin >= b.spin;
        a.spin -= bite * (edge ? 1 : 1.65);
        b.spin -= bite * (edge ? 1.65 : 1);
        a.hits++; b.hits++;
        a.omega *= .95; b.omega *= .95;
        a.clash = b.clash = .45; sfx('clash', clamp(.5 + rel, .5, 1));
        sparks({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, i: Math.random() < .5 ? a.i : b.i }, 10);
        ring((a.x + b.x) / 2, (a.z + b.z) / 2, rel > .55);
        arcs((a.x + b.x) / 2, (a.z + b.z) / 2, rel > .55 ? 5 : 3, Math.random() < .5 ? 2 : a.i, .55);
        bolt(a.x, a.z, b.x, b.z, 2, .18);
        fireBurst((a.x + b.x) / 2, (a.z + b.z) / 2, rel > .55 ? 16 : 7, Math.random() < .5 ? 0 : 1);
        shake = Math.min(1, shake + .3 + rel * .4);
        opts.onClash?.(a.hits + b.hits);
      }
    }
    if (a.alive && b.alive && Math.hypot(a.x - b.x, a.z - b.z) < .62 && Math.random() < dt * 16) bolt(a.x, a.z, b.x, b.z, Math.random() < .5 ? 2 : (Math.random() < .5 ? 0 : 1), .12);
    if (a.alive && b.alive) {   // two steel rims rubbing: chainsaw grind while they are touching or just clashed
      const dd = Math.hypot(b.x - a.x, b.z - a.z), sp = Math.hypot(a.vx - b.vx, a.vz - b.vz);
      const lvl = Math.max(dd < rad * 2.4 ? clamp(1 - (dd - rad * 2) / (rad * .4), 0, 1) : 0, a.clash > 0 ? a.clash / .45 : 0) * clamp(.5 + sp * .5, .5, 1);
      if (lvl > .03) { sfx('loop', 'grind', lvl); if (Math.random() < dt * 40 * lvl) { sparks({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, i: Math.random() < .5 ? 0 : 1 }, 2); fireBurst((a.x + b.x) / 2, (a.z + b.z) / 2, 1, Math.random() < .5 ? 0 : 1) } if (Math.random() < dt * 14) sfx('spark') }
    }
    if (a.clash > 0) a.clash -= dt; if (b.clash > 0) b.clash -= dt;
    if (!over) {
      const dead = tops.filter(t => !t.alive);
      if (dead.length === 2) winner = Math.abs(tops[0].spin - tops[1].spin) < .03 ? (Math.random() < .5 ? 0 : 1) : (tops[0].spin >= tops[1].spin ? 0 : 1);
      else if (dead.length === 1) winner = dead[0].i === 0 ? 1 : 0;
      else if (t0 > RIP + 11) winner = Math.abs(tops[0].spin - tops[1].spin) < .04 ? (Math.random() < .5 ? 0 : 1) : (tops[0].spin > tops[1].spin ? 0 : 1);
      if (winner !== null) { over = true; opts.onEnd?.(winner) }
    }
  }

  function draw() {
    const { x, w, h } = frame(canvas);
    x.clearRect(0, 0, w, h);
    const jx = (Math.random() - .5) * shake * 7, jy = (Math.random() - .5) * shake * 5;
    const cx = w / 2 + jx, cy = h * .54 + jy, S = Math.min(w, h) * .34;
    const proj = (wx, wz) => [cx + wx * S, cy + wz * S * .58];
    ww.bg(x, w, h, t0, '#5b2fe0', '#7b4dff', 18, .5); ww.dots(x, w, h, 'rgba(255,255,255,.07)');
    for (let k = 0; k < 2; k++) {   // spotlights from the rig
      const sx0 = k ? w * .85 : w * .15; x.fillStyle = TINT[k] + '33';
      x.beginPath(); x.moveTo(sx0 - 5, 0); x.lineTo(sx0 + 5, 0); x.lineTo(cx + S * .8, cy + S * .1); x.lineTo(cx - S * .8, cy + S * .1); x.closePath(); x.fill();
    }
    for (let row = 0; row < 2; row++) { const hd = head(row); for (let i = 0; i < 26; i++) {   // the crowd (one pre-drawn head, stamped)
      const px = (i + row * .5 + .25) / 26 * w, py = cy - S * .8 - row * 13 + Math.sin(t0 * 5 + i * 1.9 + row) * (2 + shake * 6);
      x.drawImage(hd, px - 10, py - 10);
      if (shake > .3 && (i + row) % 5 === 0) { x.fillStyle = '#fff'; x.fillRect(px - 1, py - 14, 3, 3); }
    } }
    // the stadium: thick-outlined steel dish with an LED rim
    { const dc = dish(S); x.drawImage(dc.c, cx - dc.ox, cy - dc.oy); }
    x.save(); x.translate(cx, cy); x.scale(1, .58);
    if (0) {   /* the dish below is painted once into dish() and pasted; kept here as the reference */
    const ug = x.createRadialGradient(0, S * .5, S * .3, 0, S * .5, S * 1.7); ug.addColorStop(0, 'rgba(120,255,240,.35)'); ug.addColorStop(1, 'rgba(120,255,240,0)'); x.fillStyle = ug; x.beginPath(); x.arc(0, S * .5, S * 1.7, 0, TAU); x.fill();
    x.fillStyle = OUTL; x.beginPath(); x.ellipse(0, S * .52, S * .95, S * .5, 0, 0, TAU); x.fill();
    x.fillStyle = '#242a40'; x.beginPath(); x.ellipse(0, S * .46, S * .88, S * .44, 0, 0, TAU); x.fill();
    const D = S * .3, wl = x.createLinearGradient(-S * 1.2, 0, S * 1.2, 0); wl.addColorStop(0, '#171b2c'); wl.addColorStop(.35, '#6a7596'); wl.addColorStop(.6, '#38405c'); wl.addColorStop(1, '#0f1220');
    x.fillStyle = OUTL; x.beginPath(); x.ellipse(0, D + 4, S * 1.2, S * 1.2, 0, 0, TAU); x.fill();
    x.fillStyle = wl; x.beginPath(); x.ellipse(0, D, S * 1.16, S * 1.16, 0, 0, TAU); x.fill(); x.fillRect(-S * 1.16, 0, S * 2.32, D);
    x.fillStyle = 'rgba(255,255,255,.13)'; for (let i = -5; i <= 5; i++) x.fillRect(i * S * .22 - 2, 4, 4, D - 4);   // wall panels
    x.fillStyle = '#2a2f45'; x.strokeStyle = OUTL; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, S * 1.16, 0, TAU); x.fill(); x.stroke();
    const rimG = x.createLinearGradient(0, -S, 0, S); rimG.addColorStop(0, '#f1f6ff'); rimG.addColorStop(.5, '#8a96ad'); rimG.addColorStop(1, '#3d4660');
    x.fillStyle = rimG; x.beginPath(); x.arc(0, 0, S * 1.1, 0, TAU); x.fill(); x.stroke();
    const flo = x.createRadialGradient(0, -S * .1, S * .1, 0, 0, S); flo.addColorStop(0, '#5ec0ff'); flo.addColorStop(.7, '#2a7fe8'); flo.addColorStop(1, '#1b46b0');
    x.fillStyle = flo; x.beginPath(); x.arc(0, 0, S, 0, TAU); x.fill(); x.stroke();
    x.save(); x.beginPath(); x.arc(0, 0, S, 0, TAU); x.clip();
    x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 1.4; const hs = S * .17;
    for (let r = -7; r <= 7; r++) for (let q = -8; q <= 8; q++) { const hx = hs * 1.5 * q, hy = hs * Math.sqrt(3) * (r + (q & 1) * .5); x.beginPath(); for (let k = 0; k < 6; k++) { const an = k / 6 * TAU; x[k ? 'lineTo' : 'moveTo'](hx + Math.cos(an) * hs, hy + Math.sin(an) * hs); } x.closePath(); x.stroke(); }
    x.restore();
    { const sl = x.createRadialGradient(0, S * .14, S * .6, 0, 0, S); sl.addColorStop(0, 'rgba(0,10,50,0)'); sl.addColorStop(.8, 'rgba(0,10,50,.28)'); sl.addColorStop(1, 'rgba(0,10,50,.6)'); x.fillStyle = sl; x.beginPath(); x.arc(0, 0, S, 0, TAU); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, S * .93, Math.PI * 1.12, Math.PI * 1.88); x.stroke(); }
    // bullseye + launch-side arcs
    for (const [rr, col] of [[.5, '#ffd23a'], [.34, '#ff4f6a'], [.18, '#fff6dc']]) { x.fillStyle = col; x.strokeStyle = OUTL; x.lineWidth = 3.5; x.beginPath(); x.arc(0, 0, S * rr, 0, TAU); x.fill(); x.stroke(); }
    for (let k = 0; k < 2; k++) { x.strokeStyle = TINT[k]; x.lineWidth = 7; x.beginPath(); x.arc(0, 0, S * .86, k ? -.55 : Math.PI - .55, k ? .55 : Math.PI + .55); x.stroke(); x.strokeStyle = OUTL; x.lineWidth = 2; x.stroke(); }
    }
    // LED strip around the rim: pulses, flares with every hit
    for (let i = 0; i < 40; i++) {
      const an = i / 40 * TAU, lit = clamp(.45 + .4 * Math.sin(t0 * 4 + i * .7) + shake * .8, 0, 1);
      x.strokeStyle = (Math.cos(an) < 0 ? TINT[0] : TINT[1]); x.globalAlpha = lit; x.lineWidth = S * .05;
      x.beginPath(); x.arc(0, 0, S * 1.05, an, an + TAU / 40 * .62); x.stroke();
    }
    x.globalAlpha = 1; x.restore();
    // shockwaves on the floor
    for (const r of rings) {
      const [rx, ry] = proj(r.x, r.z), a = clamp(r.life / r.max, 0, 1), rr = r.r * S;
      x.save(); x.translate(rx, ry); x.scale(1, .58);
      if (!TV) { const g = x.createRadialGradient(0, 0, rr * .55, 0, 0, rr); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,240,180,${a * .55})`);
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, rr, 0, TAU); x.fill(); }
      x.strokeStyle = OUTL; x.lineWidth = (r.big ? 9 : 6) * a + 1; x.beginPath(); x.arc(0, 0, rr, 0, TAU); x.stroke();
      x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = (r.big ? 5 : 3) * a + .5; x.beginPath(); x.arc(0, 0, rr, 0, TAU); x.stroke();
      if (r.big) { x.strokeStyle = `rgba(255,200,80,${a * .8})`; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, rr * .78, 0, TAU); x.stroke(); }
      x.restore();
    }
    if (t0 < RIP) drawRip(x, w, h, cx, cy, S, proj);
    else {
      const lift = Math.max(0, 1 - (t0 - RIP) / DROP) * S * .34;
      const order = [...tops].sort((p, q) => p.z - q.z);
      for (const t of order) drawTop(x, t, proj, S * (1 + t.z * .16), lift);
    }
    // front lip of the dish so the beys sit inside it
    x.save(); x.translate(cx, cy); x.scale(1, .58);
    x.strokeStyle = OUTL; x.lineWidth = S * .1 + 6; x.beginPath(); x.arc(0, 0, S * 1.05, .05, Math.PI - .05); x.stroke();
    const lip = x.createLinearGradient(0, 0, 0, S * 1.1); lip.addColorStop(0, '#9aa7c0'); lip.addColorStop(1, '#e7eef8');
    x.strokeStyle = lip; x.lineWidth = S * .1; x.beginPath(); x.arc(0, 0, S * 1.05, .05, Math.PI - .05); x.stroke();
    x.restore();
    // fire
    x.save(); x.globalCompositeOperation = 'lighter';
    for (const f of flames) {
      const [fx, fy0] = proj(f.x, f.z), a = clamp(f.life / f.max, 0, 1), fy = fy0 - f.y * S * .6, r = f.r * S * (.7 + (1 - a) * 1.1);
      x.globalAlpha = a; x.drawImage(glowSpr(f.i === 0 ? 'f0' : 'f1'), fx - r, fy - r, r * 2, r * 2);
    }
    x.globalAlpha = 1;
    for (const f of flashes) {
      const [fx, fy] = proj(f.x, f.z), a = clamp(f.life / f.max, 0, 1), r = S * (.3 + (1 - a) * .6);
      x.globalAlpha = a; x.drawImage(glowSpr('fl'), fx - r, fy - r, r * 2, r * 2);
    }
    x.globalAlpha = 1;
    x.restore();
    // lightning
    const BC = [['255,150,60', '#fff1c0'], ['90,200,255', '#e8fbff'], ['190,150,255', '#ffffff']];
    x.save(); x.globalCompositeOperation = 'lighter'; x.lineJoin = 'round'; x.lineCap = 'round';
    for (const bt of bolts) {
      const [ax, ay] = proj(bt.ax, bt.az), [bx, by] = proj(bt.bx, bt.bz), n = 7, fr = Math.floor(t0 * 40), a = clamp(bt.life / bt.max, 0, 1);
      const nx = -(by - ay), ny = bx - ax, nl = Math.hypot(nx, ny) || 1, pts = [];
      for (let k = 0; k <= n; k++) {
        const q = k / n, edge = k === 0 || k === n ? 0 : 1, r1 = Math.sin(bt.seed + k * 12.9898 + fr * 78.233) * 43758.5, rr = r1 - Math.floor(r1) - .5;
        pts.push([lerp(ax, bx, q) + nx / nl * rr * 26 * edge, lerp(ay, by, q) + ny / nl * rr * 26 * edge - 12]);
      }
      for (const [lw, col] of [[8, `rgba(${BC[bt.col][0]},${.32 * a})`], [3.4, `rgba(${BC[bt.col][0]},${.9 * a})`], [1.5, BC[bt.col][1]]]) {
        x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); pts.forEach(([px, py], k) => k ? x.lineTo(px, py) : x.moveTo(px, py)); x.stroke();
      }
    }
    x.restore();
    // sparks
    for (const p of parts) {
      const [px, py] = proj(p.x, p.z), a = clamp(p.life / p.max, 0, 1);
      x.fillStyle = p.c; x.globalAlpha = a;
      x.fillRect(px - 1.2, py - p.y * S * .6 - 1.2, 2.4, 2.4);
    }
    x.globalAlpha = 1;
    // spin bars
    x.font = '600 11px "Barlow", system-ui, sans-serif';
    tops.forEach((t, i) => {
      const bx = 12 + i * (w / 2), bw = w / 2 - 24;
      x.fillStyle = '#0b1016cc'; x.fillRect(bx, h - 30, bw, 20);
      x.fillStyle = '#e6c47c'; x.fillText(t.m.title.slice(0, 26), bx + 6, h - 17);
      x.fillStyle = '#39424e'; x.fillRect(bx + 6, h - 13, bw - 12, 3);
      x.fillStyle = TINT[i]; x.fillRect(bx + 6, h - 13, (bw - 12) * clamp(t.spin, 0, 1), 3);
    });
    // glass dome reflections, like the claw cabinet's front panel
    x.save(); x.globalAlpha = .55; const gl = x.createLinearGradient(cx - S, cy - S * .8, cx + S * .2, cy + S * .8); gl.addColorStop(0, 'rgba(255,255,255,.0)'); gl.addColorStop(.42, 'rgba(255,255,255,.16)'); gl.addColorStop(.5, 'rgba(255,255,255,0)'); gl.addColorStop(.58, 'rgba(255,255,255,.12)'); gl.addColorStop(.66, 'rgba(255,255,255,0)');
    x.fillStyle = gl; x.beginPath(); x.ellipse(cx, cy, S * 1.2, S * .72, 0, 0, TAU); x.fill(); x.restore();
    if (t0 > RIP - .15 && t0 < RIP + 1.0) ww.cmd(x, w, h, 'SPIN!', (t0 - RIP + .15) / 1.15, '#7dffea');
  }

  /* The anime bit: a ripcord is yanked, the bey screams up to speed in the
     launcher, then both are released into the bowl at the same instant. */
  function drawRip(x, w, h, cx, cy, S, proj) {
    const drop = clamp(t0 / LOCK, 0, 1), pull = clamp((t0 - LOCK) / (RIP - LOCK - .35), 0, 1);
    const rev = clamp((t0 - LOCK - .2) / .9, 0, 1), padY = cy - S * .62, jit = Math.sin(t0 * 90);
    if (!lockFired && t0 >= LOCK) { lockFired = true; ripFx.length = 0; for (let i = 0; i < 2; i++) for (let k = 0; k < 10; k++) { const a = Math.random() * TAU; ripFx.push({ i, vx: Math.cos(a) * 90, vy: -Math.abs(Math.sin(a)) * 90 - 20, life: .4, max: .4 }); } }
    tops.forEach((t, i) => {
      const bx = cx + (i ? 1 : -1) * S * .86, col = TINT[i], dirx = i ? 1 : -1;
      // launcher: base plate with chunky outline, glowing ring when locked
      x.fillStyle = OUTL; x.beginPath(); x.ellipse(bx, padY + 24, S * .34, S * .15, 0, 0, TAU); x.fill();
      x.fillStyle = '#3b4258'; x.beginPath(); x.ellipse(bx, padY + 21, S * .3, S * .12, 0, 0, TAU); x.fill();
      x.strokeStyle = col; x.globalAlpha = .45 + .55 * rev; x.lineWidth = 3; x.beginPath(); x.ellipse(bx, padY + 21, S * .26, S * .1, 0, 0, TAU); x.stroke(); x.globalAlpha = 1;
      // the bey drops in with a squash bounce
      const fall = drop < 1 ? (1 - drop) * (1 - drop) * S * .7 : Math.max(0, Math.sin((t0 - LOCK) * 22) * Math.exp(-(t0 - LOCK) * 9)) * S * .08;
      const sq = drop >= 1 ? 1 - Math.max(0, Math.exp(-(t0 - LOCK) * 14)) * .12 : 1;
      // power gauge: ticks fill up as it revs
      const gx = bx - dirx * S * .42, gy = padY - S * .08;
      for (let k = 0; k < 6; k++) { x.fillStyle = OUTL; x.fillRect(gx - 7, gy - k * 9 - 1, 14, 9); x.fillStyle = k / 6 < rev * power[i] + .001 ? (k > 3 ? '#ff4f6a' : col) : '#2b3350'; x.fillRect(gx - 5, gy - k * 9 + 1, 10, 5); }
      // rev aura + electric halo
      if (rev > 0) {
        x.save(); x.globalCompositeOperation = 'lighter';
        const g = x.createRadialGradient(bx, padY - 8, 4, bx, padY - 8, S * .5 * (.6 + rev)); g.addColorStop(0, col + '99'); g.addColorStop(1, col + '00');
        x.fillStyle = g; x.beginPath(); x.arc(bx, padY - 8, S * .5, 0, TAU); x.fill();
        x.strokeStyle = '#fff'; x.lineWidth = 1.6;
        for (let k = 0; k < 3; k++) { const an = t0 * 11 + k * 2.1 + i; x.beginPath(); x.moveTo(bx + Math.cos(an) * S * .16, padY - 8 + Math.sin(an) * S * .08); for (let q = 1; q <= 4; q++) x.lineTo(bx + Math.cos(an + q * .09) * S * (.16 + q * .045) + (q % 2 ? 4 : -4) * jit, padY - 8 + Math.sin(an + q * .09) * S * (.08 + q * .02)); x.stroke(); }
        x.restore();
      }
      // ripcord: a toothed strip with a ring grip, yanked out hard and whipped away at the end
      if (t0 >= LOCK) {
        const pq = clamp((t0 - LOCK - .15) / .75, 0, 1), yank = 1 - Math.pow(1 - pq, 3), whip = clamp((t0 - LOCK - .9) / .3, 0, 1);
        const len = 20 + yank * S * .85 + whip * S * 1.2, bx0 = bx + dirx * 8, by0 = padY + 30 + yank * 10, ex = bx0 + dirx * len, ey = by0 + yank * 6 - whip * 40;
        x.save(); x.globalAlpha = 1 - clamp((whip - .4) / .6, 0, 1);
        x.strokeStyle = OUTL; x.lineWidth = 14; x.lineCap = 'butt'; x.beginPath(); x.moveTo(bx0, by0); x.lineTo(ex, ey); x.stroke();
        x.strokeStyle = col; x.lineWidth = 9; x.beginPath(); x.moveTo(bx0, by0); x.lineTo(ex, ey); x.stroke();
        x.strokeStyle = OUTL; x.lineWidth = 2.5; const nt = Math.floor(len / 7);
        for (let k = 0; k < nt; k++) { const q = k / nt; x.beginPath(); x.moveTo(lerp(bx0, ex, q), lerp(by0, ey, q) - 4.5); x.lineTo(lerp(bx0, ex, q), lerp(by0, ey, q) + 4.5); x.stroke(); }
        x.strokeStyle = OUTL; x.lineWidth = 11; x.beginPath(); x.ellipse(ex + dirx * 12, ey, 15, 11, 0, 0, TAU); x.stroke();
        x.strokeStyle = '#fff'; x.lineWidth = 5; x.stroke();
        if (pq > 0 && pq < 1) { x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 2; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(ex + dirx * (28 + k * 4), ey - 12 + k * 8); x.lineTo(ex + dirx * (50 + k * 9), ey - 12 + k * 8); x.stroke() } }
        x.restore();
      }
      // lock-in sparks
      for (const f of ripFx) if (f.i === i && f.life > 0) { const a = f.life / f.max, q = 1 - a; x.fillStyle = `rgba(255,240,180,${a})`; x.fillRect(bx + f.vx * q * dirx * .6 - 2, padY + 14 + f.vy * q + q * q * 120 - 2, 4, 4); }
      if (rev > .2) for (let g = 3; g >= 1; g--) { x.save(); x.globalAlpha = .12 * rev; drawTop(x, { ...t, angle: t.angle - g * .5 }, () => [bx + (Math.random() - .5) * 3, padY], S, fall, (1.15 + rev * .25) * sq); x.restore() }
      drawTop(x, t, () => [bx, padY], S, fall, (1.15 + rev * .25) * (drop < 1 ? .8 + drop * .2 : 1) * sq);
    });
    for (const f of ripFx) f.life -= .016;
    if (t0 < LOCK + .35) ww.stamp ? ww.stamp(x, w, h, 'LOCK IN!', clamp((t0 - LOCK + .1) / .25, 0, 1), '#ffd23a') : 0;
    x.font = '800 14px "Barlow Condensed", system-ui, sans-serif'; x.textAlign = 'center';
    x.fillStyle = OUTL; x.fillText(pull < 1 ? 'PULL THE RIPCORD' : 'RELEASE', cx + 1, cy + S * .72 + 1);
    x.fillStyle = '#fff'; x.fillText(pull < 1 ? 'PULL THE RIPCORD' : 'RELEASE', cx, cy + S * .72);
    x.fillStyle = '#d9d2ff'; x.font = '600 10px "Barlow", system-ui, sans-serif';
    x.fillText(`${power[0] >= 1 ? 'Perfect' : power[0] >= .9 ? 'Good' : 'Soft'} launch · ${power[1] >= 1 ? 'Perfect' : power[1] >= .9 ? 'Good' : 'Soft'} launch`, cx, cy + S * .82);
    x.textAlign = 'left';
  }

  function drawTop(x, t, proj, S, lift = 0, scale = 1) {
    const [sx, sy0] = proj(t.x, t.z);
    const sy = sy0 - lift;
    const r = rad * S * scale;
    const body = r * 1.4;
    const tilt = t.tilt || 0;
    x.save();
    x.globalAlpha = t.alive ? 1 : .5;
    // floor shadow shrinks as it lifts
    x.fillStyle = '#0000007a';
    x.beginPath(); x.ellipse(sx, sy0, r * (1.3 - lift / Math.max(1, S) * .5), r * .44, 0, 0, TAU); x.fill();
    // metal shell: a tapered 3D body
    const grad = x.createLinearGradient(sx - r, 0, sx + r, 0);
    grad.addColorStop(0, '#0b0f14'); grad.addColorStop(.42, '#4b5a6e'); grad.addColorStop(.62, '#2a3546'); grad.addColorStop(1, '#080b10');
    x.fillStyle = grad;
    x.beginPath();
    x.moveTo(sx - r, sy); x.quadraticCurveTo(sx - r * 1.02, sy - body * .7, sx - r * .72, sy - body);
    x.lineTo(sx + r * .72, sy - body); x.quadraticCurveTo(sx + r * 1.02, sy - body * .7, sx + r, sy);
    x.closePath(); x.fill();
    // spinning rim reflections
    x.strokeStyle = TINT[t.i] + '55'; x.lineWidth = 1.2;
    x.beginPath(); x.ellipse(sx, sy - body * .18, r * .96, body * .3, 0, 0, TAU); x.stroke();
    const dx = tilt * r * .9 * (t.i ? 1 : -1);
    x.translate(sx + dx, sy - body);
    // impact flash of the disc face
    if (t.clash > 0) {
      x.globalAlpha = Math.min(1, t.clash * 4); x.drawImage(disc(t.m), -r * 1.1, -r * .7, r * 2.2, r * 1.4);
      x.globalAlpha = t.alive ? 1 : .5;
    }
    x.save(); x.scale(1, .62); x.rotate(t.angle);
    x.beginPath(); x.arc(0, 0, r * 1.02, 0, TAU); x.clip();
    x.drawImage(disc(t.m), -r * 1.02, -r * 1.02, r * 2.04, r * 2.04);
    x.restore();
    // motion blur when it is really moving
    if (Math.abs(t.omega) > 10) {
      x.strokeStyle = '#ffffff2e'; x.lineWidth = 1;
      x.beginPath(); x.ellipse(0, 0, r * 1.04, r * .64, 0, 0, TAU); x.stroke();
    }
    x.strokeStyle = '#f0d79a99'; x.lineWidth = 1.4;
    x.beginPath(); x.ellipse(0, 0, r * 1.02, r * .63, 0, 0, TAU); x.stroke();
    if (t.glow > 0) {
      x.strokeStyle = TINT[t.i]; x.globalAlpha = t.glow * .8; x.lineWidth = 2.5;
      x.beginPath(); x.ellipse(0, 0, r * 1.2, r * .76, 0, 0, TAU); x.stroke();
      x.globalAlpha = t.alive ? 1 : .5;
    }
    if (!t.alive) { x.fillStyle = '#00000088'; x.beginPath(); x.ellipse(0, 0, r * 1.02, r * .63, 0, 0, TAU); x.fill(); }
    x.restore();
  }

  loop(canvas, dt => { step(dt); draw(); });
  return { stop: () => stop(canvas), get winner() { return winner; },
    // Small read-only window used by the self-tests and the results screen.
    get stats() { return { hits: tops.map(t => t.hits), spin: tops.map(t => +t.spin.toFixed(2)), alive: tops.map(t => t.alive) } } };
}

/* ---- WarioWare-style framing shared by the three mini games: loud flat colour, thick outlines,
   a one-word command, a burning fuse, a stamp when it is over. ---- */
const OUTL = '#1a0f1f';
const mixHex = (a, b, t) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(t, 0, 1))).toString(16).padStart(2, '0')).join('');
};
const DOTS = new Map();
/* soft round glows (fire, flashes) made once and stamped, instead of a new radial gradient per particle per frame */
const GLOW = {};
function glowSpr(k) {
  if (GLOW[k]) return GLOW[k];
  const c = document.createElement('canvas'); c.width = c.height = 64; const d = c.getContext('2d'), g = d.createRadialGradient(32, 32, 0, 32, 32, 32);
  const S = { f0: ['rgba(255,245,180,1)', 'rgba(255,140,40,.8)', 'rgba(210,30,10,0)'], f1: ['rgba(235,252,255,1)', 'rgba(90,190,255,.8)', 'rgba(30,60,220,0)'], fl: ['rgba(255,255,255,1)', 'rgba(255,220,120,.6)', 'rgba(255,120,40,0)'] }[k];
  g.addColorStop(0, S[0]); g.addColorStop(k === 'fl' ? .4 : .45, S[1]); g.addColorStop(1, S[2]); d.fillStyle = g; d.fillRect(0, 0, 64, 64);
  return GLOW[k] = c;
}
const ww = {
  bg(x, w, h, t, c1, c2, rays = 16, cy = .55) {
    x.fillStyle = c1; x.fillRect(0, 0, w, h);
    x.save(); x.translate(w / 2, h * cy); x.rotate(t * .22); x.fillStyle = c2;
    const R = Math.hypot(w, h);
    for (let i = 0; i < rays; i++) { const a = i / rays * TAU, b = a + TAU / rays * .5; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * R, Math.sin(a) * R); x.lineTo(Math.cos(b) * R, Math.sin(b) * R); x.closePath(); x.fill(); }
    x.restore();
  },
  dots(x, w, h, col) {   /* the dot screen is drawn once per size and pasted (a thousand little circles a frame cost a Fire Stick most of its frame) */
    const k = w + 'x' + h + col; let c = DOTS.get(k);
    if (!c) {
      c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); const d = c.getContext('2d'); d.fillStyle = col;
      for (let yy = 0; yy < h; yy += 14) for (let xx = (yy / 14 % 2) * 7; xx < w; xx += 14) { d.beginPath(); d.arc(xx, yy, 2.2, 0, TAU); d.fill(); }
      if (DOTS.size > 6) DOTS.clear(); DOTS.set(k, c);
    }
    x.drawImage(c, 0, 0, w, h);
  },
  text(x, str, cx, cy, size, fill, rot = 0, skew = 0) {
    x.save(); x.translate(cx, cy); x.rotate(rot); x.transform(1, 0, skew, 1, 0, 0);
    x.font = `900 ${size}px Impact,"Arial Black",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.lineWidth = size * .26; x.strokeStyle = OUTL; x.strokeText(str, 3, 5);
    x.lineWidth = size * .2; x.strokeStyle = OUTL; x.strokeText(str, 0, 0);
    x.fillStyle = fill; x.fillText(str, 0, 0);
    x.restore();
  },
  // the big shouted command: slams in, wobbles, drops away
  cmd(x, w, h, word, q, col = '#fff23a') {
    if (q < 0 || q > 1.05) return;
    const pop = q < .16 ? lerp(2.6, 1, 1 - Math.pow(1 - q / .16, 3)) : 1 + Math.sin(q * 22) * .035;
    const out = q > .85 ? clamp((q - .85) / .2, 0, 1) : 0;
    x.save(); x.globalAlpha = 1 - out;
    ww.text(x, word, w / 2, h * (.26 - out * .1), Math.min(w * .2, h * .3) * pop, col, Math.sin(q * 14) * .05, -.12);
    x.restore();
  },
  // bomb fuse along the bottom; p = time left 1..0
  fuse(x, w, h, p, t) {
    const y = h - 11, x0 = 18, x1 = w - 34, hx = lerp(x0, x1, 1 - clamp(p, 0, 1));
    x.lineCap = 'round';
    x.strokeStyle = OUTL; x.lineWidth = 9; x.beginPath(); x.moveTo(x0, y); x.lineTo(x1, y); x.stroke();
    x.strokeStyle = '#6b4a2b'; x.lineWidth = 5; x.beginPath(); x.moveTo(x0, y); x.lineTo(x1, y); x.stroke();
    x.strokeStyle = '#d9c9a0'; x.lineWidth = 5; x.beginPath(); x.moveTo(hx, y); x.lineTo(x1, y); x.stroke();
    // bomb
    x.fillStyle = OUTL; x.beginPath(); x.arc(x1 + 15, y, 13, 0, TAU); x.fill();
    x.fillStyle = '#3a3f55'; x.beginPath(); x.arc(x1 + 14, y - 1, 10, 0, TAU); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(x1 + 10, y - 5, 3, 0, TAU); x.fill();
    if (p > 0 && p < 1) {   // the spark
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * 14, r = 5 + (i % 2) * 5; x.fillStyle = i % 2 ? '#fff23a' : '#ff7a1a'; x.fillRect(hx + Math.cos(a) * r - 1.5, y + Math.sin(a) * r - 1.5, 3, 3); }
      x.fillStyle = '#fff'; x.beginPath(); x.arc(hx, y, 4, 0, TAU); x.fill();
    }
  },
  stamp(x, str, cx, cy, size, col, q) {
    if (q <= 0) return;
    const sc = q < .25 ? lerp(3, 1, 1 - Math.pow(1 - q / .25, 3)) : 1 + Math.sin(q * 9) * .02;
    x.save(); x.translate(cx, cy); x.rotate(-.1); x.scale(sc, sc);
    x.font = `900 ${size}px Impact,"Arial Black",sans-serif`; const tw = x.measureText(str).width;
    x.fillStyle = OUTL; x.fillRect(-tw / 2 - size * .34 + 5, -size * .62 + 7, tw + size * .68, size * 1.24);
    x.fillStyle = col; x.fillRect(-tw / 2 - size * .34, -size * .62, tw + size * .68, size * 1.24);
    x.strokeStyle = OUTL; x.lineWidth = 5; x.strokeRect(-tw / 2 - size * .34, -size * .62, tw + size * .68, size * 1.24);
    x.fillStyle = OUTL; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(str, 0, 3);
    x.restore();
  }
};


/* ---- cut-out hand photos, shared by rock paper scissors and the coin flip (wrist at the origin, fingers toward +x) */
const HM = {"rock": {"w": 390, "h": 209, "cy": 0.6985645933014354, "th": 0.3827751196172249, "w0": 420, "ox": 0.3343589743589744}, "paper": {"w": 332, "h": 283, "cy": 0.31625441696113077, "th": 0.29328621908127206, "w0": 420, "ox": 0.3927710843373494}, "scissors": {"w": 380, "h": 153, "cy": 0.434640522875817, "th": 0.6606060606060606, "w0": 420, "ox": 0.3431578947368421}};
const HKEY = ['rock', 'paper', 'scissors'];
const HIMG = HKEY.map(k => { const i = new Image(); i.src = 'art/hand-' + k + '.png?v=8'; return i });
const HFEA = [];
function featheredHand(k, f = .2) {   // wrist end fades out so there is no sleeve and no hard cut (f: how much of the forearm fades)
  const img = HIMG[k], id = k + ':' + f; if (HFEA[id] && HFEA[id].src === img.src && HFEA[id].w === img.naturalWidth) return HFEA[id].c;
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const gr = g.createLinearGradient(0, 0, c.width * f, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = gr; g.fillRect(0, 0, c.width * f, c.height);
  HFEA[id] = { c, src: img.src, w: img.naturalWidth }; return c;
}
function photoHand(c, k, px, py, u, dir, rot, tint, wMul = 4.6, fade = 0) {
  const raw = HIMG[k], m = HM[HKEY[k]];
  if (!(raw.complete && raw.naturalWidth)) return false;
  const img = fade ? featheredHand(k, m.ox * fade) : raw;   /* fade: the forearm melts away before the frame edge instead of being sliced off */
  const iw = u * wMul * m.w / m.w0, ih = iw * m.h / m.w, ox = -iw * m.ox, oy = -m.cy * ih;
  c.save(); c.translate(px, py); c.scale(dir, 1); c.rotate(rot);
  c.shadowColor = 'rgba(0,0,0,.38)'; c.shadowBlur = 12; c.shadowOffsetY = 7;
  c.drawImage(img, ox, oy, iw, ih);
  c.restore(); return true;
}
/* ---- procedural sky + space "photographs" (periodic fbm noise). Drop art/coin-sky.jpg / art/coin-space.jpg in to use real photos instead. */
function fbmTex(w, h, g0, oct, seed) {
  const val = (ix, iy, gx, gy) => { ix = ((ix % gx) + gx) % gx; iy = ((iy % gy) + gy) % gy; const v = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453; return v - Math.floor(v) };
  const out = new Float32Array(w * h);
  for (let o = 0, amp = 1, tot = 0; o < oct; o++, amp *= .5) {
    const gx = g0 * (1 << o), gy = Math.round(g0 * (1 << o) * h / w); tot += amp;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const fx = x / w * gx, fy = y / h * gy, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = val(ix, iy, gx, gy), b = val(ix + 1, iy, gx, gy), c = val(ix, iy + 1, gx, gy), d = val(ix + 1, iy + 1, gx, gy);
      out[y * w + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy);
    }
    if (o === oct - 1) for (let i = 0; i < out.length; i++) out[i] /= tot;
  }
  return out;
}
let _skyTex = null, _spaceTex = null;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v) };
function skyTex() {
  if (_skyTex) return _skyTex;
  const img = new Image(); img.src = 'art/coin-sky.jpg'; if (img.complete && img.naturalWidth) return _skyTex = img;
  const w = 256, h = 768, n = fbmTex(w, h, 3, 5, 3), n2 = fbmTex(w, h, 6, 3, 9), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), id = g.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const d = smooth(.5, .72, n[i]), lit = clamp(.55 + (n2[i] - .5) * 1.6 + (n[i] - .5) * .6, 0, 1), r = lerp(150, 255, lit), gg = lerp(170, 255, lit), b = lerp(205, 255, lit);
    id.data[i * 4] = r; id.data[i * 4 + 1] = gg; id.data[i * 4 + 2] = b; id.data[i * 4 + 3] = d * 235;
  }
  g.putImageData(id, 0, 0); return _skyTex = c;
}
function spaceTex() {
  if (_spaceTex) return _spaceTex;
  const w = 512, h = 512, n = fbmTex(w, h, 3, 5, 21), n2 = fbmTex(w, h, 4, 4, 5), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), id = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, band = Math.exp(-Math.pow(((x / w - y / h * .6 - .3) % 1 - .5) * 3.2, 2)), nb = smooth(.42, .85, n[i]) * (.35 + band * .9), tone = n2[i];
    id.data[i * 4] = 4 + nb * (lerp(60, 150, tone)); id.data[i * 4 + 1] = 5 + nb * (lerp(30, 90, 1 - tone)); id.data[i * 4 + 2] = 18 + nb * (lerp(110, 190, tone)); id.data[i * 4 + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 900; k++) { const x = rn() * w, y = rn() * h, b = Math.pow(rn(), 3), r = .4 + b * 1.3; g.fillStyle = `rgba(${200 + rn() * 55 | 0},${210 + rn() * 45 | 0},255,${.25 + b * .75})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  for (let k = 0; k < 14; k++) { const x = rn() * w, y = rn() * h, gl = g.createRadialGradient(x, y, 0, x, y, 9); gl.addColorStop(0, 'rgba(255,255,255,.95)'); gl.addColorStop(.25, 'rgba(190,210,255,.35)'); gl.addColorStop(1, 'rgba(190,210,255,0)'); g.fillStyle = gl; g.fillRect(x - 9, y - 9, 18, 18); }
  return _spaceTex = c;
}

/* ------------------------------------------------------------------ coin flip */
/* A hand flicks the coin; it climbs past the atmosphere into space, comes back down on fire, is
   caught, slapped onto the wrist and revealed. */

/* puffy volumetric cumulus sprites: dozens of soft overlapping blobs, bright sunlit tops, blue-grey bellies */
let _cloudSprites = null;
function cloudSprites() {
  if (_cloudSprites) return _cloudSprites;
  _cloudSprites = [];
  for (let n = 0; n < 5; n++) {
    let sd = 11 + n * 37; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const W = 420, H = 220, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const blobs = [];
    for (let i = 0; i < 46; i++) { const u = rn(), arch = Math.sin(u * Math.PI), r = 20 + arch * 38 * (.55 + rn() * .6); blobs.push({ x: W * (.1 + u * .8), y: H * .72 - arch * H * (.18 + rn() * .3) + rn() * 12, r }) }
    blobs.sort((a, b) => b.y - a.y);
    for (const b of blobs) {   // belly shade first
      const sg = g.createRadialGradient(b.x, b.y + b.r * .25, 0, b.x, b.y + b.r * .25, b.r * 1.1); sg.addColorStop(0, 'rgba(130,150,186,.55)'); sg.addColorStop(1, 'rgba(130,150,186,0)'); g.fillStyle = sg; g.beginPath(); g.arc(b.x, b.y + b.r * .25, b.r * 1.1, 0, TAU); g.fill();
    }
    for (const b of blobs) {   // lit body, light from the upper left
      const lg = g.createRadialGradient(b.x - b.r * .3, b.y - b.r * .38, b.r * .05, b.x, b.y, b.r); lg.addColorStop(0, 'rgba(255,255,255,.95)'); lg.addColorStop(.55, 'rgba(246,249,255,.7)'); lg.addColorStop(1, 'rgba(226,235,250,0)');
      g.fillStyle = lg; g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill();
    }
    g.globalCompositeOperation = 'destination-out';   // soft flat-ish underside
    const fg = g.createLinearGradient(0, H * .74, 0, H); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = fg; g.fillRect(0, H * .74, W, H * .26);
    _cloudSprites.push(c);
  }
  return _cloudSprites;
}
/* a round chrome-bezel speedometer: black face, white ticks, red needle */
function speedo(x, w, h, v, tt) {
  const MAX = 1400, r = clamp(Math.min(w, h) * .12, 40, 78), cx = r * 1.3 + 8, cy = r * 2.35 + 8, a0 = Math.PI * .75, a1 = Math.PI * 2.25;
  const heat = clamp((v - 850) / 450, 0, 1);
  x.save();
  if (heat > 0) {   // redlining: the whole gauge rattles and bursts into flame
    x.translate((Math.random() - .5) * heat * 7, (Math.random() - .5) * heat * 7); x.translate(cx, cy); x.rotate((Math.random() - .5) * heat * .08); x.translate(-cx, -cy);
    x.save(); x.globalCompositeOperation = 'lighter';
    const gg = x.createRadialGradient(cx, cy, r * .6, cx, cy, r * 1.9); gg.addColorStop(0, `rgba(255,120,30,${.7 * heat})`); gg.addColorStop(1, 'rgba(255,60,0,0)'); x.fillStyle = gg; x.beginPath(); x.arc(cx, cy, r * 2.4, 0, TAU); x.fill();
    x.globalCompositeOperation = 'source-over';
    // a roaring fire: layered tongues (red, orange, yellow, white core) licking upward, plus flying embers
    for (const [lay, cnt, sz, cols] of [[0, 22, 1.25, ['rgba(255,50,10,.85)', 'rgba(255,40,0,0)']], [1, 18, .95, ['rgba(255,150,20,.9)', 'rgba(255,70,0,0)']], [2, 13, .62, ['rgba(255,240,150,.95)', 'rgba(255,170,30,0)']], [3, 8, .34, ['rgba(255,255,235,1)', 'rgba(255,230,120,0)']]]) {
      for (let k = 0; k < cnt; k++) {
        const a = k / cnt * TAU + lay * .3 + Math.sin(tt * 3 + k * 1.7) * .08, up = Math.max(0, -Math.sin(a)), bias = .55 + up * 1.1,
          fl = r * sz * heat * bias * (.55 + .45 * Math.sin(tt * (16 + lay * 5) + k * 2.3)) * (.8 + .2 * Math.sin(tt * 7 + k)),
          bx = cx + Math.cos(a) * r * .93, by = cy + Math.sin(a) * r * .93,
          sway = Math.sin(tt * 11 + k * 1.3) * r * .12 * heat, tx = bx + Math.cos(a) * fl * .7 + sway, ty = by + Math.sin(a) * fl * .6 - fl * (.55 + up * .6),
          nx = -Math.sin(a) * r * (.17 + lay * -.03), ny = Math.cos(a) * r * (.17 + lay * -.03), fg = x.createLinearGradient(bx, by, tx, ty);
        fg.addColorStop(0, cols[0]); fg.addColorStop(1, cols[1]);
        x.fillStyle = fg; x.beginPath(); x.moveTo(bx - nx, by - ny);
        x.bezierCurveTo(bx - nx + (tx - bx) * .2 - sway * .5, by - ny + (ty - by) * .5, tx - sway, ty + fl * .15, tx, ty);
        x.bezierCurveTo(tx + sway, ty + fl * .15, bx + nx + (tx - bx) * .2 + sway * .5, by + ny + (ty - by) * .5, bx + nx, by + ny); x.closePath(); x.fill();
      }
    }
    for (let k = 0; k < 14; k++) {   // embers drifting up
      const ph = (tt * (.9 + k % 4 * .25) + k * .37) % 1, a = -Math.PI / 2 + (k % 7 - 3) * .35, ex = cx + Math.cos(a) * r * (1 + ph * 1.2) + Math.sin(tt * 6 + k) * r * .15, ey = cy + Math.sin(a) * r * (1 + ph * 1.6) - ph * r * .6;
      x.fillStyle = `rgba(255,${160 + k * 6},40,${(1 - ph) * heat})`; x.beginPath(); x.arc(ex, ey, 1.2 + (1 - ph) * 2.2, 0, TAU); x.fill();
    }
    x.restore();
  }
  const ch = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r); ch.addColorStop(0, '#f4f7fb'); ch.addColorStop(.3, '#8d97a6'); ch.addColorStop(.55, '#dfe5ee'); ch.addColorStop(1, '#4b535f');
  x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 10; x.fillStyle = ch; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.shadowBlur = 0;
  const fc = x.createRadialGradient(cx - r * .3, cy - r * .35, r * .1, cx, cy, r * .9); fc.addColorStop(0, '#20242c'); fc.addColorStop(1, '#050608'); x.fillStyle = fc; x.beginPath(); x.arc(cx, cy, r * .88, 0, TAU); x.fill();
  x.lineCap = 'butt';
  for (let k = 0; k <= 28; k++) { const a = a0 + (a1 - a0) * k / 28, big = k % 4 === 0, r1 = r * .8, r2 = r * (big ? .64 : .72); x.strokeStyle = k > 22 ? '#ff5a4a' : '#f2f4f8'; x.lineWidth = big ? 2.2 : 1.1; x.beginPath(); x.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); x.stroke(); }
  x.fillStyle = '#e8ecf2'; x.font = `700 ${Math.round(r * .15)}px system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let k = 0; k <= 7; k++) { const a = a0 + (a1 - a0) * k / 7, rr = r * .5; x.fillText(String(k * 2), cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) }
  x.font = `700 ${Math.round(r * .13)}px system-ui,sans-serif`; x.fillStyle = v > 1235 ? '#7fd2ff' : '#9aa4b4'; x.fillText(v > 100 ? 'MACH ' + (v / 1235).toFixed(2) : 'x100 KM/H', cx, cy + r * .3);
  x.fillStyle = heat > .3 ? '#ff6a4a' : '#f2f4f8'; x.font = `700 ${Math.round(r * .2)}px ui-monospace,Menlo,monospace`; x.fillText(String(Math.round(v)).padStart(4, '0'), cx, cy + r * .58);
  const na = a0 + (a1 - a0) * clamp(v / MAX, 0, 1) + Math.sin(v * .05) * .01;
  x.save(); x.translate(cx, cy); x.rotate(na); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 4;
  x.fillStyle = '#d4140f'; x.beginPath(); x.moveTo(-r * .16, -r * .035); x.lineTo(r * .78, -r * .012); x.lineTo(r * .78, r * .012); x.lineTo(-r * .16, r * .035); x.closePath(); x.fill(); x.restore();
  const hub = x.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, r * .11); hub.addColorStop(0, '#d7dde7'); hub.addColorStop(1, '#4a5361'); x.fillStyle = hub; x.beginPath(); x.arc(cx, cy, r * .1, 0, TAU); x.fill();
  const gl = x.createLinearGradient(cx - r, cy - r, cx + r * .2, cy + r * .2); gl.addColorStop(0, 'rgba(255,255,255,.22)'); gl.addColorStop(.5, 'rgba(255,255,255,0)'); x.fillStyle = gl; x.beginPath(); x.arc(cx, cy, r * .88, 0, TAU); x.fill();
  x.restore();
}
/* altitude readout and the five layers of the atmosphere (the ladder lights up as the coin climbs through them) */
const ALT_PTS = [[0, 4], [.1, 300], [.21, 2500], [.34, 11000], [.4, 25000], [.5, 50000], [.58, 85000], [.7, 200000], [.9, 600000], [1, 820000]];
function altMeters(a) { a = clamp(a, 0, 1); for (let i = 1; i < ALT_PTS.length; i++) if (a <= ALT_PTS[i][0]) { const [a0, m0] = ALT_PTS[i - 1], [a1, m1] = ALT_PTS[i], k = (a - a0) / (a1 - a0); return Math.exp(lerp(Math.log(m0), Math.log(m1), k)) } return 820000 }
const ATMO = [['EXOSPHERE', '600 km +', 600000, '#b9a4ff'], ['THERMOSPHERE', '85–600 km', 85000, '#8f8bff'], ['MESOSPHERE', '50–85 km', 50000, '#6f9bff'], ['STRATOSPHERE', '15–50 km', 15000, '#58b0ff'], ['TROPOSPHERE', '0–15 km', 0, '#8fd4ff']];
/* DBZ impact frame, whole-screen overlay: negative flash -> white sheet with black speed lines -> jagged shockwave */
function dbzImpact(c, w, h, ox, oy, q, seed) {
  if (q < 0 || q > 1) return;
  const rn = i => { const v = Math.sin(i * 127.1 + seed * 31.7 + 311.7) * 43758.5453; return v - Math.floor(v) }, R = Math.hypot(w, h);
  c.save();
  if (q < .16) {
    c.globalCompositeOperation = 'difference'; c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#fff';
    for (let i = 0; i < 30; i++) { const an = i / 30 * TAU + rn(i), wd = .008 + rn(i + 9) * .02; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + Math.cos(an - wd) * R, oy + Math.sin(an - wd) * R); c.lineTo(ox + Math.cos(an + wd) * R, oy + Math.sin(an + wd) * R); c.fill() }
  } else if (q < .42) {
    c.globalAlpha = .94; c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.globalAlpha = 1; c.fillStyle = '#000';
    for (let i = 0; i < 54; i++) { const an = i / 54 * TAU + rn(i) * .1, wd = .012 + rn(i * 3) * .035, r0 = R * (.03 + rn(i * 5) * .12);
      c.beginPath(); c.moveTo(ox + Math.cos(an - wd) * R, oy + Math.sin(an - wd) * R); c.lineTo(ox + Math.cos(an) * r0, oy + Math.sin(an) * r0); c.lineTo(ox + Math.cos(an + wd) * R, oy + Math.sin(an + wd) * R); c.closePath(); c.fill() }
    c.fillStyle = '#000'; c.beginPath(); c.arc(ox, oy, Math.min(w, h) * .05, 0, TAU); c.fill();
  } else {
    const e = (q - .42) / .58, r = Math.min(w, h) * (.15 + e * .9), al = 1 - e;
    c.beginPath(); for (let i = 0; i <= 28; i++) { const an = i / 28 * TAU, rr = r * (i % 2 ? .82 : 1.06) * (.94 + rn(i) * .12), px = ox + Math.cos(an) * rr, py = oy + Math.sin(an) * rr * .8; i ? c.lineTo(px, py) : c.moveTo(px, py) } c.closePath();
    c.strokeStyle = `rgba(255,236,120,${al})`; c.lineWidth = 10 * al + 2; c.stroke(); c.strokeStyle = `rgba(255,255,255,${al})`; c.lineWidth = 3; c.stroke();
    c.strokeStyle = `rgba(255,255,255,${al * .8})`; c.lineWidth = 2.5;
    for (let i = 0; i < 26; i++) { const an = i / 26 * TAU + rn(i) * .2, r0 = r * 1.1 + rn(i * 3) * r * .5, r1 = r0 + r * (.7 + rn(i * 5)); c.beginPath(); c.moveTo(ox + Math.cos(an) * r0, oy + Math.sin(an) * r0 * .8); c.lineTo(ox + Math.cos(an) * r1, oy + Math.sin(an) * r1 * .8); c.stroke() }
  }
  c.restore();
}

function atmoHud(x, w, h, a) {
  const m = altMeters(a), rows = ATMO, fs = clamp(Math.min(w, h) * .034, 9, 13), rh = fs * 1.9, bw = fs * 10.6, bx = w - bw - 8, by = h * .5;
  const cur = rows.findIndex(r => m >= r[2]);
  x.save(); x.textBaseline = 'middle';
  x.fillStyle = 'rgba(6,10,28,.55)'; x.beginPath(); x.roundRect(bx - 6, by - rh * 1.4, bw + 12, rh * (rows.length + 1.8), 8); x.fill();
  x.fillStyle = '#fff'; x.font = `800 ${fs * 1.15}px ui-monospace,Menlo,monospace`; x.textAlign = 'left'; x.fillText('ALT ' + (m < 1000 ? Math.round(m) + ' m' : m < 100000 ? (m / 1000).toFixed(1) + ' km' : Math.round(m / 1000) + ' km'), bx, by - rh * .6);
  rows.forEach((r, i) => { const yy = by + i * rh + rh * .5, on = i === cur; x.fillStyle = on ? r[3] : 'rgba(255,255,255,.18)'; x.fillRect(bx, yy - rh * .36, 4, rh * .72); x.fillStyle = on ? '#fff' : 'rgba(255,255,255,.5)'; x.font = `${on ? 800 : 600} ${fs}px "Barlow Condensed",system-ui,sans-serif`; x.fillText(r[0], bx + 10, yy - (on ? fs * .2 : 0)); if (on) { x.fillStyle = r[3]; x.font = `600 ${fs * .8}px system-ui,sans-serif`; x.fillText(r[1], bx + 10, yy + fs * .75) } });
  x.restore();
}
let _euro = null;
function euroFaces() { return _euro || (_euro = [euroFace(0), euroFace(1)]); }
/* bottom corners: a small coin for each film. Heads bottom-left, tails bottom-right; the called side is tagged */
function coinBadges(x, w, h, t, hold, landed, call, films, faces) {
    const ir = Math.min(h * .075, w * .06), iy = h - ir - 30;
    for (const side of [0, 1]) {
      const ix = side ? w - ir - 14 : ir + 14, dir = side ? -1 : 1, won = t >= hold && landed === side, lost = t >= hold && landed !== side;
      x.save(); x.globalAlpha = lost ? .45 : 1;
      if (won) { x.shadowColor = '#ffe066'; x.shadowBlur = 22 }
      x.fillStyle = OUTL; x.beginPath(); x.arc(ix, iy + 3, ir + 5, 0, TAU); x.fill();
      x.fillStyle = '#e2b94a'; x.beginPath(); x.arc(ix, iy, ir + 3, 0, TAU); x.fill(); x.shadowBlur = 0;
      x.save(); x.beginPath(); x.arc(ix, iy, ir, 0, TAU); x.clip(); x.drawImage(faces[side], ix - ir, iy - ir, ir * 2, ir * 2); x.restore();
      x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.beginPath(); x.arc(ix, iy, ir * .93, Math.PI * 1.1, Math.PI * 1.6); x.stroke();
      x.textAlign = dir > 0 ? 'left' : 'right'; x.lineJoin = 'round'; x.strokeStyle = OUTL;
      const tx = ix + dir * (ir + 10), fs = Math.max(11, Math.min(16, w * .042));
      x.font = `900 ${fs}px Impact,"Arial Black",sans-serif`; x.lineWidth = 4; x.strokeText(side ? 'TAILS' : 'HEADS', tx, iy - 3); x.fillStyle = side ? '#ffb4c8' : '#9fe6ff'; x.fillText(side ? 'TAILS' : 'HEADS', tx, iy - 3);
      x.font = `700 ${Math.max(9, fs - 4)}px "Barlow",system-ui,sans-serif`; let nm = films[side]?.title || ''; const mx = w * .3; while (nm.length > 3 && x.measureText(nm).width > mx) nm = nm.slice(0, -2) + '…';
      x.lineWidth = 3; x.strokeText(nm, tx, iy + fs - 2); x.fillStyle = '#fff'; x.fillText(nm, tx, iy + fs - 2);
      if (call === side) { const lb = 'CALLED'; x.font = `800 ${Math.max(8, fs - 6)}px "Barlow",system-ui,sans-serif`; x.lineWidth = 3; x.strokeText(lb, tx, iy + fs * 2 - 3); x.fillStyle = '#ffe066'; x.fillText(lb, tx, iy + fs * 2 - 3) }
      x.restore();
    }
}

function coin(canvas, opts) {
  const films = opts.films || [];
  const call = (opts.call === 'tails' || opts.side === 'tails') ? 1 : 0;
  // The call is only a prediction: the coin decides, then the matching film plays.
  // Physics: the flick gives the coin a straight-up launch speed and a spin rate; gravity does the rest (a true parabola, slowest at the top).
  // The total angle turned by the time it is caught decides which face is up, so the result is whatever the spin really ends on.
  // 10-13 turns in the air (was 17-23): about half the spin speed, so at TV frame rates the faces read instead of strobing
  let Theta = 0; do { Theta = TAU * (10 + Math.random() * 3) } while (Math.abs(Math.cos(Theta)) < .3);
  const landed = Math.cos(Theta) >= 0 ? 0 : 1;
  const faces = [disc(films[0], 320), disc(films[1], 320)];   // film covers: only for the little corner badges
  const euro = euroFaces();   // the coin itself is a 1 euro coin: harp = heads, the 1 = tails
  const T = { flick: .6, up: 2.9, hang: 6.0, down: 7.15, catch: 7.3, sweep: 7.5, slam: 7.76, hold: 12.8, end: 13.45 };
  let t = 0, done = false, shake = 0, flash = 0, tSpace = -1;
  const fired = {}, parts = [], rings = [], sfx = (n, a, b) => { try { opts.sfx?.(n, a, b) } catch {} };
  const stars = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), r: .6 + Math.random() * 1.8, p: Math.random() * 6 }));
  const clouds = Array.from({ length: 8 }, (_, i) => ({ x: (i * .37 + Math.random() * .2) % 1, y: i / 8, w: .16 + Math.random() * .2 }));
  const E3 = p => 1 - Math.pow(1 - clamp(p, 0, 1), 3), I2 = p => Math.pow(clamp(p, 0, 1), 2.2), seg = (a, b) => clamp((t - a) / (b - a), 0, 1);
  const SK = '#ffc58f', SKD = '#e59a63', SLV = '#3a63ff';

  const bankDefs = [{ A: .14, n: 7, sz: .62, near: false, a: .8 }, { A: .24, n: 6, sz: .8, near: false, a: .9 }, { A: .2, n: 5, sz: .95, near: true, a: .88 }, { A: .31, n: 5, sz: .7, near: true, a: .75 }, { A: .4, n: 6, sz: .55, near: false, a: .7 }];
  let cs = 7; const bank = bankDefs.map(d => ({ ...d, c: Array.from({ length: d.n }, (_, i) => ({ x: (i + Math.random() * .7) / d.n * 1.35 - .2, spr: Math.floor(Math.random() * 5), fl: Math.random() < .5 ? -1 : 1, dr: (Math.random() - .5) * .012, k: .8 + Math.random() * .5, dy: (Math.random() - .5) * .03 })) }));
  let prevAl = 0, spdS = 0, tBoom = -9, camCut = -9, prevA = 0;
  // a long climb that bleeds off speed, a few seconds floating in space, then a screaming dive back down
  const altOf = tt => { if (tt < T.flick || tt >= T.catch) return 0; if (tt < T.up) return 1 - Math.pow(1 - (tt - T.flick) / (T.up - T.flick), 3.4); if (tt < T.hang) { const v = (tt - T.up) / (T.hang - T.up); return 1 + .03 * Math.sin(v * Math.PI * 3) }; const u = (tt - T.hang) / (T.catch - T.hang); return 1 - u * u };
  const altAt = () => altOf(t);

  function limb(c, x1, y1, x2, y2, wd, sl) {
    const mx = lerp(x1, x2, sl), my = lerp(y1, y2, sl);
    c.lineCap = 'round'; c.strokeStyle = OUTL; c.lineWidth = wd + 8; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = SK; c.lineWidth = wd; c.beginPath(); c.moveTo(mx, my); c.lineTo(x2, y2); c.stroke();
    c.lineCap = 'butt'; c.strokeStyle = SK; c.lineWidth = wd * 1.14; c.beginPath(); c.moveTo(x1, y1); c.lineTo(mx, my); c.stroke();
    
  }
  function fist(c, px, py, u, thumbA) {   // returns the tip of the thumb
    c.lineJoin = 'round'; c.lineCap = 'round';
    const tx = px - u * .1, ty = py - u * .62, L = u * 1.0, ex = tx + Math.sin(thumbA) * L, ey = ty - Math.cos(thumbA) * L;
    c.strokeStyle = OUTL; c.lineWidth = u * .52 + 8; c.beginPath(); c.moveTo(tx, ty); c.lineTo(ex, ey); c.stroke();
    c.fillStyle = SK; c.strokeStyle = OUTL; c.lineWidth = 4;
    c.beginPath(); c.ellipse(px, py, u * .95, u * .74, 0, 0, TAU); c.fill(); c.stroke();
    c.strokeStyle = SK; c.lineWidth = u * .52; c.beginPath(); c.moveTo(tx, ty); c.lineTo(ex, ey); c.stroke();
    c.strokeStyle = SKD; c.lineWidth = 3;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(px - u * .55, py - u * .34 + i * u * .34, u * .22, -1.2, 1.2); c.stroke(); }
    return [ex, ey];
  }
  function cup(c, px, py, u) {   // palm up, fingers curled
    c.lineJoin = 'round'; c.lineCap = 'round';
    for (const [dy, a] of [[-.02, 0], [.12, 0]]) {
      c.strokeStyle = OUTL; c.lineWidth = u * .42 + 8; c.beginPath(); c.moveTo(px - u * .8, py + dy * u); c.quadraticCurveTo(px - u * 1.7, py + dy * u + u * .1, px - u * 1.85, py - u * (.5 - a)); c.stroke();
    }
    c.fillStyle = SK; c.strokeStyle = OUTL; c.lineWidth = 4; c.beginPath(); c.ellipse(px, py, u * 1.15, u * .42, 0, 0, TAU); c.fill(); c.stroke();
    for (const dy of [-.02, .12]) { c.strokeStyle = SK; c.lineWidth = u * .42; c.beginPath(); c.moveTo(px - u * .8, py + dy * u); c.quadraticCurveTo(px - u * 1.7, py + dy * u + u * .1, px - u * 1.85, py - u * .5); c.stroke(); }
    c.strokeStyle = OUTL; c.lineWidth = 4; c.beginPath(); c.ellipse(px, py, u * 1.15, u * .42, 0, .2, TAU - .2); c.stroke();
  }
  function slapHand(c, px, py, rx) {   // palm down, flat
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.fillStyle = SK; c.strokeStyle = OUTL; c.lineWidth = 4;
    c.beginPath(); c.ellipse(px, py, rx, rx * .42, 0, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(px - rx * .95, py - rx * .1); c.lineTo(px - rx * 1.5, py - rx * .06); c.lineTo(px - rx * 1.5, py + rx * .24); c.lineTo(px - rx * .9, py + rx * .3); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = SKD; c.lineWidth = 3; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(px - rx * 1.5, py - rx * .06 + i * rx * .08); c.lineTo(px - rx * .85, py - rx * .06 + i * rx * .08); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(px + rx * .1, py - rx * .16, rx * .45, rx * .08, 0, 0, TAU); c.fill();
  }
  function flatCoin(c, px, py, R, idx) {
    const sq = .42;
    c.save(); c.translate(px, py); c.lineWidth = 4; c.strokeStyle = OUTL;
    c.fillStyle = '#b58a2c'; c.beginPath(); c.ellipse(0, R * .17, R, R * sq, 0, 0, TAU); c.fill(); c.stroke();
    c.save(); c.scale(1, sq); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.clip(); c.drawImage(euro[idx], -R, -R, 2 * R, 2 * R); c.restore();
    c.beginPath(); c.ellipse(0, 0, R, R * sq, 0, 0, TAU); c.stroke();
    c.restore();
  }
  function spinCoin(c, px, py, R, spin) {
    const face = Math.cos(spin), sq = Math.abs(face), idx = face >= 0 ? 0 : 1, th = R * .42 * (1 - sq), rr = R * Math.max(.05, sq), dirv = Math.sin(spin) >= 0 ? 1 : -1;
    c.save(); c.translate(px, py); c.lineJoin = 'round';
    // soft shadow of the coin on whatever is beneath it
    
    // the thick reeded rim: a stack of gold slices
    const N = 9, tint = k => { const m = k / N, a = Math.sin(spin * 1 + 1) * .5 + .5; return `rgb(${lerp(226, 140, m) | 0},${lerp(186, 104, m) | 0},${lerp(100, 40, m) | 0})` };
    c.lineWidth = 1.1; c.strokeStyle = 'rgba(50,34,8,.55)';
    c.fillStyle = tint(0); c.beginPath(); c.ellipse(0, th * dirv, R, rr, 0, 0, TAU); c.fill(); c.stroke();
    for (let k = N; k >= 1; k--) { c.fillStyle = tint(k); c.beginPath(); c.ellipse(0, th * dirv * k / N, R * .995, rr, 0, 0, TAU); c.fill(); }
    c.beginPath(); c.ellipse(0, th * dirv, R, rr, 0, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(0, 0, R, rr, 0, 0, TAU); c.stroke();
    // reeded edge: alternating dark and bright ridges around the visible half of the rim, drawn over the outline
    if (th > 1.2) { c.save(); c.lineCap = 'butt'; const NR = 44, ww = Math.max(1, Math.PI * R / NR * .55);
      c.beginPath(); c.ellipse(0, th * dirv, R, rr, 0, 0, TAU); c.ellipse(0, 0, R, rr, 0, 0, TAU); c.clip('evenodd');
      for (let k = 0; k < NR * 2; k++) { const a = k / (NR * 2) * TAU, sa = Math.sin(a) * dirv; if (sa <= .0) continue; const rx = Math.cos(a) * R, ry = Math.sin(a) * rr;
        c.strokeStyle = k % 2 ? 'rgba(86,58,12,.55)' : 'rgba(255,238,170,.45)'; c.lineWidth = ww; c.beginPath(); c.moveTo(rx, ry - 1); c.lineTo(rx, ry + th * dirv + 1); c.stroke(); } c.restore(); }
    // the face with the film cover, darkened as it turns edge-on
    c.save(); c.beginPath(); c.ellipse(0, 0, R, rr, 0, 0, TAU); c.clip(); c.scale(1, Math.max(.04, sq)); c.drawImage(euro[idx], -R, -R, 2 * R, 2 * R);
    c.fillStyle = `rgba(0,0,0,${clamp(.5 - sq * .5, 0, .5)})`; c.fillRect(-R, -R, 2 * R, 2 * R);
    const sh = (Math.sin(spin * 2 + .6) + 1) / 2; c.fillStyle = `rgba(255,255,255,${.42 * sh * sq})`; c.beginPath(); c.moveTo(-R * .9, -R * .2); c.lineTo(-R * .2, -R); c.lineTo(R * .1, -R); c.lineTo(-R * .9, R * .5); c.closePath(); c.fill();
    c.restore();
    c.beginPath(); c.ellipse(0, 0, R * .985, rr * .985, 0, 0, TAU); c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,236,170,.35)'; c.stroke();
    c.restore();
  }

  /* ---- the reveal: a top-down view of the table, a hand lifting off the coin, and the result in big neon */
  function topHand(c, px, py, S, rot, flat) {   // back of a right hand seen from above, fingers up
    if (window.xvPhoto && window.xvPhoto.ready()) { if (flat) return; window.xvPhoto.still(c, { key: 'back', x: px, y: py, s: S / 290, rot: rot + .38, anchor: [345, 430] }); return }
    const sk = flat || SK, ol = flat || OUTL, lw = Math.max(3, S * .03);
    const fx = [-.33, -.11, .11, .33], fl = [.6, .76, .72, .56], fa = [-.13, -.04, .05, .14], fw = S * .22;
    c.save(); c.translate(px, py); c.rotate(rot); c.lineJoin = 'round'; c.lineCap = 'round';
    const shapes = [];
    for (let i = 0; i < 4; i++) { const bx = fx[i] * S, by = -.3 * S, tx = bx + Math.sin(fa[i]) * fl[i] * S, ty = by - Math.cos(fa[i]) * (.3 + fl[i]) * S; shapes.push([bx, by, tx, ty, fw]) }
    shapes.push([-.4 * S, .12 * S, -.78 * S, -.14 * S, S * .25]);   // thumb
    for (const [a, b, d, e, wd] of shapes) { c.strokeStyle = ol; c.lineWidth = wd + lw * 2; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke() }
    c.fillStyle = ol; c.beginPath(); c.roundRect(-.5 * S - lw, -.34 * S - lw, S + lw * 2, .95 * S + lw * 2, .26 * S + lw); c.fill();
    for (const [a, b, d, e, wd] of shapes) { c.strokeStyle = sk; c.lineWidth = wd; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke() }
    c.fillStyle = sk; c.beginPath(); c.roundRect(-.5 * S, -.34 * S, S, .95 * S, .26 * S); c.fill();
    if (!flat) {
      c.strokeStyle = SKD; c.lineWidth = Math.max(2, S * .02);   // knuckle creases and tendons
      for (let i = 0; i < 4; i++) { const bx = fx[i] * S; c.beginPath(); c.moveTo(bx - fw * .25, -.3 * S - fw * .1); c.quadraticCurveTo(bx, -.3 * S - fw * .2, bx + fw * .25, -.3 * S - fw * .1); c.stroke() }
      c.globalAlpha = .55; for (const k of [-.22, 0, .22]) { c.beginPath(); c.moveTo(k * S, -.25 * S); c.lineTo(k * S * 1.05, .3 * S); c.stroke() } c.globalAlpha = 1;
      c.fillStyle = '#ffe9dc'; c.strokeStyle = SKD; c.lineWidth = Math.max(1.5, S * .014);   // nails
      for (const [a, b, d, e, wd] of shapes) { const ang = Math.atan2(e - b, d - a); c.save(); c.translate(d - Math.cos(ang) * wd * .35, e - Math.sin(ang) * wd * .35); c.rotate(ang + Math.PI / 2); c.beginPath(); c.roundRect(-wd * .3, -wd * .3, wd * .6, wd * .55, wd * .22); c.fill(); c.stroke(); c.restore() }
      c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(-.12 * S, .05 * S, S * .2, S * .32, -.2, 0, TAU); c.fill();
    }
    c.restore();
  }
  function neonText(x, str, cx, cy, size, col, tr, w) {
    const q = clamp(tr / .4, 0, 1), sc = 1 + (1 - E3(q)) * 1.8 + Math.sin(q * Math.PI) * .08, pulse = .85 + .15 * Math.sin(tr * 7);
    const flick = tr < .9 ? (Math.sin(tr * 90) > -.35 || tr > .6 ? 1 : .2) : 1;
    x.save(); x.translate(cx, cy); x.rotate(-.055); x.scale(sc, sc); x.globalAlpha = q * flick;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.font = `italic 900 ${size}px Impact,"Arial Black",sans-serif`; const tw = x.measureText(str).width; if (tw > w * .9) { size *= w * .9 / tw; x.font = `italic 900 ${size}px Impact,"Arial Black",sans-serif` }
    for (let i = 9; i >= 1; i--) { x.fillStyle = i > 4 ? '#12081a' : '#2a1238'; x.fillText(str, i * size * .012, i * size * .014 + size * .03) }   // chunky extrusion behind
    x.shadowColor = col; for (const [bl, lw, al] of [[.7, .2, .5], [.4, .14, .7], [.16, .09, 1]]) { x.shadowBlur = size * bl * pulse; x.strokeStyle = col; x.globalAlpha = q * flick * al; x.lineWidth = size * lw; x.strokeText(str, 0, 0) }
    x.globalAlpha = q * flick; x.shadowBlur = size * .18; x.fillStyle = col; x.globalAlpha = q * flick * .35; x.fillText(str, 0, 0);
    x.shadowBlur = 0; x.globalAlpha = q * flick; x.strokeStyle = '#fff'; x.lineWidth = size * .03; x.strokeText(str, 0, 0);   // white hot core of the tube
    x.restore();
  }
  function reveal(x, w, h, cx, tr) {
    const fade = clamp(tr / .22, 0, 1), won = landed === call, col = landed ? '#ff3fd0' : '#38f2ff';
    x.save(); x.globalAlpha = fade;
    const bgG = x.createRadialGradient(cx, h * .58, 10, cx, h * .58, Math.max(w, h) * .8); bgG.addColorStop(0, '#8a5530'); bgG.addColorStop(.6, '#4a2813'); bgG.addColorStop(1, '#150a05'); x.fillStyle = bgG; x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 3; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(w * i / 6, 0); x.lineTo(w * i / 6, h); x.stroke() }
    x.strokeStyle = 'rgba(255,200,140,.07)'; x.lineWidth = 2; for (let i = 0; i < 40; i++) { const yy = (i * 53 % 100) / 100 * h; x.beginPath(); x.moveTo(0, yy); x.lineTo(w, yy + (i % 3) * 6); x.stroke() }
    const Rc = Math.min(w * .26, h * .22), ccx = cx, ccy = h * .6;
    const lift = clamp((tr - .3) / .85, 0, 1), r = E3(lift);
    if (tr > .45) { const ra = clamp((tr - .45) / .3, 0, 1) * (1 - clamp((tr - 1.5) / 1.2, 0, .55)); x.save(); x.translate(ccx, ccy); x.rotate(tr * .4); x.globalCompositeOperation = 'lighter'; x.fillStyle = `rgba(255,225,140,${.2 * ra})`; for (let i = 0; i < 14; i++) { x.rotate(TAU / 14); x.beginPath(); x.moveTo(0, 0); x.lineTo(w * .9, -w * .06); x.lineTo(w * .9, w * .06); x.closePath(); x.fill() } x.restore() }
    // the coin from above: soft shadow, reeded gold rim, the face that landed
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(ccx + Rc * .08, ccy + Rc * .12, Rc * 1.04, Rc * 1.0, 0, 0, TAU); x.fill();
    x.fillStyle = '#c99a2c'; x.beginPath(); x.arc(ccx, ccy, Rc * 1.03, 0, TAU); x.fill();
    x.strokeStyle = '#6d4a0c'; x.lineWidth = Math.max(1, Rc * .02); for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; x.beginPath(); x.moveTo(ccx + Math.cos(a) * Rc * .985, ccy + Math.sin(a) * Rc * .985); x.lineTo(ccx + Math.cos(a) * Rc * 1.03, ccy + Math.sin(a) * Rc * 1.03); x.stroke() }
    x.drawImage(euro[landed], ccx - Rc, ccy - Rc, Rc * 2, Rc * 2);
    x.strokeStyle = 'rgba(255,240,170,.8)'; x.lineWidth = 2; x.beginPath(); x.arc(ccx, ccy, Rc * 1.03, 0, TAU); x.stroke();
    if (tr > .45) { const sh = clamp((tr - .45) / .5, 0, 1); x.save(); x.beginPath(); x.arc(ccx, ccy, Rc, 0, TAU); x.clip(); x.fillStyle = `rgba(255,255,255,${.5 * Math.sin(sh * Math.PI)})`; x.translate(ccx - Rc + sh * Rc * 2.6, ccy); x.rotate(.5); x.fillRect(-Rc * .12, -Rc * 1.6, Rc * .24, Rc * 3.2); x.restore() }
    // the hand: covers the coin, lifts toward the camera (bigger, shadow drifting away) and slides off up and to the right
    if (r < 1) {
      const S = Rc * 2.05, up = Math.sin(clamp(lift * 1.5, 0, 1) * Math.PI / 2), sc = 1 + up * .28, hx = ccx + r * w * .75, hy = ccy - Rc * .02 - r * h * .55, rot = r * .55;
      topHand(x, hx + S * .18 * up + 6, hy + S * .24 * up + 8, S * sc, rot, 'rgba(0,0,0,.3)');
      topHand(x, hx, hy, S * sc, rot);
    }
    if (tr > .45 && tr < .75) { x.fillStyle = `rgba(255,255,255,${.7 * (1 - (tr - .45) / .3)})`; x.fillRect(0, 0, w, h) }
    // sparkles and the neon result
    if (tr > .55) for (let i = 0; i < 14; i++) { const a = i * 2.4 + tr * .8, d = Rc * (1.1 + ((i * 37) % 10) / 10 * .9), sx = ccx + Math.cos(a) * d, sy = ccy + Math.sin(a) * d * .8, pl = .5 + .5 * Math.sin(tr * 6 + i * 1.7); x.fillStyle = `rgba(255,248,200,${.8 * pl})`; x.fillRect(sx - 1.5, sy - 5 * pl, 3, 10 * pl); x.fillRect(sx - 5 * pl, sy - 1.5, 10 * pl, 3) }
    if (tr > .55) {
      const t2 = tr - .55, sz = Math.min(w * .27, h * .2);
      neonText(x, landed ? 'TAILS!' : 'HEADS!', cx, h * .2, sz, col, t2, w);
      if (t2 > .35) neonText(x, won ? 'CALLED IT!' : 'NOT THIS TIME', cx, h * .2 + sz * .78, sz * .3, won ? '#6dff7a' : '#ffb34a', t2 - .35, w);
    }
    x.restore();
  }
  function glow(c, px, py, r, col, a) {
    const g = c.createRadialGradient(px, py, 1, px, py, r); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0));
    c.fillStyle = g; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill();
  }
  function burst(px, py, n, fire) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, sp = 40 + Math.random() * 180; parts.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: .3 + Math.random() * .4, max: .7, r: 3 + Math.random() * 5, fire }); }
  }

  loop(canvas, dt => {
    const { x, w, h } = frame(canvas);
    t += dt;
    const s = Math.min(w, h * 1.15), cx = w / 2, u = s * .072, R0 = s * .1;
    const Hx = cx + s * .27, Hy = h * .76, Wx = cx - s * .2, Wy = h * .8, wd = u * 1.35;
    // photo hands (xvPhoto): the coin rests on top of the fist and the thumb flicks it away
    const HD2 = { sstep: window.xvHands.sstep }, PH = window.xvPhoto, SF = u * .0095, SPm = u * .0088, SFl = u * .0092;
    const rX = Hx + (118 - 150) * SF, rY = Hy + (-18 - 170) * SF - R0 * .15;   // coin rest: right above the thumb knuckle
    const al = altAt(), gy = al * h * 1.05, sp = clamp((al - .3) / .4, 0, 1);
    // top-down camera: a moment after the flick the view cuts to straight above the coin; it cuts back just before the catch
    const CW = window.xvCoinWorld, AL_S = .267, tCut1 = T.flick + .2, tCut2 = T.hang + Math.sqrt(1 - AL_S) * (T.catch - T.hang);
    const topMode = !!CW && t >= tCut1 && t < tCut2, aT = Math.pow(clamp((al - AL_S) / (1 - AL_S), 0, 1.05), 1.7);
    if (CW && !fired.cut1 && t >= tCut1) { fired.cut1 = 1; flash = .75; shake = 1; camCut = t }
    if (CW && !fired.cut2 && t >= tCut2) { fired.cut2 = 1; flash = .6; shake = .8; camCut = t }
    shake = Math.max(0, shake - dt * 4); flash = Math.max(0, flash - dt * 3.2);
    const jx = (Math.random() - .5) * shake * 9, jy = (Math.random() - .5) * shake * 7;
    if (al > .62 && tSpace < 0) tSpace = t;
    const hfT = (T.catch - T.flick) / 2, uu = (t - T.flick - hfT) / hfT, spd = (t >= T.flick && t < T.catch) ? clamp(Math.abs(altOf(t + .01) - altOf(t - .01)) / .02 * 950, 0, 1400) : 0;
    const yBase = lerp(rY, Hy - u * .5, seg(T.flick, T.catch)), refY = yBase + (h * .3 - yBase) * al, KY = h * 1.05;
    const drawBank = near => {
      const spr = cloudSprites(), fade = clamp(1 - sp * 2, 0, 1); if (fade <= 0) return;
      for (const b of bank) if (b.near === near) for (const q of b.c) {
        const cw = w * b.sz * q.k, ch = cw * .52, yc = refY - (b.A - al) * KY + q.dy * h, xc = ((q.x + q.dr * t + 1) % 1.35 - .2) * w;
        if (yc < -ch || yc > h + ch) continue;
        x.save(); x.globalAlpha = b.a * fade * (near ? .92 : 1); x.translate(xc, yc); x.scale(q.fl, 1); x.drawImage(spr[q.spr], -cw / 2, -ch * .7, cw, ch); x.restore();
      }
    };
    // breaking through a cloud deck: a ring of vapour bursts outward the moment the coin crosses it
    if (!topMode && t >= T.flick && t < T.catch) for (const b of bank) if (b.near && ((prevAl < b.A && al >= b.A) || (prevAl > b.A && al <= b.A))) {
      const up = al >= prevAl; for (let i = 0; i < 22; i++) { const a = Math.random() * TAU, v = 50 + Math.random() * 150; parts.push({ x: rX, y: refY, vx: Math.cos(a) * v * 1.2, vy: Math.sin(a) * v * .8 + (up ? 40 : -40), life: .7 + Math.random() * .5, max: 1.2, r: 4 + Math.random() * 7, steam: true, cl: true }) }
      shake = Math.max(shake, .35); rings.push({ x: rX, y: refY, r: 6, life: .35 });
    }
    if (topMode) for (const [dA, kind] of [[.085, 'roof'], [.1, 'cloud'], [.21, 'cloud'], [.34, 'cloud']]) if ((prevA < dA && aT >= dA) || (prevA > dA && aT <= dA)) {
      const up = aT >= prevA, big = kind === 'roof';
      for (let i = 0; i < (big ? 30 : 24); i++) { const an = Math.random() * TAU, v = (big ? 90 : 60) + Math.random() * 190; parts.push({ x: w / 2, y: h / 2, vx: Math.cos(an) * v * 1.3, vy: Math.sin(an) * v, life: .7 + Math.random() * .5, max: 1.2, r: 4 + Math.random() * 8, steam: true, cl: !big }) }
      shake = Math.max(shake, big ? 1 : .4); flash = Math.max(flash, big ? .55 : .35); rings.push({ x: w / 2, y: h / 2, r: 6, life: .35 }); if (big) sfx('impact', 1.1)
    }
    prevAl = al; prevA = topMode ? aT : 0;
    x.save(); x.translate(jx, jy);
    // close-up: the camera pushes in on the wrist for the reveal
    const zq = E3(seg(T.hold - .1, T.end - .35)); x.save(); x.translate(Wx, Wy - wd * .5); x.scale(1 + zq * 1.35, 1 + zq * 1.35); x.translate(-Wx, -(Wy - wd * .5));

    if (topMode) {
      const cyT = h * .5, RT = Math.min(w, h) * (.1 - .05 * clamp(aT * 1.1, 0, 1));
      CW.draw(x, w, h, { a: aT, t, cx: w / 2, cy: cyT, R: RT, hands: (c2, zG, cx2, cy2) => {
        PH.still(c2, { key: 'flat', x: cx2 - s * .34 * zG, y: cy2 + s * .16 * zG, s: SFl * zG, mirror: true, anchor: [230, 120] });
        PH.fist(c2, { x: cx2, y: cy2 + u * 1.3 * zG, s: SF * zG, thumb: .5, rot: .04, anchor: [150, 170] });
      } });
    } else {
    // ---- sky -> space
    {   // photographic sky that deepens into space as the coin climbs
      const sg = x.createLinearGradient(0, 0, 0, h); sg.addColorStop(0, mixHex('#1f5fc4', '#03041a', sp)); sg.addColorStop(.7, mixHex('#6fb4f0', '#070a2a', sp)); sg.addColorStop(1, mixHex('#c9e8ff', '#0d1238', sp));
      x.fillStyle = sg; x.fillRect(0, 0, w, h);
      if (sp > 0) { const st = spaceTex(), sc = Math.max(w, h) / 512 * 1.25, dx = -(t * 3) % 512; x.globalAlpha = clamp(sp * 1.2, 0, 1); x.save(); x.scale(sc, sc); for (let ox = -1; ox <= 1; ox++) for (let oy = 0; oy <= 1; oy++) x.drawImage(st, dx + ox * 512 - 40, oy * 512 - al * 120 - 40); x.restore(); x.globalAlpha = 1; }
      if (sp < 1) {
        x.save(); x.globalCompositeOperation = 'lighter'; const sun = x.createRadialGradient(w * .8, h * .1, 0, w * .8, h * .1, w * .7); sun.addColorStop(0, `rgba(255,248,220,${.7 * (1 - sp)})`); sun.addColorStop(1, 'rgba(255,248,220,0)'); x.fillStyle = sun; x.fillRect(0, 0, w, h); x.restore();
        const hz = x.createLinearGradient(0, h * .55, 0, h); hz.addColorStop(0, 'rgba(255,236,200,0)'); hz.addColorStop(1, `rgba(255,226,180,${.38 * (1 - sp)})`); x.fillStyle = hz; x.fillRect(0, h * .55, w, h * .45);
        x.save(); x.globalCompositeOperation = 'lighter'; for (let k = 0; k < 7; k++) { const a = 1.9 + k * .22 + Math.sin(t * .3 + k) * .03, rg = x.createLinearGradient(w * .8, h * .1, w * .8 + Math.cos(a) * w * 1.3, h * .1 + Math.sin(a) * w * 1.3); rg.addColorStop(0, `rgba(255,244,210,${.13 * (1 - sp)})`); rg.addColorStop(1, 'rgba(255,244,210,0)'); x.fillStyle = rg; x.beginPath(); x.moveTo(w * .8, h * .1); x.lineTo(w * .8 + Math.cos(a - .05) * w * 1.4, h * .1 + Math.sin(a - .05) * w * 1.4); x.lineTo(w * .8 + Math.cos(a + .05) * w * 1.4, h * .1 + Math.sin(a + .05) * w * 1.4); x.closePath(); x.fill() } x.restore();
        x.save(); x.globalAlpha = .28 * (1 - sp); x.fillStyle = '#fff'; for (let k = 0; k < 5; k++) { const yy = ((k * .21 + gy / h * .4) % 1.1) * h - h * .05, xx = ((k * .37 + t * .004) % 1.2 - .1) * w; x.beginPath(); x.ellipse(xx, yy, w * (.25 + k % 3 * .08), 3 + k % 2 * 2, -.08, 0, TAU); x.fill() } x.restore();
        drawBank(false);
        const ct = skyTex(), cw2 = w * 1.5, ch2 = cw2 * 3, scy = (gy * .9) % ch2; x.globalAlpha = clamp(1 - sp * 1.5, 0, 1) * .3;
        for (let k = -1; k <= 1; k++) x.drawImage(ct, -w * .25, k * ch2 + scy - ch2 * .55, cw2, ch2);
        x.globalAlpha = 1;
      }
    }
    if (al > .35) {   // the curve of the planet: oceans, cloud swirls, a glowing atmosphere
      const lim = h * (1.32 - .46 * clamp((al - .35) / .65, 0, 1)), RE = w * 1.5, ec = lim + RE;
      const og = x.createRadialGradient(cx - RE * .3, ec - RE * 1.05, RE * .1, cx, ec, RE); og.addColorStop(0, '#3f8be0'); og.addColorStop(.55, '#0f4aa8'); og.addColorStop(1, '#041a4a');
      x.save(); x.beginPath(); x.arc(cx, ec, RE, 0, TAU); x.clip(); x.fillStyle = og; x.fillRect(0, lim - 4, w, h);
      x.fillStyle = '#4a8a4c'; x.globalAlpha = .75; x.beginPath(); x.ellipse(cx - w * .28, lim + h * .06, w * .22, h * .035, .1, 0, TAU); x.ellipse(cx + w * .26, lim + h * .1, w * .18, h * .03, -.1, 0, TAU); x.fill(); x.globalAlpha = .9;
      const ct = skyTex(); x.drawImage(ct, -w * .1 + (t * 4) % 40, lim - 6, w * 1.4, h * .6); x.globalAlpha = 1; x.restore();
      x.save(); x.globalCompositeOperation = 'lighter'; const ag = x.createLinearGradient(0, lim - 26, 0, lim + 22); ag.addColorStop(0, 'rgba(120,190,255,0)'); ag.addColorStop(.55, 'rgba(140,210,255,.8)'); ag.addColorStop(1, 'rgba(80,140,255,0)');
      x.strokeStyle = ag; x.lineWidth = 34; x.beginPath(); x.arc(cx, ec, RE + 8, Math.PI * 1.2, Math.PI * 1.8); x.stroke(); x.restore();
    }

    // ---- ground: skyline, kerb, both arms (scrolls away as the coin climbs)
    if (gy < h * 1.15) {
      x.save(); x.translate(0, gy);
      // a wooden table top under the hands, lit from the upper right
      const ty0 = h * .72, wg = x.createLinearGradient(0, ty0, 0, h * 1.2); wg.addColorStop(0, '#9a6a3c'); wg.addColorStop(.12, '#7a4f2a'); wg.addColorStop(1, '#3a2312');
      x.fillStyle = wg; x.fillRect(0, ty0, w, h * .6);
      x.strokeStyle = 'rgba(30,15,5,.28)'; x.lineWidth = 1.4; for (let i = 0; i < 26; i++) { const yy = ty0 + 10 + i * (h * .5 / 26) * (1 + i * .02); x.beginPath(); x.moveTo(0, yy); x.bezierCurveTo(w * .3, yy + Math.sin(i) * 3, w * .6, yy - Math.cos(i * 1.7) * 3, w, yy + Math.sin(i * .6) * 4); x.stroke(); }
      x.fillStyle = 'rgba(255,230,190,.35)'; x.fillRect(0, ty0, w, 3); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, ty0 - 2, w, 2);
      // the other arm lies flat: the wrist the coin gets slapped onto
      PH.still(x, { key: 'flat', x: Wx - u * .2, y: Wy - wd * .2, s: SFl, mirror: true, anchor: [230, 120] });
      // catching / throwing arm
      const A = [cx + s * .95, h * 1.08];
      let hp = [Hx, Hy], mode = 'fist', thumbA = -.45, slamHand = null;
      if (t < T.flick) { thumbA = -.5 + Math.sin(t * 9) * .03 - .0; hp = [Hx, Hy + Math.sin(t * 12) * 1.5]; }
      else if (t < T.hang) { thumbA = lerp(.35, -.2, seg(T.flick, T.flick + .25)); hp = [Hx, Hy]; }
      else if (t < T.catch) { mode = 'cup'; hp = [Hx, Hy + (1 - E3(seg(T.hang, T.down))) * h * .2]; }
      else if (t < T.sweep) { mode = 'fist'; thumbA = -1.35; hp = [Hx, Hy - Math.sin(seg(T.catch, T.sweep) * Math.PI) * u * .8]; }
      else if (t < T.slam) {
        const p = seg(T.sweep, T.slam), hi = p < .72 ? E3(p / .72) : 1, drop = p < .72 ? 0 : I2((p - .72) / .28);
        const tx = Wx, ty = Wy - wd * .5 - R0 * .6;
        hp = [lerp(Hx, tx, hi), lerp(Hy, ty - u * 2.6, hi) + drop * (u * 2.6)]; mode = drop > 0 ? 'slap' : 'fist'; thumbA = -1.35;
      } else if (t < T.hold) { const k = seg(T.slam, T.hold), tr = 1.2 + 5 * k * k * k; mode = 'slap'; hp = [Wx + Math.sin(t * 53) * tr * .5, Wy - wd * .5 - R0 * .6 + Math.cos(t * 67) * tr * .4]; }   // the hand rattles the coin, harder and harder
      else { const q = E3(seg(T.hold, T.end)); mode = 'slap'; hp = [Wx + q * s * .55, Wy - wd * .5 - R0 * .6 - q * s * .55]; }
      // coin on the wrist (under the hand once slapped) - drawn before the hand
      const rev = E3(seg(T.hold, T.end)), zoom = 1;
      const wcx = Wx, wcy = Wy - wd * .5 - R0 * .3 * zoom;
      // (the coin stays hidden under the palm until the reveal)
      // the throwing hand (real photos): fist with the thumb cocked -> flick -> open palm cup -> fist -> flat slap
      if (t < T.hang) {
        const k = HD2.sstep((t - (T.flick - .09)) / .14), rl = HD2.sstep((t - T.flick - .5) / 1.2);
        const q = t < T.flick - .09 ? 0 : k * (1 - rl * .55);
        const pcy = Hy + (t > T.flick - .09 && t < T.flick + .25 ? -Math.sin(HD2.sstep((t - T.flick + .09) / .3) * Math.PI) * u * .25 : 0) + (t < T.flick ? Math.sin(t * 12) * 1.5 : 0);
        PH.fist(x, { x: Hx, y: pcy, s: SF, thumb: q, rot: .04, anchor: [150, 170] });
      } else if (t < T.catch) {
        const k = HD2.sstep((t - T.hang) / .6), cup = { f: [.7 * k, .72 * k, .74 * k, .66 * k], sp: [-.05 * k, -.02 * k, 0, .04 * k], th: -.25 * k };
        PH.palm(x, { x: rX, y: hp[1], s: SPm, rot: -Math.PI / 2 + .22, pose: cup, anchor: [235, 520] });
      } else if (t < T.slam - .1) {
        PH.fist(x, { x: hp[0], y: hp[1], s: SF, thumb: 0, rot: .04, anchor: [150, 170] });
      } else {
        PH.still(x, { key: 'flat', x: hp[0] + u * .3, y: hp[1], s: SFl * 1.05, anchor: [230, 120] });
      }
      // coin resting on top of the fist before the flick
      if (t < T.flick) flatCoin(x, rX, rY + Math.sin(t * 40) * .4, R0 * .9, 0);
      x.restore();
    }

    }

    // ---- flight
    let cxp = 0, cyp = 0, R = R0, spin = 0, flying = false;
    if (t >= T.flick && t < T.catch) {
      flying = true;
      // straight up from the thumb and straight back down onto the cupped hand: x never changes
      const y0 = lerp(rY, Hy - u * .5, seg(T.flick, T.catch));
      cxp = topMode ? w / 2 : rX; cyp = topMode ? h * .5 : y0 + (h * .3 - y0) * al;
      if (t >= T.up && t < T.hang) { const v = (t - T.up) / (T.hang - T.up), bl = Math.sin(v * Math.PI); cxp += Math.sin(v * 9.4) * s * .06 * bl; cyp += Math.sin(v * 7.1 + 1) * s * .035 * bl }
      spin = Theta * seg(T.flick, T.catch);   // constant angular velocity: nothing slows a free-flying coin's spin
      R = topMode ? Math.min(w, h) * (.1 - .05 * clamp(aT * 1.1, 0, 1)) : R0 * (1 - .5 * al);
      // trails
      const desc = t >= T.hang, speed = desc ? I2(seg(T.hang, T.down)) : 1 - seg(T.flick, T.up);
      for (let i = 0; i < (desc ? 3 : 2); i++) { if (topMode) { const an = Math.random() * TAU; parts.push({ x: cxp + Math.cos(an) * R * .9, y: cyp + Math.sin(an) * R * .9, vx: Math.cos(an) * (50 + Math.random() * 120), vy: Math.sin(an) * (50 + Math.random() * 120), life: .25 + Math.random() * .3, max: .55, r: (desc ? 5 : 2.5) + Math.random() * 4, fire: desc }) } else parts.push({ x: cxp + (Math.random() - .5) * R, y: cyp + (desc ? -R * .3 : R * .5), vx: (Math.random() - .5) * 40, vy: desc ? -30 - Math.random() * 60 : 60 + Math.random() * 120, life: .25 + Math.random() * .3, max: .55, r: (desc ? 5 : 2.5) + Math.random() * 4, fire: desc }) }
      x.save(); x.globalCompositeOperation = 'lighter';
      if (topMode && desc && speed > .05) {   // seen from above, re-entry is a fireball with tongues streaming out around the coin
        const ext = 1 - E3(seg(T.catch - .45, T.catch)), rr = R * (1.8 + speed * 3.6) * ext;
        const fg = x.createRadialGradient(cxp, cyp, R * .6, cxp, cyp, rr * 1.5); fg.addColorStop(0, 'rgba(255,250,200,.95)'); fg.addColorStop(.35, 'rgba(255,170,50,.7)'); fg.addColorStop(.7, 'rgba(255,60,10,.35)'); fg.addColorStop(1, 'rgba(255,40,0,0)'); x.fillStyle = fg; x.beginPath(); x.arc(cxp, cyp, rr * 1.5, 0, TAU); x.fill();
        for (let k = 0; k < 18; k++) { const an = k / 18 * TAU + t * 2.4, L = rr * (.8 + .6 * Math.sin(t * 22 + k * 2.1)) * 1.3, wd = R * .5, c0 = Math.cos(an), s0 = Math.sin(an), tg = x.createLinearGradient(cxp + c0 * R, cyp + s0 * R, cxp + c0 * (R + L), cyp + s0 * (R + L)); tg.addColorStop(0, 'rgba(255,240,170,.9)'); tg.addColorStop(.5, 'rgba(255,120,30,.6)'); tg.addColorStop(1, 'rgba(255,40,0,0)'); x.fillStyle = tg; x.beginPath(); x.moveTo(cxp + c0 * R - s0 * wd, cyp + s0 * R + c0 * wd); x.lineTo(cxp + c0 * (R + L), cyp + s0 * (R + L)); x.lineTo(cxp + c0 * R + s0 * wd, cyp + s0 * R - c0 * wd); x.closePath(); x.fill() }
        glow(x, cxp, cyp, R * 3.6, 'rgba(255,120,30,A)', .5 * speed * ext);
      } else if (desc && speed > .05) {   // re-entry flame cone
        const ext = 1 - E3(seg(T.catch - .17, T.catch)), len = R * (2 + speed * 7) * ext;   // the flames gutter out as the hand closes
        if (ext < .98) for (let i = 0; i < 2; i++) parts.push({ x: cxp + (Math.random() - .5) * R * 1.6, y: cyp - Math.random() * R, vx: (Math.random() - .5) * 30, vy: -40 - Math.random() * 60, life: .8, max: .8, r: 5 + Math.random() * 6, steam: true });
        const g = x.createLinearGradient(cxp, cyp, cxp, cyp - len); g.addColorStop(0, 'rgba(255,255,200,.95)'); g.addColorStop(.35, 'rgba(255,150,40,.8)'); g.addColorStop(1, 'rgba(255,40,10,0)');
        x.fillStyle = g; x.beginPath(); x.moveTo(cxp - R * 1.05, cyp); x.quadraticCurveTo(cxp - R * .5 + Math.sin(t * 40) * 4, cyp - len * .6, cxp + Math.sin(t * 31) * 6, cyp - len); x.quadraticCurveTo(cxp + R * .5, cyp - len * .6, cxp + R * 1.05, cyp); x.closePath(); x.fill();
        glow(x, cxp, cyp, R * 3.4, 'rgba(255,120,30,A)', .5 * speed * ext);
      } else if (!desc) glow(x, cxp, cyp, R * 2.4, 'rgba(255,255,255,A)', .35);
      x.restore();
    }
    // particles
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; const a = p.life / p.max;
      if (p.cl) { p.vx *= 1 - dt * 1.4; p.vy *= 1 - dt * 1.4; glow(x, p.x, p.y, p.r * (1.1 + (1 - a) * 1.6), 'rgba(236,243,255,A)', a * .22); continue }
      if (p.steam) { p.vx *= 1 - dt * .8; glow(x, p.x, p.y, p.r * (1.4 + (1 - a) * 3.2), 'rgba(205,212,225,A)', a * .32); continue }
      glow(x, p.x, p.y, p.r * (1.6 + (1 - a)), p.fire ? (a > .5 ? 'rgba(255,220,120,A)' : 'rgba(255,90,20,A)') : 'rgba(255,255,255,A)', a * .8);
    }
    if (t >= T.catch && t < T.catch + .55) { const k = (t - T.catch) / .55; glow(x, Hx, Hy - u * .9, u * (2.6 - k * 1.8), 'rgba(255,140,40,A)', .6 * (1 - k) * (.7 + .3 * Math.sin(t * 60))) }
    if (t >= T.catch && t < T.catch + 1.1) for (let i = 0; i < 2; i++) parts.push({ x: Hx + (Math.random() - .5) * u * 1.6, y: Hy - u * .8, vx: (Math.random() - .5) * 26, vy: -35 - Math.random() * 70, life: 1 + Math.random() * .6, max: 1.6, r: 6 + Math.random() * 7, steam: true });
    x.restore();
    if (flying && t < T.catch) {
      const mach = spd / 1235;
      if (mach > 1) {   // shock cone and a condensation halo around the coin
        const k = clamp((mach - 1) / .13, 0, 1), dn = t >= T.hang ? -1 : 1;
        x.save(); x.globalCompositeOperation = 'lighter';
        for (const sd of [-1, 1]) { const g = x.createLinearGradient(cxp, cyp, cxp + sd * R * 3, cyp + dn * R * 5); g.addColorStop(0, `rgba(255,255,255,${.7 * k})`); g.addColorStop(1, 'rgba(160,200,255,0)'); x.strokeStyle = g; x.lineWidth = 3; x.beginPath(); x.moveTo(cxp, cyp); x.lineTo(cxp + sd * R * 3, cyp + dn * R * 5.5); x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.moveTo(cxp + sd * R * .3, cyp + dn * R * .6); x.lineTo(cxp + sd * R * 3.4, cyp + dn * R * 5); x.stroke() }
        const hg = x.createRadialGradient(cxp, cyp, R * .8, cxp, cyp, R * 2.6); hg.addColorStop(0, `rgba(255,255,255,${.5 * k})`); hg.addColorStop(.5, `rgba(200,225,255,${.18 * k})`); hg.addColorStop(1, 'rgba(200,225,255,0)'); x.fillStyle = hg; x.beginPath(); x.ellipse(cxp, cyp, R * 2.6, R * 1.5, 0, 0, TAU); x.fill();
        x.restore();
        if (!fired.sb2 && t >= T.hang) { fired.sb2 = 1; tBoom = t; flash = Math.max(flash, .4); shake = Math.max(shake, .8); rings.push({ x: cxp, y: cyp, r: 10, life: .55 }); sfx('impact', 1.3) }
        if (!fired.sb && t < T.hang) { fired.sb = 1; tBoom = t; flash = Math.max(flash, .55); shake = Math.max(shake, 1); rings.push({ x: cxp, y: cyp, r: 10, life: .55 }, { x: cxp, y: cyp, r: 2, life: .4 }); sfx('impact', 1.6) }
      }
      spinCoin(x, cxp, cyp, R, spin); drawBank(true)
    }

    // ---- sound: wind as it climbs, fire as it falls back in, impacts, a bell for the reveal
    if (t >= T.flick && t < T.hang) sfx('loop', 'wind', clamp(al * 1.1, .15, 1) * (t < T.up ? 1 : .35));
    else if (t >= T.hang && t < T.catch) { const dd = I2(seg(T.hang, T.down)); sfx('loop', 'wind', .35 + dd * .65); sfx('loop', 'fire', .15 + dd * .85) }
    else if (t >= T.catch && t < T.catch + .25) sfx('loop', 'fire', .5 * (1 - (t - T.catch) / .25));
    if (t >= T.catch && !fired.cs) { fired.cs = 1; sfx('impact', 1.2); sfx('sizzle') }
    if (t >= T.slam + .3 && !fired.dr) { fired.dr = 1; sfx('drumroll', T.hold - T.slam - .3) }
    if (t >= T.slam && !fired.ss) { fired.ss = 1; sfx('impact', .8) }
    if (t >= T.hold + .3 && !fired.ds) { fired.ds = 1; sfx('ding') }
    if (t >= T.hold + .5 && !fired.wow) { fired.wow = 1; sfx('wow') }
    if (t >= T.flick && !fired.fs) { fired.fs = 1; sfx('flick') }
    // ---- events
    if (t >= T.flick && !fired.flick) { fired.flick = 1; burst(rX, rY, 14, false); shake = .5; rings.push({ x: rX, y: rY, r: 8, life: .4 }); }
    if (t >= T.catch && !fired.catch) { fired.catch = 1; burst(Hx, Hy - u * .5, 22, true); shake = 1; flash = .5; rings.push({ x: Hx, y: Hy - u, r: 8, life: .5 }); }
    if (t >= T.slam && !fired.slam) { fired.slam = 1; burst(Wx, Wy - wd * .5, 26, false); shake = 1.2; flash = .55; rings.push({ x: Wx, y: Wy - wd * .6, r: 10, life: .55 }); }
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.life -= dt; r.r += dt * 520; if (r.life <= 0) { rings.splice(i, 1); continue; } x.strokeStyle = `rgba(255,255,255,${r.life * 1.8})`; x.lineWidth = 6; x.beginPath(); x.ellipse(r.x, r.y, r.r, r.r * .55, 0, 0, TAU); x.stroke(); x.strokeStyle = `rgba(26,15,31,${r.life * 1.4})`; x.lineWidth = 2; x.beginPath(); x.ellipse(r.x, r.y, r.r * .85, r.r * .47, 0, 0, TAU); x.stroke(); }
    if (flash > 0) { x.fillStyle = `rgba(255,255,255,${flash})`; x.fillRect(-20, -20, w + 40, h + 40); }
    { const iq = (t - T.flick) / .6; if (iq >= 0 && iq <= 1) { dbzImpact(x, w, h, rX, rY, iq, 5); if (iq < .5) shake = Math.max(shake, 1.2) } }
    if (t - camCut < .3 && t - camCut >= 0) { const k = 1 - (t - camCut) / .3; x.save(); x.strokeStyle = `rgba(255,255,255,${.7 * k})`; x.lineCap = 'round'; for (let i = 0; i < 36; i++) { const an = i / 36 * TAU + i * .37, r0 = Math.min(w, h) * (.14 + (1 - k) * .3 + (i % 5) * .02), r1 = r0 + Math.min(w, h) * (.3 + (i % 3) * .1); x.lineWidth = 1.5 + (i % 4); x.beginPath(); x.moveTo(w / 2 + Math.cos(an) * r0, h / 2 + Math.sin(an) * r0 * .8); x.lineTo(w / 2 + Math.cos(an) * r1, h / 2 + Math.sin(an) * r1 * .8); x.stroke() } x.restore() }

    x.restore();
    // ---- overlays: command, altitude, stamp, fuse
    ww.cmd(x, w, h, 'FLIP!', t / .9);
    if (t >= T.flick && t < T.catch) {
      speedo(x, w, h, spd, t);
      // atmosphere text removed
      if (t - tBoom < .9) ww.text(x, 'SUPERSONIC!', w * .6, h * .34, Math.min(w * .1, h * .15), '#fff27a', Math.sin(t * 30) * .04, -.1);
      if (tSpace >= 0 && t - tSpace < 1.1 && t < T.down) ww.text(x, 'SPACE!', w * .64, h * .2, Math.min(w * .12, h * .2), '#7dffea', Math.sin(t * 12) * .06, -.1);
      if (t > T.hang + .35 && t < T.down) ww.text(x, 'INCOMING!', w * .64, h * .2, Math.min(w * .1, h * .17), '#ff9a3d', Math.sin(t * 30) * .05, -.1);
    }
    if (t > T.slam + .5 && t < T.hold) { const k = seg(T.slam, T.hold), vg = x.createRadialGradient(cx, h * .6, h * .2, cx, h * .6, Math.max(w, h) * .8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${.15 + .45 * k})`); x.fillStyle = vg; x.fillRect(0, 0, w, h);
      ww.text(x, 'HEADS OR TAILS?', cx, h * .2, Math.min(w * .1, h * .12), '#ffe066', Math.sin(t * 6) * .03, -.06) }
    const settled = t >= T.end;
    if (t >= T.hold) reveal(x, w, h, cx, t - T.hold);
    if (!settled) ww.fuse(x, w, h, 1 - t / T.end, t);
    x.restore();
    if (t >= T.hold + 2.7 && !done) { done = true; opts.onEnd?.(landed) }
    if (!opts.noBadges) coinBadges(x, w, h, t, T.hold, landed, call, films, faces);
  });
  return { stop: () => stop(canvas) };
}


/* Coin flip as two pre-rendered films (art/coin-heads.mp4, art/coin-tails.mp4): the heavy canvas scene is recorded once,
   so any device just plays a video. Corner badges stay live on a small overlay. Falls back to the live scene if a video fails. */
const COIN_EV = {};
// The coin film is played from picture sheets on the Fire TV. The first sheet of each possible outcome is fetched and decoded while the player is still choosing,
// so nothing waits (and the screen never goes black) after heads or tails is picked. Only one call's worth is held (2 sheets), and it is released after use.
let coinPre = {};
function coinPreload(call) {
  if (!(window.FireTV || /[?&]cs=1/.test(location.search))) return;
  const want = {}; for (const l of [0, 1]) { const n = (call ? 'tails' : 'heads') + '-' + (l ? 'tails' : 'heads'); want[n] = 1; if (!coinPre[n]) { const im = new Image(); im.onload = () => { im.__ok = 1 }; im.onerror = () => { im.__bad = 1 }; im.src = 'art/coin-' + n + '-s01.jpg'; try { im.decode && im.decode().catch(() => {}) } catch {} coinPre[n] = im } }
  for (const n in coinPre) if (!want[n]) { try { coinPre[n].src = '' } catch {} delete coinPre[n] }
}
function coinPreFree() { for (const n in coinPre) { try { coinPre[n].src = '' } catch {} } coinPre = {} }
function coinVideo(box, opts) {
  const films = opts.films || [], call = (opts.call === 'tails' || opts.side === 'tails') ? 1 : 0;
  const landed = Math.random() < .5 ? 0 : 1, name = (call ? 'tails' : 'heads') + '-' + (landed ? 'tails' : 'heads');
  const faces = [disc(films[0], 160), disc(films[1], 160)];
  box.innerHTML = '<canvas class="coinVid"></canvas><video class="coinSrc" playsinline muted preload="auto" disablepictureinpicture></video><canvas class="coinOver"></canvas>';
  const v = box.querySelector('video'), vc = box.querySelector('canvas.coinVid'), ov = box.querySelector('canvas.coinOver');
  vc.width = 960; vc.height = 540; const vx = vc.getContext('2d'); let seen = false, probeAt = 0;
  // Some TV players decode the film but never show their own video layer (a black box with sound). Copying each frame onto a canvas always shows.
  const blit = t => { try { vx.drawImage(v, 0, 0, 960, 540) } catch { return }
    if (!seen && t > probeAt) { probeAt = t + .5; try { const d = vx.getImageData(0, 0, 960, 540, { }).data; let m = 0; for (let k = 0; k < d.length; k += 4 * 997) m = Math.max(m, d[k], d[k + 1], d[k + 2]); if (m > 12) seen = true } catch { seen = true } } };
  let dead = false, done = false, ev = null, idx = 0, last = -1, fell = false;
  const HOLD = 12.8, END = 15.5;
  const paint = t => { const r = box.getBoundingClientRect(), w = Math.max(240, r.width | 0), h = Math.max(180, r.height | 0), d = Math.min(2, window.devicePixelRatio || 1);
    if (ov.width !== (w * d | 0) || ov.height !== (h * d | 0)) { ov.width = w * d | 0; ov.height = h * d | 0 }
    const x = ov.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); coinBadges(x, w, h, t, HOLD, landed, call, films, faces) };
  // Fire TV: play the film as a few big picture sheets instead of a video. Pictures are what every TV browser shows reliably.
  const spr = (window.FireTV || /[?&]cs=1/.test(location.search)) ? { FPS: 15, PER: 16, N: Math.ceil(END * 15 / 16) + 1, sheets: [], t0: 0, last: 0, begun: false, born: performance.now() } : null;
  const sprLoad = i => { if (i >= spr.N || spr.sheets[i]) return; if (i === 0 && coinPre[name]) { spr.sheets[0] = coinPre[name]; delete coinPre[name]; return } const im = new Image(); im.onload = () => { im.__ok = 1 }; im.onerror = () => { im.__bad = 1 }; im.src = 'art/coin-' + name + '-s' + String(i + 1).padStart(2, '0') + '.jpg'; spr.sheets[i] = im };
  const sprStep = () => {
    const now = performance.now();
    if (!spr.begun) { sprLoad(0); sprLoad(1); const s0 = spr.sheets[0]; if (s0.__bad || now - spr.born > 6000) { fallback(); return 0 } if (!s0.__ok) { vx.fillStyle = '#0d1117'; vx.fillRect(0, 0, 960, 540); vx.fillStyle = '#f0c75c'; vx.font = '700 44px "Barlow Condensed",system-ui,sans-serif'; vx.textAlign = 'center'; vx.fillText('TOSSING THE COIN…', 480, 280); return 0 } coinPreFree(); spr.begun = true; spr.t0 = now; spr.last = now }
    const dt = now - spr.last; spr.last = now;
    let f = Math.floor((now - spr.t0) / 1000 * spr.FPS); f = Math.min(f, spr.N * spr.PER - 1);
    const si = f >> 4, ix = f & 15, im = spr.sheets[si];
    if (!im || !im.__ok) { sprLoad(si); spr.t0 += dt; if (im && im.__bad) { fallback(); return 0 } return Math.max(0, (now - spr.t0) / 1000) }   // the next sheet is still arriving: hold the clock
    try { vx.drawImage(im, (ix % 4) * 480, (ix >> 2) * 270, 480, 270, 0, 0, 960, 540) } catch (e) { fallback(); return 0 }
    sprLoad(si + 1); sprLoad(si + 2); if (spr.sheets[si - 2]) { spr.sheets[si - 2].src = ''; spr.sheets[si - 2] = null }
    return (now - spr.t0) / 1000;
  };
  const fallback = () => { if (dead || fell) return; fell = true; v.remove(); ov.remove(); const c = document.createElement('canvas'); box.appendChild(c); c.style.cssText = 'width:100%;height:100%;display:block'; coin(c, opts) };
  const tick = () => {
    if (dead || fell) return;
    if (!box.isConnected) { dead = true; return }
    const t = spr ? sprStep() : (v.currentTime || 0);
    if (!spr && t > 0) { blit(t); if (!seen && t > 1.6) { fallback(); return } }
    if (ev) { let lp = null; while (idx < ev.length && ev[idx][0] <= t) { const e = ev[idx++]; if (e[1] === 'loop') lp = e; else try { opts.sfx?.(e[1], e[2], e[3]) } catch {} } if (lp) try { opts.sfx?.(lp[1], lp[2], lp[3]) } catch {} }
    const ph = t >= HOLD ? 1 : 0; if (ph !== last) { last = ph; paint(t) }
    if (t >= END && !done) { done = true; opts.onEnd?.(landed) }
    requestAnimationFrame(tick);
  };
  v.addEventListener('error', fallback);
  v.addEventListener('ended', () => { if (!done) { done = true; opts.onEnd?.(landed) } });
  fetch('art/coin-' + name + '.json').then(r => r.json()).then(j => { ev = j }).catch(() => {});
  paint(0);
  if (!spr) {
  // Fetch the film into memory first: bundled apps serve assets without byte ranges, which stops some players streaming it.
  fetch('art/coin-' + name + '.mp4').then(r => r.ok ? r.blob() : Promise.reject(new Error('film ' + r.status))).then(b => {
    if (dead || fell) return;
    v.src = URL.createObjectURL(b); v.load();
    const p = v.play(); if (p && p.catch) p.catch(fallback);
  }).catch(fallback);
  // if nothing is moving a few seconds later, the player cannot show it: use the live scene instead
  setTimeout(() => { if (!dead && !fell && !done && (v.currentTime || 0) < .2) fallback() }, 5000);
  }
  requestAnimationFrame(tick);
  return { stop: () => { dead = true; try { v.pause() } catch {} } };
}

/* --------------------------------------------------------------- 3D claw rig */
/* The cabinet is a bright illustrated image of an empty machine (art/claw-empty.jpg).
   Prizes and the claw are drawn on top with the same perspective the image was made with. */
const clawBg = new Image(); clawBg.src = 'art/claw-empty.jpg';
const CG = { CX: 640, HWF: 470, FY: 640, YH: 330, HS: 383, K: .9, W: 1280, H: 800, VX: 170, VY: 200, VW: 940, VH: 440 };   // view = the glass only: no control deck, marquee or prize door
function cproj(wx, wy, wz) {
  const d = clamp((wz + .4) / .9, 0, 1), s = 1 / (1 + CG.K * d);
  return [CG.CX + wx * CG.HWF * s, CG.YH + (CG.FY - wy * CG.HS - CG.YH) * s, s];
}
function claw(canvas, opts) {
  const S = { x: 0, z: .1, y: 1, open: 1, state: 'aim', t: 0, held: null, drop: 0, sway: 0, swayV: 0, tries: 0, will: null, grabT: 0 };
  const GRIP = .5;   // how far the fingers stay open around a caught case
  const slotPos = i => ({
    x: ((i % 4) - 1.5) * .40 + .16 + (Math.random() - .5) * .04,
    z: ((i / 4) | 0) * .32 - .26 + (Math.random() - .5) * .04
  });
  const bed = opts.prizes.map((m, i) => ({ m, ...slotPos(i), rot: (Math.random() - .5) * .3, y: 0, vy: 0, taken: false, slot: i }));
  let result = null, pulse = 0;
  const scr = { name: 'idle', t0: 0 }, DUR = { drop: 1.6, close: 1.0, grab: 1.4, miss: 2.6, slip: 2.4, empty: 2.0, win: 3.8 };
  const ev = (type, payload) => {
    if (type === 'closed') scr.name = 'close'; else if (type === 'grab') scr.name = 'grab'; else if (type === 'miss' || type === 'slip' || type === 'empty' || type === 'won') scr.name = type === 'won' ? 'win' : type; else { opts.onEvent?.(type, payload); return; }
    scr.t0 = pulse; opts.onEvent?.(type, payload);
  };
  /* Free play: the cabinet never runs dry. When most of the bed has been won, the machine
     tips a fresh load of cases in from above so there are always prizes to go for. */
  function restock() {
    const fresh = opts.refill ? opts.refill(bed.length) : [];
    bed.forEach((c, i) => {
      if (!c.taken && c.y === 0 && c.vy === 0) return;      // still sitting in the bed
      if (c === S.held) return;
      const m = fresh[i] || c.m;
      Object.assign(c, { m, ...slotPos(c.slot), rot: (Math.random() - .5) * .3, y: 1.1 + (i % 4) * .22, vy: 0, taken: false, chute: false });
    });
    ev('restock');
  }
  function backToAim() {
    S.state = 'aim'; S.open = 1; S.x = Math.min(S.x, .85);
    if (bed.filter(c => !c.taken).length < 4) restock();
    ev('ready');
  }

  function physics(dt) {
    S.t += dt; pulse += dt; if (S.held) S.grabT = (S.grabT || 0) + dt;
    S.swayV += (-S.sway * 9 - S.swayV * 2.4) * dt;
    S.sway += S.swayV * dt;
    if (S.state === 'drop') {
      S.y -= dt * (1.7 + S.drop * 2.2);
      if (S.y <= .12) {
        S.y = .12; S.state = 'close'; S.t = 0; ev('closed');
        /* the catch is decided as the fingers start to close: on a catch they stop on the edges of the case instead of shutting on nothing */
        let best = null, bd = 9;
        for (const c of bed) {
          if (c.taken) continue;
          const d = Math.hypot(c.x - S.x, c.z - S.z);
          if (d < bd) { bd = d; best = c; }
        }
        S.will = best && bd < .26 && Math.random() < clamp(1.02 - bd * 3.1, .18, .92) ? best : null;
      }
    } else if (S.state === 'close') {
      const shut = S.will ? GRIP : 0;
      S.open = Math.max(shut, S.open - dt * 3.4);
      if (S.open <= shut) {
        if (S.will) { S.held = S.will; S.held.taken = true; S.grabT = 0; ev('grab', S.held.m); } else ev('miss');
        S.will = null; S.state = 'lift'; S.t = 0;
      }
    } else if (S.state === 'lift') {
      S.y = Math.min(1, S.y + dt * .9);
      if (S.held) {
        S.held.x = lerp(S.held.x, S.x + S.sway * .1, dt * 8);
        S.held.z = lerp(S.held.z, S.z, dt * 8);
        S.held.y = S.y - .17;
        if (Math.random() < dt * .18) { S.held.taken = false; S.held.vy = -.4; S.held = null; S.open = 1; ev('slip'); }
      }
      if (S.y >= .98) {
        if (S.held) { S.state = 'carry'; S.t = 0; }
        else { ev('empty'); backToAim(); }
      }
    } else if (S.state === 'carry') {
      S.x = lerp(S.x, -.8, dt * 1.9); S.z = lerp(S.z, CHUTE.z, dt * 1.9);
      if (S.held) { S.held.x = S.x + S.sway * .1; S.held.z = S.z; S.held.y = S.y - .17; }
      if (Math.abs(S.x + .8) < .03 && Math.abs(S.z - CHUTE.z) < .04) { S.state = 'hover'; S.t = 0 }
    } else if (S.state === 'hover') {   // over the chute: the prize bobs and swings on the claw for a moment, then it is let go
      const fade = 1 - Math.min(1, S.t / 1.2);
      if (S.held) { S.held.x = S.x + S.sway * .1; S.held.z = S.z; S.held.y = S.y - .17; S.held.rot = 0; S.swayV += Math.sin(S.t * 5) * dt * .35 * fade }   /* it sits still in the claw and just swings a little on the cable */
      if (S.t > 1.2) {
        S.open = 1; S.state = 'release'; S.t = 0;
        if (S.held) { result = S.held.m; ev('won', S.held.m); S.held.vy = -.2; S.held.chute = true; S.held.x = CHUTE.x; S.held.z = CHUTE.z; }
        S.held = null;
      }
    } else if (S.state === 'release') {
      if (S.t > .9) { S.x = 0; S.z = .1; S.y = 1; backToAim(); }
    }
    for (const c of bed) {
      if (c.chute) {                                     // won case drops straight down the prize chute
        c.vy -= dt * 3.2; c.y += c.vy * dt;
        if (c.y < -.5) { c.chute = false; c.y = 0; c.vy = 0; }
      } else if (c.y > 0 || c.vy < 0) {
        c.vy -= dt * 2.4; c.y += c.vy * dt;
        if (c.y < 0) { c.y = 0; c.vy *= -.25; }
      }
    }
  }

  const STATE = { aim: 'AIM THE CLAW, THEN DROP', drop: 'DROPPING…', close: 'GRABBING…', lift: 'LIFTING…', carry: 'CARRYING YOUR PRIZE', hover: 'OVER THE CHUTE…', release: 'RELEASING…' };


  /* ---- little CRT inside the cabinet that plays 90s-cartoon claw machine shorts ---- */
  let x = null; const SW = 224, SH = 134;
  const eio = p => 1 - Math.pow(1 - clamp(p, 0, 1), 3);
  function mface(cx, cy, r, mood, tm) {
    x.lineCap = 'round';
    for (const sd of [-1, 1]) {
      const ex = cx + sd * r * .62;
      if (mood === 'dead') { x.strokeStyle = '#1b1020'; x.lineWidth = r * .18; x.beginPath(); x.moveTo(ex - r * .26, cy - r * .26); x.lineTo(ex + r * .26, cy + r * .26); x.moveTo(ex + r * .26, cy - r * .26); x.lineTo(ex - r * .26, cy + r * .26); x.stroke(); }
      else if (mood === 'happy') { x.strokeStyle = '#1b1020'; x.lineWidth = r * .18; x.beginPath(); x.arc(ex, cy + r * .12, r * .28, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
      else {
        x.fillStyle = '#fff'; x.strokeStyle = '#1b1020'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(ex, cy, r * .4, r * (mood === 'shock' ? .55 : .44), 0, 0, TAU); x.fill(); x.stroke();
        x.fillStyle = '#1b1020'; const lk = mood === 'dizzy' ? Math.cos(tm * 10) * r * .15 : (mood === 'sad' ? 0 : r * .05); x.beginPath(); x.arc(ex + lk, cy + (mood === 'sad' ? r * .15 : 0), r * (mood === 'shock' ? .11 : .19), 0, TAU); x.fill();
        if (mood === 'smug') { x.fillStyle = '#5a5a70'; x.fillRect(ex - r * .42, cy - r * .5, r * .84, r * .5); }
      }
      x.strokeStyle = '#2a1608'; x.lineWidth = r * .2; x.beginPath();
      if (mood === 'angry') { x.moveTo(ex - sd * r * .5, cy - r * .8); x.lineTo(ex + sd * r * .1, cy - r * .42); }
      else if (mood === 'sad') { x.moveTo(ex - sd * r * .1, cy - r * .85); x.lineTo(ex + sd * r * .5, cy - r * .55); }
      else if (mood === 'shock') { x.moveTo(ex - r * .35, cy - r * .9); x.quadraticCurveTo(ex, cy - r * 1.15, ex + r * .35, cy - r * .9); }
      else { x.moveTo(ex - r * .35, cy - r * .72); x.lineTo(ex + r * .35, cy - r * .72); }
      x.stroke();
    }
    const my = cy + r * 1.0; x.strokeStyle = '#1b1020'; x.lineWidth = Math.max(1.5, r * .1);
    if (mood === 'shock' || mood === 'happy') { x.fillStyle = '#2a0610'; x.beginPath(); if (mood === 'shock') x.ellipse(cx, my, r * .22, r * .3, 0, 0, TAU); else { x.moveTo(cx - r * .6, my - r * .15); x.quadraticCurveTo(cx, my + r * .8, cx + r * .6, my - r * .15); x.closePath(); } x.fill(); x.stroke(); }
    else if (mood === 'sad' || mood === 'dead') { x.beginPath(); x.arc(cx, my + r * .3, r * .4, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); }
    else if (mood === 'smug') { x.beginPath(); x.moveTo(cx - r * .5, my); x.quadraticCurveTo(cx + r * .1, my + r * .35, cx + r * .6, my - r * .2); x.stroke(); }
    else { x.beginPath(); x.moveTo(cx - r * .5, my); x.lineTo(cx + r * .5, my); x.stroke(); }
  }
  function sglove(cx, cy, r, a) { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = '#fff'; x.strokeStyle = '#2a2a38'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(0, 0, r, r * .85, 0, 0, TAU); x.fill(); x.stroke(); x.restore(); }
  function clawChar(cx, cy, s, mood, open, tm, rot = 0) {
    x.save(); x.translate(cx, cy); x.rotate(rot);
    x.strokeStyle = '#d9dee6'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -300); x.lineTo(0, -s * .3); x.stroke();
    for (const d of [-1, 1]) { x.strokeStyle = '#1b1020'; x.lineWidth = s * .2; x.lineCap = 'round'; x.beginPath(); x.moveTo(d * s * .42, s * .1); x.quadraticCurveTo(d * s * (.7 + open * .3), s * .6, d * s * (.28 + open * .5), s * 1.05); x.stroke(); x.strokeStyle = '#eef2f6'; x.lineWidth = s * .12; x.stroke(); }
    const g = x.createLinearGradient(-s * .5, 0, s * .5, 0); g.addColorStop(0, '#8d97a4'); g.addColorStop(.4, '#f6f9fc'); g.addColorStop(1, '#7b8592');
    x.fillStyle = g; x.strokeStyle = '#1b1020'; x.lineWidth = 2.5; x.beginPath(); x.roundRect(-s * .55, -s * .38, s * 1.1, s * .78, s * .24); x.fill(); x.stroke();
    mface(0, -s * .04, s * .22, mood, tm);
    x.restore();
  }
  function dvdChar(cx, cy, s, mood, rot, tm, hands = 0) {
    x.save(); x.translate(cx, cy); x.rotate(rot);
    x.fillStyle = '#1d2a55'; x.strokeStyle = '#f4e7bd'; x.lineWidth = 3; x.fillRect(-s * .38, -s * .52, s * .76, s * 1.04); x.strokeRect(-s * .38, -s * .52, s * .76, s * 1.04);
    x.fillStyle = '#e23a35'; x.fillRect(-s * .38, -s * .52, s * .76, s * .11);
    x.fillStyle = '#ffe48a'; x.font = `900 ${s * .12}px Arial`; x.textAlign = 'center'; x.fillText('DVD', 0, s * .45);
    mface(0, -s * .06, s * .22, mood, tm);
    sglove(-s * .46, s * .05 + hands * -s * .5, s * .11, 0); sglove(s * .46, s * .05 + hands * -s * .5, s * .11, 0);
    x.restore();
  }
  function stxt(text, cx, cy, size, p, hue) {
    if (p <= 0) return; const sc = size * (1 + Math.max(0, 1 - clamp(p, 0, 1)) * .6) * Math.min(1, p * 3 + .3);
    x.save(); x.translate(cx, cy); x.rotate(-.05); x.font = `900 ${sc}px Impact,"Arial Black",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.fillStyle = '#05002a'; x.fillText(text, 2, 2.5); x.lineWidth = sc * .22; x.strokeStyle = '#0a0a7a'; x.strokeText(text, 0, 0);
    const gr = x.createLinearGradient(0, -sc * .5, 0, sc * .5); gr.addColorStop(0, '#fffbb0'); gr.addColorStop(.5, hue || '#ffd62e'); gr.addColorStop(1, '#e22a1c');
    x.lineWidth = sc * .08; x.strokeStyle = '#fff'; x.strokeText(text, 0, 0); x.fillStyle = gr; x.fillText(text, 0, 0); x.restore();
  }
  function sburst(c1, c2, sp) { const n = 14; for (let i = 0; i < n; i++) { const a = pulse * sp + i / n * TAU, b = a + TAU / n * .5; x.fillStyle = i % 2 ? c1 : c2; x.beginPath(); x.moveTo(SW / 2, SH / 2); x.lineTo(SW / 2 + Math.cos(a) * 200, SH / 2 + Math.sin(a) * 200); x.lineTo(SW / 2 + Math.cos(b) * 200, SH / 2 + Math.sin(b) * 200); x.closePath(); x.fill(); } }
  function confetti(a, n = 24) { const C = ['#ffd93b', '#ff4d6d', '#38d5ff', '#7dff6a', '#ff9a3d']; for (let i = 0; i < n; i++) { const e = (a * .7 + i * .13) % 1.6; x.fillStyle = C[i % 5]; x.save(); x.translate((i * 53) % SW, -6 + e / 1.6 * (SH + 12)); x.rotate(a * 5 + i); x.fillRect(-3, -1.5, 6, 3); x.restore(); } }
  function drawScreen(ctx) {
    x = ctx;
    const age = pulse - scr.t0, name = scr.name !== 'idle' && age > DUR[scr.name] ? 'idle' : scr.name, a = name === 'idle' ? pulse : age;
    x.save(); x.translate(522, 252);
    x.fillStyle = '#0c0914'; x.beginPath(); x.roundRect(-9, -9, SW + 18, SH + 22, 16); x.fill(); x.strokeStyle = '#5a4b94'; x.lineWidth = 3; x.stroke();
    x.fillStyle = '#3cdc6a'; x.beginPath(); x.arc(SW - 4, SH + 6, 3, 0, TAU); x.fill();
    x.beginPath(); x.roundRect(0, 0, SW, SH, 10); x.clip();
    const bg = x.createLinearGradient(0, 0, 0, SH); bg.addColorStop(0, '#07033a'); bg.addColorStop(1, '#2b0d62'); x.fillStyle = bg; x.fillRect(0, 0, SW, SH);
    if (name === 'idle') {
      sburst('rgba(120,70,255,.3)', 'rgba(20,10,120,0)', .25);
      for (let i = 0; i < 14; i++) { x.globalAlpha = .3 + .6 * Math.abs(Math.sin(a * 2 + i)); x.fillStyle = '#fff'; x.fillRect((i * 71) % SW, (i * 37) % (SH - 30), 2, 2); } x.globalAlpha = 1;
      clawChar(SW / 2, 30 + Math.sin(a * 2) * 6, 26, 'happy', .5 + .4 * Math.sin(a * 3), a);
      stxt('WIN A DVD!', SW / 2, 88, 28, 1, '#ffd62e'); stxt('FREE PLAY', SW / 2, 114, 15, 1, '#8fe3ff');
    } else if (name === 'drop') {
      sburst('rgba(70,140,255,.35)', 'rgba(10,10,90,0)', 1.2);
      x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1.5; for (let i = 0; i < 8; i++) { const lx = 20 + i * 26, ly = (a * 260 + i * 40) % SH; x.beginPath(); x.moveTo(lx, ly); x.lineTo(lx, ly - 22); x.stroke(); }
      clawChar(SW / 2, 22 + eio(a / 1.2) * 44, 28, 'shock', 1, a); stxt('DROP!', SW / 2, 112, 26, a / .3, '#7fe7ff');
    } else if (name === 'close') {
      sburst('rgba(255,120,60,.3)', 'rgba(60,10,10,0)', .8);
      clawChar(SW / 2 + Math.sin(a * 40) * 1.5, 62, 30, 'angry', 1 - eio(a / .8), a); stxt('GRAB!', SW / 2, 112, 26, a / .25, '#ffb02e');
    } else if (name === 'grab') {
      sburst('rgba(60,200,120,.3)', 'rgba(10,60,30,0)', .8);
      clawChar(SW / 2, 40 + Math.sin(a * 6) * 3, 28, 'smug', 0, a); dvdChar(SW / 2, 82, 38, 'shock', Math.sin(a * 14) * .12, a); stxt('GOT ONE?', SW / 2, 120, 18, a / .3, '#9bff9b');
    } else if (name === 'miss') {
      sburst('rgba(255,60,90,.25)', 'rgba(60,0,20,0)', .3);
      clawChar(SW / 2 - 40, 40 + Math.max(0, Math.sin(a * 6)) * 3, 28, a < 1.2 ? 'shock' : 'dead', .8, a, Math.sin(a * 9) * .1 * (a < 1.4 ? 1 : 0));
      dvdChar(SW / 2 + 50, 88 - Math.abs(Math.sin(a * 6)) * 8, 38, 'smug', .18 * Math.sin(a * 4), a, 1);
      stxt('MISS!', SW / 2, 20, 26, a / .3, '#ff7ab8'); stxt('SO CLOSE!', SW / 2 - 10, 118, 15, (a - .5) / .4, '#fff04a');
    } else if (name === 'slip') {
      sburst('rgba(255,160,40,.25)', 'rgba(60,30,0,0)', .5);
      const fall = a > .8 ? Math.pow((a - .8) / 1.2, 2) : 0;
      clawChar(SW / 2, 36 + Math.sin(a * 5) * 2, 28, 'shock', a > .8 ? 1 : 0, a);
      dvdChar(SW / 2 + (a > .8 ? Math.sin(a * 8) * 12 * fall : 0), 70 + fall * 48, 36, a > .8 ? 'happy' : 'angry', Math.sin(a * 22) * .2 * (a < .8 ? 1 : .3) + fall * .6, a, a > .8 ? 1 : 0);
      stxt('SLIPPED!', SW / 2, 118, 22, (a - .7) / .35, '#ffb02e');
    } else if (name === 'empty') {
      clawChar(SW / 2, 54, 30, 'sad', .9, a, Math.sin(a * 5) * .08); stxt('?', SW / 2 + 52, 40, 40, a / .3, '#9fd0ff'); stxt('NOTHING!', SW / 2, 112, 22, a / .3, '#ff9a6a');
    } else {                                           // win
      sburst('rgba(255,214,60,.4)', 'rgba(255,120,0,0)', 1.4);
      const jump = Math.abs(Math.sin(a * 6)) * 14;
      dvdChar(SW / 2, 78 - jump, 48, 'happy', Math.sin(a * 6) * .1, a, 1); clawChar(34, 44 + Math.sin(a * 6 + 1) * 4, 22, 'happy', 1, a, .15); clawChar(SW - 34, 44 + Math.sin(a * 6 + 2) * 4, 22, 'happy', 1, a, -.15);
      confetti(a); stxt('WINNER!', SW / 2, 22, 30, a / .3, '#fff04a'); stxt('PRIZE!', SW / 2, 118, 18, (a - .4) / .3, '#7dff6a');
    }
    for (let y = 0; y < SH; y += 3) { x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(0, y, SW, 1); }
    const gl = x.createLinearGradient(0, 0, SW, SH); gl.addColorStop(0, 'rgba(255,255,255,.18)'); gl.addColorStop(.35, 'rgba(255,255,255,0)'); x.fillStyle = gl; x.fillRect(0, 0, SW, SH);
    x.restore();
  }

  function draw() {
    const { x, w, h } = frame(canvas);
    x.clearRect(0, 0, w, h);
    // cover-fit: fill the stage, and when the stage is narrower than the glass the view follows the claw sideways
    const k = Math.max(w / CG.VW, h / CG.VH), visW = w / k, visH = h / k;
    const tgt = cproj(S.x, 0, S.z)[0] - visW / 2;
    S.cam = S.cam == null ? tgt : S.cam + (tgt - S.cam) * .18;
    const ox = clamp(S.cam, CG.VX, CG.VX + CG.VW - visW), oy = CG.VY + (CG.VH - visH) / 2, vcx = ox + visW / 2;
    x.save(); x.scale(k, k); x.translate(-ox, -oy);
    if (clawBg.complete && clawBg.naturalWidth) x.drawImage(clawBg, 0, 0, CG.W, CG.H);
    else { x.fillStyle = '#3b2a6a'; x.fillRect(0, 0, CG.W, CG.H); }
    patchChute(x);
    drawChuteHole(x);
    drawScreen(x);
    // clip everything dynamic to the glass opening
    x.save(); x.beginPath(); x.rect(170, 200, 940, 440); x.clip();
    // landing marker on the floor + plumb line from the claw
    const [mx, my, ms] = cproj(S.x, 0, S.z);
    if (S.state === 'aim' || S.state === 'drop') {
      const pr = 1 + Math.sin(pulse * 6) * .08;
      x.strokeStyle = '#ffe36a'; x.lineWidth = 5 * ms; x.globalAlpha = .95;
      x.beginPath(); x.ellipse(mx, my, 70 * ms * pr, 24 * ms * pr, 0, 0, TAU); x.stroke();
      x.fillStyle = 'rgba(255,227,106,.22)'; x.fill();
      x.globalAlpha = 1;
    }
    // case nearest the claw gets a lock-on outline
    let lock = null, ld = .3;
    if (S.state === 'aim') for (const c of bed) { if (c.taken) continue; const d = Math.hypot(c.x - S.x, c.z - S.z); if (d < ld) { ld = d; lock = c; } }
    // prizes, back to front
    const sorted = [...bed].sort((p, q) => q.z - p.z);
    for (const c of sorted) {
      if (c.taken && !c.chute) continue;   /* the case in the claw is drawn with the claw */
      if (c.chute && c.y < 0) {                          // sinking into the hole: only the part above the near lip shows
        const lip = cproj(CHUTE.x, 0, CHUTE.z + CHUTE.hd)[1];
        x.save(); x.beginPath(); x.rect(0, 0, CG.W, lip); x.clip(); drawCase(x, c, false); x.restore();
      } else drawCase(x, c, c === lock);
    }
    // gantry bridge, trolley, cable, claw
    const [hx0, hy0, hs] = cproj(-1, 1.13, S.z), [hx1, hy1] = cproj(1, 1.13, S.z);
    x.strokeStyle = '#2a2f3a'; x.lineWidth = 16 * hs; x.beginPath(); x.moveTo(hx0, hy0); x.lineTo(hx1, hy1); x.stroke();
    x.strokeStyle = '#d4dae2'; x.lineWidth = 8 * hs; x.beginPath(); x.moveTo(hx0, hy0 - 2 * hs); x.lineTo(hx1, hy1 - 2 * hs); x.stroke();
    const [cx, cy, cs] = cproj(S.x, S.y, S.z), [tx0, ty0] = cproj(S.x, 1.13, S.z);
    const sway = S.sway * 60 * cs, tx = cx + sway;
    x.fillStyle = '#20252e'; x.beginPath(); x.roundRect(tx0 - 38 * cs, ty0 - 16 * cs, 76 * cs, 32 * cs, 8 * cs); x.fill();
    x.fillStyle = '#ffd23a'; x.fillRect(tx0 - 30 * cs, ty0 - 6 * cs, 60 * cs, 5 * cs);
    x.strokeStyle = '#f4f7fa'; x.lineWidth = 6 * cs; x.beginPath(); x.moveTo(tx0, ty0 + 16 * cs); x.lineTo(tx, cy - 34 * cs); x.stroke();
    x.strokeStyle = '#1b2230'; x.lineWidth = 2 * cs; x.stroke();
    x.save(); x.translate(tx, cy);
    const u = cs;                                        // scale with depth
    const spread = (22 + S.open * 38) * u, reach = (66 + S.open * 12) * u;
    if (S.held) drawHeld(x, S.held, u);
    // arms behind the head first so the head overlaps their roots
    x.lineCap = 'round';
    for (const dir of [-1, 1]) {
      x.strokeStyle = '#1b2230'; x.lineWidth = 17 * u; x.beginPath(); x.moveTo(dir * 12 * u, -6 * u);
      x.quadraticCurveTo(dir * spread * 1.25, 16 * u, dir * spread * .72, reach); x.stroke();
      x.strokeStyle = '#eef2f6'; x.lineWidth = 11 * u; x.stroke();
      x.strokeStyle = '#ffffffaa'; x.lineWidth = 3 * u; x.beginPath(); x.moveTo(dir * 12 * u - 2 * u, -8 * u);
      x.quadraticCurveTo(dir * spread * 1.2 - 2 * u, 12 * u, dir * spread * .7 - 2 * u, reach - 6 * u); x.stroke();
    }
    const gh = x.createLinearGradient(-30 * u, 0, 30 * u, 0); gh.addColorStop(0, '#8d97a4'); gh.addColorStop(.4, '#f6f9fc'); gh.addColorStop(1, '#7b8592');
    x.fillStyle = '#1b2230'; x.beginPath(); x.roundRect(-35 * u, -34 * u, 70 * u, 44 * u, 12 * u); x.fill();
    x.fillStyle = gh; x.beginPath(); x.roundRect(-30 * u, -30 * u, 60 * u, 36 * u, 9 * u); x.fill();
    x.fillStyle = '#e23a35'; x.beginPath(); x.arc(0, -12 * u, 7 * u, 0, TAU); x.fill();
    x.restore();
    // glass glare
    x.fillStyle = 'rgba(255,255,255,.10)'; x.beginPath(); x.moveTo(220, 200); x.lineTo(380, 200); x.lineTo(250, 640); x.lineTo(170, 640); x.lineTo(170, 520); x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,255,255,.06)'; x.beginPath(); x.moveTo(470, 200); x.lineTo(520, 200); x.lineTo(390, 640); x.lineTo(340, 640); x.closePath(); x.fill();
    x.restore(); // unclip
    // status pill (above the glass, over the marquee gap) and result banner
    const label = STATE[S.state] || '';
    x.font = `800 ${visW < 700 ? 24 : 34}px "Barlow Condensed","Arial Black",system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    const tw = x.measureText(label).width + 56;
    x.fillStyle = 'rgba(14,8,26,.84)'; x.beginPath(); x.roundRect(vcx - tw / 2, oy + 8, tw, 38, 19); x.fill();
    x.strokeStyle = '#ffd23a'; x.lineWidth = 3; x.stroke();
    x.fillStyle = '#ffe48a'; x.fillText(label, vcx, oy + 28);
    // free-play tag: unlimited tries, with a running count
    x.font = `800 ${visW < 700 ? 17 : 24}px "Barlow Condensed","Arial Black",system-ui,sans-serif`;
    x.textAlign = 'left'; x.fillStyle = '#9ff0a8'; x.fillText('FREE PLAY  ∞', ox + 22, oy + 28 + (visW < 700 ? 40 : 0));
    x.textAlign = 'right'; x.fillStyle = '#ffe48a'; x.fillText(S.tries ? `TRY #${S.tries}` : 'UNLIMITED TRIES', ox + visW - 20, oy + 28 + (visW < 700 ? 40 : 0));
    x.textAlign = 'center'; x.font = '800 34px "Barlow Condensed","Arial Black",system-ui,sans-serif';
    if (result) {
      const t = `YOU WON: ${result.title}`.slice(0, 40); x.font = '900 40px "Arial Black",system-ui,sans-serif';
      const bw = Math.min(visW - 30, x.measureText(t).width + 70);
      x.fillStyle = 'rgba(14,8,26,.88)'; x.beginPath(); x.roundRect(vcx - bw / 2, oy + visH - 80, bw, 64, 14); x.fill();
      x.strokeStyle = '#ffd23a'; x.stroke(); x.fillStyle = '#ffe48a'; x.fillText(t, vcx, oy + visH - 47, bw - 30);
    }
    x.restore();
  }

  /* the painted prize chute is covered with more of the teal grid floor, so the glass is just a clean bed for the cases */
  /* prize chute: a dark hole let into the floor at the left of the bed, with a steel lip */
  const CHUTE = { x: -.8, z: .13, hw: .2, hd: .24 };
  function drawChuteHole(x) {
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => cproj(CHUTE.x + a * CHUTE.hw, 0, CHUTE.z + b * CHUTE.hd));
    const path = (g) => { x.beginPath(); g.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); };
    const o = [[-1.28, -1.25], [1.28, -1.25], [1.28, 1.25], [-1.28, 1.25]].map(([a, b]) => cproj(CHUTE.x + a * CHUTE.hw, 0, CHUTE.z + b * CHUTE.hd));
    path(o); x.fillStyle = '#9aa3ad'; x.fill();
    path(q); const g = x.createLinearGradient(0, q[0][1], 0, q[2][1]); g.addColorStop(0, '#000'); g.addColorStop(1, '#10131a'); x.fillStyle = g; x.fill();
    x.strokeStyle = '#e6ebf0'; x.lineWidth = 2.5; path(o); x.stroke();
    x.strokeStyle = '#f2c230'; x.lineWidth = 2; x.setLineDash([9, 7]); path(q); x.stroke(); x.setLineDash([]);
  }
  function patchChute(x) {
    x.save(); x.beginPath(); x.moveTo(166, 644); x.lineTo(383, 489); x.lineTo(494, 489); x.lineTo(356, 644); x.closePath(); x.clip();
    const fg = x.createLinearGradient(0, 489, 0, 644); fg.addColorStop(0, '#1f7a82'); fg.addColorStop(1, '#2d9396'); x.fillStyle = fg; x.fillRect(150, 480, 380, 170);
    x.strokeStyle = 'rgba(150,230,228,.42)'; x.lineWidth = 2;
    for (const gy of [493, 500, 512, 528, 549, 576, 609, 645]) { x.beginPath(); x.moveTo(150, gy); x.lineTo(520, gy); x.stroke(); }
    for (let k = -8; k <= 0; k++) { x.beginPath(); x.moveTo(640, 322); x.lineTo(640 + k * 93.7 * (700 - 322) / (640 - 322), 700); x.stroke(); }
    x.restore();
  }

  /* a DVD case lying flat in the bed, cover to the sky: a real little box (top face + edges), projected with the cabinet's own perspective */
  function drawCase(x, c, locked) {
    const W2 = .14, D2 = .19, T = .045, cr = Math.cos(c.rot), sr = Math.sin(c.rot);
    const P = (lx, lz, y) => { const wx = c.x + lx * cr - lz * sr, wz = c.z + lx * sr + lz * cr; return cproj(wx, c.y + y, wz); };
    const B = [P(-W2, -D2, 0), P(W2, -D2, 0), P(W2, D2, 0), P(-W2, D2, 0)], Tp = [P(-W2, -D2, T), P(W2, -D2, T), P(W2, D2, T), P(-W2, D2, T)];
    const fs = B[0][2];
    // soft floor shadow
    if (c.y < .6) { x.fillStyle = 'rgba(0,0,0,.34)'; x.beginPath(); B.forEach((q, i) => i ? x.lineTo(q[0] + 7 * fs, q[1] + 3 * fs) : x.moveTo(q[0] + 7 * fs, q[1] + 3 * fs)); x.closePath(); x.fill(); }
    // edges (hidden ones are covered by the top face)
    const side = (i, j, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(Tp[i][0], Tp[i][1]); x.lineTo(Tp[j][0], Tp[j][1]); x.lineTo(B[j][0], B[j][1]); x.lineTo(B[i][0], B[i][1]); x.closePath(); x.fill(); };
    side(3, 0, '#0c1018'); side(1, 2, '#141a24'); side(2, 3, '#0c1018'); side(0, 1, '#1d2532');
    // top face: cream rim, then the cover art mapped on the plane
    x.fillStyle = '#e9e3cf'; x.beginPath(); Tp.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); x.fill();
    // perspective-correct art: every point of the cover is projected for real, then drawn in thin strips
    const Q = (fu, fv) => P(-W2 + fu * 2 * W2, D2 - fv * 2 * D2, T);
    const TL = Q(0, 0), TR = Q(1, 0), BL = Q(0, 1);
    const U0 = .13, U1 = .95, V0 = .04, V1 = .96;
    // spine down the left edge (cream rim, dark spine band with a pale stripe)
    {
      const q = [Q(.025, .02), Q(.115, .02), Q(.115, .98), Q(.025, .98)];
      x.fillStyle = '#141a2a'; x.beginPath(); q.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill();
      const l = [Q(.06, .12), Q(.08, .12), Q(.08, .88), Q(.06, .88)]; x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); l.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill();
    }
    const img0 = poster(c.m), ready = img0.__ready, img = ready ? smallPoster(img0) : img0, iw = ready ? (img.naturalWidth || img.width || 200) : 100, ih = ready ? (img.naturalHeight || img.height || 300) : 150;
    const NS = fs < .5 ? 8 : 12;
    for (let i = 0; i < NS; i++) {
      const v0 = V0 + (V1 - V0) * i / NS, v1 = V0 + (V1 - V0) * (i + 1) / NS, a = Q(U0, v0), b = Q(U1, v0), d = Q(U0, v1 + .004);
      const sy = ih * i / NS, sh = ih / NS + 1;
      x.save(); x.transform((b[0] - a[0]) / iw, (b[1] - a[1]) / iw, (d[0] - a[0]) / sh, (d[1] - a[1]) / sh, a[0], a[1]);
      x.beginPath(); x.rect(0, 0, iw, sh); x.clip();
      if (ready) x.drawImage(img, 0, sy, iw, sh, 0, 0, iw, sh);
      else { const fg = x.createLinearGradient(0, 0, 0, ih); fg.addColorStop(0, '#5b6fa0'); fg.addColorStop(1, '#2b3556'); x.fillStyle = fg; x.fillRect(0, 0, iw, sh); }
      x.restore();
    }
    if (!ready) {   // title on the blank cover
      const ca = Q(U0, V0), cb = Q(U1, V0), cd = Q(U0, V1), m0 = Q((U0 + U1) / 2, .5), wdt = Math.hypot(cb[0] - ca[0], cb[1] - ca[1]);
      x.save(); x.fillStyle = '#ffe9b0'; x.font = `800 ${Math.max(8, wdt * .17)}px "Barlow Condensed",system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      const words = String(c.m.title || '').split(' '), lines = []; let cur = '';
      for (const wd of words) { if ((cur + ' ' + wd).trim().length > 10 && cur) { lines.push(cur); cur = wd; } else cur = (cur + ' ' + wd).trim(); }
      if (cur) lines.push(cur);
      lines.slice(0, 4).forEach((ln, i, arr) => x.fillText(ln, m0[0], m0[1] + (i - (arr.length - 1) / 2) * wdt * .2, wdt * .9));
      x.restore();
    }
    // thin dark border around the art so it reads as a printed sleeve inside the clear case
    { const q = [Q(U0, V0), Q(U1, V0), Q(U1, V1), Q(U0, V1)]; x.strokeStyle = 'rgba(20,16,30,.55)'; x.lineWidth = 1.5 * fs; x.beginPath(); q.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.stroke(); }
    // gloss + spine edge
    const gl = x.createLinearGradient(TL[0], TL[1], BL[0] + TR[0] - TL[0], BL[1]); gl.addColorStop(0, 'rgba(255,255,255,.34)'); gl.addColorStop(.4, 'rgba(255,255,255,0)');
    x.fillStyle = gl; x.beginPath(); Tp.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); x.fill();
    x.strokeStyle = locked ? '#ffe36a' : 'rgba(244,231,189,.85)'; x.lineWidth = (locked ? 5 : 2) * fs;
    if (locked) { x.shadowColor = '#ffe36a'; x.shadowBlur = 22 * fs; }
    x.beginPath(); Tp.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); x.stroke(); x.shadowBlur = 0;
  }

  /* the prize in the claw: stood upright under the head, its sides where the closed fingertips are */
  function drawHeld(x, c, u) {
    const k = clamp((S.grabT || 0) / .28, 0, 1), e = 1 - Math.pow(1 - k, 3), half = (22 + GRIP * 38) * .72 * u + 2 * u;
    const cw = half * 2 * (.8 + .2 * e), ch = cw / .7, top = 8 * u;
    x.save(); x.rotate(-S.swayV * .06); x.translate(0, top);
    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(-cw / 2 + 4 * u, 4 * u, cw, ch);
    x.fillStyle = '#0a0e13'; x.fillRect(-cw / 2, 0, cw, ch);
    const img = poster(c.m);
    if (img.__ready) x.drawImage(smallPoster(img), -cw / 2 + 2 * u, 2 * u, cw - 4 * u, ch - 4 * u);
    else { x.fillStyle = '#2b3556'; x.fillRect(-cw / 2 + 2 * u, 2 * u, cw - 4 * u, ch - 4 * u); }
    x.strokeStyle = '#f4e7bd'; x.lineWidth = 2.5 * u; x.strokeRect(-cw / 2, 0, cw, ch);
    x.fillStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.moveTo(-cw / 2, 0); x.lineTo(-cw * .05, 0); x.lineTo(-cw / 2, ch * .5); x.closePath(); x.fill();
    x.restore();
  }
  function drawCaseUpright(x, c, locked) {
    const [fx, fy, s] = cproj(c.x, 0, c.z);
    const base = fy - c.y * CG.HS * s;                    // bottom of the case on screen
    const cw = .27 * CG.HWF * s, ch = .37 * CG.HS * s, cd = 24 * s;
    // floor shadow
    x.fillStyle = 'rgba(0,0,0,.38)'; x.beginPath(); x.ellipse(fx + 6 * s, fy + 2 * s, cw * .62, 14 * s, 0, 0, TAU); x.fill();
    x.save(); x.translate(fx, base); x.rotate(c.rot);
    // case edge (left side and top) so it reads as a solid box
    x.fillStyle = '#0b0f16';
    x.beginPath(); x.moveTo(-cw / 2, 0); x.lineTo(-cw / 2 - cd, -cd * .35); x.lineTo(-cw / 2 - cd, -ch - cd * .35); x.lineTo(-cw / 2, -ch); x.closePath(); x.fill();
    x.fillStyle = '#222b38';
    x.beginPath(); x.moveTo(-cw / 2, -ch); x.lineTo(-cw / 2 - cd, -ch - cd * .35); x.lineTo(cw / 2 - cd, -ch - cd * .35); x.lineTo(cw / 2, -ch); x.closePath(); x.fill();
    x.fillStyle = '#0a0e13'; x.fillRect(-cw / 2, -ch, cw, ch);
    const img = poster(c.m);
    if (img.__ready) x.drawImage(img, -cw / 2 + 3 * s, -ch + 3 * s, cw - 6 * s, ch - 6 * s);
    else {
      const fg = x.createLinearGradient(0, -ch, 0, 0); fg.addColorStop(0, '#5b6fa0'); fg.addColorStop(1, '#2b3556');
      x.fillStyle = fg; x.fillRect(-cw / 2 + 3 * s, -ch + 3 * s, cw - 6 * s, ch - 6 * s);
      x.fillStyle = '#ffe9b0'; x.font = `800 ${Math.max(9, 24 * s)}px "Barlow Condensed",system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      const words = String(c.m.title || '').split(' '), lines = []; let cur = '';
      for (const wd of words) { if ((cur + ' ' + wd).trim().length > 9 && cur) { lines.push(cur); cur = wd; } else cur = (cur + ' ' + wd).trim(); }
      if (cur) lines.push(cur);
      lines.slice(0, 4).forEach((ln, i, a) => x.fillText(ln, 0, -ch / 2 + (i - (a.length - 1) / 2) * 28 * s, cw - 12 * s));
    }
    x.strokeStyle = locked ? '#ffe36a' : '#f4e7bd'; x.lineWidth = (locked ? 7 : 3.5) * s;
    x.strokeRect(-cw / 2, -ch, cw, ch);
    if (locked) { x.shadowColor = '#ffe36a'; x.shadowBlur = 24 * s; x.strokeRect(-cw / 2, -ch, cw, ch); x.shadowBlur = 0; }
    const gl = x.createLinearGradient(-cw / 2, -ch, cw / 2, 0); gl.addColorStop(0, 'rgba(255,255,255,.30)'); gl.addColorStop(.35, 'rgba(255,255,255,0)');
    x.fillStyle = gl; x.fillRect(-cw / 2, -ch, cw, ch);
    x.restore();
  }

  loop(canvas, dt => { physics(dt); draw(); });
  return {
    stop: () => stop(canvas),
    move(dx, dz) {
      if (S.state !== 'aim') return null;
      S.x = clamp(S.x + dx * .14, -.5, .85);
      S.z = clamp(S.z + dz * .14, -.4, .5);
      S.swayV += dx * .5;
      return { x: S.x, z: S.z };
    },
    drop() { if (S.state !== 'aim') return false; scr.name = 'drop'; scr.t0 = pulse; S.state = 'drop'; S.tries++; result = null; S.drop = Math.random(); S.swayV += (Math.random() - .5) * .8; return true; },
    get tries() { return S.tries; },
    get state() { return S.state; },
    get result() { return result; },
    get open() { return S.open; }
  };
}


/* ------------------------------------------------- rock paper scissors, 90s alley-cartoon style */
function rps(canvas, opts) {
  const mv = opts.moves || [0, 1, 2], res = (mv[0] - mv[1] + 3) % 3;
  const win = res === 0 ? -1 : (res === 1 ? 0 : 1), lose = win < 0 ? -1 : 1 - win;
  const kind = [mv[0], mv[1]], sfx = opts.sfx || (() => {}), beat = opts.onBeat || (() => {});
  const NAMES = ['ROCK', 'PAPER', 'SCISSORS'], PN = opts.names || ['PLAYER 1', 'PLAYER 2'], TN = ['#ff4f6a', '#38b6ff'];
  const SK = '#ffcf9f', SKD = '#e09a66';
  const ease = p => 1 - Math.pow(1 - clamp(p, 0, 1), 3), sg = (a, b, t) => clamp((t - a) / (b - a), 0, 1);
  // timeline (seconds): VS screen -> clear -> three shakes -> reveal
  const VS_END = 2.45, CLEAR_END = 3.15, SHAKE0 = 3.15, PUMP = .56, REVEAL = SHAKE0 + PUMP * 3 + .2, END = REVEAL + (win < 0 ? 2.3 : 3.0);
  let t = 0, finished = false, x_ = null; const fired = {};
  const once = (n, f) => { if (!fired[n] && t >= f.at) { fired[n] = 1; f.run() } };
  const snd = (n, a) => { try { if (opts.sfx) opts.sfx(n, a); else beat(n) } catch {} };
  const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) };

  function cap(c, x1, y1, len, ang, wd) {   // a finger: outlined capsule
    const x2 = x1 + Math.cos(ang) * len, y2 = y1 + Math.sin(ang) * len; c.lineCap = 'round';
    c.strokeStyle = OUTL; c.lineWidth = wd + 7; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = SK; c.lineWidth = wd; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = SKD; c.lineWidth = 2; c.beginPath(); c.moveTo(x1 + Math.cos(ang) * len * .55 - Math.sin(ang) * wd * .3, y1 + Math.sin(ang) * len * .55 + Math.cos(ang) * wd * .3); c.lineTo(x1 + Math.cos(ang) * len * .55 + Math.sin(ang) * wd * .3, y1 + Math.sin(ang) * len * .55 - Math.cos(ang) * wd * .3); c.stroke();
  }
  // a hand + sleeve, wrist at the origin, fingers reach along +x; dir flips it for the other player
  function hand(c, k, px, py, u, dir, rot, tint, o = {}) {
    if (!photoHand(c, k, px, py, u, dir, rot, tint)) handDrawn(c, k, px, py, u, dir, rot, tint, o);
  }
  function handDrawn(c, k, px, py, u, dir, rot, tint, o = {}) {
    c.save(); c.translate(px, py); c.scale(dir, 1); c.rotate(rot); c.lineJoin = 'round';
    // sleeve + forearm
    c.fillStyle = OUTL; c.fillRect(-u * 3.5 - 3, -u * .6 - 3, u * 3.1 + 6, u * 1.2 + 6);
    c.fillStyle = SK; c.fillRect(-u * 3.4, -u * .55, u * 3, u * 1.1);
        // palm
    c.fillStyle = SK; c.strokeStyle = OUTL; c.lineWidth = 4; c.beginPath(); c.roundRect(-u * .5, -u * .56, u * 1.15, u * 1.12, u * .3); c.fill(); c.stroke();
    if (k === 0) {                                   // ROCK: curled fingers, thumb wrapped over
      for (let i = 0; i < 4; i++) { const yy = -u * .42 + i * u * .28; c.fillStyle = SK; c.strokeStyle = OUTL; c.lineWidth = 3.5; c.beginPath(); c.ellipse(u * .62, yy, u * .24, u * .16, 0, 0, TAU); c.fill(); c.stroke(); c.strokeStyle = SKD; c.lineWidth = 2; c.beginPath(); c.arc(u * .52, yy, u * .1, -1.3, 1.3); c.stroke() }
      c.fillStyle = SK; c.strokeStyle = OUTL; c.lineWidth = 3.5; c.beginPath(); c.roundRect(u * .1, u * .16, u * .75, u * .3, u * .15); c.fill(); c.stroke();
    } else if (k === 1) {                            // PAPER: flat open hand
      for (let i = 0; i < 4; i++) cap(c, u * .45, -u * .38 + i * u * .25, u * (1.45 + (i === 1 || i === 2 ? .22 : 0) - (i === 3 ? .15 : 0)), (i - 1.5) * .12, u * .23);
      cap(c, 0, -u * .5, u * .95, -1.05, u * .26);
      c.fillStyle = SK; c.beginPath(); c.roundRect(-u * .45, -u * .5, u * 1.05, u * 1.0, u * .28); c.fill();
    } else {                                         // SCISSORS: two fingers out, the rest curled
      const sn = (o.snip || 0) * .16;
      for (let i = 2; i < 4; i++) { const yy = -u * .42 + i * u * .28; c.fillStyle = SK; c.strokeStyle = OUTL; c.lineWidth = 3.5; c.beginPath(); c.ellipse(u * .6, yy, u * .24, u * .16, 0, 0, TAU); c.fill(); c.stroke() }
      cap(c, u * .45, -u * .3, u * 1.65, -.1 - sn, u * .24); cap(c, u * .45, -u * .02, u * 1.7, .2 + sn, u * .24);
      c.fillStyle = SK; c.beginPath(); c.roundRect(-u * .45, -u * .5, u * 1.0, u * 1.0, u * .28); c.fill();
      c.strokeStyle = OUTL; c.lineWidth = 3.5; c.beginPath(); c.roundRect(u * .1, u * .22, u * .7, u * .28, u * .14); c.fillStyle = SK; c.fill(); c.stroke();
    }
    c.restore();
  }
  function flames(c, px, py, wd, hg, tm, seed, a = 1) {   // DBZ-style ki aura: tall jagged spikes fading in from below
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a;
    const base = py + hg * .35;
    for (let k = 0; k < 15; k++) {
      const f = k / 14 - .5, fx = px + f * wd * 1.25, fh = hg * (.5 + .5 * Math.abs(Math.sin(tm * 17 + k * 2.3 + seed))) * (1 - Math.abs(f) * .9) * 1.15, fw = wd * .075;
      const gr = c.createLinearGradient(0, base, 0, base - fh);
      gr.addColorStop(0, 'rgba(255,90,20,0)'); gr.addColorStop(.35, 'rgba(255,170,30,.55)'); gr.addColorStop(1, 'rgba(255,250,170,.95)');
      c.fillStyle = gr; c.beginPath(); c.moveTo(fx - fw, base); c.lineTo(fx - fw * .55 + Math.sin(tm * 21 + k) * 3, base - fh * .55); c.lineTo(fx + Math.sin(tm * 25 + k * 2) * fw * .6, base - fh); c.lineTo(fx + fw * .45, base - fh * .5); c.lineTo(fx + fw, base); c.closePath(); c.fill();
    }
    c.restore();
  }
  // DBZ impact frame: negative flash -> white sheet with black speed lines -> jagged shockwave
  function impactBack(c, w, h, ox, oy, q, seed) {        // drawn BEFORE the hands
    if (q <= .16 || q >= .42) return;
    c.save(); c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    const n = 54, R = Math.hypot(w, h);
    c.fillStyle = '#000';
    for (let i = 0; i < n; i++) { const an = i / n * TAU + rnd(i + seed) * .1, wd = (.012 + rnd(i * 3 + seed) * .035), L = R * (.45 + rnd(i * 7 + seed) * .55), r0 = R * (.03 + rnd(i * 5 + seed) * .12);
      c.beginPath(); c.moveTo(ox + Math.cos(an - wd) * R, oy + Math.sin(an - wd) * R); c.lineTo(ox + Math.cos(an) * r0, oy + Math.sin(an) * r0); c.lineTo(ox + Math.cos(an + wd) * R, oy + Math.sin(an + wd) * R); c.closePath(); c.fill() }
    c.restore();
  }
  function impactFront(c, w, h, ox, oy, q, seed) {       // drawn AFTER the hands
    if (q < 0 || q > 1) return;
    c.save();
    if (q < .16) { c.globalCompositeOperation = 'difference'; c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#fff'; for (let i = 0; i < 30; i++) { const an = i / 30 * TAU + rnd(i + seed), wd = .008 + rnd(i + 9) * .02, R = Math.hypot(w, h); c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + Math.cos(an - wd) * R, oy + Math.sin(an - wd) * R); c.lineTo(ox + Math.cos(an + wd) * R, oy + Math.sin(an + wd) * R); c.fill() } }
    else {
      const e = (q - .16) / .84, R = Math.min(w, h) * (.15 + e * .9), al = 1 - e;
      // jagged shockwave ring
      c.beginPath(); for (let i = 0; i <= 28; i++) { const an = i / 28 * TAU, rr = R * (i % 2 ? .82 : 1.06) * (.94 + rnd(i + seed) * .12); const px = ox + Math.cos(an) * rr, py = oy + Math.sin(an) * rr * .8; i ? c.lineTo(px, py) : c.moveTo(px, py) } c.closePath();
      c.strokeStyle = `rgba(255,236,120,${al})`; c.lineWidth = 10 * al + 2; c.stroke(); c.strokeStyle = `rgba(255,255,255,${al})`; c.lineWidth = 3; c.stroke();
      // speed lines
      c.strokeStyle = `rgba(255,255,255,${al * .8})`; c.lineWidth = 2.5; for (let i = 0; i < 26; i++) { const an = i / 26 * TAU + rnd(i + seed) * .2, r0 = R * 1.1 + rnd(i * 3) * R * .5; c.beginPath(); c.moveTo(ox + Math.cos(an) * r0, oy + Math.sin(an) * r0 * .8); c.lineTo(ox + Math.cos(an) * (r0 + R * (.7 + rnd(i * 5))), oy + Math.sin(an) * (r0 + R * (.7 + rnd(i * 5))) * .8); c.stroke() }
    }
    c.restore();
  }
  function star(cx, cy, r, rot, col) { const c = x_; c.save(); c.translate(cx, cy); c.rotate(rot); c.fillStyle = col; c.strokeStyle = OUTL; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, rr = i % 2 ? r * .45 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) } c.closePath(); c.fill(); c.stroke(); c.restore() }

  loop(canvas, dt => {
    const { x, w, h } = frame(canvas); x_ = x; t += dt;
    if (t >= END && !finished) { finished = true; try { opts.onEnd && opts.onEnd() } catch {} }
    const cx = w / 2, u = Math.min(h * .19, w * .1), vs = 1 - sg(VS_END, CLEAR_END, t), clr = sg(VS_END, CLEAR_END, t);
    once('riff', { at: .12, run: () => snd('riff') }); once('whoosh', { at: 0, run: () => snd('whoosh') }); once('slam', { at: .5, run: () => snd('slam') });
    const sk = t > .5 && t < .95 ? (1 - (t - .5) / .45) * 16 : 0, rv = t - REVEAL;
    const shk = rv > 0 && rv < .4 ? (1 - rv / .4) * 18 : sk;
    x.save(); if (shk) x.translate((Math.random() - .5) * shk, (Math.random() - .5) * shk);
    // ---- backdrop: calm purple stage that the VS panels sit on
    const bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#120a3a'); bg.addColorStop(1, '#2a1070'); x.fillStyle = bg; x.fillRect(0, 0, w, h);
    ww.dots(x, w, h, 'rgba(255,255,255,.05)');
    if (clr > 0) { ww.bg(x, w, h, t, '#5b2fe0', '#7b4dff', 18, .5 * clr); ww.dots(x, w, h, `rgba(255,255,255,${.07 * clr})`) }
    const IQ1 = (t - .5) / .55, IQ2 = (t - REVEAL) / .7, hyI = h * .5;
    // ---- VS panels with diagonal split
    if (vs > 0) {
      const sl = 1 - ease(t / .38), off = sl * w * .6;
      x.save(); x.globalAlpha = vs;
      for (const p of [0, 1]) {
        x.save(); x.translate(p ? off : -off, 0); x.beginPath();
        if (!p) { x.moveTo(0, 0); x.lineTo(w * .56, 0); x.lineTo(w * .44, h); x.lineTo(0, h) } else { x.moveTo(w * .56 + 4, 0); x.lineTo(w, 0); x.lineTo(w, h); x.lineTo(w * .44 + 4, h) }
        x.closePath(); const g = x.createLinearGradient(p ? w : 0, 0, cx, 0); g.addColorStop(0, TN[p] + 'cc'); g.addColorStop(1, '#10062e'); x.fillStyle = g; x.fill(); x.strokeStyle = OUTL; x.lineWidth = 5; x.stroke();
        x.clip(); x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 2; for (let i = 0; i < 16; i++) { const yy = (i * 53 + t * 260 * (p ? -1 : 1)) % (h + 40); x.beginPath(); x.moveTo(p ? w : 0, yy); x.lineTo(cx, yy - 50 * (p ? -1 : 1)); x.stroke() }
        x.restore();
      }
      // white lightning crack down the split
      if (t > .3) { x.strokeStyle = '#fff'; x.lineWidth = 4; x.lineJoin = 'miter'; x.beginPath(); for (let i = 0; i <= 8; i++) { const yy = i / 8 * h, xx = lerp(w * .56, w * .44, i / 8) + (i % 2 ? 7 : -7) * (rnd(i + Math.floor(t * 18)) + .3); i ? x.lineTo(xx, yy) : x.moveTo(xx, yy) } x.stroke() }
      x.restore();
    }
    if (IQ1 >= 0 && IQ1 <= 1) impactBack(x, w, h, cx, hyI, IQ1, 3);
    if (IQ2 >= 0 && IQ2 <= 1) impactBack(x, w, h, cx, hyI, IQ2, 11);
    // ---- big VS lettering
    if (vs > .01 && t > .45) {
      const q = sg(.5, .72, t), sc = lerp(3.4, 1, ease(q)) * (1 + Math.sin(t * 9) * .02);
      x.save(); x.globalAlpha = vs; x.translate(cx, h * .16); x.scale(sc, sc);
      ww.text(x, 'VS', 0, 0, Math.min(w * .2, h * .27), "#ffe14a", -.06, -.1);
      x.restore();
      // sparks off the letters
      if (q >= 1) for (let i = 0; i < 6; i++) star(cx + Math.cos(t * 3 + i * 1.1) * w * .17, h * .16 + Math.sin(t * 4 + i * 2) * h * .06, 3 + rnd(i) * 3, t * 6 + i, '#fff3a6');
    }
    // ---- hands
    const FLY = ease(t / .55), settle = ease((t - VS_END) / (CLEAR_END - VS_END));
    const baseX = p => lerp(w * (p ? .83 : .17), cx + (p ? 1 : -1) * (u * 4.6 * .58 + u * .25), settle), hy = h * (.5 + .05 * settle);
    const pump = t >= SHAKE0 ? ((t - SHAKE0) % PUMP) / PUMP : 0, pn = Math.floor((t - SHAKE0) / PUMP);
    const shaking = t >= SHAKE0 && t < REVEAL - .2 && pn < 3;
    const rot = shaking ? -Math.abs(Math.sin(pump * Math.PI)) * .7 + .12 : (t < SHAKE0 ? -.18 + Math.sin(t * 22) * .03 * vs : 0);
    const bob = shaking ? (1 - Math.abs(Math.sin(pump * Math.PI))) * u * .6 : 0;
    const revealed = t >= REVEAL, rq = sg(REVEAL, REVEAL + .45, t);
    for (const p of [0, 1]) {
      const dir = p ? -1 : 1, enter = p ? w * (1 - FLY) * .55 : -w * (1 - FLY) * .55;
      let px = baseX(p) + enter + dir * bob * -.4, py = hy + bob * .5, k = revealed ? kind[p] : 0, sc = 1, a = 1, rr = rot;
      if (revealed) {
        const isW = win === p, isL = lose === p;
        sc = 1 + (isW ? .28 * Math.sin(Math.min(1, rq) * Math.PI * .5 + .0) : 0) - (isL ? .06 * ease(sg(REVEAL + .3, REVEAL + .9, t)) : 0); rr = isW ? -.05 : (isL ? .12 * ease(sg(REVEAL + .3, REVEAL + .9, t)) : 0); px += dir * (isW ? 0 : 0) - dir * (isL ? 6 : 0);
      }
      // flames behind the fists during the VS screen
      if (vs > .01 && t < VS_END) flames(x, px + dir * u * .5, py + u * .75, u * 2.6, u * 3.6, t, p * 5, vs * ease(t / .5));
      if (t < REVEAL) { x.save(); x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 14; x.shadowOffsetY = 8 }
      else x.save();
      if (revealed && win === p) { x.shadowColor = '#ffe066'; x.shadowBlur = 30 }
      x.translate(px, py); x.scale(sc, sc); x.translate(-px, -py);
      hand(x, k, px, py, u, dir, rr, TN[p], { snip: revealed && kind[p] === 2 ? Math.sin((t - REVEAL) * 30) : 0 });
      x.restore();
      if (revealed && rq < .6) for (let i = 0; i < 8; i++) { const an = i / 8 * TAU, e = ease(rq / .6); x.strokeStyle = `rgba(255,255,255,${1 - e})`; x.lineWidth = 3; x.beginPath(); x.moveTo(px + dir * u * .8 + Math.cos(an) * u * (.8 + e * 2), py + Math.sin(an) * u * (.8 + e * 2)); x.lineTo(px + dir * u * .8 + Math.cos(an) * u * (1.2 + e * 2.6), py + Math.sin(an) * u * (1.2 + e * 2.6)); x.stroke() }
      // name plate (VS screen only)
      if (vs > .01) { x.save(); x.globalAlpha = vs; x.translate(p ? w * .8 : w * .2, h * .88); x.transform(1, 0, p ? .2 : -.2, 1, 0, 0); x.fillStyle = OUTL; x.fillRect(-w * .17 + 4, -14 + 5, w * .34, 28); x.fillStyle = TN[p]; x.fillRect(-w * .17, -14, w * .34, 28); x.strokeStyle = OUTL; x.lineWidth = 3; x.strokeRect(-w * .17, -14, w * .34, 28); x.restore(); ww.text(x, PN[p].toUpperCase(), p ? w * .8 : w * .2, h * .88, Math.min(20, w * .05), '#fff'); }
    }
    if (IQ1 >= 0 && IQ1 <= 1) impactFront(x, w, h, cx, hyI, IQ1, 3);
    if (IQ2 >= 0 && IQ2 <= 1) impactFront(x, w, h, cx, hyI, IQ2, 11);
    // ---- shake counter + reveal text
    if (shaking) { const nm = ['1', '2', '3'][pn]; if (pump < .35) ww.text(x, nm, cx, h * .2, Math.min(w * .16, h * .28), '#fff23a', Math.sin(t * 20) * .05) }
    for (let i = 0; i < 3; i++) once('shake' + i, { at: SHAKE0 + PUMP * i + PUMP * .5, run: () => snd('shake') });
    once('reveal', { at: REVEAL, run: () => { snd(win < 0 ? 'clash' : ['crumble', 'page', 'snip'][kind[win]], 1) } });
    once('win', { at: REVEAL + .7, run: () => { if (win >= 0) snd('win') } });
    if (revealed) {
      const q = t - REVEAL, label = win < 0 ? 'DRAW!' : `${NAMES[kind[win]]} WINS!`;
      if (win >= 0 && q > .25) { x.save(); x.globalCompositeOperation = 'lighter'; ww.bg(x, w, h, t, 'rgba(255,214,60,.0)', 'rgba(255,214,60,.0)', 14, 0); x.restore() }
      if (q > .2) ww.stamp(x, label, cx, h * .2, Math.min(w * .12, h * .2), win < 0 ? '#9fd0ff' : '#fff04a', q - .2);
      if (win >= 0 && q > .45) { ww.text(x, `${PN[win].toUpperCase()}`, cx, h * .86, Math.min(w * .08, h * .12), TN[win]); for (let i = 0; i < 24; i++) { const e = (q - .45 + i * .1) % 2.4; x.fillStyle = ['#ffd93b', '#ff4d6d', '#38d5ff', '#7dff6a', '#ff9a3d'][i % 5]; x.save(); x.translate(w * ((i * .137) % 1), -10 + e / 2.4 * (h + 20)); x.rotate(t * 4 + i); x.fillRect(-4, -2, 8, 4); x.restore() } }
      if (win < 0 && q > .3) for (const p of [0, 1]) star(baseX(p) + (p ? -1 : 1) * u * 1.6, hy - u * 1.1 + Math.sin(t * 6 + p) * 4, u * .3, t * 5, '#ffe26a');
    }
    x.restore();
  });
  return { stop: () => stop(canvas), skip: () => { t = Math.max(t, END) } };
}


/* ---------------------------------------------------------------- 1 euro coin inspector */
/* Player's own hand holds a euro coin up close. Turn it to the side you want (heads = the harp, tails = the 1), then choose. */
function euroFace(side) {
  /* a lit, embossed bimetal coin: draw the relief as a height map, blur it, then light it per pixel (gold ring, nickel-silver centre) */
  const S = 512, M = S / 2, sc = S / 256, hc = document.createElement('canvas'); hc.width = hc.height = S;
  const h = hc.getContext('2d'); h.fillStyle = '#000'; h.fillRect(0, 0, S, S); h.save(); h.scale(sc, sc);
  const m = 128, star = (x, y, r, a) => { h.beginPath(); for (let k = 0; k < 10; k++) { const aa = a + k / 10 * TAU - Math.PI / 2, rr = k % 2 ? r * .42 : r; h.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr) } h.closePath(); h.fill() };
  h.fillStyle = h.strokeStyle = '#fff'; h.textAlign = 'center'; h.textBaseline = 'middle'; h.lineCap = 'round'; h.lineJoin = 'round';
  if (side === 1) {                                    // common side: the value, a map of Europe, vertical lines, stars on the ring
    h.font = 'italic 800 118px Georgia,"Times New Roman",serif'; h.save(); h.translate(m - 20, m - 6); h.transform(1, 0, -.18, 1, 0, 0); h.fillText('1', 0, 0); h.restore();
    h.globalAlpha = .8; for (const [x, y, rx, ry, rot] of [[m - 2, m + 34, 24, 13, -.25], [m + 38, m + 30, 6, 17, -.5], [m + 20, m + 2, 24, 19, .1], [m + 2, m - 26, 7, 14, .15], [m + 38, m - 34, 9, 24, .35], [m + 20, m + 40, 10, 7, 0]]) { h.beginPath(); h.ellipse(x, y, rx, ry, rot, 0, TAU); h.fill() }
    h.globalAlpha = 1; h.font = '800 25px Georgia,serif'; h.fillText('EURO', m + 28, m + 12);
    h.globalAlpha = .55; h.lineWidth = 1.8; for (const x of [m + 56, m + 62, m + 68, m + 74]) { h.beginPath(); h.moveTo(x, m - 66 + (x - m - 56) * .6); h.lineTo(x, m + 66 - (x - m - 56) * .6); h.stroke() }
    h.globalAlpha = 1; for (let i = 0; i < 8; i++) { const a = (-62 + i * 17.7) * Math.PI / 180; star(m + Math.cos(a) * m * .82, m + Math.sin(a) * m * .82, 6.4, a + Math.PI / 2) }
  } else {                                             // national side: a harp, a ring of twelve stars, the year
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; star(m + Math.cos(a) * m * .83, m + Math.sin(a) * m * .83, 6.6, a + Math.PI / 2) }
    h.lineWidth = 9; h.beginPath(); h.moveTo(m - 40, m + 52); h.lineTo(m - 40, m - 42); h.bezierCurveTo(m - 34, m - 66, m + 14, m - 72, m + 42, m - 34); h.bezierCurveTo(m + 54, m - 12, m + 48, m + 22, m + 38, m + 56); h.stroke();
    h.lineWidth = 12; h.beginPath(); h.moveTo(m - 46, m + 54); h.lineTo(m + 46, m + 54); h.stroke();
    h.globalAlpha = .7; h.lineWidth = 2.6; for (let i = 0; i < 9; i++) { const x = m - 30 + i * 8.6, y0 = m - 48 + Math.pow(Math.abs(x - m + 4) / 38, 1.4) * -4 + i * 3.2 + (i > 4 ? (i - 4) * 1.5 : 0); h.beginPath(); h.moveTo(x, y0); h.lineTo(x + 2, m + 50); h.stroke() }
    h.globalAlpha = 1; h.font = '800 15px Georgia,serif'; h.fillText('ÉIRE', m - 4, m + 78); h.font = '700 11px Georgia,serif'; h.save(); h.translate(m + 58, m + 8); h.rotate(Math.PI / 2); h.fillText('2002', 0, 0); h.restore();
  }
  h.restore();
  const src = h.getImageData(0, 0, S, S).data; let H = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) H[i] = src[i * 4] / 255;
  // structure: raised rim, step into the silver centre, groove between metals
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const r = Math.hypot(x - M, y - M) / M, i = y * S + x;
    H[i] = H[i] * .55 + (r > .93 && r < .995 ? .9 * Math.min(1, (r - .93) / .03) : 0) + (r > .655 && r < .67 ? -.7 : 0) + (r < .655 ? .18 : 0);
  }
  const blur = (a, rad) => {
    const t = new Float32Array(a.length), o = new Float32Array(a.length), n = rad * 2 + 1;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0; for (let k = -rad; k <= rad; k++) v += a[y * S + Math.min(S - 1, Math.max(0, x + k))]; t[y * S + x] = v / n }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0; for (let k = -rad; k <= rad; k++) v += t[Math.min(S - 1, Math.max(0, y + k)) * S + x]; o[y * S + x] = v / n }
    return o;
  };
  H = blur(H, 2);
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), img = g.createImageData(S, S), d = img.data;
  const L = [-.5, -.62, .6], ln = Math.hypot(...L); L[0] /= ln; L[1] /= ln; L[2] /= ln;
  let seed = side * 7 + 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
    const dx = x - M, dy = y - M, r = Math.hypot(dx, dy) / M, i = y * S + x, o = i * 4;
    if (r > 1) continue;
    const gx = (H[i + 1] - H[i - 1]) * 5.5, gy = (H[i + S] - H[i - S]) * 5.5, nl = Math.hypot(gx, gy, 1), nx = -gx / nl, ny = -gy / nl, nz = 1 / nl;
    const diff = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]) / L[2];
    const hx = L[0], hy = L[1], hz = L[2] + 1, hl = Math.hypot(hx, hy, hz), spec = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hl), 38);
    const inner = r < .66, grain = (rnd() - .5) * 16 + Math.sin(r * 520) * 3.5;
    let R, G, B;
    if (inner) { R = 198; G = 203; B = 212 } else { R = 205; G = 168; B = 82 }
    if (!inner) { const ang = Math.atan2(dy, dx); const worn = .5 + .5 * Math.sin(ang * 3 + 1.3); R += worn * 14 - 6; G += worn * 12 - 8; B -= worn * 16 }
    // soft studio reflection: broad diagonal sheen and a dished falloff
    const sheen = Math.max(0, 1 - Math.abs((dx * .75 + dy * .66) / M + .15 - (side ? .1 : -.05)) * 2.2) * .26, dish = 1 - r * r * .22;
    const k = (.52 + .62 * diff) * dish + sheen;
    R = R * k + spec * 90 + grain; G = G * k + spec * 90 + grain; B = B * k + spec * 85 + grain;
    const edge = r > .97 ? Math.max(0, 1 - (r - .97) / .03) : 1;
    d[o] = Math.max(0, Math.min(255, R * edge)); d[o + 1] = Math.max(0, Math.min(255, G * edge)); d[o + 2] = Math.max(0, Math.min(255, B * edge)); d[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // hairline scratches and a few dull nicks
  g.save(); g.beginPath(); g.arc(M, M, M * .97, 0, TAU); g.clip();
  for (let i = 0; i < 46; i++) { const x0 = rnd() * S, y0 = rnd() * S, a = rnd() * TAU, l = 10 + rnd() * 50; g.strokeStyle = rnd() > .5 ? 'rgba(255,255,255,.1)' : 'rgba(40,30,20,.1)'; g.lineWidth = .8; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * l, y0 + Math.sin(a) * l); g.stroke() }
  g.restore();
  return c;
}
function inspect(canvas, opts = {}) {
  const faces = [euroFace(0), euroFace(1)], sfx = (n, a) => { try { opts.sfx?.(n, a) } catch {} };
  let t = 0, th = 0, from = 0, to = 0, tt = 99, side = 0;
  const DUR = .75, E3 = p => 1 - Math.pow(1 - clamp(p, 0, 1), 3);
  function turn(s) { s = s ? 1 : 0; if (s === side && tt > DUR) return; side = s; from = th; to = s * Math.PI + Math.PI * 2 * Math.floor(th / TAU); if (Math.abs(to - from) < .5) to += TAU; tt = 0; sfx('flick') }
  loop(canvas, dt => {
    const { x, w, h } = frame(canvas); t += dt; tt += dt;
    const p = clamp(tt / DUR, 0, 1); th = tt < DUR ? lerp(from, to, E3(p)) : to; if (tt >= DUR && tt - dt < DUR) sfx('ding');
    // soft out-of-focus shop behind the player's hand
    const bg = x.createRadialGradient(w * .5, h * .4, 10, w * .5, h * .5, w * .8); bg.addColorStop(0, '#6b3a52'); bg.addColorStop(.6, '#2c1a3a'); bg.addColorStop(1, '#0c0a18'); x.fillStyle = bg; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { const bx = (i * 83 % 100) / 100 * w, by = ((i * 47 % 60) / 100 + .05) * h, br = 8 + (i * 13 % 22), col = ['#ff7ab8', '#ffd23a', '#7ae0ff', '#a98bff'][i % 4]; x.globalAlpha = .18; x.fillStyle = col; x.beginPath(); x.arc(bx, by, br, 0, TAU); x.fill() } x.globalAlpha = 1;
    const cx = w / 2, R = Math.min(h * .3, w * .27), hop = Math.sin(p * Math.PI) * (tt < DUR ? R * .55 : 0), cy = h * .4 - hop + Math.sin(t * 1.6) * R * .03;
    // the hand holding it from below
    photoHand(x, 0, cx + R * .88, cy + R * 1.62 + hop * .3, Math.min(h * .22, w * .13), -1, -.9 + Math.sin(t * 1.6) * .015, '#2b4bd0', 5.2, .95);
    // the coin: a turning disc with a reeded gold edge
    const c = Math.cos(th), sx = Math.abs(c), ex = R * .2 * Math.sqrt(1 - c * c) * (Math.sin(th) >= 0 ? 1 : -1), fi = c >= 0 ? 0 : 1;
    x.save(); x.translate(cx, cy); x.rotate(Math.sin(t * 1.3) * .03 + (tt < DUR ? Math.sin(p * Math.PI) * -.12 : 0));
    const N = 12; x.lineWidth = 1.2; x.strokeStyle = 'rgba(60,40,10,.6)';
    x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = R * .25; x.shadowOffsetY = R * .12;
    for (let k = N; k >= 0; k--) { x.fillStyle = k % 2 ? '#9c7a2c' : '#d8b65a'; x.beginPath(); x.ellipse(ex * k / N, 0, Math.max(2, R * sx), R, 0, 0, TAU); x.fill(); if (k === N) x.shadowColor = 'transparent' }
    x.restore();
    if (Math.abs(ex) > 1.5) { const s = Math.sign(ex); x.save(); x.lineCap = 'butt'; for (let k = -27; k <= 27; k++) { const yy = k / 28 * R, q = Math.sqrt(1 - (k / 28) ** 2), x0 = s * R * sx * q;
      x.strokeStyle = 'rgba(70,46,6,.55)'; x.lineWidth = Math.max(.8, R * .012); x.beginPath(); x.moveTo(x0, yy); x.lineTo(x0 + ex, yy); x.stroke(); } x.restore(); }
    x.save(); x.beginPath(); x.ellipse(0, 0, Math.max(2, R * sx), R, 0, 0, TAU); x.clip(); x.scale(Math.max(.02, sx), 1); x.drawImage(faces[fi], -R, -R, 2 * R, 2 * R); x.restore();
    const sh = (Math.sin(th * 2 + t * 1.4) + 1) / 2; x.save(); x.beginPath(); x.ellipse(0, 0, Math.max(2, R * sx), R, 0, 0, TAU); x.clip(); x.fillStyle = `rgba(255,255,255,${.28 * sh * sx})`; x.beginPath(); x.moveTo(-R, -R * .2); x.lineTo(-R * .1, -R); x.lineTo(R * .25, -R); x.lineTo(-R, R * .55); x.fill(); x.restore();
    x.restore();
    ww.text(x, side ? 'TAILS' : 'HEADS', w * .2, h * .88, Math.min(w * .09, h * .13), side ? '#ffb4c8' : '#9fe6ff', Math.sin(t * 2) * .02);
    x.font = '700 12px "Barlow",system-ui,sans-serif'; x.textAlign = 'center'; x.fillStyle = '#e9dfff'; x.fillText(side ? 'the 1' : 'the harp', w * .2, h * .88 + Math.min(w * .05, h * .08) + 6);
  });
  return { turn, side: () => side, stop: () => stop(canvas) };
}

/* ---------------------------------------------------------------- bargain bin fishing */
/* First-person: a 3D fishing rod leans over the bin, the line drops in among the DVD cases, and a Stardew-style meter decides the catch. */
function fish(canvas, opts = {}) {
  const sfx = (n, a) => { try { opts.sfx?.(n, a) } catch {} };
  const emit = (t, p) => { try { opts.onEvent?.(t, p) } catch {} };
  const films = () => (opts.films && opts.films.length ? opts.films : [{ title: 'Mystery Disc' }]);
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  const hashOf = s => { let h = 7; for (const ch of String(s || '')) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h / 9973 };
  const F0 = films();
  const pile = []; for (let i = 0; i < 96; i++) pile.push({ x: (rnd() - .5) * 3.2, z: 1.2 + rnd() * 3.9, a: rnd() * TAU, y: rnd() * .09, hue: Math.floor(rnd() * 360), f: Math.floor(rnd() * 97) });
  pile.sort((a, b) => b.z - a.z);
  const CAM = .46, ca = Math.cos(CAM), sa = Math.sin(CAM), FLOOR = -1.2;
  let W = 400, H = 300, F = 340, CY = 150;
  const P = (x, y, z) => { const yy = y * ca + z * sa, zz = -y * sa + z * ca, s = F / Math.max(.06, zz); return [W / 2 + x * s, CY - yy * s, s, zz] };
  const E3 = p => 1 - Math.pow(1 - clamp(p, 0, 1), 3), IO = p => { p = clamp(p, 0, 1); return p * p * (3 - 2 * p) };
  // ---- state
  let t = 0, phase = 'idle', pt = 0, hold = false, was = false, filmNow = null, diff = .4, away = 0, pulse = 0;
  const EASY = !!opts.easy;   // remote control: tap Select instead of holding it
  const rod = { yaw: .3, elev: .66, bend: .06, sway: 0, spin: 0 };
  const bob = { x: 0, z: 2.9, dip: 0, vis: false, fly: 0, from: [0, 0, 0], to: [0, 0, 0], retract: 0 };
  let waitT = 2, nibble = 0, ripples = [], biteT = 0, clickT = 0;
  const bar = { b: .2, v: 0, size: .28 }, fsh = { p: .5, tgt: .5, tt: 0 }; let prog = .3, flyT = 0;
  function setPhase(n) { phase = n; pt = 0; emit('phase', n) }
  function press() {
    if (phase === 'idle') { setPhase('cast'); sfx('cast') }
    else if (phase === 'wait') { bob.retract = 1; setPhase('idle'); emit('early'); sfx('reelin') }
    else if (phase === 'bite') {
      filmNow = films()[Math.floor(Math.random() * films().length)]; diff = hashOf(filmNow.title);
      if (EASY) diff *= .4; bar.size = (EASY ? .46 : .34) - diff * .08; bar.b = .15; bar.v = 0; fsh.p = .55; fsh.tgt = .55; fsh.tt = 0; prog = .3; setPhase('reel'); sfx('hook');
    }
  }
  function setHold(v) { hold = !!v; if (hold && !was && phase !== 'reel') press(); if (hold && !was && EASY) pulse = .55; was = hold }
  // ---- scene pieces
  function quadPath(x, c) { x.beginPath(); c.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath() }
  function drawCase(x, c, near) {
    const hw = .17, hh = .235, cs = Math.cos(c.a), sn = Math.sin(c.a), y = FLOOR + c.y + (near || 0);
    const pt4 = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([u, v]) => P(c.x + u * cs - v * sn, y, c.z + u * sn + v * cs));
    const th = P(c.x, y - .035, c.z)[1] - P(c.x, y, c.z)[1];
    x.fillStyle = '#0b0c12'; quadPath(x, pt4.map(q => [q[0], q[1] + Math.max(1, th)])); x.fill();
    const f = F0[c.f % F0.length], img = f && f.poster ? poster(f) : null;
    if (img && img.__ready && img.naturalWidth) {
      const [A, B, , D] = pt4; x.save(); quadPath(x, pt4); x.clip();
      x.transform((B[0] - A[0]) / img.naturalWidth, (B[1] - A[1]) / img.naturalWidth, (D[0] - A[0]) / img.naturalHeight, (D[1] - A[1]) / img.naturalHeight, A[0], A[1]);
      x.drawImage(img, 0, 0); x.restore();
    } else {
      const g = x.createLinearGradient(pt4[0][0], pt4[0][1], pt4[2][0], pt4[2][1]); g.addColorStop(0, `hsl(${c.hue},62%,46%)`); g.addColorStop(1, `hsl(${(c.hue + 40) % 360},55%,26%)`);
      x.fillStyle = g; quadPath(x, pt4); x.fill();
      x.fillStyle = 'rgba(255,255,255,.55)'; const m1 = [(pt4[0][0] * 3 + pt4[3][0]) / 4, (pt4[0][1] * 3 + pt4[3][1]) / 4], m2 = [(pt4[1][0] * 3 + pt4[2][0]) / 4, (pt4[1][1] * 3 + pt4[2][1]) / 4];
      x.beginPath(); x.moveTo(m1[0], m1[1]); x.lineTo(m2[0], m2[1]); x.lineTo(m2[0], m2[1] + 3); x.lineTo(m1[0], m1[1] + 3); x.fill();
    }
    x.strokeStyle = 'rgba(0,0,0,.65)'; x.lineWidth = 1; quadPath(x, pt4); x.stroke();
  }
  function drawBin(x) {
    const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1a1030'); bg.addColorStop(.5, '#0d0a1a'); bg.addColorStop(1, '#05040a'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { const gx = (i * 97 % 100) / 100 * W, gy = H * (.05 + (i * 31 % 40) / 100); const gg = x.createRadialGradient(gx, gy, 0, gx, gy, 60); gg.addColorStop(0, i % 2 ? 'rgba(255,90,60,.16)' : 'rgba(90,150,255,.14)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gg; x.fillRect(gx - 60, gy - 60, 120, 120) }
    const XL = -1.78, XR = 1.78, ZB = 5.2, TOP = FLOOR + .78;
    // back wall
    let q = [P(XL, FLOOR, ZB), P(XR, FLOOR, ZB), P(XR, TOP, ZB), P(XL, TOP, ZB)]; let g = x.createLinearGradient(0, q[2][1], 0, q[0][1]); g.addColorStop(0, '#2a3347'); g.addColorStop(1, '#121722'); x.fillStyle = g; quadPath(x, q); x.fill();
    // side walls
    for (const sd of [XL, XR]) {
      q = [P(sd, FLOOR, 1), P(sd, FLOOR, ZB), P(sd, TOP, ZB), P(sd, TOP, 1)]; const gg = x.createLinearGradient(q[0][0], 0, q[1][0], 0); gg.addColorStop(0, sd < 0 ? '#1b2232' : '#222a3c'); gg.addColorStop(1, '#10141d'); x.fillStyle = gg; quadPath(x, q); x.fill();
    }
    // glowing "BARGAIN" strip along the back rim
    const r1 = P(XL, TOP, ZB), r2 = P(XR, TOP, ZB); x.save(); x.shadowColor = '#ff7a2e'; x.shadowBlur = 14; x.strokeStyle = '#ffb35a'; x.lineWidth = 3; x.beginPath(); x.moveTo(r1[0], r1[1]); x.lineTo(r2[0], r2[1]); x.stroke(); x.restore();
    const mid = P(0, FLOOR + .42, ZB); const bfs = Math.max(14, mid[2] * .22); x.font = `900 ${bfs}px Impact,"Arial Black",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#ffedbb'; x.fillText('BARGAIN BIN', mid[0], Math.max(mid[1], bfs * 1.15));
    for (const sd of [XL, XR]) { const a = P(sd, TOP, 1), b = P(sd, TOP, ZB); x.save(); x.strokeStyle = '#d9a34a'; x.lineWidth = 3; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.restore() }
  }
  function bobPos() {
    if (bob.fly > 0 && bob.fly < 1) { const u = bob.fly, a = bob.from, b = bob.to; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * .9, lerp(a[2], b[2], u)] }
    return [bob.x, FLOOR + .03 - bob.dip + Math.sin(t * 2.2) * .012 * (phase === 'wait' ? 1 : .3), bob.z];
  }
  // ---- the rod: a tapered, jointed 3D shape projected with the same camera
  function rodPoints() {
    const pts = [], N = 16, L = 2.7; let p = [.66, -.8, .6];
    pts.push(p.slice());
    for (let i = 1; i <= N; i++) {
      const u = i / N, e = rod.elev - rod.bend * Math.pow(u, 1.5), yw = rod.yaw + rod.sway * u;
      p = [p[0] - Math.sin(yw) * Math.cos(e) * L / N, p[1] + Math.sin(e) * L / N, p[2] + Math.cos(yw) * Math.cos(e) * L / N]; pts.push(p.slice());
    }
    return pts;
  }
  function drawRod(x, pts) {
    const N = pts.length - 1, proj = pts.map(q => P(q[0], q[1], q[2]));
    // reel hangs under the grip
    const ri = 4, rc = P(pts[ri][0] - .02, pts[ri][1] - .13, pts[ri][2]);
    // soft shadow of the rod on the pile
    x.save(); x.globalAlpha = .22; x.strokeStyle = '#000'; x.lineCap = 'round'; x.lineWidth = Math.max(2, proj[8][2] * .05); x.beginPath();
    pts.forEach((q, i) => { const s = P(q[0] + .25, FLOOR + .02, q[2] + .2); i ? x.lineTo(s[0], s[1]) : x.moveTo(s[0], s[1]) }); x.stroke(); x.restore();
    x.lineCap = 'round';
    for (let i = N - 1; i >= 0; i--) {
      const a = proj[i], b = proj[i + 1], u = i / N, r = .052 * (1 - u * .82) + .007, w = Math.max(1.5, r * (a[2] + b[2]) / 2 * 2);
      const handle = u < .24, grip = handle && (i % 2 === 0);
      x.strokeStyle = '#06080a'; x.lineWidth = w + 2.6; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
      x.strokeStyle = handle ? (grip ? '#7a4a24' : '#b57a43') : (u < .5 ? '#3d1f2a' : '#2a3a44'); x.lineWidth = w; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
      x.strokeStyle = handle ? 'rgba(255,220,170,.5)' : 'rgba(190,225,240,.55)'; x.lineWidth = Math.max(1, w * .28); x.beginPath(); x.moveTo(a[0] - w * .18, a[1] - w * .2); x.lineTo(b[0] - w * .18, b[1] - w * .2); x.stroke();
      if (!handle && i % 4 === 1) { x.strokeStyle = '#ffd24a'; x.lineWidth = w * .9; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(a[0] + (b[0] - a[0]) * .18, a[1] + (b[1] - a[1]) * .18); x.stroke() }
      if (i === ri) drawReel(x, rc, a);
      if (!handle && i % 3 === 2) { const g = P(pts[i][0], pts[i][1] + .05 + r, pts[i][2]); x.strokeStyle = '#e8c35a'; x.lineWidth = Math.max(1, g[2] * .006); x.beginPath(); x.arc(g[0], g[1], Math.max(2, g[2] * .016), 0, TAU); x.stroke() }
    }
    // butt cap
    const b0 = proj[0]; x.fillStyle = '#111'; x.beginPath(); x.arc(b0[0], b0[1], Math.max(3, .06 * b0[2]), 0, TAU); x.fill();
    return proj[N];
  }
  function drawReel(x, c, g) {
    const R = Math.max(8, .12 * c[2]);
    x.strokeStyle = '#111'; x.lineWidth = Math.max(2, R * .2); x.beginPath(); x.moveTo(g[0], g[1]); x.lineTo(c[0], c[1] - R * .2); x.stroke();
    const sg = x.createRadialGradient(c[0] - R * .3, c[1] - R * .3, R * .1, c[0], c[1], R); sg.addColorStop(0, '#f4f6fa'); sg.addColorStop(.55, '#a9b3c2'); sg.addColorStop(1, '#4a5361');
    x.fillStyle = sg; x.strokeStyle = '#0c0f14'; x.lineWidth = 2.4; x.beginPath(); x.arc(c[0], c[1], R, 0, TAU); x.fill(); x.stroke();
    x.fillStyle = '#1b2430'; x.beginPath(); x.arc(c[0], c[1], R * .62, 0, TAU); x.fill();
    x.strokeStyle = '#e8eef6'; x.lineWidth = Math.max(1, R * .1); for (let k = 0; k < 3; k++) { const a = rod.spin + k * TAU / 3; x.beginPath(); x.moveTo(c[0], c[1]); x.lineTo(c[0] + Math.cos(a) * R * .55, c[1] + Math.sin(a) * R * .55); x.stroke() }
    const ha = rod.spin * .6 + 1, hx = c[0] + Math.cos(ha) * R * 1.35, hy = c[1] + Math.sin(ha) * R * 1.35;
    x.strokeStyle = '#c9d2de'; x.lineWidth = Math.max(2, R * .16); x.beginPath(); x.moveTo(c[0], c[1]); x.lineTo(hx, hy); x.stroke();
    x.fillStyle = '#d93a3a'; x.beginPath(); x.arc(hx, hy, R * .24, 0, TAU); x.fill(); x.strokeStyle = '#0c0f14'; x.lineWidth = 1.6; x.stroke();
  }
  function drawLine(x, tip, bp, slack) {
    if (!bob.vis) return; const b = P(bp[0], bp[1], bp[2]);
    x.strokeStyle = 'rgba(255,255,255,.78)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(tip[0], tip[1]);
    x.quadraticCurveTo((tip[0] + b[0]) / 2, (tip[1] + b[1]) / 2 + slack, b[0], b[1]); x.stroke();
  }
  function drawBob(x, bp) {
    if (!bob.vis) return; const b = P(bp[0], bp[1], bp[2]), r = Math.max(5, .07 * b[2]);
    for (const rp of ripples) { const rr = rp.r; x.strokeStyle = `rgba(190,225,255,${.5 * (1 - rp.a)})`; x.lineWidth = 1.5; x.beginPath(); for (let k = 0; k <= 28; k++) { const a = k / 28 * TAU, s = P(rp.x + Math.cos(a) * rr, FLOOR + .05, rp.z + Math.sin(a) * rr); k ? x.lineTo(s[0], s[1]) : x.moveTo(s[0], s[1]) } x.stroke() }
    const sh = P(bp[0], FLOOR + .04, bp[2]); x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(sh[0], sh[1], r * 1.1, r * .4, 0, 0, TAU); x.fill();
    x.fillStyle = '#f2f2f2'; x.beginPath(); x.arc(b[0], b[1], r, 0, TAU); x.fill();
    x.fillStyle = '#e23a2e'; x.beginPath(); x.arc(b[0], b[1], r, Math.PI, TAU); x.fill();
    x.strokeStyle = '#111'; x.lineWidth = 1.6; x.beginPath(); x.arc(b[0], b[1], r, 0, TAU); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(b[0] - r * .35, b[1] - r * .4, r * .22, 0, TAU); x.fill();
    if (phase === 'bite') { const k = 1 + Math.sin(t * 24) * .08; x.save(); x.translate(b[0], b[1] - r * 3.4); x.scale(k, k); x.fillStyle = '#ffe14a'; x.strokeStyle = '#1b1020'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, r * 1.7, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#d4231b'; x.font = `900 ${r * 2.6}px Impact,"Arial Black",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('!', 0, r * .1); x.restore() }
  }
  // ---- Stardew-style catch meter: bamboo frame, water column, green bar and fish, yellow progress strip
  function rr(x, a, b, w, h, r) { x.beginPath(); x.roundRect(a, b, w, h, r) }
  function drawMeter(x, k) {
    const PH = H * .88, PW = Math.min(PH * .3, W * .42), px = W * .3 - PW / 2, py = (H - PH) / 2, ap = IO(k);
    x.save(); x.globalAlpha = ap; x.translate(0, (1 - ap) * 30);
    // pale translucent capsule with a pointer
    x.fillStyle = 'rgba(214,236,246,.78)'; x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2; rr(x, px, py, PW, PH, PW * .2); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(px + PW - 1, py + PH * .22); x.lineTo(px + PW + PW * .09, py + PH * .25); x.lineTo(px + PW - 1, py + PH * .28); x.fillStyle = 'rgba(214,236,246,.78)'; x.fill();
    // ruler + reel icon on the left
    const rx = px + PW * .09, rw = PW * .06, ty = py + PH * .04, th = PH * .86;
    x.fillStyle = '#5b6068'; x.fillRect(rx, ty, rw, th); x.fillStyle = '#9aa1ab'; for (let i = 0; i <= 12; i++) x.fillRect(rx + rw, ty + th * i / 12 - 1, PW * .035, 2);
    x.fillStyle = '#c28b3a'; rr(x, rx - 2, py + PH * .91, PW * .2, PW * .2, 5); x.fill(); x.strokeStyle = '#6b4415'; x.lineWidth = 2; x.stroke();
    // bamboo frame + water
    const fx = px + PW * .27, fw = PW * .36, fy = py + PH * .035, fh = PH * .93, ins = fw * .17, wx = fx + ins, ww2 = fw - ins * 2, wy = fy + ins * .6, wh = fh - ins * 1.2;
    const bam = (a, b, w, h) => { const g = x.createLinearGradient(a, 0, a + w, 0); g.addColorStop(0, '#f0a43a'); g.addColorStop(.5, '#d9801f'); g.addColorStop(1, '#a9560f'); x.fillStyle = g; rr(x, a, b, w, h, 6); x.fill(); x.strokeStyle = '#7a3d0a'; x.lineWidth = 2; x.stroke() };
    bam(fx, fy, fw, fh);
    const wg = x.createLinearGradient(0, wy, 0, wy + wh); wg.addColorStop(0, '#c8dcff'); wg.addColorStop(.55, '#8eaef2'); wg.addColorStop(1, '#3f68d4'); x.fillStyle = wg; x.fillRect(wx, wy, ww2, wh);
    x.strokeStyle = '#7a3d0a'; x.lineWidth = 2; x.strokeRect(wx, wy, ww2, wh);
    for (let i = 1; i < 8; i++) { const yy = fy + fh * i / 8; x.fillStyle = '#ffcb73'; x.fillRect(fx, yy - 1.5, ins * .9, 3); x.fillRect(fx + fw - ins * .9, yy - 1.5, ins * .9, 3) }
    x.strokeStyle = '#1f7a3a'; x.lineWidth = 1.6; for (let i = 0; i < 4; i++) { const sx = wx + ww2 * (.2 + i * .2); x.beginPath(); x.moveTo(sx, wy + wh); x.quadraticCurveTo(sx + 3, wy + wh - 12, sx - 1, wy + wh - 22 - i % 2 * 6); x.stroke() }
    const Y = v => wy + wh - v * wh;
    // green bar
    const inz = fsh.p >= bar.b && fsh.p <= bar.b + bar.size, gx = wx + ww2 * .1, gw = ww2 * .8;
    const gg = x.createLinearGradient(gx, 0, gx + gw, 0); gg.addColorStop(0, inz ? '#9bff4d' : '#6fd02e'); gg.addColorStop(1, inz ? '#52c71a' : '#3f9b14');
    x.fillStyle = gg; x.strokeStyle = '#2d6a12'; x.lineWidth = 2.5; rr(x, gx, Y(bar.b + bar.size), gw, bar.size * wh, 5); x.fill(); x.stroke();
    if (inz) { x.save(); x.globalAlpha = .35; x.fillStyle = '#fff'; rr(x, gx + 2, Y(bar.b + bar.size) + 2, gw * .25, bar.size * wh - 4, 3); x.fill(); x.restore() }
    // the "fish": the disc itself, bobbing
    const fy2 = Y(fsh.p), fs = ww2 * .95, f = filmNow, img = f && f.poster ? poster(f) : null;
    x.save(); x.translate(wx + ww2 / 2, fy2); x.rotate(Math.sin(t * 9) * .18);
    x.shadowColor = inz ? '#fff' : 'rgba(0,0,0,.4)'; x.shadowBlur = inz ? 14 : 4;
    if (img && img.__ready && img.naturalWidth) { x.drawImage(img, -fs * .36, -fs * .5, fs * .72, fs); x.strokeStyle = '#102030'; x.lineWidth = 2; x.strokeRect(-fs * .36, -fs * .5, fs * .72, fs) }
    else { x.fillStyle = `hsl(${Math.floor(diff * 300)},70%,45%)`; x.strokeStyle = '#102030'; x.lineWidth = 2; rr(x, -fs * .36, -fs * .5, fs * .72, fs, 3); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, fs * .2, 0, TAU); x.fill() }
    x.restore();
    // progress strip
    const sx = px + PW * .68, sw = PW * .22; bam(sx, fy, sw, fh); const ix = sx + sw * .22, iw = sw * .56; x.fillStyle = '#4a2a12'; x.fillRect(ix, wy, iw, wh);
    const ph = wh * clamp(prog, 0, 1), pg = x.createLinearGradient(0, Y(0), 0, Y(0) - ph); const hot = prog > .66; pg.addColorStop(0, hot ? '#d6ff2a' : '#ffe700'); pg.addColorStop(1, hot ? '#7dff2a' : '#fff04a'); x.fillStyle = pg; x.fillRect(ix, wy + wh - ph, iw, ph);
    x.restore();
  }
  function label(x, s, cx, cy, size, col) { x.font = `900 ${size}px Impact,"Arial Black",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = Math.max(3, size * .16); x.strokeStyle = '#120a1c'; x.lineJoin = 'round'; x.strokeText(s, cx, cy); x.fillStyle = col; x.fillText(s, cx, cy) }
  // ---- logic
  function update(dt) {
    t += dt; pt += dt; rod.sway = Math.sin(t * 1.3) * .015;
    for (const r of ripples) { r.r += dt * .7; r.a += dt * .9 } ripples = ripples.filter(r => r.a < 1);
    bob.retract = Math.max(0, bob.retract - dt * 3);
    if (phase === 'idle') {
      rod.elev = lerp(rod.elev, .66 + Math.sin(t * 1.1) * .015, Math.min(1, dt * 5)); rod.yaw = lerp(rod.yaw, .3, Math.min(1, dt * 5)); rod.bend = lerp(rod.bend, .06, Math.min(1, dt * 4));
      if (bob.vis && bob.retract <= 0 && pt > .35) bob.vis = false;
    } else if (phase === 'cast') {
      if (pt < .3) { const u = IO(pt / .3); rod.elev = lerp(.66, 1.3, u); rod.yaw = lerp(.3, .08, u); rod.bend = lerp(.06, -.1, u) }
      else if (pt < .52) { const u = E3((pt - .3) / .22); rod.elev = lerp(1.3, .34, u); rod.yaw = lerp(.08, .34, u); rod.bend = lerp(-.1, .55, Math.sin(u * Math.PI)) }
      else { rod.elev = lerp(rod.elev, .5, Math.min(1, dt * 4)); rod.bend = lerp(rod.bend, .08, Math.min(1, dt * 4)) }
      if (pt >= .5 && !bob.vis) {
        const tip = rodPoints().at(-1); bob.vis = true; bob.fly = .001; bob.from = tip.slice(); bob.x = (Math.random() - .5) * 1.6; bob.z = 2.4 + Math.random() * 1.1; bob.to = [bob.x, FLOOR + .03, bob.z]; bob.dip = 0; sfx('whoosh');
      }
      if (bob.fly > 0 && bob.fly < 1) { bob.fly += dt / .6; if (bob.fly >= 1) { bob.fly = 1; ripples.push({ x: bob.x, z: bob.z, r: .05, a: 0 }); sfx('splash'); waitT = 1.6 + Math.random() * 2.6; nibble = waitT * (.35 + Math.random() * .3); setPhase('wait') } }
    } else if (phase === 'wait') {
      rod.elev = lerp(rod.elev, .5, Math.min(1, dt * 3)); rod.bend = lerp(rod.bend, .1 + Math.sin(t * 2) * .02, Math.min(1, dt * 4));
      bob.dip = lerp(bob.dip, 0, Math.min(1, dt * 6));
      if (nibble > 0 && pt > nibble) { nibble = -1; bob.dip = .05; ripples.push({ x: bob.x, z: bob.z, r: .03, a: .3 }); rod.bend += .1; sfx('plink') }
      if (pt > waitT) { biteT = EASY ? 2.6 : 1.1; setPhase('bite'); sfx('bite'); bob.dip = .12; ripples.push({ x: bob.x, z: bob.z, r: .04, a: 0 }) }
    } else if (phase === 'bite') {
      bob.dip = .08 + Math.abs(Math.sin(t * 16)) * .08; rod.bend = .3 + Math.sin(t * 22) * .12; rod.elev = .5 + Math.sin(t * 20) * .02;
      if (Math.random() < dt * 8) ripples.push({ x: bob.x, z: bob.z, r: .03, a: .35 });
      if (pt > biteT) { bob.retract = 1; setPhase('idle'); emit('away'); sfx('sink'); sfx('reelin') }
    } else if (phase === 'reel') {
      pulse = Math.max(0, pulse - dt); const lift = hold || pulse > 0, acc = lift ? 4.2 : -3.4; bar.v = clamp(bar.v + acc * dt, -1.15, 1.2); bar.b += bar.v * dt;
      if (bar.b < 0) { bar.b = 0; bar.v = lift ? 0 : Math.abs(bar.v) * .35 } if (bar.b > 1 - bar.size) { bar.b = 1 - bar.size; bar.v = -Math.abs(bar.v) * .2 }
      fsh.tt -= dt; if (fsh.tt <= 0) { fsh.tt = (.95 + Math.random() * 1.2) / (.65 + diff * .6); fsh.tgt = clamp(fsh.p + (Math.random() - .5) * (.4 + diff * .35), .06, .94) }
      fsh.p += (fsh.tgt - fsh.p) * Math.min(1, dt * (1.5 + diff * 1.8)); fsh.p = clamp(fsh.p + Math.sin(t * 13) * .0016, .02, .98);
      const inz = fsh.p >= bar.b && fsh.p <= bar.b + bar.size;
      prog += (inz ? .24 * (1.15 - diff * .4) * (EASY ? 1.35 : 1) : -.09 * (EASY ? .5 : 1)) * dt;
      clickT -= dt; if (clickT <= 0) { clickT = lift ? .08 : .2; sfx('reelclick', inz ? 1 : 0) }
      rod.spin += dt * (lift ? 16 : 5); rod.elev = lerp(rod.elev, .46 + (inz ? 0 : .04), Math.min(1, dt * 6)); rod.bend = lerp(rod.bend, .42 + Math.abs(fsh.tgt - fsh.p) * .5 + (inz ? 0 : .12), Math.min(1, dt * 7)); rod.yaw = .3 + Math.sin(t * 9) * .02 * (inz ? .5 : 1.4);
      bob.dip = .02 + Math.abs(Math.sin(t * 12)) * .04; bob.z = lerp(bob.z, 2.4 + (1 - prog) * 1.3, Math.min(1, dt * 1.5));
      if (Math.random() < dt * 5) ripples.push({ x: bob.x + (Math.random() - .5) * .2, z: bob.z, r: .03, a: .3 });
      if (prog >= 1) { flyT = 0; setPhase('caught'); sfx('splash'); sfx('prize') }
      else if (prog <= 0) { bob.retract = 1; setPhase('idle'); emit('lost'); sfx('sink'); sfx('lost'); sfx('reelin') }
    } else if (phase === 'caught') {
      flyT += dt; rod.elev = lerp(rod.elev, 1.0, Math.min(1, dt * 5)); rod.bend = lerp(rod.bend, .15, Math.min(1, dt * 5));
      if (flyT > 1.05) { setPhase('show'); emit('caught', filmNow) }
    } else if (phase === 'show') { rod.elev = lerp(rod.elev, .62, Math.min(1, dt * 3)) }
  }
  // The bin and its 96 cases hardly ever change, so they are drawn once into a cached picture.
  // While a fish bites or is reeled in, cases from just behind the float forward are drawn live (they jiggle), the rest stay cached;
  // the pile is sorted far to near, so the layering is unchanged.
  let stat = null, statKey = '', vgC = null, vgKey = '';
  const readyPosters = () => { let n = 0; for (const f of F0) { if (f && f.poster) { const im = poster(f); if (im && im.__ready) n++ } } return n };
  function drawWaves(x) {   // a few slow brown waves rolling across the pile
    const XL = -1.6, XR = 1.6, N = 22;
    for (let k = 0; k < 5; k++) {
      const z = 1.5 + k * .72, y = FLOOR + .07 + k * .005;
      x.beginPath();
      for (let i = 0; i <= N; i++) { const wx = XL + (XR - XL) * i / N, q = P(wx, y + Math.sin(wx * 3.1 + t * 1.4 + k * 1.7) * .028, z + Math.sin(wx * 1.3 - t * .7 + k) * .05); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]) }
      const s = P(0, y, z)[2]; x.strokeStyle = `rgba(${126 - k * 6},${82 - k * 4},${40 - k * 2},${.82 - k * .07})`; x.lineWidth = Math.max(2.5, s * .034); x.lineCap = 'round'; x.stroke();
      x.strokeStyle = 'rgba(226,182,120,.35)'; x.lineWidth = Math.max(1, s * .01); x.stroke();
    }
  }
  function render(x) {
    const live = bob.vis && (phase === 'reel' || phase === 'bite'), wob = phase === 'reel' ? Math.sin(t * 10) * .02 : 0;
    const cut = live ? bob.z + 1.05 : -1e9;   // cases nearer than this are drawn live
    const key = W + 'x' + H + ':' + readyPosters() + (live ? ':' + Math.round(cut * 5) : '');
    if (key !== statKey) {
      statKey = key; if (!stat) stat = document.createElement('canvas');
      if (stat.width !== W || stat.height !== H) { stat.width = W; stat.height = H }
      const sx = stat.getContext('2d'); drawBin(sx); for (const c of pile) if (c.z > cut) drawCase(sx, c, 0);
    }
    x.drawImage(stat, 0, 0);
    if (live) for (const c of pile) {
      if (c.z > cut) continue;
      const dx = c.x - bob.x, dz = c.z - bob.z, d = Math.hypot(dx, dz), kick = d < .7 ? Math.sin(t * 14 + c.f) * .03 * (1 - d / .7) : 0;
      drawCase(x, c, kick + wob * (d < 1 ? 1 : 0));
    }
    drawWaves(x);
    const bp = bobPos(), pts = rodPoints(), tip = P(...pts[pts.length - 1]);
    const taut = phase === 'reel' ? 4 : phase === 'bite' ? 10 : 26;
    drawLine(x, tip, bp, taut * (1 - bob.retract * .5)); drawBob(x, bp);
    // fish flying out of the bin when it is landed
    if (phase === 'caught' || phase === 'show') {
      const u = phase === 'show' ? 1 : E3(flyT / 1.0), b0 = P(bob.x, FLOOR + .1, bob.z), cx = lerp(b0[0], W / 2, u), cy = lerp(b0[1], H * .42, u) - Math.sin(u * Math.PI) * H * .18, sz = lerp(H * .09, H * .46, u), f = filmNow, img = f && f.poster ? poster(f) : null;
      x.save(); x.translate(cx, cy); x.rotate((1 - u) * .8); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 18;
      if (img && img.__ready && img.naturalWidth) x.drawImage(img, -sz * .36, -sz * .5, sz * .72, sz); else { x.fillStyle = '#3a63c8'; x.fillRect(-sz * .36, -sz * .5, sz * .72, sz) }
      x.strokeStyle = '#0b0c12'; x.lineWidth = 3; x.strokeRect(-sz * .36, -sz * .5, sz * .72, sz); x.restore();
    }
    drawRod(x, pts);
    // vignette
    if (vgKey !== W + 'x' + H) {   // vignette: built once per size
      vgKey = W + 'x' + H; vgC = vgC || document.createElement('canvas'); vgC.width = W; vgC.height = H; const vx = vgC.getContext('2d');
      const vg = vx.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, W * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); vx.fillStyle = vg; vx.fillRect(0, 0, W, H);
    }
    x.drawImage(vgC, 0, 0);
    if (phase === 'reel') drawMeter(x, clamp(pt / .35, 0, 1));
    const fz = Math.max(16, H * .06);
    if (phase === 'idle') label(x, EASY ? 'PRESS SELECT TO CAST' : 'PRESS TO CAST', W / 2, H * .9, fz, '#ffe14a');
    else if (phase === 'wait') label(x, 'WAITING FOR A BITE…', W / 2, H * .9, fz * .9, '#bfe3ff');
    else if (phase === 'bite') label(x, EASY ? 'BITE! PRESS SELECT!' : 'BITE! PRESS NOW!', W / 2, H * .9, fz * 1.1, '#ff6a3a');
    else if (phase === 'reel') label(x, EASY ? 'TAP SELECT TO LIFT THE GREEN BAR' : 'HOLD TO LIFT THE BAR', W / 2, H * .96, fz * .6, '#ffffff');
    else if (phase === 'caught') label(x, 'GOT ONE!', W / 2, H * .13, fz * 1.5, '#7dff6a');
  }
  const down = e => { e.preventDefault(); try { canvas.setPointerCapture(e.pointerId) } catch {} setHold(true) }, up = () => setHold(false);
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('lostpointercapture', up);
  canvas.style.touchAction = 'none'; canvas.addEventListener('contextmenu', e => e.preventDefault()); canvas.addEventListener('selectstart', e => e.preventDefault());
  loop(canvas, dt => {
    const fr = frame(canvas); W = fr.w; H = fr.h; F = W * .86; CY = H * .45; update(dt); render(fr.x);
  });
  emit('phase', 'idle');
  return { hold: setHold, phase: () => phase, again: () => { if (phase === 'show' || phase === 'caught') { bob.retract = 1; setPhase('idle') } }, stop: () => stop(canvas) };
}


/* ------------------------------------------------- movie-night ballot: an angled top hat, the owner's own photo hands */
function voteHat(canvas, opts) {
  const mode = opts.mode || 'cast', names = opts.names || [], pulls = opts.pulls || [], pick = opts.pick ?? pulls[0] ?? 0, tie = pulls.length > 1;
  const prior = opts.prior || 0, voter = opts.voter || 1, snd = (n, a) => { try { opts.sfx && opts.sfx(n, a) } catch {} };
  const PH = window.xvPhoto, fired = {}, once = (k, at, f) => { if (!fired[k] && t >= at) { fired[k] = 1; f() } };
  const sg = (a, b, tt) => clamp((tt - a) / (b - a), 0, 1), ease = p => 1 - Math.pow(1 - clamp(p, 0, 1), 3), sst = p => { p = clamp(p, 0, 1); return p * p * (3 - 2 * p) };
  const rn = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) };
  const P0 = 3.0, PD = 1.8, PE = P0 + pulls.length * PD;                 // draw mode: first pull at P0, each pull lasts PD
  const DART = PE + .5, REV = tie ? DART + 1.0 : PE + .1, END = mode === 'cast' ? 2.35 : REV + 2.6;
  let t = 0, done = false;
  // finger cascade measured from the owner's video: pinky curls first, then ring, middle, index; the thumb folds last
  const cascade = q => { const O = PH.OPEN; return { f: [0, .12, .24, .36].map(o => .72 * sst((q - o) / .64)), sp: O.sp.map(v => v * (1 - q)), th: .5 * sst((q - .35) / .65) } };
  let clipFn = null;     // set each frame: clips drawing to what is above the hat's front lip, so fingers and boxes go INSIDE the hat

  function slip(c, x, y, rot, s, u, label, flip = 0) {       // a folded paper ballot, centre at (x,y)
    const w = u * .62 * s, h = u * .84 * s, fl = Math.abs(Math.cos(flip * Math.PI));
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(fl < .04 ? .04 : fl, 1);
    c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 8; c.shadowOffsetY = 3;
    c.fillStyle = '#f3ecd8'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, w * .05); c.fill(); c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(120,100,70,.5)'; c.lineWidth = 1; c.stroke();
    if (label && flip > .5) {
      c.fillStyle = '#2a2230'; const fs = Math.max(9, w * .17), words = String(label).split(' '), lines = []; let ln = ''; c.font = `900 ${fs}px "Barlow Condensed",Impact,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (const wd of words) { const tst = ln ? ln + ' ' + wd : wd; if (c.measureText(tst).width > w * .86 && ln) { lines.push(ln); ln = wd } else ln = tst } lines.push(ln);
      const L = lines.slice(0, 4); L.forEach((s2, i) => c.fillText(s2.toUpperCase(), 0, (i - (L.length - 1) / 2) * fs * 1.1));
    } else {
      c.strokeStyle = 'rgba(70,90,140,.35)'; c.lineWidth = 1; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(-w * .38, -h / 2 + h * i / 6.4); c.lineTo(w * .38, -h / 2 + h * i / 6.4); c.stroke() }
      c.strokeStyle = '#2b2b3a'; c.lineWidth = Math.max(1.5, w * .06); c.lineCap = 'round'; c.beginPath(); c.moveTo(-w * .2, -h * .12); c.lineTo(w * .2, h * .12); c.moveTo(w * .2, -h * .12); c.lineTo(-w * .2, h * .12); c.stroke();
    }
    c.restore();
  }
  function dvdBox(c, x, y, rot, s, u, cover, title, flip = 1) {   // a DVD case, centre (x,y); flip 0 = back, 1 = front cover
    const w = u * .62 * s, h = u * .88 * s, fl = Math.abs(Math.cos(flip * Math.PI)), front = flip > .5;
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(fl < .05 ? .05 : fl, 1);
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 10; c.shadowOffsetY = 4; c.fillStyle = '#0c0d12'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, w * .04); c.fill(); c.shadowColor = 'transparent';
    c.fillStyle = '#1b1d26'; c.fillRect(-w / 2, -h / 2, w * .06, h);           // spine
    const ix = -w / 2 + w * .09, iy = -h / 2 + h * .03, iw = w * .88, ih = h * .94;
    if (front) {
      if (cover && cover.width) c.drawImage(cover, ix, iy, iw, ih);
      else { const g = c.createLinearGradient(0, iy, 0, iy + ih); g.addColorStop(0, '#6a2a8a'); g.addColorStop(1, '#1b1040'); c.fillStyle = g; c.fillRect(ix, iy, iw, ih); c.fillStyle = '#fff'; c.font = `900 ${Math.max(9, w * .15)}px "Barlow Condensed",Impact,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(title || '').toUpperCase().slice(0, 18), ix + iw / 2, iy + ih / 2, iw * .9) }
      c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(ix, iy); c.lineTo(ix + iw * .5, iy); c.lineTo(ix + iw * .1, iy + ih); c.lineTo(ix, iy + ih); c.fill();     // plastic glare
    } else {
      c.fillStyle = '#23263a'; c.fillRect(ix, iy, iw, ih); c.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < 7; i++) c.fillRect(ix + iw * .1, iy + ih * (.12 + i * .07), iw * (.8 - (i % 3) * .2), ih * .02);
      c.fillStyle = '#e8e8e8'; c.fillRect(ix + iw * .15, iy + ih * .78, iw * .7, ih * .13); c.fillStyle = '#111'; for (let i = 0; i < 14; i++) c.fillRect(ix + iw * (.18 + i * .045), iy + ih * .8, iw * (i % 3 ? .015 : .028), ih * .09);
    }
    c.restore();
  }
  function hatBack(c, H) {           // a top hat stood on its crown: open mouth and brim face up. local origin = centre of the crown
    const { hr, hh, ry } = H, rb = hr * .88;
    let g = c.createLinearGradient(-hr, 0, hr, 0); g.addColorStop(0, '#0b0910'); g.addColorStop(.3, '#4a4358'); g.addColorStop(.45, '#26212f'); g.addColorStop(1, '#09070d');
    c.fillStyle = g; c.beginPath(); c.moveTo(-hr * .93, -hh); c.lineTo(-rb, 0); c.ellipse(0, 0, rb, rb * .3, 0, Math.PI, 0, true); c.lineTo(hr * .93, -hh); c.closePath(); c.fill();   // body down to the crown
    c.save(); c.clip(); c.fillStyle = '#8c1a32'; c.fillRect(-hr * 1.1, -hh + hr * .42, hr * 2.2, hr * .26); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(-hr * 1.1, -hh + hr * .42, hr * 2.2, 2); c.restore();
    c.fillStyle = '#e8c15a'; c.beginPath(); c.roundRect(-hr * .13, -hh + hr * .4, hr * .26, hr * .3, 3); c.fill(); c.fillStyle = '#8c1a32'; c.fillRect(-hr * .07, -hh + hr * .46, hr * .14, hr * .18);
    c.fillStyle = '#17121c'; c.strokeStyle = '#3a3345'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -hh, hr * 1.5, hr * .36, 0, 0, TAU); c.fill(); c.stroke();      // the brim, round the mouth
    c.strokeStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.ellipse(0, -hh - 2, hr * 1.42, hr * .33, 0, Math.PI * 1.05, Math.PI * 1.9); c.stroke();
    const lin = c.createRadialGradient(0, -hh, 2, 0, -hh, hr); lin.addColorStop(0, '#050309'); lin.addColorStop(1, '#2b0d1a');
    c.fillStyle = lin; c.strokeStyle = '#3c354a'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, -hh, hr * .93, ry, 0, 0, TAU); c.fill(); c.stroke();    // the open mouth, red satin lining
  }
  function hatFront(c, H) { const { hr, hh, ry } = H; c.strokeStyle = '#5a5169'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, -hh, hr * .93, ry, 0, .04, Math.PI - .04); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, -hh + 1.5, hr * .9, ry, 0, .3, 1.4); c.stroke() }
  const mouthClip = (c, H) => { c.beginPath(); c.rect(-5000, -5000, 10000, 5000 - H.hh); c.ellipse(0, -H.hh, H.hr * .93, H.ry, 0, 0, TAU); c.clip() };   // visible: above the mouth plus whatever is inside the mouth
  function fistHand(c, x, y, rot, s, thumb, mirror, a) {
    if (!PH || !PH.ready()) return; c.save(); c.globalAlpha = a ?? 1; PH.still(c, { key: 'fistb', x, y, rot, s, mirror, anchor: [442, 230] }); c.restore();
  }

  loop(canvas, dt => {
    const { x, w, h } = frame(canvas); t += dt;
    if (t >= END && !done) { done = true; try { opts.onEnd && opts.onEnd(pick) } catch {} }
    const u = Math.min(h * .2, w * .1) * 1.12, rwd = mode === 'draw' ? 1 : 0;
    // ---- stage: dark room, a spotlight, wooden table
    const bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0d0820'); bg.addColorStop(.7, '#1a0f33'); bg.addColorStop(1, '#0b0714'); x.fillStyle = bg; x.fillRect(0, 0, w, h);
    const cone = x.createRadialGradient(w * .5, h * .02, 4, w * .5, h * .7, Math.max(w, h) * .62); cone.addColorStop(0, 'rgba(255,236,170,.34)'); cone.addColorStop(1, 'rgba(255,236,170,0)');
    x.fillStyle = cone; x.beginPath(); x.moveTo(w * .46, 0); x.lineTo(w * .54, 0); x.lineTo(w * .92, h); x.lineTo(w * .08, h); x.closePath(); x.fill();
    const tb = x.createLinearGradient(0, h * .88, 0, h); tb.addColorStop(0, '#4a2a16'); tb.addColorStop(1, '#25130a'); x.fillStyle = tb; x.fillRect(0, h * .88, w, h * .12);
    x.fillStyle = 'rgba(255,214,150,.15)'; x.fillRect(0, h * .88, w, 2);
    // ---- hat state
    let hx = w * (mode === 'cast' ? .46 : .5), hy = h * .92, tl = -.3, lift = 0, jig = 0, squash = 0, ent = 0;
    if (mode === 'draw') {
      ent = ease(t / .7); hy = lerp(-u * 3, h * .92, ent) + (t < .7 ? 0 : 0); if (t > .7 && t < .95) squash = Math.sin((t - .7) / .25 * Math.PI) * .06;
      lift = sst((t - .9) / .35) * (1 - sst((t - 2.55) / .3)); jig = t > 1.25 && t < 2.5 ? Math.sin(t * 38) * (1 - sg(2.2, 2.5, t)) : 0;
      tl = lerp(-.3, -.42, sst((t - 2.55) / .4)) + jig * .05;
    } else { const b = sg(1.1, 1.4, t); squash = b > 0 && b < 1 ? Math.sin(b * Math.PI) * .07 : 0; tl = -.3 + (b > 0 && b < 1 ? Math.sin(b * Math.PI) * .03 : 0) }
    hy -= lift * u * .45; hx += jig * u * .08;
    const H = { hr: u * 1.4, hh: u * 1.3, ry: u * .42 };
    const topW = (lx, ly) => { const c2 = Math.cos(tl), s2 = Math.sin(tl); return [hx + lx * c2 - ly * s2, hy + lx * s2 + ly * c2] };   // hat-local -> world
    const topL = w2 => { const c2 = Math.cos(-tl), s2 = Math.sin(-tl), dx = w2[0] - hx, dy = w2[1] - hy; return [dx * c2 - dy * s2, dx * s2 + dy * c2] };
    const opening = topW(0, -H.hh), slipP = [opening[0] + u * .1, opening[1] - u * 1.05], slipC = [slipP[0], slipP[1] - u * .52];
    // ---- the hat: back, slips, front lip
    x.save(); x.translate(hx, hy + u * .1); x.rotate(tl); x.scale(1 + squash, 1 - squash);
    x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 22; x.shadowOffsetY = 12; hatBack(x, H); x.shadowColor = 'transparent';
    x.save(); mouthClip(x, H);
    const pile = mode === 'cast' ? prior : (opts.slips || []).length;
    for (let i = 0; i < Math.min(pile, 9); i++) { const hop = (mode === 'draw' && jig) ? (Math.abs(Math.sin(t * 26 + i * 1.7)) * u * .55 * (t > 1.25 && t < 2.5 ? 1 : 0)) : 0;
      slip(x, (rn(i + 3) - .5) * H.hr * 1.1, -H.hh + H.ry * .35 - hop - (i % 3) * 3, (rn(i + 9) - .5) * .9, .95, u, null) }
    // slips pulled out are dealt separately (below); the one being dropped in (cast) is clipped by the front lip
    if (mode === 'cast') {
      const k = sg(.95, 1.5, t);
      if (t > .95 && t < 1.7) { const F = ease(k), a0 = topL(slipC); const sx = lerp(a0[0], 0, F) + Math.sin(k * 9) * u * .22 * (1 - F), sy = lerp(a0[1], -H.hh + H.ry * .3, F * F * (3 - 2 * F)); slip(x, sx, sy, Math.sin(k * 8) * .5 * (1 - F), lerp(1.25, 1, F), u, null) }
    }
    x.restore(); hatFront(x, H); x.restore();
    const SQ = squash; clipFn = () => { x.translate(hx, hy + u * .1); x.rotate(tl); x.scale(1 + SQ, 1 - SQ); mouthClip(x, H); x.scale(1 / (1 + SQ), 1 / (1 - SQ)); x.rotate(-tl); x.translate(-hx, -(hy + u * .1)) };
    const clipHat = () => clipFn();
    // ---- puffs of paper dust when it lands
    if (mode === 'cast' && t > 1.1 && t < 1.7) { const q = (t - 1.1) / .6; x.fillStyle = `rgba(255,248,225,${.6 * (1 - q)})`; for (let i = 0; i < 7; i++) { const a = -Math.PI * (.15 + .7 * rn(i)), d = u * (.3 + q * 1.1) * (.6 + rn(i + 5)); x.beginPath(); x.arc(opening[0] + Math.cos(a) * d, opening[1] + Math.sin(a) * d * .8 - q * u * .4, 2 + 3 * (1 - q), 0, TAU); x.fill() } }

    // ================= CAST: a hand slips the ballot in
    if (mode === 'cast') {
      const sFs = u * .0056, rot = -.95, att = [490, 106], A0 = [442, 230];
      const enter = ease(t / .6), hov = sg(.6, .95, t), thumb = sst((t - .9) / .14) * (1 - sst((t - 1.15) / .3)) * .28, exit = sst((t - 1.2) / .55);
      const dx = (1 - enter) * w * .62 + exit * w * .6, dy = (1 - enter) * -h * .25 + Math.sin(hov * Math.PI) * -u * .12 - exit * h * .3;
      const R = [Math.cos(rot), Math.sin(rot)], lx = att[0] - A0[0], ly = att[1] - A0[1];
      const hxp = slipP[0] + dx - (R[0] * lx - R[1] * ly) * sFs, hyp = slipP[1] + dy - (R[1] * lx + R[0] * ly) * sFs;
      fistHand(x, hxp, hyp, rot, sFs, thumb, false);
      if (t < .95) slip(x, slipC[0] + dx, slipC[1] + dy, -.25, 1.25, u, null);
      once('w', .02, () => snd('whoosh')); once('d', 1.0, () => snd('paperDrop')); once('t', 1.45, () => snd('thunk'));
      ww.text(x, 'VOTER ' + voter, w * .24, h * .14, Math.min(w * .1, h * .17), '#ffe14a', -.05);
      if (t > 1.5) { const q = sg(1.5, 1.75, t); x.globalAlpha = q; ww.text(x, 'BALLOT CAST!', w * .52, h * .3, Math.min(w * .11, h * .18), '#7dffb0', .04); x.globalAlpha = 1 }
    }

    // ================= DRAW: lift + shake the hat, reach in, pull out the winner(s)
    if (mode === 'draw') {
      const sFs = u * .0044, sPm = u * .0052;
      // left hand grips the brim, lifts, shakes, sets down
      const gl = ent * (1 - sst((t - 2.7) / .5)) * sst((t - .5) / .3), bp = topW(-H.hr * 1.5 - u * .35, -H.hh + u * .1), gx = bp[0] + (1 - sst((t - .5) / .4)) * -w * .3, gy = bp[1];
      if (gl > .01) fistHand(x, gx, gy, .1, sFs, sst((t - 2.45) / .2) * .2, true, clamp(gl * 3, 0, 1));
      once('r', 1.25, () => snd('rustle')); once('r2', 1.65, () => snd('rustle')); once('r3', 2.05, () => snd('rustle')); once('wh', .45, () => snd('whoosh'));
      once('l', 2.6, () => snd('thunk'));
      if (t > .7 && t < 1.25) ww.text(x, 'SHAKE IT UP!', w * .5, h * .16, Math.min(w * .095, h * .15), '#ffe14a', -.03);
      // pulls
      const disp = i => [w * (.5 + (i - (pulls.length - 1) / 2) * (pulls.length > 3 ? .22 : .27)), h * .26];
      pulls.forEach((film, k) => {
        const ts = P0 + k * PD, q = t - ts; if (q < -.5) return;
        const into = topW(0, -H.hh + H.ry * .2), dp = disp(k), cur = {};
        const down = sst(q / .55), grab = sst((q - .5) / .2), up = sst((q - .7) / .55), mv = sst((q - 1.2) / .45), rel = sst((q - 1.5) / .25);
        // palm path: from above, dip into the hat, lift with slip, carry to its place, open and leave
        const hi = into[1] - u * .75, ay = lerp(-u * 3, hi, down) - up * (hi - dp[1] + u * .1) - sst((q - 1.55) / .3) * h * .5;
        const ax = lerp(into[0], dp[0], mv);
        const sx = lerp(into[0], dp[0], mv), sy = lerp(into[1] + u * .15, dp[1], up);
        const shown = q > .55 && q < 5;
        if (q >= .55) {
          const done2 = !tie ? q >= 1.5 : q >= 1.5;
          const isPick = !tie && k === 0 || (tie && t > DART + .45 && film === pick), isOther = tie && t > DART + .45 && film !== pick;
          const rv = tie ? (isPick ? sg(DART + .5, DART + 1.1, t) : 0) : sg(REV, REV + .8, t);
          let sc = lerp(1.05, 2.1, up), sxx = sx, syy = sy, a = 1, rot2 = lerp(.15, 0, up) + Math.sin(t * 11 + k) * .03 * (1 - rel);
          if (isPick) { sc = lerp(2.1, 2.9, sst((t - (tie ? DART + .5 : REV)) / .7)); syy = lerp(sy, h * .47, sst((t - (tie ? DART + .5 : REV)) / .7)); sxx = lerp(sx, w * .5, sst((t - (tie ? DART + .5 : REV)) / .7)) }
          if (isOther) { const f = sst((t - DART - .45) / .6); a = 1 - f; syy += f * h * .5; rot2 += f * (k ? .9 : -.9) }
          x.save(); x.globalAlpha = a; if (q < 1.0) clipHat(); dvdBox(x, sxx, syy, rot2, sc, u, (opts.covers || [])[film], names[film], rv); x.restore();
          if (tie && isPick && t > DART + .1) { /* dart is drawn once, below */ }
        }
        const open = sst((q - 1.5) / .25), cq = down * (1 - open) * (1 - .0), pose = PH && PH.ready() ? cascade(cq) : null;
        if (PH && PH.ready() && q > -.5 && q < 2.1) { x.save(); if (q < 1.15) clipHat(); x.translate(ax, ay); x.scale(1, 1 - .1 * cq); x.translate(-ax, -ay); PH.still(x, { key: 'backL', x: ax, y: ay + Math.sin(t * 7 + k) * 1.5, rot: Math.PI + .12 + Math.sin(q * 3) * .05 * (1 - down), s: sPm, anchor: [285, 330] }); x.restore() }
        once('pf' + k, ts + .55, () => snd('paperDrop')); once('pg' + k, ts + .05, () => snd('whoosh')); once('ph' + k, ts + 1.5, () => snd('page'));
      });
      // the dart: a tie is settled by a thrown dart
      if (tie && t > PE) { ww.text(x, 'TIE!', w * .5, h * .1, Math.min(w * .12, h * .2), '#ff5a4a', -.04); }
      if (tie && t > DART && t < DART + 1.2) {
        const tp = disp(pulls.indexOf(pick)), f = ease((t - DART) / .45), st = t > DART + .45;
        const dx = lerp(w * 1.1, tp[0] + u * .1, f), dy = lerp(h * 1.0, tp[1] + u * .1, f) - Math.sin(f * Math.PI) * h * .22, ang = Math.atan2(tp[1] - h, tp[0] - w * 1.1) + (st ? 0 : (1 - f) * .3) + Math.PI / 2 * 0;
        const wob = st ? Math.sin((t - DART - .45) * 40) * .08 * Math.max(0, 1 - (t - DART - .45) / .35) : 0;
        x.save(); x.translate(dx, dy); x.rotate(Math.atan2(tp[1] - h, tp[0] - w * 1.1) + wob); x.scale(u * .03, u * .03);
        x.fillStyle = '#ddd'; x.fillRect(-52, -2.2, 38, 4.4); x.fillStyle = '#c8202f'; x.beginPath(); x.moveTo(-72, -12); x.lineTo(-46, 0); x.lineTo(-72, 12); x.lineTo(-60, 0); x.closePath(); x.fill();
        x.fillStyle = '#2a2a33'; x.beginPath(); x.roundRect(-14, -5, 34, 10, 4); x.fill(); x.fillStyle = '#9aa'; x.beginPath(); x.moveTo(20, -2.4); x.lineTo(40, 0); x.lineTo(20, 2.4); x.fill(); x.restore();
        once('dt', DART, () => snd('dartThrow')); once('dh', DART + .45, () => snd('thunk'));
      }
      if (tie && t > DART + .45 && t < DART + .62) { x.fillStyle = `rgba(255,255,255,${.5 * (1 - (t - DART - .45) / .17)})`; x.fillRect(0, 0, w, h) }
      if (t > REV + .5) { const q = sg(REV + .5, REV + .75, t); x.save(); x.globalAlpha = q; ww.text(x, tie ? 'DART PICKS!' : 'WINNER!', w * .5, h * .86, Math.min(w * .12, h * .18), '#7dffb0', -.03); x.restore() }
      once('win', REV + .5, () => snd('win'));
    }
  });
  return { stop: () => stop(canvas), skip: () => { t = Math.max(t, END - .05) } };
}

window.xvGames = { coinPreload, inspect, battle, coin, coinVideo, claw, rps, fish, stop, coinVideo, disc, poster, voteHat };
})();
