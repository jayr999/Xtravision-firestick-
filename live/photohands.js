/* Xtra-Vision photo hands: the owner's own hand photographs, cut out and re-assembled on joints so the real photos can be articulated.
   fist():  fist, fingers left, thumb lying across the index finger; the thumb slice swings up on its base joint (the coin flick).
   palm():  open palm (fingers up). Every finger is three slices (proximal/middle/distal phalanx) that fold at the creases and shorten as they curl; the thumb swings on its base.
   still(): a whole photo (flat hand, relaxed hand, back of hand) with a gentle sway, for the slap / lying arm.
   All draw the picture so its anchor lands at (x, y), scaled by s, rotated by rot. */
(function () {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sstep = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t) };
  const IM = {}; for (const k of ['fist', 'palm', 'flat', 'relax', 'back', 'fistb', 'backL']) { const i = new Image(); i.src = 'art/ph-' + k + '.png?v=6'; IM[k] = i }
  const ready = k => IM[k].complete && IM[k].naturalWidth > 0;
  const poly = (c, pts) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath() };
  const place = (c, o, A) => { c.translate(o.x, o.y); c.rotate(o.rot || 0); c.scale((o.mirror ? -1 : 1) * (o.s || 1), (o.vflip ? -1 : 1) * (o.s || 1)); c.translate(-A[0], -A[1]) };
  const soft = (c, S, a) => { c.shadowColor = `rgba(0,0,0,${a})`; c.shadowBlur = 14 / S; c.shadowOffsetY = 6 / S };

  // ---- fist (547 x 611). Thumb on top-left; pivot at its base.
  const TPV = [195, 52], THUMB_POLY = [[55, 52], [118, 0], [225, 0], [250, 30], [235, 70], [190, 96], [120, 100], [60, 102]];
  let _patch = null;
  function fist(c, o) {
    if (!ready('fist')) return false;
    const img = IM.fist, S = o.s || 1, q = clamp(o.thumb || 0, 0, 1.2), A = o.anchor || [150, 170];
    c.save(); place(c, o, A); soft(c, S, .32);
    c.drawImage(img, 0, 0); c.shadowColor = 'transparent';
    if (q > .02) {   // the thumb has swung away: show the curled index finger in shadow where it lay
      if (!_patch) { const p = document.createElement('canvas'); p.width = img.naturalWidth; p.height = img.naturalHeight; const g = p.getContext('2d');
        g.save(); poly(g, THUMB_POLY); g.clip(); g.drawImage(img, 55, 104, 200, 30, 55, -4, 200, 112); g.restore();
        const rg = g.createLinearGradient(0, 0, 0, 110); rg.addColorStop(0, 'rgba(120,70,58,.5)'); rg.addColorStop(1, 'rgba(120,70,58,.05)'); g.fillStyle = rg; poly(g, THUMB_POLY); g.fill();
        g.globalCompositeOperation = 'destination-in'; g.drawImage(img, 0, 0); _patch = p }
      c.globalAlpha = clamp(q * 8, 0, 1); c.drawImage(_patch, 0, 0); c.globalAlpha = 1;
    }
    if (q > .02) soft(c, S, .3);
    c.save(); c.translate(TPV[0], TPV[1]); c.rotate(q * 1.15); c.translate(-TPV[0], -TPV[1]); poly(c, THUMB_POLY); c.clip(); c.drawImage(img, 0, 0); c.restore();
    c.restore(); return true;
  }

  // ---- open palm (470 x 770, fingers up): knuckle (m), tip (t), phalanx boundaries (fr), half width (hw)
  const FIN = [
    { m: [52, 350], t: [28, 138], fr: [0, .32, .62, 1], hw: 31 }, { m: [108, 330], t: [108, 58], fr: [0, .38, .67, 1], hw: 31 },
    { m: [178, 322], t: [178, 5], fr: [0, .41, .7, 1], hw: 38 }, { m: [250, 330], t: [274, 58], fr: [0, .39, .68, 1], hw: 36 }
  ];
  FIN.forEach(f => { const dx = f.t[0] - f.m[0], dy = f.t[1] - f.m[1]; f.L = Math.hypot(dx, dy); f.a = Math.atan2(dy, dx) });
  const PBASE = [[0, 346], [80, 338], [140, 330], [215, 322], [300, 326], [320, 345], [330, 430], [470, 430], [470, 1200], [0, 1200]];
  const PTH = [[290, 280], [470, 270], [470, 500], [330, 500], [292, 470]], PTPIV = [305, 450];
  const OPEN = { f: [0, 0, 0, 0], sp: [0, 0, 0, 0], th: 0 };
  function palm(c, o) {
    if (!ready('palm')) return false;
    const img = IM.palm, S = o.s || 1, P = o.pose || OPEN, A = o.anchor || [235, 520];
    c.save(); place(c, o, A); soft(c, S, .32);
    if (o.armExt) { const th = 120, n = Math.ceil(o.armExt / th); for (let i = 0; i < n; i++) { c.save(); c.translate(0, 860 + i * th); if (i % 2) { c.translate(0, th); c.scale(1, -1) } c.drawImage(img, 0, 740, 470, th, 0, 0, 470, th + 1); c.restore() } }   // lengthen the forearm with mirrored tiles of its own skin so it runs off screen instead of fading
    c.save(); poly(c, PBASE); c.clip(); c.drawImage(img, 0, 0); c.restore(); c.shadowColor = 'transparent';
    c.save(); c.translate(PTPIV[0], PTPIV[1]); c.rotate(P.th || 0); c.translate(-PTPIV[0], -PTPIV[1]); poly(c, PTH); c.clip(); c.drawImage(img, 0, 0); c.restore();
    const order = [0, 1, 2, 3].sort((a, b) => P.f[b] - P.f[a]);   // most curled first, so straight fingers overlap them
    for (const i of order) {
      const F = FIN[i], f = P.f[i], sp = P.sp[i] || 0, hw = F.hw + 4; let px = 0, cum = 0;
      const R = (x, y) => [F.m[0] + Math.cos(F.a) * x - Math.sin(F.a) * y, F.m[1] + Math.sin(F.a) * x + Math.cos(F.a) * y];
      for (let k = 0; k < 3; k++) {
        const x0 = F.L * F.fr[k] - (k ? 3 : 10), x1 = F.L * F.fr[k + 1] + (k === 2 ? 16 : 3); cum += f * [.62, .8, .55][k];
        const sc = Math.max(.18, Math.cos(cum));
        c.save();
        c.translate(F.m[0], F.m[1]); c.rotate(F.a); c.translate(px, 0); c.rotate(sp); c.scale(sc, 1); c.translate(-F.L * F.fr[k], 0); c.rotate(-F.a); c.translate(-F.m[0], -F.m[1]);
        poly(c, [R(x0, -hw), R(x1, -hw), R(x1, hw), R(x0, hw)]); c.clip(); c.drawImage(img, 0, 0);
        const sh = (1 - sc) * .42; if (sh > .02) { c.fillStyle = `rgba(90,40,30,${sh})`; c.fillRect(0, 0, 470, 770) }
        c.restore(); px += F.L * (F.fr[k + 1] - F.fr[k]) * sc;
      }
    }
    if (o.sleeve) { c.fillStyle = o.sleeve; c.strokeStyle = 'rgba(10,8,20,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-40, 692); c.quadraticCurveTo(235, 676, 520, 692); c.lineTo(640, 1700); c.lineTo(-160, 1700); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 3; for (const x of [60, 170, 280, 390]) { c.beginPath(); c.moveTo(x, 700); c.quadraticCurveTo(x + 14, 900, x - 20, 1300); c.stroke() } }
    c.restore(); return true;
  }

  function still(c, o) {   // whole photo, optionally swaying a hair about its anchor
    const k = o.key; if (!ready(k)) return false; const img = IM[k], S = o.s || 1, A = o.anchor || [img.naturalWidth * .5, img.naturalHeight * .5];
    c.save(); place(c, o, A); soft(c, S, .32);
    c.drawImage(img, 0, 0); c.shadowColor = 'transparent';
    c.restore(); return true;
  }
  const mixPose = (A, B, k) => ({ f: A.f.map((v, i) => { const closing = B.f.reduce((s, z) => s + z, 0) >= A.f.reduce((s, z) => s + z, 0), off = (closing ? [0, .12, .24, .36] : [.36, .24, .12, 0])[i]; return lerp(v, B.f[i], sstep((k - off) / .64)) }), sp: A.sp.map((v, i) => lerp(v, B.sp[i], sstep(k))), th: lerp(A.th, B.th, sstep(k)) });
  window.xvPhoto = { fist, palm, still, OPEN, mixPose, sstep, ready: () => ['fist', 'palm', 'flat', 'relax', 'back', 'fistb', 'backL'].every(ready), size: k => [IM[k].naturalWidth, IM[k].naturalHeight] };
})();
