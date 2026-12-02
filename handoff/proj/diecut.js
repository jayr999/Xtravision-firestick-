/* Xtra-Vision die-cut maker.
   Takes a poster image and turns it into a cardboard stand-up cut-out: the background around the
   artwork is detected from the poster's own border colours, flood-filled away, the remaining
   artwork is closed up / smoothed into a clean die-cut outline, and a cardboard edge is added.
   Everything runs in the browser; if a poster is cross-origin (canvas tainted) it falls back
   to a rounded poster-shaped cut so something sensible always appears. */
(function () {
'use strict';
const WK = 120, HK = 180;                    // working resolution for the segmentation

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const cdist = (r1, g1, b1, r2, g2, b2) => { const a = r1 - r2, b = g1 - g2, c = b1 - b2; return Math.sqrt(a * a * .3 + b * b * .59 + c * c * .11) };

/* ---------- small image-processing helpers on Uint8Array masks (0/1) ---------- */
function boxBlur(src, w, h, r) {                // returns Float32Array 0..1
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h), n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let s = 0; const o = y * w;
    for (let x = -r; x <= r; x++) s += src[o + clamp(x, 0, w - 1)];
    for (let x = 0; x < w; x++) { tmp[o + x] = s / n; s += src[o + clamp(x + r + 1, 0, w - 1)] - src[o + clamp(x - r, 0, w - 1)]; }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += tmp[clamp(y, 0, h - 1) * w + x];
    for (let y = 0; y < h; y++) { out[y * w + x] = s / n; s += tmp[clamp(y + r + 1, 0, h - 1) * w + x] - tmp[clamp(y - r, 0, h - 1) * w + x]; }
  }
  return out;
}
function dilate(m, w, h, r) {                   // square-ish dilation via two 1-D passes (r px)
  const t = new Uint8Array(w * h), o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let k = -r; k <= r && !v; k++) { const xx = x + k; if (xx >= 0 && xx < w && m[y * w + xx]) v = 1; } t[y * w + x] = v; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let k = -r; k <= r && !v; k++) { const yy = y + k; if (yy >= 0 && yy < h && t[yy * w + x]) v = 1; } o[y * w + x] = v; }
  return o;
}
function erode(m, w, h, r) { const inv = m.map(v => v ? 0 : 1); const d = dilate(inv, w, h, r); return d.map(v => v ? 0 : 1); }
function components(m, w, h) {                  // label 4-connected components -> {label, sizes}
  const lab = new Int32Array(w * h).fill(-1), sizes = [], stack = [];
  for (let i = 0; i < w * h; i++) {
    if (!m[i] || lab[i] >= 0) continue;
    const id = sizes.length; let n = 0; stack.push(i); lab[i] = id;
    while (stack.length) {
      const p = stack.pop(); n++; const x = p % w, y = (p / w) | 0;
      if (x > 0 && m[p - 1] && lab[p - 1] < 0) { lab[p - 1] = id; stack.push(p - 1); }
      if (x < w - 1 && m[p + 1] && lab[p + 1] < 0) { lab[p + 1] = id; stack.push(p + 1); }
      if (y > 0 && m[p - w] && lab[p - w] < 0) { lab[p - w] = id; stack.push(p - w); }
      if (y < h - 1 && m[p + w] && lab[p + w] < 0) { lab[p + w] = id; stack.push(p + w); }
    }
    sizes.push(n);
  }
  return { lab, sizes };
}
function convexHullMask(m, w, h) {              // filled convex hull of all set pixels
  const pts = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) pts.push([x, y]);
  const out = new Uint8Array(w * h);
  if (pts.length < 3) return out;
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  const hull = lo.slice(0, -1).concat(up.slice(0, -1));
  for (let y = 0; y < h; y++) {                 // scanline fill
    let xmin = 1e9, xmax = -1e9;
    for (let i = 0; i < hull.length; i++) {
      const a = hull[i], b = hull[(i + 1) % hull.length];
      if ((a[1] <= y && b[1] >= y) || (b[1] <= y && a[1] >= y)) {
        if (a[1] === b[1]) { xmin = Math.min(xmin, a[0], b[0]); xmax = Math.max(xmax, a[0], b[0]); }
        else { const x = a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]); xmin = Math.min(xmin, x); xmax = Math.max(xmax, x); }
      }
    }
    for (let x = Math.ceil(xmin); x <= Math.floor(xmax); x++) if (x >= 0 && x < w) out[y * w + x] = 1;
  }
  return out;
}

