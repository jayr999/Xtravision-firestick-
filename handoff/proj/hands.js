/* Xtra-Vision articulated hands.
   One original, fully jointed hand rig drawn on a canvas (nothing is copied from any photo): a back-of-hand view and a palm view, built from the
   anatomy references (knuckle creases, tendons, veins, nails; palm creases, thenar / hypothenar pads).
   Every finger has three bones (proximal, middle, distal) bent by real angles, so the same rig makes an open hand, a fist, a pinch,
   a cup, a slap or a dart grip, and any pose can be blended into any other with a small finger-by-finger stagger.
   Units: the palm is 1 wide. Local space: wrist at the origin, fingers point up (-y). */
(function () {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const sstep = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t) };

  const SKIN = {
    fair:  { b: '#f6c9a8', s: '#dc9d7d', h: '#ffe8d6', l: '#5c3326', n: '#fbdcd2', d: '#c98266' },
    light: { b: '#f0bd92', s: '#d68f66', h: '#ffdcc0', l: '#5a301f', n: '#f6d0c0', d: '#c07a55' },
    tan:   { b: '#d9a273', s: '#b87a4f', h: '#f0c196', l: '#4d2a18', n: '#ecc3ad', d: '#a46a43' },
    brown: { b: '#b57a4e', s: '#8f5a36', h: '#d29a6e', l: '#3d2012', n: '#d9ad98', d: '#7c4b2b' },
    deep:  { b: '#8b5a3c', s: '#6a4128', h: '#a97654', l: '#2e170d', n: '#bf9580', d: '#59341f' },
    dark:  { b: '#684229', s: '#4d2f1d', h: '#85583b', l: '#23110a', n: '#a07965', d: '#41261a' }
  };
  const SKIN_LIST = ['light', 'tan', 'fair', 'brown', 'deep', 'dark'];

  // fingers, left to right on a back-of-hand view of a left hand (thumb on the right): pinky, ring, middle, index
  const FIN = [
    { x: -.385, y: -.93, w: .19, L: .6,  sp: -.2 },
    { x: -.135, y: -.99, w: .205, L: .79, sp: -.07 },
    { x: .11,   y: -1.02, w: .215, L: .87, sp: 0 },
    { x: .345,  y: -.99, w: .215, L: .79, sp: .13 }
  ];
  const SPLIT = [.5, .3, .2];
  const THUMB = { x: .36, y: -.3, L: [.38, .33, .27], w: [.26, .235, .21] };

  // ---- poses: f[finger] = [flex of the knuckle, middle joint, fingertip joint, sideways spread]; t = [swing out, flex 1, flex 2]
  const POSE = {
    open:    { f: [[.06, .05, .02, -.1], [.04, .04, .02, -.03], [.02, .03, .01, 0], [.03, .04, .02, .07]], t: [.82, .06, .04] },
    spread:  { f: [[.02, .02, .0, -.3], [.02, .02, .0, -.13], [.0, .0, .0, 0], [.02, .02, .0, .2]], t: [1.05, .0, .0] },
    relaxed: { f: [[.5, .6, .35, -.05], [.42, .55, .3, -.02], [.36, .5, .28, 0], [.3, .45, .25, .03]], t: [.6, .25, .2] },
    flat:    { f: [[.0, .02, .0, -.03], [.0, .02, .0, -.01], [.0, .0, .0, 0], [.0, .02, .0, .03]], t: [.5, .0, .02] },
    fist:    { f: [[1.4, 1.75, 1.05, 0], [1.4, 1.8, 1.05, 0], [1.38, 1.8, 1.0, 0], [1.32, 1.75, .95, 0]], t: [.3, .75, .65] },
    cup:     { f: [[.7, .75, .5, -.04], [.62, .7, .45, -.02], [.55, .66, .42, 0], [.5, .62, .4, .03]], t: [.85, .1, .12] },
    pinch:   { f: [[1.15, 1.4, .8, -.03], [1.05, 1.3, .7, -.01], [.95, 1.1, .6, 0], [.62, .7, .4, .06]], t: [.7, .45, .4], pinch: 1 },
    point:   { f: [[1.3, 1.7, 1.0, 0], [1.3, 1.7, 1.0, 0], [1.25, 1.65, .95, 0], [.02, .03, .02, .02]], t: [.4, .7, .6] },
    grip:    { f: [[1.0, 1.25, .8, -.03], [.95, 1.2, .75, -.02], [.9, 1.15, .7, 0], [.8, 1.05, .65, .02]], t: [.9, .3, .25] },
    dart:    { f: [[1.2, 1.5, .9, -.02], [1.1, 1.4, .8, -.01], [.62, .75, .45, 0], [.5, .6, .4, .05]], t: [.6, .5, .45], pinch: 1 },
    flickUp: { f: [[1.4, 1.75, 1.05, 0], [1.4, 1.8, 1.05, 0], [1.38, 1.8, 1.0, 0], [1.32, 1.75, .95, 0]], t: [.55, .0, .0] },
    cocked:  { f: [[1.4, 1.75, 1.05, 0], [1.4, 1.8, 1.05, 0], [1.38, 1.8, 1.0, 0], [1.32, 1.75, .95, 0]], t: [.2, 1.0, .8] }
  };
  const clonePose = p => ({ f: p.f.map(a => a.slice()), t: p.t.slice(), pinch: p.pinch || 0 });
  // blend A -> B; stagger makes the index finger lead and the pinky trail, like a real hand opening or closing
  function mix(A, B, k, st = 0) {
    const out = { f: [], t: [], pinch: lerp(A.pinch || 0, B.pinch || 0, sstep(k)) }, rank = [3, 2, 1, 0];
    for (let i = 0; i < 4; i++) {
      const kk = sstep((k * (1 + 3 * st) - st * rank[i]));
      out.f.push(A.f[i].map((v, j) => lerp(v, B.f[i][j], kk)));
    }
    const kt = sstep(k * (1 + 1.5 * st) - st * .5);
    out.t = A.t.map((v, j) => lerp(v, B.t[j], kt));
    return out;
  }

  const dir = a => [Math.sin(a), -Math.cos(a)];

  // ---- geometry: all joint positions in local space for a pose and view
  function solve(pose, view, t) {
    const fingers = [];
    for (let i = 0; i < 4; i++) {
      const F = FIN[i], a = pose.f[i], wob = t ? Math.sin(t * 2.3 + i * 1.7) * .018 : 0;
      const sp = F.sp + a[3], d = dir(sp);
      const pts = [[F.x, F.y]], vis = [true], depth = [0];
      let cum = 0, z = 0;
      for (let k = 0; k < 3; k++) {
        cum += a[k] + (k ? wob : 0);
        const len = F.L * SPLIT[k], pr = len * Math.cos(cum), p = pts[k];
        pts.push([p[0] + d[0] * pr, p[1] + d[1] * pr]);
        z += len * Math.sin(cum); depth.push(z);
        vis.push(view === 'palm' ? true : Math.cos(cum) > .06);
      }
      fingers.push({ pts, vis, depth, w: F.w, cum });
    }
    // thumb: three bones sweeping in the plane of the palm, tip pulled onto the index tip when pinching (CCD inverse kinematics)
    const flip = view === 'palm' ? -1 : 1;
    let ang = [pose.t[0], pose.t[0] - pose.t[1], pose.t[0] - pose.t[1] - pose.t[2]];
    const base = [THUMB.x, THUMB.y];
    const chain = ang => { const p = [base]; for (let k = 0; k < 3; k++) { const d = dir(ang[k]), q = p[k]; p.push([q[0] + d[0] * THUMB.L[k], q[1] + d[1] * THUMB.L[k]]) } return p };
    if (pose.pinch > 0) {
      const it = fingers[3].pts[3], tgt = [it[0] + .075, it[1] + .04], free = chain(ang)[3], goal = [lerp(free[0], tgt[0], pose.pinch), lerp(free[1], tgt[1], pose.pinch)];
      for (let it2 = 0; it2 < 14; it2++) for (let j = 2; j >= 0; j--) {
        const p = chain(ang), jp = p[j], tip = p[3];
        const a1 = Math.atan2(tip[0] - jp[0], -(tip[1] - jp[1])), a2 = Math.atan2(goal[0] - jp[0], -(goal[1] - jp[1]));
        let da = a2 - a1; da = Math.atan2(Math.sin(da), Math.cos(da));
        for (let m = j; m < 3; m++) ang[m] += da;
        const r0 = clamp(ang[0], .05, 1.35); const sh = r0 - ang[0]; for (let m = 0; m < 3; m++) ang[m] += sh;
        const f1 = ang[0] - ang[1], f2 = ang[1] - ang[2], c1 = clamp(f1, -.2, 1.3), c2 = clamp(f2, -.15, 1.2);
        ang[1] = ang[0] - c1; ang[2] = ang[1] - c2;
      }
    }
    return { fingers, thumb: chain(ang), tAng: ang, view };
  }

  // ---- drawing helpers
  let _grain = null;
  function grain(c) {   // fine skin pores, made once
    if (_grain) return _grain;
    const g = document.createElement('canvas'); g.width = g.height = 64; const x = g.getContext('2d'), id = x.createImageData(64, 64);
    for (let k = 0; k < 4096; k++) { const v = Math.random() < .5 ? 0 : 255, a = Math.random() * 9; id.data[k * 4] = id.data[k * 4 + 1] = id.data[k * 4 + 2] = v; id.data[k * 4 + 3] = a }
    x.putImageData(id, 0, 0); return _grain = c.createPattern(g, 'repeat');
  }
  function limb(c, pts, widths, fill, line, lw, sk) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    const seg = (w, col, a) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) c.lineTo(pts[k][0], pts[k][1]); c.stroke() };
    for (let k = 0; k < pts.length - 1; k++) {   // each bone: hairline edge, shaded rim, body, soft highlight
      const p = pts[k], q = pts[k + 1], w = widths[k], one = (ww, col, a) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = ww; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke() };
      one(w + lw * 1.1, sk ? sk.l : line, .55); one(w, sk ? sk.s : fill, 1); one(w * .8, fill, 1); one(w * .56, sk ? sk.h : fill, .28); c.globalAlpha = 1;
    }
  }
  function shade(c, p, q, w, col, a, off) {   // a light or dark stripe along a bone
    const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
    c.beginPath(); c.moveTo(p[0] + nx * off, p[1] + ny * off); c.lineTo(q[0] + nx * off, q[1] + ny * off); c.stroke(); c.globalAlpha = 1;
  }
  function crease(c, p, d, w, col, n) {   // short wrinkle lines across a finger at a joint
    const nx = -d[1], ny = d[0];
    c.strokeStyle = col; c.lineWidth = .012; c.lineCap = 'round';
    for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * .022; c.beginPath(); c.moveTo(p[0] + d[0] * o - nx * w * .36, p[1] + d[1] * o - ny * w * .36); c.quadraticCurveTo(p[0] + d[0] * o + d[0] * .01, p[1] + d[1] * o + d[1] * .01, p[0] + d[0] * o + nx * w * .36, p[1] + d[1] * o + ny * w * .36); c.stroke() }
  }

  /* Draw one hand.
     o = { x, y (wrist), rot (0 = fingers up, clockwise +), s (palm width in px), mirror, view: 'back'|'palm', skin, pose, t (time, for the gentle life in the fingers),
           arm: { len, sleeve, cuff }, mid(c, tips) -> called after the fingers and before the thumb (a pinched paper goes here) }
     returns the world positions of every fingertip and the palm centre */
  function draw(c, o) {
    const sk = typeof o.skin === 'string' ? SKIN[o.skin] || SKIN.light : (o.skin || SKIN.light), view = o.view || 'back', pose = o.pose || POSE.open;
    const S = o.s || 100, mir = o.mirror ? -1 : 1, lw = Math.max(.012, 2.2 / S);
    const G = solve(pose, view, o.t || 0), arm = o.arm === undefined ? { len: 1.9 } : o.arm;
    const cr = Math.cos(o.rot || 0), sr = Math.sin(o.rot || 0), W = (px, py) => { const X = px * mir * S, Y = py * S; return [o.x + X * cr - Y * sr, o.y + X * sr + Y * cr] };
    c.save(); c.translate(o.x, o.y); c.rotate(o.rot || 0); c.scale(S * mir, S);
    c.lineJoin = 'round'; c.lineCap = 'round';
    // forearm and sleeve
    if (arm) {
      const L = arm.len, sleeve = arm.sleeve || '#3a63ff', cuffY = arm.cuff !== undefined ? arm.cuff : L * .42;
      c.fillStyle = sk.b; c.strokeStyle = sk.d; c.lineWidth = lw * .8;
      c.beginPath(); c.moveTo(-.34, 0); c.lineTo(-.4, cuffY + .1); c.lineTo(.4, cuffY + .1); c.lineTo(.34, 0); c.closePath(); c.fill(); c.stroke();
      const g = c.createLinearGradient(-.4, 0, .4, 0); g.addColorStop(0, 'rgba(0,0,0,.14)'); g.addColorStop(.35, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(0,0,0,.1)');
      c.fillStyle = g; c.beginPath(); c.moveTo(-.34, 0); c.lineTo(-.4, cuffY + .1); c.lineTo(.4, cuffY + .1); c.lineTo(.34, 0); c.closePath(); c.fill();
      c.fillStyle = sleeve; c.strokeStyle = 'rgba(10,8,20,.45)'; c.lineWidth = lw * .9;
      c.beginPath(); c.moveTo(-.46, cuffY); c.quadraticCurveTo(0, cuffY - .08, .46, cuffY); c.lineTo(.62, L); c.lineTo(-.62, L); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = lw; for (const fx of [-.3, -.05, .22]) { c.beginPath(); c.moveTo(fx, cuffY + .06); c.quadraticCurveTo(fx + .05, cuffY + .4, fx + .02, L); c.stroke() }
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(-.4, cuffY + .02); c.quadraticCurveTo(0, cuffY - .05, .42, cuffY + .02); c.stroke();
      if (arm.cuffBand !== false) { c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(-.46, cuffY); c.quadraticCurveTo(0, cuffY - .08, .46, cuffY); c.lineTo(.48, cuffY + .1); c.quadraticCurveTo(0, cuffY + .02, -.48, cuffY + .1); c.closePath(); c.fill() }
    }
    // palm / back of hand
    const palm = () => { c.beginPath(); c.moveTo(-.36, .02); c.bezierCurveTo(-.42, -.3, -.55, -.6, -.5, -.95); c.lineTo(-.28, -1.0); c.quadraticCurveTo(0, -1.08, .3, -1.0); c.lineTo(.5, -.96); c.bezierCurveTo(.5, -.8, .48, -.62, .44, -.46); c.bezierCurveTo(.4, -.25, .38, -.1, .36, .02); c.closePath() };
    palm(); c.fillStyle = sk.b; c.fill(); c.save(); c.clip();
    const pg = c.createLinearGradient(-.5, 0, .5, 0); pg.addColorStop(0, 'rgba(0,0,0,.16)'); pg.addColorStop(.3, 'rgba(255,255,255,.08)'); pg.addColorStop(.7, 'rgba(255,255,255,.04)'); pg.addColorStop(1, 'rgba(0,0,0,.14)');
    c.fillStyle = pg; c.fillRect(-.7, -1.2, 1.4, 1.3);
    { c.save(); c.scale(1 / S, 1 / S); c.fillStyle = grain(c); c.fillRect(-S, -1.3 * S, 2 * S, 1.4 * S); c.restore(); }
    if (view === 'back') {
      // tendons fanning out from the wrist to each knuckle, a few veins, knuckle bumps
      c.strokeStyle = sk.s; c.globalAlpha = .55; c.lineWidth = .016; c.lineCap = 'round';
      for (const f of FIN) { c.beginPath(); c.moveTo(f.x * .45, -.1); c.quadraticCurveTo(f.x * .75, -.5, f.x, f.y + .08); c.stroke() }
      c.globalAlpha = .32; c.strokeStyle = '#6672b8'; c.lineWidth = .02;
      c.beginPath(); c.moveTo(.12, -.04); c.quadraticCurveTo(.1, -.32, -.02, -.52); c.quadraticCurveTo(-.1, -.66, -.16, -.84); c.stroke();
      c.beginPath(); c.moveTo(-.02, -.52); c.quadraticCurveTo(.08, -.62, .16, -.78); c.stroke();
      c.beginPath(); c.moveTo(.22, -.18); c.quadraticCurveTo(.26, -.4, .3, -.62); c.stroke(); c.globalAlpha = 1;
      for (const f of FIN) { const r = c.createRadialGradient(f.x - .02, f.y + .02, .005, f.x, f.y + .03, .13); r.addColorStop(0, sk.h); r.addColorStop(1, 'rgba(255,255,255,0)'); c.globalAlpha = .75; c.fillStyle = r; c.beginPath(); c.arc(f.x, f.y + .03, .13, 0, TAU); c.fill(); c.globalAlpha = 1 }
      c.strokeStyle = sk.d; c.globalAlpha = .45; c.lineWidth = .014; c.beginPath(); c.moveTo(-.34, -.03); c.quadraticCurveTo(0, .02, .34, -.03); c.stroke(); c.globalAlpha = 1;   // wrist crease
    } else {
      // palm: thenar and hypothenar pads, the three main creases
      const pad = (x, y, rx, ry, rot) => { const r = c.createRadialGradient(x, y, .01, x, y, Math.max(rx, ry)); r.addColorStop(0, sk.h); r.addColorStop(1, 'rgba(255,255,255,0)'); c.globalAlpha = .55; c.fillStyle = r; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); c.globalAlpha = 1 };
      pad(.17, -.3, .2, .27, .5); pad(-.25, -.3, .16, .24, -.25); pad(-.28, -.82, .1, .08, 0); pad(-.05, -.86, .1, .08, 0); pad(.2, -.84, .1, .08, 0);
      c.strokeStyle = sk.d; c.globalAlpha = .7; c.lineWidth = .016; c.lineCap = 'round';
      c.beginPath(); c.moveTo(.42, -.62); c.quadraticCurveTo(.05, -.58, -.34, -.72); c.stroke();
      c.beginPath(); c.moveTo(.42, -.5); c.quadraticCurveTo(.02, -.5, -.3, -.58); c.stroke();
      c.beginPath(); c.moveTo(.18, -.66); c.quadraticCurveTo(.0, -.35, .05, -.06); c.stroke();
      c.globalAlpha = .45; c.beginPath(); c.moveTo(-.34, -.04); c.quadraticCurveTo(0, .02, .34, -.04); c.stroke(); c.globalAlpha = 1;
    }
    c.restore();
    palm(); c.globalAlpha = .5; c.strokeStyle = sk.l; c.lineWidth = lw * .9; c.stroke(); c.globalAlpha = 1;

    // fingers: draw the more curled (nearer the palm) ones first so open ones overlap them cleanly
    const order = [0, 1, 2, 3].sort((a, b) => G.fingers[b].cum - G.fingers[a].cum);
    const tips = { palm: W(0, -.5) };
    const finger = (i) => {
      const fn = G.fingers[i], pts = [], wd = [];
      for (let k = 0; k <= 3; k++) { if (k === 0 || fn.vis[k]) { pts.push(fn.pts[k]); } }
      let last = 0; for (let k = 1; k <= 3; k++) if (fn.vis[k]) last = k;
      const use = fn.pts.slice(0, last + 1);
      if (use.length < 2) { // a fist seen from the back: only the knuckle shows
        const p = fn.pts[0]; c.fillStyle = sk.b; c.strokeStyle = sk.l; c.lineWidth = lw * 1.4; c.beginPath(); c.ellipse(p[0], p[1] + .02, fn.w * .52, fn.w * .46, 0, 0, TAU); c.fill(); c.stroke();
        const r = c.createRadialGradient(p[0] - .02, p[1] - .01, .005, p[0], p[1], fn.w * .55); r.addColorStop(0, sk.h); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.beginPath(); c.arc(p[0], p[1], fn.w * .55, 0, TAU); c.fill();
        tips['f' + i] = W(p[0], p[1]); return;
      }
      for (let k = 0; k < use.length - 1; k++) wd.push(fn.w * (1 - .09 * k));
      limb(c, use, wd, sk.b, sk.l, lw, sk);
      for (let k = 0; k < use.length - 1; k++) { shade(c, use[k], use[k + 1], wd[k] * .34, sk.h, .8, -wd[k] * .2); shade(c, use[k], use[k + 1], wd[k] * .3, sk.s, .55, wd[k] * .33) }
      // joint wrinkles and the nail (back view) or finger pad creases (palm view)
      for (let k = 1; k < use.length - (last === 3 ? 0 : 1); k++) { if (k >= use.length) break; const p = use[k], q = use[Math.max(0, k - 1)], d = [p[0] - q[0], p[1] - q[1]], l = Math.hypot(d[0], d[1]) || 1; crease(c, p, [d[0] / l, d[1] / l], wd[Math.min(k, wd.length - 1)], sk.d, k === 1 ? 3 : 2) }
      if (last === 3) {
        const p = use[2], q = use[3], d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(d[0], d[1]) || 1, ux = d[0] / l, uy = d[1] / l, nx = -uy, ny = ux, w = wd[2], len = Math.min(l * .75, .13);
        if (view === 'back') {
          const fore = Math.cos(fn.cum);   // the nail turns away as the fingertip curls under
          c.save(); c.translate(q[0] - ux * len * .62, q[1] - uy * len * .62); c.rotate(Math.atan2(uy, ux) + Math.PI / 2);
          c.fillStyle = sk.n; c.strokeStyle = sk.d; c.lineWidth = lw; c.beginPath(); c.roundRect(-w * .3, -len * .52, w * .6, len * 1.05 * Math.max(.45, fore), w * .22); c.fill(); c.stroke();
          c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-w * .08, -len * .22, w * .08, len * .22, 0, 0, TAU); c.fill(); c.restore();
        } else { c.strokeStyle = sk.d; c.globalAlpha = .5; c.lineWidth = .01; c.beginPath(); c.arc(q[0], q[1] + .01, w * .26, .2, Math.PI - .2); c.stroke(); c.globalAlpha = 1 }
      }
      tips['f' + i] = W(fn.pts[3][0], fn.pts[3][1]);
    };
    for (const i of order) finger(i);
    tips.pinky = tips.f0; tips.ring = tips.f1; tips.middle = tips.f2; tips.index = tips.f3;
    if (o.mid) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); try { o.mid(c, tips) } catch { } c.restore() }
    // thumb
    {
      const th = G.thumb; limb(c, th, THUMB.w, sk.b, sk.l, lw, sk);
      for (let k = 0; k < 3; k++) { shade(c, th[k], th[k + 1], THUMB.w[k] * .32, sk.h, .75, -THUMB.w[k] * .2); shade(c, th[k], th[k + 1], THUMB.w[k] * .3, sk.s, .5, THUMB.w[k] * .33) }
      // the web between thumb and index finger
      c.fillStyle = sk.b; c.beginPath(); c.moveTo(.4, -.55); c.lineTo(.5, -.78); c.lineTo(th[1][0] + .02, th[1][1] - .02); c.lineTo(th[0][0], th[0][1] + .1); c.closePath(); c.fill();
      c.strokeStyle = sk.d; c.globalAlpha = .45; c.lineWidth = .012; crease(c, th[1], [Math.sin(G.tAng[0]), -Math.cos(G.tAng[0])], THUMB.w[1], sk.d, 3); c.globalAlpha = 1;
      const p = th[2], q = th[3], d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(d[0], d[1]) || 1, ang = Math.atan2(d[1], d[0]) + Math.PI / 2;
      crease(c, th[2], [d[0] / l, d[1] / l], THUMB.w[2], sk.d, 2);
      if (view === 'back') { c.save(); c.translate(q[0] - d[0] / l * .1, q[1] - d[1] / l * .1); c.rotate(ang); c.fillStyle = sk.n; c.strokeStyle = sk.d; c.lineWidth = lw; c.beginPath(); c.roundRect(-.075, -.09, .15, .18, .05); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-.02, -.03, .02, .05, 0, 0, TAU); c.fill(); c.restore() }
      tips.thumb = W(th[3][0], th[3][1]);
    }
    c.restore();
    tips.wrist = W(0, 0);
    return tips;
  }

  window.xvHands = { draw, POSE, SKIN, SKIN_LIST, mix, clonePose, sstep, solve };
})();
