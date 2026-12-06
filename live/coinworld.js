/* Xtra-Vision coin flip: the top-down world. Everything here is drawn procedurally (original artwork, no photographs):
   a shop table -> the shop roof and its town -> patchwork countryside -> cloud decks -> a spinning Earth globe in space.
   xvCoinWorld.draw(ctx, w, h, { a, t, cx, cy, R, hands }) paints the world as seen from straight above the coin.
   a = 0 at the moment of the camera cut, 1 = the top of the flight. */
(function () {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v) };
  const rng = s => { s = s % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647 };
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c };
  function fbm(w, h, gx, gy, oct, seed) {   // periodic value-noise fbm, 0..1
    const r = rng(seed), out = new Float32Array(w * h); let tot = 0;
    for (let o = 0, amp = 1; o < oct; o++, amp *= .5) {
      const cx = gx << o, cy = gy << o, g = new Float32Array(cx * cy); for (let i = 0; i < g.length; i++) g[i] = r(); tot += amp;
      for (let y = 0; y < h; y++) {
        const fy = y / h * cy, iy = fy | 0, ty = fy - iy, sy = ty * ty * (3 - 2 * ty), iy1 = (iy + 1) % cy;
        for (let x = 0; x < w; x++) {
          const fx = x / w * cx, ix = fx | 0, tx = fx - ix, sx = tx * tx * (3 - 2 * tx), ix1 = (ix + 1) % cx;
          const a = g[iy * cx + ix], b = g[iy * cx + ix1], c = g[iy1 * cx + ix], d = g[iy1 * cx + ix1];
          out[y * w + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy);
        }
      }
    }
    for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
  }

  /* ---- rough continent outlines (lon, lat pairs) for the globe; coasts are roughened with noise afterwards */
  const LAND = [
    [-168, 66, -163, 69, -156, 71.3, -141, 69.6, -125, 70, -110, 68, -96, 68, -90, 69, -95, 72, -85, 70, -82, 66, -88, 64, -94, 60, -93, 57, -85, 55, -82, 52, -79, 52, -78, 58, -77, 62, -72, 62, -65, 60, -61, 56, -56, 52, -60, 47, -65, 49, -66, 45, -70, 43, -70, 41.5, -74, 40.5, -76, 37, -76, 35, -81, 31, -80, 26, -81, 25.2, -83, 29, -85, 30, -89, 30, -92, 29.5, -97, 27.5, -97.5, 22, -95, 18.5, -91, 18.5, -90.5, 21, -87, 21.5, -88, 16, -83.5, 15, -83.5, 10.5, -80, 9, -77.5, 8.5, -80, 7.5, -83, 8.5, -86, 11, -88, 13, -92, 14.5, -96, 16, -105, 19.5, -106, 23, -109.5, 26, -112.5, 30, -114.7, 31.5, -117, 32.5, -120.5, 34.5, -122.5, 37.5, -124, 40.5, -124, 46, -123, 48.3, -127, 50.5, -131, 54.5, -135, 58, -140, 60, -146, 61, -152, 59.5, -158, 57, -163, 55, -157, 58.7, -162, 60, -166, 61.5, -164, 64, -168, 65.5],
    [-114.7, 31, -112.5, 27.5, -109.5, 23, -110.5, 24.5, -114, 27.5, -116, 30.5],
    [-73, 78, -60, 82, -30, 83.5, -18, 81, -20, 75, -22, 70, -30, 68, -40, 65, -43, 60, -48, 61, -52, 65, -54, 69, -58, 75, -68, 76.5],
    [-24, 64.5, -20, 63.5, -14, 64.5, -15, 66.2, -22, 66.4],
    [-80, 73, -72, 71.5, -62, 67, -65, 63, -72, 63.5, -78, 65, -90, 70, -85, 73.5],
    [-77.5, 8.5, -72, 11.5, -67, 10.7, -62, 10.5, -57, 6, -51, 4.5, -50, 0, -44, -2.5, -38, -4, -35, -6, -35, -9, -39, -14, -39, -18, -41, -22, -44, -23, -48, -26, -49, -29, -53, -33.5, -57, -35, -57, -38, -62, -39, -63, -42, -65, -45, -67, -47, -69, -51, -68, -54, -72, -54, -75, -50, -74, -44, -73, -38, -71.5, -30, -70.5, -22, -70.2, -18, -76, -14, -81, -6, -81, -3, -80, 0, -78, 3],
    [-17, 21, -17, 15, -13, 9, -8, 4.5, -2, 5, 5, 6, 9, 4, 9.5, 0, 12, -5, 13.5, -12, 12, -17, 15, -27, 18, -32, 20, -35, 25, -34, 30, -31, 33, -25, 35, -20, 40.5, -15, 40, -10, 39, -5, 42, -1, 46, 3, 51, 11.5, 44, 11, 43, 12.5, 38, 18, 35, 24, 33, 28, 32.5, 31.2, 25, 31.7, 20, 32, 15, 32, 10.5, 34, 10, 37, 2, 36.8, -5, 35.8, -9.5, 32, -13, 27.5],
    [44, -25, 47.5, -25, 50, -15, 49.5, -12, 47, -15, 43.5, -22],
    [-9, 37, -9.5, 43, -1.5, 43.5, -1.2, 46, -4.5, 48.3, -1.5, 48.7, 2, 51, 4.5, 52, 8.5, 54, 8.6, 57, 10.5, 57.7, 10.5, 55, 12.5, 54.5, 19, 54.5, 21, 57, 24, 59.4, 29.5, 60, 23, 60.5, 21.5, 63, 25, 65.5, 22, 65.8, 17.5, 62, 19, 60, 16.5, 57, 12.5, 56, 11, 59, 5.5, 58.5, 5, 62, 10, 64, 15, 68.5, 21, 70, 28, 71, 33, 69.5, 41, 67, 36, 66, 40, 64.5, 44, 66.5, 54, 68.5, 60, 69.5, 68, 69, 73, 68, 80, 73, 88, 75.5, 100, 77, 112, 76, 114, 73.5, 130, 71, 140, 72.5, 150, 71.5, 160, 69.5, 170, 70, 180, 68.5, 180, 65, 177, 64.5, 170, 60, 163, 59.5, 163, 57, 156, 51, 156, 57, 160, 61, 155, 59.5, 143, 59, 138, 54, 141, 52, 140, 48, 135, 43.5, 130, 42.5, 129.5, 40, 127, 39.5, 126, 35, 126.5, 34.5, 125, 38, 121, 39, 122, 41, 118, 39, 119, 37, 122.5, 37, 120.5, 35.5, 121.5, 32, 122, 30, 120, 26, 116, 22.5, 111, 21, 108, 21.5, 106.5, 19, 109, 15, 109, 12, 105, 9, 105, 10.5, 103, 10.5, 100, 13, 100, 8, 103, 4, 104, 1.5, 101, 3, 98.5, 8, 98.5, 12, 97.5, 16.5, 94, 16, 94, 19, 92, 22, 90, 22, 86, 20, 80, 15, 80, 10, 77.5, 8, 76, 10.5, 73, 17, 72.5, 21, 70, 21, 67, 24.5, 62, 25, 57, 25.5, 56.5, 27, 52, 27.5, 48, 30, 50, 26.5, 51.5, 24.5, 56, 26, 56.5, 24.5, 59.5, 22.5, 57, 19, 52, 16, 45, 12.8, 43, 13, 39, 21, 35, 28, 34.5, 29.5, 35.5, 32, 36, 35.5, 32, 36.5, 28, 36.8, 26.5, 40, 29, 41, 26, 41, 24, 40.5, 23, 38, 22, 36.8, 19.5, 40, 19.5, 42, 14, 45, 12.5, 44.5, 16, 41.5, 18.5, 40, 16, 38, 15.5, 40, 12, 42, 10.5, 43.5, 7, 43.5, 3.5, 43.2, 3, 41.5, 0, 39, -0.5, 37.5, -2, 36.7, -5.5, 36],
    [114, -22, 114, -26, 115, -34, 118, -35, 124, -33.5, 131, -31.5, 135, -34.5, 138, -35, 140, -38, 146, -39, 150, -37.5, 153, -31, 153, -25, 146, -19, 145, -15, 142.5, -10.7, 141.5, -13, 140, -17.5, 136, -15, 136.5, -12, 131, -11.5, 129, -15, 125, -14.5, 122, -17, 118, -20.5],
    [172.5, -34.5, 175, -37, 178, -38, 174, -41.5, 172.5, -40], [172.5, -41, 174, -41.5, 170, -46, 167, -46],
    [95, 5.5, 98, 4, 104, -2, 106, -5.5, 102, -4, 97, 1], [109, 1.5, 114, 4.5, 118.5, 5, 117, 1, 116, -3.5, 110, -3], [105.5, -6.5, 114.5, -7.5, 114.5, -8.7, 106, -7.8],
    [131, -1, 138, -1.5, 145, -4.5, 150, -10, 143, -9, 138, -8, 133, -4],
    [130, 31.5, 132, 34, 135, 34, 140, 35, 141, 38.5, 142, 40, 140, 41, 142, 45.3, 145, 43.5, 141.5, 42, 139.5, 38, 136.5, 36.5, 133, 35.5, 130.5, 33.5],
    [-5, 50, 1.5, 51, 1.7, 52.8, -0.5, 54, -2, 57.5, -4, 58.6, -6, 56.5, -5, 54.8, -3, 53.5, -5, 51.7], [-10, 51.5, -6, 52, -6, 54.2, -8, 55.2, -10, 54],
    [-180, -90, 180, -90, 180, -71, 120, -66, 90, -66, 60, -68, 20, -70, 0, -70, -30, -72, -60, -75, -65, -68, -75, -72, -110, -74, -150, -77, -180, -78]
  ];
  const WATER = [[28, 41.5, 31, 41.2, 35, 42, 38, 41, 41.5, 41.5, 40, 43.5, 37.5, 45, 35, 45, 33.5, 44.5, 32, 46, 30, 46, 29.5, 44.5, 28, 43], [47, 45, 50, 46.5, 53, 45, 53, 41, 54, 37, 50, 37, 49, 40, 47.5, 43]];

  const W = 512, H = 256; let EARTH = null, FIELDS = null, TOWN = null, TABLE = null, STARS = null, CLOUDS = null, GLOBE = null;

  function buildEarth() {
    const MW = 1024, MH = 512, mc = cv(MW, MH), g = mc.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, MW, MH);
    const P = (lo, la) => [(lo + 180) / 360 * MW, (90 - la) / 180 * MH];
    const fill = (polys, col) => { g.fillStyle = col; for (const p of polys) { g.beginPath(); for (let i = 0; i < p.length; i += 2) { const q = P(p[i], p[i + 1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]) } g.closePath(); g.fill() } };
    fill(LAND, '#fff'); fill(WATER, '#000');
    const d = g.getImageData(0, 0, MW, MH).data, m = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) s += d[((y * 2 + j) * MW + x * 2 + i) * 4]; m[y * W + x] = s / 1020 }
    const n1 = fbm(W, H, 6, 3, 3, 11), n2 = fbm(W, H, 12, 6, 3, 12), mw = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, sx = clamp(Math.round(x + (n1[i] - .5) * 12), 0, W - 1), sy = clamp(Math.round(y + (n2[i] - .5) * 9), 0, H - 1); mw[i] = m[sy * W + sx] }
    // soft land mask for shallow-water halos (separable box blur, wraps in longitude)
    const bl = new Float32Array(W * H), tmp = new Float32Array(W * H), R = 6;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -R; k <= R; k++) s += mw[y * W + (x + k + W) % W]; tmp[y * W + x] = s / (2 * R + 1) }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -R; k <= R; k++) s += tmp[clamp(y + k, 0, H - 1) * W + x]; bl[y * W + x] = s / (2 * R + 1) }
    const moist = fbm(W, H, 5, 3, 4, 31), relief = fbm(W, H, 16, 8, 4, 41), fine = fbm(W, H, 64, 32, 2, 51), cl = fbm(W, H, 7, 4, 5, 61), cl2 = fbm(W, H, 18, 9, 3, 62), lt = fbm(W, H, 40, 20, 2, 71);
    const color = new Uint8ClampedArray(W * H * 4), land = new Uint8Array(W * H), cloud = new Uint8Array(W * H), lights = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      const lat = 90 - (y + .5) / H * 180, al = Math.abs(lat);
      for (let x = 0; x < W; x++) {
        const i = y * W + x, lon = (x + .5) / W * 360 - 180, m_ = mw[i], isLand = m_ > .5; let r, g_, b;
        if (isLand) {
          land[i] = 1;
          const wet = moist[i] + (al < 12 ? .25 : 0) - (al > 18 && al < 36 ? .22 : 0) + (lon > -20 && lon < 60 && lat > 12 && lat < 32 ? -.3 : 0) + (lon > 110 && lon < 150 && lat < -20 ? -.28 : 0) + (lon > 30 && lon < 60 && lat > 14 && lat < 30 ? -.25 : 0) + (lon > 60 && lon < 110 && lat > 36 && lat < 46 ? -.2 : 0) + (lon > -118 && lon < -100 && lat > 25 && lat < 40 ? -.18 : 0);
          const rel = relief[i], f = fine[i];
          const dry = sm(.38, .52, .5 - wet + .5 - .5);
          // green (forest / farmland) -> sand
          const green = [lerp(58, 108, f), lerp(112, 150, f), lerp(44, 66, f)], forest = [36, lerp(86, 108, f), 44], sand = [lerp(196, 214, f), lerp(168, 186, f), lerp(112, 130, f)], tund = [124, 132, 108];
          let c = al < 14 && wet > .45 ? forest : green;
          c = c.map((v, k) => lerp(v, sand[k], clamp(dry * 1.25, 0, 1)));
          c = c.map((v, k) => lerp(v, tund[k], sm(54, 66, al)));
          const hill = sm(.56, .74, rel) * (1 - sm(.0, .3, dry) * .4); c = c.map((v, k) => lerp(v, [118, 104, 88][k], hill * .6));
          const ice = sm(68, 76, al) + (lon > -75 && lon < -10 && lat > 60 ? 1 : 0) + (lat < -66 ? 1 : 0); c = c.map((v, k) => lerp(v, [236, 243, 250][k], clamp(ice, 0, 1)));
          r = c[0]; g_ = c[1]; b = c[2];
          lights[i] = (al < 62 && lt[i] > .6 && moist[i] > .3 && ice < .5 && fine[i] > .45) ? clamp((lt[i] - .6) * 700, 0, 255) : 0;
        } else {
          const shelf = clamp(bl[i] * 2.4, 0, 1), deep = [lerp(8, 16, fine[i]), lerp(44, 62, fine[i]), lerp(118, 150, fine[i])], shal = [44, 140, 190];
          r = lerp(deep[0], shal[0], shelf * shelf); g_ = lerp(deep[1], shal[1], shelf * shelf); b = lerp(deep[2], shal[2], shelf * shelf);
          const ice = sm(72, 80, al); r = lerp(r, 226, ice); g_ = lerp(g_, 236, ice); b = lerp(b, 246, ice);
        }
        color[i * 4] = r; color[i * 4 + 1] = g_; color[i * 4 + 2] = b; color[i * 4 + 3] = 255;
        const band = 1 + .45 * Math.cos((lat - 8) * .09) + .35 * Math.cos((al - 52) * .12), c0 = (cl[i] * .88 + cl2[i] * .12) * band * .8;
        cloud[i] = Math.round(255 * sm(.56, .8, c0) * .9);
      }
    }
    return { color, land, cloud, lights };
  }
  function buildGlobe(S) {
    const c = cv(S, S), g = c.getContext('2d'), n = S * S, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), la = new Float32Array(n), lo = new Float32Array(n), edge = new Float32Array(n);
    const tilt = -.42, ct = Math.cos(tilt), st = Math.sin(tilt);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x, px = (x + .5) / S * 2 - 1, py = (y + .5) / S * 2 - 1, r2 = px * px + py * py;
      if (r2 >= 1.02) { edge[i] = -1; continue }
      const pz = Math.sqrt(Math.max(0, 1 - r2)); X[i] = px; Y[i] = py; Z[i] = pz; edge[i] = clamp((1 - Math.sqrt(r2)) * S * .5, 0, 1);
      const yy = py * ct - pz * st, zz = py * st + pz * ct; la[i] = Math.asin(clamp(-yy, -1, 1)); lo[i] = Math.atan2(px, zz);
    }
    return { c, g, id: g.createImageData(S, S), S, n, X, Y, Z, la, lo, edge };
  }
  const LX = .56, LY = -.5, LZ = .66, LL = Math.hypot(LX, LY, LZ), lx = LX / LL, ly = LY / LL, lz = LZ / LL, hx0 = lx, hy0 = ly, hz0 = lz + 1, hl = Math.hypot(hx0, hy0, hz0), hx = hx0 / hl, hy = hy0 / hl, hz = hz0 / hl;
  function renderGlobe(G, E, rot) {
    const d = G.id.data, n = G.n; const cr = rot * 1.18;
    for (let i = 0; i < n; i++) {
      if (G.edge[i] < 0) { d[i * 4 + 3] = 0; continue }
      let u = ((G.lo[i] + rot) / TAU + .5) % 1; if (u < 0) u += 1; const v = clamp(Math.floor((.5 - G.la[i] / Math.PI) * H), 0, H - 1), ix = (u * W) | 0, k = v * W + ix;
      let u2 = ((G.lo[i] + cr) / TAU + .5) % 1; if (u2 < 0) u2 += 1; const k2 = v * W + ((u2 * W) | 0);
      const dif = G.X[i] * lx + G.Y[i] * ly + G.Z[i] * lz, day = sm(-.08, .55, dif), shade = .13 + 1.0 * day, ocean = !E.land[k];
      let r = E.color[k * 4] * shade, g = E.color[k * 4 + 1] * shade, b = E.color[k * 4 + 2] * shade;
      if (ocean && dif > 0) { const sp = Math.pow(Math.max(0, G.X[i] * hx + G.Y[i] * hy + G.Z[i] * hz), 70) * .75; r += 255 * sp; g += 250 * sp; b += 240 * sp }
      const cl = E.cloud[k2] / 255, cs = (.16 + .98 * sm(-.1, .5, dif)) * 255; r = lerp(r, cs, cl * .93); g = lerp(g, cs, cl * .93); b = lerp(b, cs * 1.02, cl * .93);
      const night = 1 - sm(-.12, .1, dif); if (night > .01 && E.lights[k]) { const L = E.lights[k] / 255 * night * (1 - cl * .75); r += 255 * L; g += 196 * L; b += 96 * L }
      const rim = Math.pow(1 - G.Z[i], 2.3) * (.22 + .95 * sm(-.25, .5, dif)); r += 70 * rim; g += 128 * rim; b += 255 * rim;
      d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = G.edge[i] * 255;
    }
    G.g.putImageData(G.id, 0, 0);
  }

  /* ---- ground textures */
  function buildFields() {
    const c = cv(512, 512), g = c.getContext('2d'), r = rng(77), pal = ['#6f9f48', '#5f8f3c', '#86a94d', '#a3b65a', '#c9b45e', '#78a04a', '#4f7d36', '#8d7347', '#6a9a52'];
    g.fillStyle = '#6c9a46'; g.fillRect(0, 0, 512, 512);
    const N = 7, cw = 512 / N;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x0 = i * cw + (r() - .5) * 14, y0 = j * cw + (r() - .5) * 14, col = pal[(r() * pal.length) | 0], sp = r() < .5;
      g.fillStyle = col; g.fillRect(x0, y0, cw + 6, cw + 6);
      g.strokeStyle = 'rgba(0,0,0,.09)'; g.lineWidth = 1.2; if (sp) { const a = r() * 3; for (let k = 0; k < cw; k += 5) { g.beginPath(); g.moveTo(x0 + k, y0); g.lineTo(x0 + k + Math.sin(a) * 20, y0 + cw); g.stroke() } }
      g.strokeStyle = 'rgba(30,70,24,.8)'; g.lineWidth = 3; g.strokeRect(x0, y0, cw + 6, cw + 6);
    }
    for (let k = 0; k < 90; k++) { const x = r() * 512, y = r() * 512, rr = 5 + r() * 7; g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.arc(x + 4, y + 5, rr, 0, TAU); g.fill(); g.fillStyle = ['#2f5e2a', '#3b7133', '#274f25'][k % 3]; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); g.fillStyle = 'rgba(190,230,140,.3)'; g.beginPath(); g.arc(x - rr * .3, y - rr * .3, rr * .45, 0, TAU); g.fill() }
    const rv = x => 256 + 58 * Math.sin(x / 512 * TAU) + 22 * Math.sin(x / 512 * TAU * 3 + 1);
    g.lineCap = 'round'; g.strokeStyle = '#2f6c91'; g.lineWidth = 16; g.beginPath(); for (let x = 0; x <= 512; x += 8) x ? g.lineTo(x, rv(x)) : g.moveTo(x, rv(x)); g.stroke();
    g.strokeStyle = '#5aa3c9'; g.lineWidth = 9; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = '#d8d0b8'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 120); g.bezierCurveTo(140, 90, 260, 170, 512, 120); g.stroke(); g.strokeStyle = 'rgba(80,70,50,.5)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(255,240,200,.12)'; g.fillRect(0, 0, 512, 512);
    return c;
  }
  function buildTown() {   // 1024 square, transparent edges: the shop roof, car park, streets and houses around it
    const S = 1024, c = cv(S, S), g = c.getContext('2d'), r = rng(5);
    g.fillStyle = '#8f9288'; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#4a4d52'; g.lineWidth = 34; for (const p of [[0, 700, S, 700], [0, 330, S, 330], [330, 0, 330, S], [720, 0, 720, S]]) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke() }
    g.strokeStyle = '#d8c76a'; g.lineWidth = 2; g.setLineDash([16, 14]); for (const p of [[0, 700, S, 700], [0, 330, S, 330], [330, 0, 330, S], [720, 0, 720, S]]) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke() } g.setLineDash([]);
    const roof = (x, y, w, h, col) => { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 7, y + 9, w, h); g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, y, w, h * .5); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.strokeRect(x, y, w, h); g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke() };
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
      const bx = 20 + i * 200, by = 20 + j * 200; if (i === 2 && j === 2) continue;
      if ((bx > 300 && bx < 380) || (bx > 700 && bx < 760)) continue;
      g.fillStyle = r() < .3 ? '#6e9a52' : '#7e8a74'; g.fillRect(bx - 6, by - 6, 188, 188);
      for (let k = 0; k < 3; k++) roof(bx + r() * 40, by + r() * 40 + k * 56, 54 + r() * 40, 38 + r() * 18, ['#a24a3a', '#7d4033', '#5c6a76', '#8e5a3e', '#6c5a52'][(r() * 5) | 0]);
    }
    // the Xtra-Vision shop: a long grey roof with a big red-and-yellow sign, and a car park
    g.fillStyle = '#4b4e54'; g.fillRect(372, 356, 330, 330); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; for (let k = 0; k < 14; k++) { g.beginPath(); g.moveTo(384 + k * 22, 628); g.lineTo(384 + k * 22, 672); g.stroke() }
    for (let k = 0; k < 7; k++) { g.fillStyle = ['#c43a3a', '#d8d8dc', '#2b5fb8', '#e4c33a'][k % 4]; g.fillRect(388 + k * 44, 636, 16, 30) }
    roof(404, 392, 270, 206, '#9aa0a8');
    g.fillStyle = '#d9242b'; g.fillRect(420, 428, 238, 64); g.fillStyle = '#ffd62b'; g.font = '900 36px Impact,"Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('XTRA-VISION', 539, 462, 224);
    g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 3; g.strokeRect(420, 428, 238, 64);
    g.fillStyle = '#6f757c'; g.fillRect(450, 520, 40, 40); g.fillRect(560, 520, 60, 40);
    // soft edge so it blends into the fields
    g.globalCompositeOperation = 'destination-in'; const m = g.createRadialGradient(S / 2, S / 2, S * .32, S / 2, S / 2, S * .5); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, S, S);
    return c;
  }
  function buildTable() {   // the shop's blue carpet and the wooden table, seen from above (world = 3200 x 2000)
    const c = cv(1600, 1000), g = c.getContext('2d'), r = rng(9);
    g.fillStyle = '#26427f'; g.fillRect(0, 0, 1600, 1000);
    for (let k = 0; k < 5200; k++) { g.fillStyle = `rgba(${r() < .5 ? '120,160,230' : '10,20,60'},${.08 + r() * .16})`; g.fillRect(r() * 1600, r() * 1000, 2 + r() * 3, 2 + r() * 3) }
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(430, 320, 760, 440);
    const tx = 420, ty = 290, tw = 760, th = 440, pl = 9; for (let i = 0; i < pl; i++) { g.fillStyle = ['#a47443', '#9a6a3c', '#ab7b49', '#946436'][i % 4]; g.fillRect(tx, ty + i * th / pl, tw, th / pl + 1); g.fillStyle = 'rgba(40,20,6,.45)'; g.fillRect(tx, ty + i * th / pl, tw, 2) }
    g.strokeStyle = 'rgba(50,25,8,.22)'; g.lineWidth = 1.5; for (let k = 0; k < 90; k++) { const y = ty + r() * th, x = tx + r() * tw; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 60, y + (r() - .5) * 6, x + 130, y + (r() - .5) * 6, x + 200 + r() * 140, y + (r() - .5) * 4); g.stroke() }
    g.strokeStyle = 'rgba(255,230,190,.5)'; g.lineWidth = 3; g.strokeRect(tx, ty, tw, th);
    const sh = g.createLinearGradient(tx, ty, tx + tw, ty + th); sh.addColorStop(0, 'rgba(255,240,210,.18)'); sh.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = sh; g.fillRect(tx, ty, tw, th);
    return c;
  }
  function buildStars() {
    const S = 1024, c = cv(S, S), g = c.getContext('2d'), r = rng(3);
    g.fillStyle = '#02030b'; g.fillRect(0, 0, S, S);
    const band = fbm(256, 256, 3, 3, 4, 8), id = g.getImageData(0, 0, S, S), d = id.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, b = band[((y >> 2) * 256 + (x >> 2))], k = Math.exp(-Math.pow(((x / S - y / S * .55 - .25) % 1 - .5) * 3.4, 2)) * sm(.38, .8, b); d[i] += 22 * k; d[i + 1] += 24 * k; d[i + 2] += 48 * k }
    g.putImageData(id, 0, 0);
    for (let k = 0; k < 1500; k++) { const x = r() * S, y = r() * S, b = Math.pow(r(), 4), rad = .35 + b * 1.4, col = [[255, 255, 255], [190, 210, 255], [255, 230, 190]][(r() * 3) | 0]; g.fillStyle = `rgba(${col},${.3 + b * .7})`; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill() }
    for (let k = 0; k < 26; k++) { const x = r() * S, y = r() * S, gl = g.createRadialGradient(x, y, 0, x, y, 9); gl.addColorStop(0, 'rgba(255,255,255,.95)'); gl.addColorStop(.3, 'rgba(200,215,255,.35)'); gl.addColorStop(1, 'rgba(200,215,255,0)'); g.fillStyle = gl; g.fillRect(x - 9, y - 9, 18, 18) }
    return c;
  }
  function buildClouds() {   // cloud tops seen from above: bright, soft, shaded to the lower right
    const out = [], rr = rng(19);
    for (let n = 0; n < 6; n++) {
      const S = 256, c = cv(S, S), g = c.getContext('2d'), bl = [];
      for (let i = 0; i < 34; i++) { const a = rr() * TAU, d = Math.pow(rr(), .7) * 82; bl.push({ x: S / 2 + Math.cos(a) * d * 1.15, y: S / 2 + Math.sin(a) * d * .8, r: 20 + rr() * 34 * (1 - d / 120) }) }
      for (const b of bl) { const sg = g.createRadialGradient(b.x + b.r * .3, b.y + b.r * .38, 0, b.x + b.r * .3, b.y + b.r * .38, b.r * 1.05); sg.addColorStop(0, 'rgba(120,140,178,.5)'); sg.addColorStop(1, 'rgba(120,140,178,0)'); g.fillStyle = sg; g.beginPath(); g.arc(b.x + b.r * .3, b.y + b.r * .38, b.r * 1.05, 0, TAU); g.fill() }
      for (const b of bl) { const lg = g.createRadialGradient(b.x - b.r * .32, b.y - b.r * .36, b.r * .05, b.x, b.y, b.r); lg.addColorStop(0, 'rgba(255,255,255,.98)'); lg.addColorStop(.6, 'rgba(246,249,255,.75)'); lg.addColorStop(1, 'rgba(230,238,252,0)'); g.fillStyle = lg; g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill() }
      out.push(c);
    }
    return out;
  }
  const DECKS = [{ A: .1, n: 30, sz: .55, seed: 1 }, { A: .21, n: 26, sz: .75, seed: 2 }, { A: .34, n: 22, sz: .95, seed: 3 }];
  function deckInstances(d) { const r = rng(d.seed * 131), L = []; for (let i = 0; i < d.n; i++) L.push({ x: (r() - .5) * 3.2, y: (r() - .5) * 2.2, s: d.sz * (.5 + r() * .7), k: (r() * 6) | 0, rot: r() * TAU, dr: (r() - .5) * .03 }); return L }
  DECKS.forEach(d => d.L = deckInstances(d));

  let ready = false, stage = 0;
  const STAGES = [() => { FIELDS = buildFields() }, () => { TOWN = buildTown() }, () => { TABLE = buildTable() }, () => { STARS = buildStars() }, () => { CLOUDS = buildClouds() }, () => { EARTH = buildEarth() }, () => { GLOBE = buildGlobe(256) }];
  function step() { if (stage < STAGES.length) { STAGES[stage++](); if (stage === STAGES.length) ready = true } return ready }
  function prepare() { while (!step()); }
  // background warm-up waits until the shop has settled (it used to start 6 s in, right in the busiest moment) and
  // pauses while you walk; opening the coin game still builds whatever is left straight away (prepare)
  function warm() { if (ready) return; if (window.xvStill === false) { setTimeout(warm, 1500); return } step(); setTimeout(warm, 800) }
  if (!window.FireTV) setTimeout(warm, 45000);   // a Fire Stick builds it only when the coin game opens: one step (the earth) blocked the shop for about a second

  function drawSun(x, w, h, k, t) {
    const sx = w * .84, sy = h * .16; x.save(); x.globalCompositeOperation = 'lighter';
    const g = x.createRadialGradient(sx, sy, 0, sx, sy, Math.max(w, h) * .38); g.addColorStop(0, `rgba(255,244,214,${.95 * k})`); g.addColorStop(.12, `rgba(255,200,120,${.5 * k})`); g.addColorStop(1, 'rgba(255,160,60,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2 + Math.sin(t * .3) * .02, L = Math.max(w, h) * (.2 + (i % 2) * .12), lg = x.createLinearGradient(sx, sy, sx + Math.cos(a) * L, sy + Math.sin(a) * L); lg.addColorStop(0, `rgba(255,236,190,${.55 * k})`); lg.addColorStop(1, 'rgba(255,236,190,0)'); x.strokeStyle = lg; x.lineWidth = 3 - (i % 2) * 1.4; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a) * L, sy + Math.sin(a) * L); x.stroke() }
    x.restore();
  }

  function draw(x, w, h, o) {
    if (!ready) prepare();
    const a = o.a, t = o.t, cx = o.cx, cy = o.cy, S = Math.max(w, h), mn = Math.min(w, h);
    x.fillStyle = '#02030c'; x.fillRect(0, 0, w, h);
    // ---- space: stars (parallax) and the sun
    const spA = sm(.44, .72, a);
    if (spA > 0) { x.save(); x.globalAlpha = spA; const sc = Math.max(w, h) / 900, off = (t * 2.2) % 1024; x.scale(sc, sc); for (let i = -1; i <= 1; i++) for (let j = 0; j <= 1; j++) x.drawImage(STARS, i * 1024 - off * .6, j * 1024 - a * 90 - 100); x.restore() }
    // ---- the ground group: shop, town and fields (zooming out as the coin climbs)
    const gA = 1 - sm(.4, .58, a);
    if (gA > .003) {
      const zG = Math.exp(-a * 6.2), rotG = a * .9 + .1;
      x.save(); x.globalAlpha = gA; x.translate(cx, cy); x.rotate(rotG);
      const tileRaw = 1100 * zG, tile = Math.max(120, tileRaw), n = Math.ceil(S * .9 / tile) + 1;
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) x.drawImage(FIELDS, (i - .5) * tile, (j - .5) * tile, tile + 1, tile + 1);
      const flat = clamp((120 - tileRaw) / 80, 0, 1); if (flat > 0) { x.fillStyle = `rgba(104,138,86,${flat * .9})`; x.fillRect(-S, -S, S * 2, S * 2) }
      const Wh = 1500 * zG; if (Wh > 12) x.drawImage(TOWN, -Wh / 2, -Wh / 2, Wh, Wh);
      // the soft shadow of the shop's neighbourhood dropping away under haze
      const tA = 1 - sm(.06, .11, a);
      if (tA > .003) { x.globalAlpha = gA * tA; const Wt = 1300 * zG; x.drawImage(TABLE, -Wt / 2, -Wt * .3125, Wt, Wt * .625); x.globalAlpha = gA }
      x.restore();
      // photographs of the owner's hands, lying on the table: supplied by the scene so they match the side view
      if (tA2(a) > .003 && o.hands) { x.save(); x.globalAlpha = gA * tA2(a); o.hands(x, zG, cx, cy); x.restore() }
      // atmospheric depth: haze that thickens with height, and bluer edges
      const hz = sm(.05, .5, a); if (hz > 0) { x.fillStyle = `rgba(160,198,240,${.5 * hz * gA})`; x.fillRect(0, 0, w, h) }
    }
    // ---- the planet
    const eA = sm(.36, .5, a);
    if (eA > .003) {
      const RE = mn * .5 * (1 + 7.5 * Math.pow(1 - sm(.36, 1.0, a), 2.3)), ex = lerp(cx, w * .5, .6), ey = lerp(cy, h * .54, .6);
      x.save(); x.globalAlpha = eA;
      if (RE < S * 1.4) { const hg = x.createRadialGradient(ex, ey, RE * .96, ex, ey, RE * 1.12); hg.addColorStop(0, 'rgba(110,170,255,.65)'); hg.addColorStop(.35, 'rgba(70,130,255,.28)'); hg.addColorStop(1, 'rgba(40,90,255,0)'); x.fillStyle = hg; x.beginPath(); x.arc(ex, ey, RE * 1.12, 0, TAU); x.fill() }
      renderGlobe(GLOBE, EARTH, -.35 - Math.max(0, t - 1) * .12); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(GLOBE.c, ex - RE, ey - RE, RE * 2, RE * 2);
      x.restore();
    }
    if (spA > .2) drawSun(x, w, h, spA, t);
    // ---- cloud decks below the coin: scale up from the camera as it climbs, shadows on whatever is under them
    for (const d of DECKS) {
      const dd = a - d.A; if (dd < 0 || dd > .3) continue;
      const s = 1 / (1 + dd * 22), al = (1 - sm(.12, .3, dd)) * clamp(dd * 40, 0, 1); if (al < .01) continue;
      for (const pass of [0, 1]) {
        if (pass === 0 && gA < .05) continue;
        for (const q of d.L) {
          const px = cx + (q.x * S * s) * Math.cos(.3) - (q.y * S * s) * Math.sin(.3) + t * 6 * s, py = cy + (q.x * S * s) * Math.sin(.3) + (q.y * S * s) * Math.cos(.3), sz = q.s * S * s * .8;
          if (px < -sz || px > w + sz || py < -sz || py > h + sz) continue;
          x.save(); x.translate(px + (pass ? 0 : sz * .1 * (1 + dd * 6)), py + (pass ? 0 : sz * .14 * (1 + dd * 6))); x.rotate(q.rot + t * q.dr);
          x.globalAlpha = pass ? al * .96 : al * .22 * gA;
          x.drawImage(CLOUDS[q.k], -sz / 2, -sz / 2, sz, sz); x.restore();
        }
      }
    }
    // a thin high veil of cirrus streaks near the top of the climb
    { const cA = sm(.28, .42, a) * (1 - sm(.55, .7, a)); if (cA > .01) { x.save(); x.globalAlpha = cA * .35; x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let k = 0; k < 16; k++) { const yy = ((k * .137 + a * .5) % 1.2 - .1) * h, xx = ((k * .31 + t * .01) % 1.3 - .15) * w; x.lineWidth = 2 + k % 4 * 2; x.beginPath(); x.moveTo(xx, yy); x.quadraticCurveTo(xx + w * .12, yy - 8, xx + w * .26, yy + 6); x.stroke() } x.restore() } }
    // ---- air glow on the edges of the frame while still inside the atmosphere
    { const eg = sm(.02, .2, a) * (1 - sm(.46, .66, a)); if (eg > .01) { const vg = x.createRadialGradient(cx, cy, Math.min(w, h) * .3, cx, cy, Math.max(w, h) * .75); vg.addColorStop(0, 'rgba(80,140,230,0)'); vg.addColorStop(1, `rgba(70,120,230,${.5 * eg})`); x.fillStyle = vg; x.fillRect(0, 0, w, h) } }
    // coin shadow on the ground while the ground is close
    const sA = (1 - sm(.0, .3, a)) * .38; if (sA > .01) { x.save(); x.fillStyle = `rgba(0,0,0,${sA})`; x.beginPath(); x.ellipse(cx + o.R * (.25 + a * 3), cy + o.R * (.38 + a * 3.4), o.R * (1 + a * .4), o.R * (.96 + a * .4), 0, 0, TAU); x.fill(); x.restore() }
  }
  const tA2 = a => 1 - sm(.06, .11, a);
  window.xvCoinWorld = { draw, prepare, ready: () => ready, sm };
})();