/* ---------- background detection: poster border colours -> flood fill ---------- */
function kmeans(samples, k) {
  const cents = [];
  for (let i = 0; i < k; i++) cents.push(samples[Math.floor((i + .5) * samples.length / k)].slice());
  let asg = new Int32Array(samples.length);
  for (let it = 0; it < 7; it++) {
    const sum = cents.map(() => [0, 0, 0, 0]);
    samples.forEach((s, i) => {
      let b = 0, bd = 1e9; cents.forEach((c, j) => { const d = cdist(s[0], s[1], s[2], c[0], c[1], c[2]); if (d < bd) { bd = d; b = j; } });
      asg[i] = b; const q = sum[b]; q[0] += s[0]; q[1] += s[1]; q[2] += s[2]; q[3]++;
    });
    cents.forEach((c, j) => { const q = sum[j]; if (q[3]) { c[0] = q[0] / q[3]; c[1] = q[1] / q[3]; c[2] = q[2] / q[3]; } });
  }
  const res = cents.map((c, j) => ({ c, n: 0, v: 0 }));
  samples.forEach((s, i) => { const r = res[asg[i]]; r.n++; r.v += cdist(s[0], s[1], s[2], r.c[0], r.c[1], r.c[2]) ** 2; });
  return res.map(r => ({ c: r.c, share: r.n / samples.length, sd: r.n ? Math.sqrt(r.v / r.n) : 0 })).filter(r => r.share > .09);
}

function segment(px, w, h) {
  const at = (x, y) => (y * w + x) * 4;
  const samples = [], ring = 3;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (x < ring || y < ring || x >= w - ring || y >= h - ring) { const i = at(x, y); samples.push([px[i], px[i + 1], px[i + 2]]); }
  }
  const models = kmeans(samples, 4).map(m => ({ c: m.c, tol: clamp(m.sd * 2.1 + 16, 28, 62) }));
  const near = i => { let b = 1e9, t = 1; for (const m of models) { const d = cdist(px[i], px[i + 1], px[i + 2], m.c[0], m.c[1], m.c[2]) / m.tol; if (d < b) b = d; } return b; };
  const bg = new Uint8Array(w * h), q = [];
  const push = (x, y, fromI) => {
    const p = y * w + x; if (bg[p]) return; const i = p * 4, n = near(i);
    let ok = n < 1;
    if (!ok && fromI !== undefined && n < 2.1 && cdist(px[i], px[i + 1], px[i + 2], px[fromI], px[fromI + 1], px[fromI + 2]) < 9) ok = true;
    if (ok) { bg[p] = 1; q.push(p); }
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  for (let qi = 0; qi < q.length; qi++) {
    const p = q[qi], x = p % w, y = (p / w) | 0, fi = p * 4;
    if (x > 0) push(x - 1, y, fi); if (x < w - 1) push(x + 1, y, fi); if (y > 0) push(x, y - 1, fi); if (y < h - 1) push(x, y + 1, fi);
  }
  return bg.map(v => v ? 0 : 1);                  // 1 = artwork
}

