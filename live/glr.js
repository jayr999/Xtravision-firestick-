/* GPU renderer for the shop view.
   world.js keeps all the geometry; this file only changes who does the pixel work:
   - the floor and ceiling are drawn by a fragment shader (the same maths as the old per-pixel loop)
   - every fillRect / drawImage the shop issues becomes a coloured or textured quad in one batched WebGL draw
   If WebGL is missing or fails, create() returns null and world.js keeps the software renderer. */
(function () {
  'use strict';
  const VS = 'attribute vec2 aPos;attribute vec2 aUV;attribute vec4 aC;attribute vec2 aP;uniform vec2 uRes;varying vec2 vUV;varying vec4 vC;varying vec2 vP;' +
    'void main(){vUV=aUV;vC=aC;vP=aP;gl_Position=vec4(aPos.x/uRes.x*2.-1.,1.-aPos.y/uRes.y*2.,0.,1.);}';
  const PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  const FS = PREC + 'uniform sampler2D uT;uniform vec2 uSize;varying vec2 vUV;varying vec4 vC;varying vec2 vP;' +
    'vec4 F(vec2 t){return texture2D(uT,(floor(t)+.5)/uSize);}' +
    'void main(){vec2 t=vUV*uSize;vec4 c;' +
    'if(vP.x<.5){c=F(t);}' +
    'else if(vP.y>1.35){float s=vP.y/3.;c=(F(t+vec2(0.,-s))+F(t)+F(t+vec2(0.,s)))/3.;}' +
    'else{vec2 f=t-.5;vec2 i=floor(f);vec2 q=f-i;c=mix(mix(F(i),F(i+vec2(1.,0.)),q.x),mix(F(i+vec2(0.,1.)),F(i+vec2(1.,1.)),q.x),q.y);}' +
    'gl_FragColor=c*vC;}';
  const FVS = 'attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.,1.);}';
  const FFS = PREC +
    'uniform vec2 uRes,uP,uD,uA;uniform float uMid,uExp,uRaise;' +
    'uniform sampler2D uFloor,uLane,uCe0,uCe1,uMat,uLG;' +
    'vec3 TX(sampler2D s,vec2 sz,vec2 ij){return texture2D(s,(ij+.5)/sz).rgb;}' +
    'void main(){' +
    ' float x=floor(gl_FragCoord.x),y=uRes.y-1.-floor(gl_FragCoord.y);' +
    ' bool up=y<uMid;float d=uRes.y*(up?.5+uRaise:.5)/max(1.,abs(y-uMid));' +
    ' float light=up?clamp(1.13-d*.041,.42,1.):clamp(1.18-d*.055,.34,1.)*(.94+uExp*.06);light=floor(light*256.)/256.;' +
    ' float xx=uP.x+d*(uD.x-uA.x+2.*uA.x*x/uRes.x),yy=uP.y+d*(uD.y-uA.y+2.*uA.y*x/uRes.x);' +
    ' float X=floor(xx),Y=floor(yy);vec3 v;' +
    ' vec2 tc=vec2(floor((xx-X)*128.),floor((yy-Y)*128.));' +
    ' if(up){' +
    '  bool sel=mod(X,3.)==0.&&mod(Y,3.)==0.;v=sel?TX(uCe1,vec2(128.),tc):TX(uCe0,vec2(128.),tc);' +
    ' }else{' +
    '  if(xx>=10.5&&xx<=12.5&&yy>=2.05&&yy<=3.05){float e=min(min(xx-10.5,12.5-xx),min(yy-2.05,3.05-yy));' +
    '   v=e<.03?vec3(58.,54.,52.)/255.:e<.065?vec3(16.,14.,13.)/255.:TX(uMat,vec2(256.,128.),vec2(floor((12.5-xx)*.5*256.),floor((1.-(yy-2.05))*128.)));' +
    '  }else if(xx>=20.5&&xx<=22.5&&yy>=4.15&&yy<=5.15){float e=min(min(xx-20.5,22.5-xx),min(yy-4.15,5.15-yy));' +
    '   v=e<.03?vec3(58.,54.,52.)/255.:e<.065?vec3(16.,14.,13.)/255.:TX(uMat,vec2(256.,128.),vec2(floor((xx-20.5)*.5*256.),floor((yy-4.15)*128.)));' +
    '  }else{' +
    '   float lw=0.;float gi=floor((xx+4.)*32.),gj=floor(yy*32.);' +
    '   if(gi>=0.&&gj>=0.&&gi<992.&&gj<768.)lw=texture2D(uLG,(vec2(gi,gj)+.5)/vec2(992.,768.)).r;' +
    '   float ix=tc.y*128.+tc.x;' +
    '   if(lw>.3&&lw<.7){float c=1.-abs(lw-.5)/.2;float n=mod(ix*7.,8.);' +
    '    v=vec3(min(255.,172.+c*70.+n),min(255.,128.+c*80.+n),min(255.,52.+c*70.+n))/255.;' +
    '   }else if(lw>=.999)v=TX(uLane,vec2(128.),tc);else if(lw<=.001)v=TX(uFloor,vec2(128.),tc);' +
    '   else v=TX(uLane,vec2(128.),tc)*lw+TX(uFloor,vec2(128.),tc)*(1.-lw);' +
    '  }' +
    ' }' +
    ' gl_FragColor=vec4(v*light,1.);}';

  const MAXQ = 7000, STRIDE = 10;

  function create(o) {
    const cvs = document.createElement('canvas'); cvs.width = 2; cvs.height = 2;
    let gl = null;
    try { gl = cvs.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }) } catch (e) { gl = null }
    if (!gl) return null;
    let lost = false;
    cvs.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; if (o.onLost) o.onLost() });

    function prog(vs, fs, attrs) {
      const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.warn('glr shader', gl.getShaderInfoLog(sh)); return null } return sh };
      const a = mk(gl.VERTEX_SHADER, vs), b = mk(gl.FRAGMENT_SHADER, fs); if (!a || !b) return null;
      const p = gl.createProgram(); gl.attachShader(p, a); gl.attachShader(p, b);
      attrs.forEach((n, i) => gl.bindAttribLocation(p, i, n));
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('glr link', gl.getProgramInfoLog(p)); return null }
      return p;
    }
    const PM = prog(VS, FS, ['aPos', 'aUV', 'aC', 'aP']), PF = prog(FVS, FFS, ['aPos']);
    if (!PM || !PF) return null;
    const uni = (p, names) => { const r = {}; names.forEach(n => r[n] = gl.getUniformLocation(p, n)); return r };
    const UM = uni(PM, ['uRes', 'uT', 'uSize']);
    const UF = uni(PF, ['uRes', 'uP', 'uD', 'uA', 'uMid', 'uExp', 'uRaise', 'uFloor', 'uLane', 'uCe0', 'uCe1', 'uMat', 'uLG']);

    function mkTex(unit, w, h, fmt, data) {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, fmt, w, h, 0, fmt, gl.UNSIGNED_BYTE, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    const u8 = a => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    mkTex(1, 128, 128, gl.RGBA, u8(o.floorPx)); mkTex(2, 128, 128, gl.RGBA, u8(o.lanePx));
    mkTex(3, 128, 128, gl.RGBA, u8(o.ceilPx[0])); mkTex(4, 128, 128, gl.RGBA, u8(o.ceilPx[1]));
    const matT = mkTex(5, 256, 128, gl.RGBA, u8(o.matPx)); let matRev = o.matRev();
    // the runner map is a 992x768 grid of coverage values (1/32 tile); o.LG holds the 928x736 core, padded here
    const lgData = new Uint8Array(992 * 768);
    for (let j = 0; j < o.LG.h; j++) lgData.set(o.LG.d.subarray(j * o.LG.w, (j + 1) * o.LG.w), j * 992 + 32 * (o.LG.x0 + 4));
    mkTex(6, 992, 768, gl.LUMINANCE, lgData);

    // white texel for flat fills
    const whiteT = mkTex(7, 1, 1, gl.RGBA, new Uint8Array([255, 255, 255, 255]));
    const WHITE = { t: whiteT, w: 1, h: 1, tw: 1, th: 1 };

    const vbuf = gl.createBuffer(), ibuf = gl.createBuffer(), fbuf = gl.createBuffer();
    const vdata = new Float32Array(MAXQ * 4 * STRIDE);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbuf); gl.bufferData(gl.ARRAY_BUFFER, vdata.byteLength, gl.DYNAMIC_DRAW);
    const idx = new Uint16Array(MAXQ * 6);
    for (let i = 0; i < MAXQ; i++) { const v = i * 4, k = i * 6; idx[k] = v; idx[k + 1] = v + 1; idx[k + 2] = v + 2; idx[k + 3] = v; idx[k + 4] = v + 2; idx[k + 5] = v + 3 }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, fbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    let W = 2, H = 2, n = 0, curT = null, boundT = null, scX = -1, scY = -1, scW = -1, scH = -1;
    const parse = o.parse;

    function setScissor() {
      const x0 = Math.max(0, cx0), y0 = Math.max(0, cy0), x1 = Math.min(W, cx1), y1 = Math.min(H, cy1);
      const sx = x0, sy = H - y1, sw = Math.max(0, x1 - x0), sh = Math.max(0, y1 - y0);
      if (sx !== scX || sy !== scY || sw !== scW || sh !== scH) { gl.scissor(sx, sy, sw, sh); scX = sx; scY = sy; scW = sw; scH = sh }
    }
    function useMain() {
      gl.useProgram(PM); gl.bindBuffer(gl.ARRAY_BUFFER, vbuf); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf);
      for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
      const B = STRIDE * 4;
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, B, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, B, 8);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, B, 16); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, B, 32);
      gl.uniform2f(UM.uRes, W, H); gl.uniform1i(UM.uT, 0);
    }
    function flush() {
      if (!n || lost) { n = 0; return }
      setScissor();
      gl.activeTexture(gl.TEXTURE0);
      if (boundT !== curT.t) { gl.bindTexture(gl.TEXTURE_2D, curT.t); boundT = curT.t }
      gl.uniform2f(UM.uSize, curT.tw || curT.w, curT.th || curT.h);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, vdata.subarray(0, n * 4 * STRIDE));
      gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0);
      n = 0;
    }
    function push(T, x0, y0, x1, y1, u0, v0, u1, v1, a0, b0, c0, d0, a1, b1, c1, d1, sm, ky) {
      if (T !== curT) { flush(); curT = T }
      if (n >= MAXQ) flush();
      let k = n * 4 * STRIDE; const D = vdata;
      D[k] = x0; D[k + 1] = y0; D[k + 2] = u0; D[k + 3] = v0; D[k + 4] = a0; D[k + 5] = b0; D[k + 6] = c0; D[k + 7] = d0; D[k + 8] = sm; D[k + 9] = ky; k += STRIDE;
      D[k] = x1; D[k + 1] = y0; D[k + 2] = u1; D[k + 3] = v0; D[k + 4] = a0; D[k + 5] = b0; D[k + 6] = c0; D[k + 7] = d0; D[k + 8] = sm; D[k + 9] = ky; k += STRIDE;
      D[k] = x1; D[k + 1] = y1; D[k + 2] = u1; D[k + 3] = v1; D[k + 4] = a1; D[k + 5] = b1; D[k + 6] = c1; D[k + 7] = d1; D[k + 8] = sm; D[k + 9] = ky; k += STRIDE;
      D[k] = x0; D[k + 1] = y1; D[k + 2] = u0; D[k + 3] = v1; D[k + 4] = a1; D[k + 5] = b1; D[k + 6] = c1; D[k + 7] = d1; D[k + 8] = sm; D[k + 9] = ky;
      n++;
    }

    /* textures made from the shop's own images and canvases */
    const TX = new WeakMap(); let scr = null;
    function tex(src) {
      if (!src) return null;
      const isC = typeof src.getContext === 'function', now = performance.now();
      let e = TX.get(src);
      if (e) {
        if (!isC) return e;
        if (e.w === src.width && e.h === src.height && (!src.__d || now - e.ts < 120)) return e;
      }
      let w, h;
      if (isC) { w = src.width; h = src.height; if (!w || !h) return null; o.watch(src) }
      else { if (!(src.complete && src.naturalWidth)) return null; w = src.naturalWidth; h = src.naturalHeight }
      flush();
      if (!e) {
        const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); boundT = t;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        e = { t, w, h, tw: w, th: h, ts: now }; TX.set(src, e);
      }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.t); boundT = e.t;
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      // big pictures (box art) are shrunk before they go to the GPU: a stick has little video memory
      let up = src, tw = w, th = h;
      if (!isC && (w > 448 || h > 448)) { const k = 448 / Math.max(w, h); tw = Math.max(1, Math.round(w * k)); th = Math.max(1, Math.round(h * k)); if (!scr) scr = document.createElement('canvas'); scr.width = tw; scr.height = th; const sg = scr.getContext('2d'); sg.clearRect(0, 0, tw, th); sg.drawImage(src, 0, 0, tw, th); up = scr }
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, up) } catch (err) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([88, 84, 74, 255])); e.w = 1; e.h = 1; e.tw = 1; e.th = 1; TX.set(src, e); return e }
      e.w = w; e.h = h; e.tw = tw; e.th = th; e.ts = now; if (isC) src.__d = 0;
      return e;
    }

    /* the same drawing surface the software renderer exposes */
    let fs = '#000', fsc = null, ga = 1, smooth = false, cx0 = 0, cy0 = 0, cx1 = 1e9, cy1 = 1e9, pr = null; const stack = [];
    const api = {
      get canvas() { return o.canvas() },
      set fillStyle(v) { fs = v; fsc = null }, get fillStyle() { return fs },
      set globalAlpha(v) { ga = v }, get globalAlpha() { return ga },
      set imageSmoothingEnabled(v) { smooth = !!v }, get imageSmoothingEnabled() { return smooth },
      createLinearGradient(x0, y0, x1, y1) { const g = { y0, y1, st: [], addColorStop(off, c) { this.st.push([off, parse(c)]); this.st.sort((a, b) => a[0] - b[0]) }, __g: 1 }; return g },
      save() { stack.push([cx0, cy0, cx1, cy1, ga, smooth]) },
      restore() { const s = stack.pop(); if (s) { if (s[0] !== cx0 || s[1] !== cy0 || s[2] !== cx1 || s[3] !== cy1) flush(); cx0 = s[0]; cy0 = s[1]; cx1 = s[2]; cy1 = s[3]; ga = s[4]; smooth = s[5] } },
      beginPath() { pr = null }, rect(x, y, w, h) { pr = [x, y, w, h] },
      clip() { if (pr) { flush(); cx0 = Math.max(cx0, Math.round(pr[0])); cy0 = Math.max(cy0, Math.round(pr[1])); cx1 = Math.min(cx1, Math.round(pr[0] + pr[2])); cy1 = Math.min(cy1, Math.round(pr[1] + pr[3])) } },
      fillRect(x, y, w, h) {
        const x0 = Math.round(x), x1 = Math.round(x + w), y0 = Math.round(y), y1 = Math.round(y + h);
        if (x1 <= x0 || y1 <= y0 || x1 <= cx0 || x0 >= cx1 || y1 <= cy0 || y0 >= cy1) return;
        if (typeof fs === 'object' && fs && fs.__g) {
          const st = fs.st; if (!st.length) return; const gy0 = fs.y0, gy1 = fs.y1, span = (gy1 - gy0) || 1;
          const col = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; let k = 0; while (k < st.length - 1 && st[k + 1][0] < t) k++; const A = st[k], B = st[Math.min(k + 1, st.length - 1)]; if (t <= A[0] || A === B) return A[1]; if (t >= B[0]) return B[1]; const q = (t - A[0]) / ((B[0] - A[0]) || 1), a = A[1], b = B[1]; return { r: a.r + (b.r - a.r) * q, g: a.g + (b.g - a.g) * q, b: a.b + (b.b - a.b) * q, a: a.a + (b.a - a.a) * q } };
          // cut at every colour stop so each piece is a simple two-colour ramp
          const cuts = [y0]; for (const s of st) { const yy = Math.round(gy0 + s[0] * span); if (yy > y0 && yy < y1) cuts.push(yy) } cuts.push(y1); cuts.sort((a, b) => a - b);
          for (let i = 0; i < cuts.length - 1; i++) {
            const ya = cuts[i], yb = cuts[i + 1]; if (yb <= ya) continue;
            const ca = col((ya - gy0) / span), cb = col((yb - gy0) / span), aa = ca.a * ga, ab = cb.a * ga;
            push(WHITE, x0, ya, x1, yb, .5, .5, .5, .5, ca.r / 255 * aa, ca.g / 255 * aa, ca.b / 255 * aa, aa, cb.r / 255 * ab, cb.g / 255 * ab, cb.b / 255 * ab, ab, 0, 0);
          }
          return;
        }
        if (!fsc) fsc = parse(String(fs));
        const a = fsc.a * ga; if (a <= 0) return;
        const r = fsc.r / 255 * a, g = fsc.g / 255 * a, b = fsc.b / 255 * a;
        push(WHITE, x0, y0, x1, y1, .5, .5, .5, .5, r, g, b, a, r, g, b, a, 0, 0);
      },
      drawImage(src, a, b, c, d, e, f, g, h) {
        const T = tex(src); if (!T) return;
        let sx, sy, sw, sh, dx, dy, dw, dh;
        if (e === undefined) { sx = 0; sy = 0; sw = T.w; sh = T.h; dx = a; dy = b; dw = c === undefined ? T.w : c; dh = d === undefined ? T.h : d }
        else { sx = a; sy = b; sw = c; sh = d; dx = e; dy = f; dw = g; dh = h }
        if (!(dw > 0) || !(dh > 0) || !(sw > 0) || !(sh > 0)) return;
        const x0 = Math.round(dx); let x1 = Math.round(dx + dw); const y0 = Math.round(dy), y1 = Math.round(dy + dh);
        if (x1 <= x0) x1 = x0 + 1;
        if (y1 <= y0 || x1 <= cx0 || x0 >= cx1 || y1 <= cy0 || y0 >= cy1) return;
        const kx = sw / dw, ky = sh / dh, tw = T.w, th = T.h;
        const u0 = (sx + (x0 - dx) * kx) / tw, u1 = (sx + (x1 - dx) * kx) / tw, v0 = (sy + (y0 - dy) * ky) / th, v1 = (sy + (y1 - dy) * ky) / th;
        const q = ga;
        push(T, x0, y0, x1, y1, u0, v0, u1, v1, q, q, q, q, q, q, q, q, smooth && ky > .0001 ? 1 : 0, ky);
      },
      reset() { flush(); cx0 = 0; cy0 = 0; cx1 = 1e9; cy1 = 1e9; ga = 1; smooth = false; stack.length = 0; pr = null; fs = '#000'; fsc = null }
    };

    return {
      canvas: cvs, api,
      isLost: () => lost,
      resize(w, h) { W = w; H = h; cvs.width = w; cvs.height = h; scX = -1; boundT = null },
      begin() { gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); n = 0; curT = null; boundT = null },
      floor(p) {
        if (lost) return;
        const mr = o.matRev(); if (mr !== matRev) { matRev = mr; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, matT); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 128, 0, gl.RGBA, gl.UNSIGNED_BYTE, u8(o.matPx)) }
        gl.useProgram(PF);
        for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i);
        gl.bindBuffer(gl.ARRAY_BUFFER, fbuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.uniform2f(UF.uRes, W, H); gl.uniform2f(UF.uP, p.x, p.y); gl.uniform2f(UF.uD, p.dx, p.dy); gl.uniform2f(UF.uA, p.ax, p.ay);
        gl.uniform1f(UF.uMid, p.mid); gl.uniform1f(UF.uExp, p.exposure); gl.uniform1f(UF.uRaise, p.raise);
        gl.uniform1i(UF.uFloor, 1); gl.uniform1i(UF.uLane, 2); gl.uniform1i(UF.uCe0, 3); gl.uniform1i(UF.uCe1, 4); gl.uniform1i(UF.uMat, 5); gl.uniform1i(UF.uLG, 6);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.SCISSOR_TEST);
        useMain(); scX = -1; n = 0; curT = null; boundT = null;
      },
      end() { flush() }
    };
  }
  window.xvGL = { create };
})();