/* ---------- turn a rough artwork mask into a clean die-cut outline ---------- */
function shape(fg, w, h, px) {
  let area = 0; for (let i = 0; i < fg.length; i++) area += fg[i];
  const frac = area / (w * h);
  let mask = fg;
  let ok = frac > .07 && frac < .93;
  if (ok) {
    mask = erode(dilate(fg, w, h, 2), w, h, 2);                         // close pinholes
    const { lab, sizes } = components(mask, w, h);
    let big = 0; sizes.forEach((s, i) => { if (s > sizes[big]) big = i; });
    const keep = new Uint8Array(w * h);
    for (let i = 0; i < mask.length; i++) if (lab[i] >= 0 && sizes[lab[i]] >= Math.max(30, sizes[big] * .12)) keep[i] = 1;
    // fuse nearby pieces (head + hands + title lines) into one body, then lean toward the convex hull
    const closed = erode(dilate(keep, w, h, 7), w, h, 7);
    const hull = convexHullMask(closed, w, h);
    let ha = 0, ca = 0; for (let i = 0; i < hull.length; i++) { ha += hull[i]; ca += closed[i]; }
    const solidity = ca / Math.max(1, ha);
    const near = dilate(closed, w, h, 9);
    mask = new Uint8Array(w * h);
    for (let i = 0; i < mask.length; i++) {
      mask[i] = solidity < .55 ? hull[i] : solidity < .86 ? (closed[i] || (hull[i] && near[i]) ? 1 : 0) : closed[i];
    }
  }
  // quality gate
  let a2 = 0, minx = w, maxx = 0, miny = h, maxy = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) { a2++; if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y; }
  if (!ok || a2 / (w * h) < .16 || (maxx - minx) < w * .28 || (maxy - miny) < h * .4) return { mask: fallbackShape(w, h), fallback: true, bbox: [0, 0, w - 1, h - 1] };
  return { mask, fallback: false, bbox: [minx, miny, maxx, maxy] };
}
function fallbackShape(w, h) {                    // tall arch-topped poster shape with chamfered feet
  const m = new Uint8Array(w * h), r = w * .26;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let inside = true;
    if (y < r) { const dx = Math.abs(x - (w - 1) / 2) - ((w - 1) / 2 - r); if (dx > 0 && Math.hypot(dx, y - r) > r) inside = false; }
    if (y > h - 6) { const k = y - (h - 6), dx = Math.min(x, w - 1 - x); if (dx < k * 1.2) inside = false; }
    if (inside) m[y * w + x] = 1;
  }
  return m;
}

/* ---------- build the finished cut-out ---------- */
function make(img, opts = {}) {
  const OW = opts.width || 300, title = opts.title || '';
  let mask, fallback = true, bbox = [0, 0, WK - 1, HK - 1], tainted = false;
  const work = document.createElement('canvas'); work.width = WK; work.height = HK;
  const wx = work.getContext('2d', { willReadFrequently: true });
  wx.drawImage(img, 0, 0, WK, HK);
  try {
    const px = wx.getImageData(0, 0, WK, HK).data;
    // The background-detection outline kept chopping dark posters into triangles, so every stand-up now keeps the WHOLE poster with a soft arched top (what a real shop die-cut board looks like).
    if (opts.alpha) {   // a drawn character: cut round its own silhouette, no board behind it
      mask = new Uint8Array(WK * HK); let bx0 = WK, by0 = HK, bx1 = 0, by1 = 0;
      for (let y = 0; y < HK; y++) for (let x = 0; x < WK; x++) if (px[(y * WK + x) * 4 + 3] > 40) { mask[y * WK + x] = 1; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
      fallback = false; bbox = [bx0, by0, bx1, by1];
    } else { mask = fallbackShape(WK, HK); fallback = true; bbox = [0, 0, WK - 1, HK - 1]; }
  } catch (e) { tainted = true; mask = fallbackShape(WK, HK); }

  // crop the poster to the artwork's bounding box (with a margin) so the cut-out fills its board
  const padX = 5.3, padY = 5.3;   // +20% more of the surrounding artwork is grabbed
  let [x0, y0, x1, y1] = bbox;
  x0 = clamp(Math.floor(x0 - padX), 0, WK - 1); x1 = clamp(Math.ceil(x1 + padX), 0, WK - 1); y0 = clamp(Math.floor(y0 - padY), 0, HK - 1); y1 = clamp(Math.ceil(y1 + padY), 0, HK - 1);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const asp = clamp((cw * (img.naturalWidth / WK)) / (ch * (img.naturalHeight / HK)), .42, 1.0);
  const OH = Math.round(OW / asp);

  // mask -> smooth alpha at output size
  const mc = document.createElement('canvas'); mc.width = WK; mc.height = HK;
  const mx = mc.getContext('2d'), mi = mx.createImageData(WK, HK);
  const soft = boxBlur(boxBlur(mask, WK, HK, 2), WK, HK, 1);      // rounded corners, no hard stair-steps
  for (let i = 0; i < WK * HK; i++) { mi.data[i * 4] = mi.data[i * 4 + 1] = mi.data[i * 4 + 2] = 255; mi.data[i * 4 + 3] = clamp(soft[i] * 255, 0, 255); }
  mx.putImageData(mi, 0, 0);
  const am = document.createElement('canvas'); am.width = OW; am.height = OH;
  const ax = am.getContext('2d'); ax.imageSmoothingEnabled = true; ax.imageSmoothingQuality = 'high';
  ax.drawImage(mc, x0, y0, cw, ch, 0, 0, OW, OH);
  const ad = ax.getImageData(0, 0, OW, OH), a = ad.data;
  for (let i = 0; i < OW * OH; i++) { const v = a[i * 4 + 3]; a[i * 4 + 3] = clamp((v - 100) * 2.6, 0, 255); }   // soft, anti-aliased contour
  ax.putImageData(ad, 0, 0);

  const out = document.createElement('canvas'); out.width = OW; out.height = OH;
  const ox = out.getContext('2d');
  // printed art, cropped to the artwork box
  const art = document.createElement('canvas'); art.width = OW; art.height = OH;
  const rx = art.getContext('2d'); rx.imageSmoothingEnabled = true; rx.imageSmoothingQuality = 'high';
  const sx = x0 * img.naturalWidth / WK, sy = y0 * img.naturalHeight / HK, sw = cw * img.naturalWidth / WK, sh = ch * img.naturalHeight / HK;
  rx.drawImage(img, sx, sy, sw, sh, 0, 0, OW, OH);
  rx.globalCompositeOperation = 'destination-in'; rx.drawImage(am, 0, 0);
  // cardboard rim: the mask grown by a few px, drawn first in board colour
  const rim = document.createElement('canvas'); rim.width = OW; rim.height = OH;
  const qx = rim.getContext('2d');
  qx.fillStyle = '#cdb88e';
  for (const [dx, dy] of [[-3.3, 0], [3.3, 0], [0, -3.3], [0, 3.3], [-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4], [-1.65, 0], [1.65, 0], [0, -1.65], [0, 1.65], [0, 0]]) qx.drawImage(am, dx, dy);
  qx.globalCompositeOperation = 'source-in'; qx.fillRect(0, 0, OW, OH);
  ox.drawImage(rim, 0, 0);
  ox.drawImage(art, 0, 0);
  // faint lighting so the board catches a bit of shop light
  ox.globalCompositeOperation = 'source-atop';
  const gl = ox.createLinearGradient(0, 0, OW, OH); gl.addColorStop(0, 'rgba(255,255,255,.16)'); gl.addColorStop(.4, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(0,0,0,.10)');
  ox.fillStyle = gl; ox.fillRect(0, 0, OW, OH);
  ox.globalCompositeOperation = 'source-over';

  // silhouette helpers for the renderer: per-column opaque span (0..1 of height)
  const od = ox.getImageData(0, 0, OW, OH).data, top = new Float32Array(OW), bot = new Float32Array(OW);
  for (let x = 0; x < OW; x++) {
    let t = -1, b = -1;
    for (let y = 0; y < OH; y++) if (od[(y * OW + x) * 4 + 3] > 40) { if (t < 0) t = y; b = y; }
    top[x] = t < 0 ? 1 : t / OH; bot[x] = b < 0 ? 0 : (b + 1) / OH;
  }
  // back of the board: brown card with the mask mirrored (so it lines up when seen from behind)
  const back = document.createElement('canvas'); back.width = OW; back.height = OH;
  const bx = back.getContext('2d');
  bx.save(); bx.translate(OW, 0); bx.scale(-1, 1); bx.drawImage(am, 0, 0); bx.restore();
  bx.globalCompositeOperation = 'source-in';
  bx.fillStyle = '#9b7444'; bx.fillRect(0, 0, OW, OH);
  bx.globalCompositeOperation = 'source-atop';
  for (let y = 0; y < OH; y += 5) { bx.fillStyle = y % 10 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.06)'; bx.fillRect(0, y, OW, 2); }
  bx.fillStyle = '#6d4d29'; bx.font = '800 15px "Barlow Condensed",sans-serif'; bx.textAlign = 'center';
  bx.fillText('XTRA-VISION CUT-OUT', OW / 2, OH * .55); bx.fillText('DO NOT REMOVE', OW / 2, OH * .55 + 19);
  bx.globalCompositeOperation = 'source-over';
  for (const t of [typeof work !== 'undefined' && work, mc, am, art, rim]) { try { if (t) { t.width = 0; t.height = 0 } } catch (e) {} }   // scratch canvases: hand their memory back at once
  return { canvas: out, back, aspect: OW / OH, width: OW, height: OH, top, bot, fallback, tainted };
}

window.xvDieCut = { make, _segment: segment, _shape: shape, WK, HK };
})();
