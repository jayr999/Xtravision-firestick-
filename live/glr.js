/* GPU renderer for the shop view.
   world.js keeps all the geometry; this file only changes who does the pixel work:
   - the floor and ceiling are drawn by a fragment shader (the same maths as the old per-pixel loop)
   - every fillRect / drawImage the shop issues becomes a coloured or textured quad in one batched WebGL draw
   If WebGL is missing or fails, create() returns null and world.js keeps the software renderer. */
(function () {
  'use strict';
  // aZ: depth of a strip (props drawn by the column loop carry their distance so the depth buffer sorts them against the 3D scene)
  const VS = 'attribute vec2 aPos;attribute vec2 aUV;attribute vec4 aC;attribute vec2 aP;attribute float aZ;uniform vec2 uRes;varying vec2 vUV;varying vec4 vC;varying vec2 vP;' +
    'void main(){vUV=aUV;vC=aC;vP=aP;gl_Position=vec4(aPos.x/uRes.x*2.-1.,1.-aPos.y/uRes.y*2.,aZ,1.);}';
  /* 3D pass: walls, shelf bays and DVD cases as real geometry. Same projection as the raycaster:
     depth d along the view direction, lateral offset l, screen x = l/(d*f), screen y = 2*(z-.5)/d (eye at half height). */
  const VS3 = 'attribute vec3 aPos;attribute vec2 aUV;attribute vec4 aC;attribute vec2 aP;attribute float aF;uniform vec2 uCam,uDir;uniform float uFo,uA,uB;' +
    'varying vec2 vUV;varying vec4 vC;varying vec2 vP;varying float vD;varying float vF;' +
    'void main(){vec2 r=aPos.xy-uCam;float d=dot(r,uDir);float l=dot(r,vec2(-uDir.y,uDir.x));vUV=aUV;vC=aC;vP=aP;vD=d;vF=aF;gl_Position=vec4(l/uFo,2.*(aPos.z-.5),uA*d+uB,d);}';
  const PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  const FS = PREC + 'uniform sampler2D uT;uniform vec2 uSize;varying vec2 vUV;varying vec4 vC;varying vec2 vP;' +
    'vec4 F(vec2 t){return texture2D(uT,(floor(t)+.5)/uSize);}' +
    'void main(){vec2 t=vUV*uSize;vec4 c;' +
    'if(vP.x<.5){c=F(t);}' +
    'else if(vP.y>1.35){float s=vP.y/3.;c=(F(t+vec2(0.,-s))+F(t)+F(t+vec2(0.,s)))/3.;}' +
    'else{vec2 f=t-.5;vec2 i=floor(f);vec2 q=f-i;c=mix(mix(F(i),F(i+vec2(1.,0.)),q.x),mix(F(i+vec2(0.,1.)),F(i+vec2(1.,1.)),q.x),q.y);}' +
    'gl_FragColor=c*vC;}';
  // fog as the column renderer had it: clamp(d*.05 + face bias, .03, .78) of a dark blue (bias < -.5: no fog, for highlights)
  const FS3 = PREC + 'uniform sampler2D uT;uniform vec2 uSize;uniform vec3 uFog;varying vec2 vUV;varying vec4 vC;varying vec2 vP;varying float vD;varying float vF;' +
    'vec4 F(vec2 t){return texture2D(uT,(floor(t)+.5)/uSize);}' +
    'void main(){vec2 t=vUV*uSize;vec4 c;' +
    'if(vP.x<.5){c=F(t);}' +
    'else{vec2 f=t-.5;vec2 i=floor(f);vec2 q=f-i;c=mix(mix(F(i),F(i+vec2(1.,0.)),q.x),mix(F(i+vec2(0.,1.)),F(i+vec2(1.,1.)),q.x),q.y);}' +
    'c*=vC;float a=vF<-.5?0.:clamp(vD*.05+vF,.03,.78);gl_FragColor=vec4(c.rgb*(1.-a)+uFog*(a*c.a),c.a);}';
  const NEAR = .06, FAR = 64, ZA = (FAR + NEAR) / (FAR - NEAR), ZB = -2 * FAR * NEAR / (FAR - NEAR);
  const FVS = 'attribute vec2 aPos;void main(){gl_Position=vec4(aPos,.99999,1.);}';   // floor/ceiling at the far end of the depth range: hidden parts are never shaded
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

  // quads per upload; 16-bit indices allow up to 16384 quads (65536 vertices)
  const MAXQ = 16000, STRIDE = 11, MAXQ3 = 12000, S3 = 12;

  function create(o) {
    const cvs = document.createElement('canvas'); cvs.width = 2; cvs.height = 2;
    let gl = null;
    try { gl = cvs.getContext('webgl', { alpha: false, antialias: false, depth: true, stencil: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' }) } catch (e) { gl = null }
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
    /* the runner map grows with the shop: a fixed 768 rows (24 tiles) made every shop with extra shelf rows throw here,
       so the GPU path never started and the stick fell back to software drawing at about 10 fps (Dec 2026) */
    const LGH = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096, Math.max(768, Math.ceil((o.LG.h | 0) / 32) * 32));
    const PM = prog(VS, FS, ['aPos', 'aUV', 'aC', 'aP', 'aZ']), PF = prog(FVS, FFS.replace(/768\./g, LGH + '.'), ['aPos']);
    if (!PM || !PF) return null;
    const uni = (p, names) => { const r = {}; names.forEach(n => r[n] = gl.getUniformLocation(p, n)); return r };
    const P3 = prog(VS3, FS3, ['aPos', 'aUV', 'aC', 'aP', 'aF']);
    const U3 = P3 ? uni(P3, ['uCam', 'uDir', 'uFo', 'uA', 'uB', 'uT', 'uSize', 'uFog']) : null;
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
    // the runner map is a 992 x LGH grid of coverage values (1/32 tile); o.LG holds the core, padded here
    const lgData = new Uint8Array(992 * LGH), lgOff = 32 * (o.LG.x0 + 4), lgW = Math.min(o.LG.w, 992 - lgOff);
    for (let j = 0; j < Math.min(o.LG.h, LGH); j++) lgData.set(o.LG.d.subarray(j * o.LG.w, j * o.LG.w + lgW), j * 992 + lgOff);
    mkTex(6, 992, LGH, gl.LUMINANCE, lgData);

    /* Texture atlas. Almost everything the shop draws (shelf signs, DVD cases, posters, wood, flat fills) is small,
       so it is packed into a few big pages. Neighbouring strips then share one texture and a frame becomes a handful of
       draw calls instead of one per texture switch (hundreds a frame, which was most of the GPU path's overhead). */
    const PAGE = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048), PAD = 4, MAXP = 4, FIT = 512;
    const pages = [];
    let pageRR = 0;
    function newPage() {
      const t = mkTex(0, PAGE, PAGE, gl.RGBA, null);
      const P = { t, w: PAGE, h: PAGE, tw: PAGE, th: PAGE, x: 0, y: 0, rowH: 0, gen: 1 };
      pages.push(P); return P;
    }
    // flat fills sample a white block kept at the corner of page 0
    const P0 = newPage();
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 8, 8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(8 * 8 * 4).fill(255));
    P0.x = 8 + PAD; P0.rowH = 8;
    const WU = 4 / PAGE, WHITE = P0;
    function place(P, w, h) {
      const pw = w + PAD * 2, ph = h + PAD * 2;
      if (P.x + pw > P.w) { P.x = 0; P.y += P.rowH; P.rowH = 0 }
      if (P.y + ph > P.h) return null;
      const r = { x: P.x + PAD, y: P.y + PAD }; P.x += pw; if (ph > P.rowH) P.rowH = ph; return r;
    }
    function alloc(w, h) {
      for (const P of pages) { const r = place(P, w, h); if (r) return [P, r] }
      if (pages.length < MAXP) { const P = newPage(); boundT = null; const r = place(P, w, h); if (r) return [P, r] }
      // all pages full: recycle one (round robin, never page 0's white block row). Draw what this frame recorded first.
      submit(); ST.recycle++;
      const P = pages[1 + (pageRR++ % Math.max(1, pages.length - 1))] || pages[0];
      P.gen++; P.x = 0; P.y = P === P0 ? 8 + PAD * 2 : 0; P.rowH = 0;
      frameNo++;   // entries cached for this frame may point into the recycled page
      const r = place(P, w, h); return r ? [P, r] : null;
    }

    const vbuf = gl.createBuffer(), ibuf = gl.createBuffer(), fbuf = gl.createBuffer();
    const vdata = new Float32Array(MAXQ * 4 * STRIDE);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbuf); gl.bufferData(gl.ARRAY_BUFFER, vdata.byteLength, gl.STREAM_DRAW);
    const idx = new Uint16Array(MAXQ * 6);
    for (let i = 0; i < MAXQ; i++) { const v = i * 4, k = i * 6; idx[k] = v; idx[k + 1] = v + 1; idx[k + 2] = v + 2; idx[k + 3] = v; idx[k + 4] = v + 2; idx[k + 5] = v + 3 }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, fbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const ST = { upl: 0, uplPx: 0, recycle: 0, q3: 0, uplMs: 0, uplC: 0 };
    const vbuf3 = gl.createBuffer();
    let rec3 = false, curZ = -1, upF = 0, upMsF = 0, limOn = false, limHit = false;

    let W = 2, H = 2, n = 0, curT = null, boundT = null, scX = -1, scY = -1, scW = -1, scH = -1, bStart = 0;
    const parse = o.parse;
    // A frame is recorded as runs of quads that share a texture and clip rect, then uploaded ONCE and drawn.
    // Uploading per texture switch made the driver wait for the GPU hundreds of times a frame (41% of the time on a Fire Stick).
    const batches = [];

    function setScissor(b) {
      if (b.sx !== scX || b.sy !== scY || b.sw !== scW || b.sh !== scH) { gl.scissor(b.sx, b.sy, b.sw, b.sh); scX = b.sx; scY = b.sy; scW = b.sw; scH = b.sh }
    }
    function closeBatch() {
      if (n > bStart && curT) {
        const x0 = Math.max(0, cx0), y0 = Math.max(0, cy0), x1 = Math.min(W, cx1), y1 = Math.min(H, cy1);
        batches.push({ T: curT, n0: bStart, n1: n, sx: x0, sy: H - y1, sw: Math.max(0, x1 - x0), sh: Math.max(0, y1 - y0) });
      }
      bStart = n;
    }
    function useMain() {
      gl.useProgram(PM); gl.bindBuffer(gl.ARRAY_BUFFER, vbuf); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf);
      for (let i = 0; i < 5; i++) gl.enableVertexAttribArray(i);
      const B = STRIDE * 4;
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, B, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, B, 8);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, B, 16); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, B, 32);
      gl.vertexAttribPointer(4, 1, gl.FLOAT, false, B, 40);
      gl.uniform2f(UM.uRes, W, H); gl.uniform1i(UM.uT, 0);
    }
    // texture or clip about to change: close the current run (nothing is drawn yet)
    function flush() { closeBatch() }
    // upload everything recorded so far in one go and draw it
    function submit() {
      if (rec3) flush3();   // an atlas page is about to change: draw the 3D quads that still point at its old pixels
      closeBatch();
      subN++;
      if (!n || lost) { n = 0; bStart = 0; batches.length = 0; return }
      if (rec3) { useMain(); gl.enable(gl.SCISSOR_TEST); scX = -1; gl.depthMask(false) }   // mid 3D pass (props): the 2D strips go out now with their own program, then the 3D pass resumes
      gl.bindBuffer(gl.ARRAY_BUFFER, vbuf);
      gl.bufferData(gl.ARRAY_BUFFER, vdata.subarray(0, n * 4 * STRIDE), gl.STREAM_DRAW);   // fresh storage each frame: never waits on the GPU
      gl.activeTexture(gl.TEXTURE0);
      let sizeT = null;
      for (let i = 0; i < batches.length; i++) {
        const b = batches[i], T = b.T;
        if (!b.sw || !b.sh) continue;
        setScissor(b);
        if (boundT !== T.t) { gl.bindTexture(gl.TEXTURE_2D, T.t); boundT = T.t }
        if (sizeT !== T) { gl.uniform2f(UM.uSize, T.tw || T.w, T.th || T.h); sizeT = T }
        gl.drawElements(gl.TRIANGLES, (b.n1 - b.n0) * 6, gl.UNSIGNED_SHORT, b.n0 * 12);
      }
      n = 0; bStart = 0; batches.length = 0;
      if (rec3) { gl.disable(gl.SCISSOR_TEST); gl.depthMask(true) }
    }
    const qT = new Array(MAXQ); let subN = 0;   // texture of each recorded quad, and a count of submits (replay() is only valid within one)
    // repeat quads n0..n1 recorded earlier this batch, moved dx pixels across (a prop painted for one column, reused for the next)
    function replay(n0, n1, dx, sc) {
      if (sc !== subN || n1 > n || n + (n1 - n0) >= MAXQ) return false;
      for (let i = n0; i < n1; i++) {
        const T = qT[i]; if (T !== curT) { closeBatch(); curT = T }
        const s = i * 4 * STRIDE, k = n * 4 * STRIDE;
        vdata.copyWithin(k, s, s + 4 * STRIDE);
        vdata[k] += dx; vdata[k + STRIDE] += dx; vdata[k + 2 * STRIDE] += dx; vdata[k + 3 * STRIDE] += dx;
        qT[n] = T; n++;
      }
      return true;
    }
    function push(T, x0, y0, x1, y1, u0, v0, u1, v1, a0, b0, c0, d0, a1, b1, c1, d1, sm, ky) {
      if (T !== curT) { closeBatch(); curT = T }
      if (n >= MAXQ) submit();
      qT[n] = T;
      let k = n * 4 * STRIDE; const D = vdata, z = curZ;
      D[k] = x0; D[k + 1] = y0; D[k + 2] = u0; D[k + 3] = v0; D[k + 4] = a0; D[k + 5] = b0; D[k + 6] = c0; D[k + 7] = d0; D[k + 8] = sm; D[k + 9] = ky; D[k + 10] = z; k += STRIDE;
      D[k] = x1; D[k + 1] = y0; D[k + 2] = u1; D[k + 3] = v0; D[k + 4] = a0; D[k + 5] = b0; D[k + 6] = c0; D[k + 7] = d0; D[k + 8] = sm; D[k + 9] = ky; D[k + 10] = z; k += STRIDE;
      D[k] = x1; D[k + 1] = y1; D[k + 2] = u1; D[k + 3] = v1; D[k + 4] = a1; D[k + 5] = b1; D[k + 6] = c1; D[k + 7] = d1; D[k + 8] = sm; D[k + 9] = ky; D[k + 10] = z; k += STRIDE;
      D[k] = x0; D[k + 1] = y1; D[k + 2] = u0; D[k + 3] = v1; D[k + 4] = a1; D[k + 5] = b1; D[k + 6] = c1; D[k + 7] = d1; D[k + 8] = sm; D[k + 9] = ky; D[k + 10] = z;
      n++;
    }

    /* ---- 3D pass ----
       Quads are collected per texture page (opaque ones first, see-through highlights in a second list) and each list is
       drawn with one bind and one draw call: the depth buffer takes care of order, and switching pages for almost every
       quad (wood, case art, flat colour) had made bindTexture the biggest single cost on the stick. */
    const live3 = [], late3 = [];
    function bucket(T, late) {
      const k = late ? '__b3l' : '__b3';
      let b = T[k];
      if (!b) { b = T[k] = { T, d: new Float32Array(512 * 4 * S3), n: 0, f: -1 } }
      if (b.f !== frame3) { b.f = frame3; b.n = 0; (late ? late3 : live3).push(b) }
      return b;
    }
    let frame3 = 0, dmask3 = true, hasStencil = null;
    function flush3() {
      if (lost) { live3.length = 0; late3.length = 0; frame3++; return }
      if (!live3.length && !late3.length) return;
      gl.useProgram(P3); gl.bindBuffer(gl.ARRAY_BUFFER, vbuf3); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf); gl.activeTexture(gl.TEXTURE0);
      const B = S3 * 4;
      for (let i = 0; i < 5; i++) gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, B, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, B, 12);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, B, 20); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, B, 36);
      gl.vertexAttribPointer(4, 1, gl.FLOAT, false, B, 44);
      for (const list of [live3, late3]) { if (list === live3) gl.disable(gl.BLEND); else { gl.enable(gl.BLEND); if (late3.length) gl.depthMask(false) } for (const b of list) {   // see-through quads never hide each other (a poster's clear margin must not cut a hole in the glass behind it)
        if (!b.n) continue;
        const T = b.T;
        gl.bufferData(gl.ARRAY_BUFFER, b.d.subarray(0, b.n * 4 * S3), gl.STREAM_DRAW);
        if (boundT !== T.t) { gl.bindTexture(gl.TEXTURE_2D, T.t); boundT = T.t }
        gl.uniform2f(U3.uSize, T.tw || T.w, T.th || T.h);
        gl.drawElements(gl.TRIANGLES, b.n * 6, gl.UNSIGNED_SHORT, 0);
        b.n = 0;
      } }
      gl.enable(gl.BLEND); if (late3.length) gl.depthMask(dmask3);
      live3.length = 0; late3.length = 0; frame3++;
    }
    // one quad: P = 4 corners x,y,z (top-left, top-right, bottom-right, bottom-left), UV = their 0..1 picture coordinates,
    // ct/cb = premultiplied colour of the top and bottom corners, fb = fog bias, sm = smooth (bilinear) sampling
    function d3q(src, P, UV, ct, cb, fb, sm) {
      let T, su, sv, ou, ov;
      if (!src) { T = WHITE; su = 0; sv = 0; ou = WU; ov = WU }
      else {
        const e = tex(src); if (!e) return false;
        if (e.pg) { const Pg = e.pg; su = e.tw / Pg.w; sv = e.th / Pg.h; ou = e.ox / Pg.w; ov = e.oy / Pg.h; T = Pg }
        else { T = e; su = 1; sv = 1; ou = 0; ov = 0 }
      }
      let b = bucket(T, ct[3] < 1 || cb[3] < 1);
      if (b.n >= MAXQ) { flush3(); b = bucket(T, ct[3] < 1 || cb[3] < 1) }
      if ((b.n + 1) * 4 * S3 > b.d.length) { const nd = new Float32Array(b.d.length * 2); nd.set(b.d); b.d = nd }
      let k = b.n * 4 * S3; const D = b.d;
      for (let v = 0; v < 4; v++) {
        const c = v < 2 ? ct : cb;
        D[k] = P[v * 3]; D[k + 1] = P[v * 3 + 1]; D[k + 2] = P[v * 3 + 2];
        D[k + 3] = ou + UV[v * 2] * su; D[k + 4] = ov + UV[v * 2 + 1] * sv;
        D[k + 5] = c[0]; D[k + 6] = c[1]; D[k + 7] = c[2]; D[k + 8] = c[3];
        D[k + 9] = sm; D[k + 10] = 0; D[k + 11] = fb; k += S3;
      }
      b.n++; ST.q3++; return true;
    }
    /* textures made from the shop's own images and canvases */
    const TX = new WeakMap(); let scr = null, frameNo = (Math.random() * 1e9) | 0, frameNow = 0;   // random start: a second GL context never matches the first one's frame stamps
    function tex(src) {
      if (!src) return null;
      // the shop draws the same few textures thousands of times a frame (one strip per column): answer repeats straight away
      if (src.__glF === frameNo) return src.__glE;
      const e0 = texLookup(src); src.__glF = frameNo; src.__glE = e0; return e0;
    }
    function texLookup(src) {
      const isC = typeof src.getContext === 'function', now = frameNow;
      let e = TX.get(src), live = false;
      if (e) {
        live = !e.pg || e.gen === e.pg.gen;   // an atlas slot is gone once its page was recycled
        if (live && !isC) return e;
        if (live && e.w === src.width && e.h === src.height && (!src.__d || now - e.ts < 120)) return e;
      }
      // 3D pass: covers and their small copies (new, or lost when a page was recycled) upload at most 4 a frame and ~4 ms; the rest wait a frame or two (a plain sleeve stands in)
      if (!live && rec3 && (limOn || src.__id)) { if (upF >= 4 || upMsF > 4) { limHit = true; return null } upF++ }
      let w, h;
      if (isC) { w = src.width; h = src.height; if (!w || !h) return null; o.watch(src) }
      else if (typeof src.close === 'function') { w = src.width; h = src.height; if (!w || !h) return null }   // ImageBitmap (small cover copies made off the main thread)
      else { if (!(src.complete && src.naturalWidth)) return null; w = src.naturalWidth; h = src.naturalHeight }
      // big pictures (box art) are shrunk before they go to the GPU: a stick has little video memory
      let up = (isC && src.__id && src.__id.width === w && src.__id.height === h) ? src.__id : src, tw = w, th = h;   // a canvas with its pixels already read back: upload those (no canvas readback stall)
      if (!isC && (w > 448 || h > 448)) { const k = 448 / Math.max(w, h); tw = Math.max(1, Math.round(w * k)); th = Math.max(1, Math.round(h * k)); if (!scr) scr = document.createElement('canvas'); scr.width = tw; scr.height = th; const sg = scr.getContext('2d'); sg.clearRect(0, 0, tw, th); sg.drawImage(src, 0, 0, tw, th); up = scr }
      const reuse = e && e.pg && e.gen === e.pg.gen && e.tw === tw && e.th === th;   // same-size redraw: refresh its slot in place
      if (e) submit();   // re-uploading a texture this frame may already use: draw what was recorded with the old pixels first
      gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      if (tw <= FIT && th <= FIT) {
        let P, ox, oy;
        if (reuse) { P = e.pg; ox = e.ox; oy = e.oy }
        else { const a = alloc(tw, th); if (a) { P = a[0]; ox = a[1].x; oy = a[1].y } }
        if (P) {
          if (e && e.t) { gl.deleteTexture(e.t) }
          gl.bindTexture(gl.TEXTURE_2D, P.t); boundT = P.t;
          const _u0 = performance.now(); try { gl.texSubImage2D(gl.TEXTURE_2D, 0, ox, oy, gl.RGBA, gl.UNSIGNED_BYTE, up) } catch (err) { } ST.upl++; ST.uplPx += tw * th; const _ud = performance.now() - _u0; ST.uplMs += _ud; upMsF += _ud; if (isC) ST.uplC++; if (window.__upLog) window.__upLog.push((isC ? 'C' : 'I') + tw + 'x' + th + (src.__tag || src.id || (src.src ? String(src.src).slice(-40) : '')) + (e ? ' re' : ''));
          e = { t: null, pg: P, gen: P.gen, ox, oy, w, h, tw, th, ts: now }; TX.set(src, e);
          if (isC) src.__d = 0;
          return e;
        }
      }
      // too big for the atlas (street panoramas, the wide browse screen): its own texture as before
      if (!e || !e.t) {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        e = { t, w, h, tw: w, th: h, ts: now }; TX.set(src, e);
      }
      gl.bindTexture(gl.TEXTURE_2D, e.t); boundT = e.t;
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, up) } catch (err) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([88, 84, 74, 255])); e.w = 1; e.h = 1; e.tw = 1; e.th = 1; TX.set(src, e); return e }
      e.w = w; e.h = h; e.tw = tw; e.th = th; e.ts = now; if (isC) src.__d = 0;
      return e;
    }

    /* the same drawing surface the software renderer exposes */
    let fs = '#000', fsc = null, ga = 1, smooth = false, cx0 = 0, cy0 = 0, cx1 = 1e9, cy1 = 1e9, pr = null; const stack = [];
    const api = {
      get canvas() { return o.canvas() }, numColor: true, limHit: () => limHit,
      mark() { return n }, markSub() { return subN }, replay,
      set fillStyle(v) { if (v !== fs) { fs = v; fsc = null } }, get fillStyle() { return fs },   // same colour again: keep the parsed value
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
            push(WHITE, x0, ya, x1, yb, WU, WU, WU, WU, ca.r / 255 * aa, ca.g / 255 * aa, ca.b / 255 * aa, aa, cb.r / 255 * ab, cb.g / 255 * ab, cb.b / 255 * ab, ab, 0, 0);
          }
          return;
        }
        if (!fsc) fsc = (typeof fs === 'object' && fs && fs.__c) ? fs : parse(String(fs));   // {r,g,b,a,__c} is used as it is (no colour string to build and parse)
        const a = fsc.a * ga; if (a <= 0) return;
        const r = fsc.r / 255 * a, g = fsc.g / 255 * a, b = fsc.b / 255 * a;
        push(WHITE, x0, y0, x1, y1, WU, WU, WU, WU, r, g, b, a, r, g, b, a, 0, 0);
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
        let u0 = (sx + (x0 - dx) * kx) / tw, u1 = (sx + (x1 - dx) * kx) / tw, v0 = (sy + (y0 - dy) * ky) / th, v1 = (sy + (y1 - dy) * ky) / th;
        const q = ga;
        if (T.pg) {   // atlas slot: map the picture's 0..1 range onto its rectangle in the page
          const P = T.pg, su = T.tw / P.w, sv = T.th / P.h, ou = T.ox / P.w, ov = T.oy / P.h;
          u0 = ou + u0 * su; u1 = ou + u1 * su; v0 = ov + v0 * sv; v1 = ov + v1 * sv;
          push(P, x0, y0, x1, y1, u0, v0, u1, v1, q, q, q, q, q, q, q, q, smooth && ky > .0001 ? 1 : 0, ky * T.th / T.h);
          return;
        }
        push(T, x0, y0, x1, y1, u0, v0, u1, v1, q, q, q, q, q, q, q, q, smooth && ky > .0001 ? 1 : 0, ky);
      },
      // distance of what is drawn next (0 or less: always in front)
      zd(d) { curZ = d <= NEAR ? -1 : Math.min(1, ZA + ZB / d) },
      reset() { flush(); cx0 = 0; cy0 = 0; cx1 = 1e9; cy1 = 1e9; ga = 1; smooth = false; stack.length = 0; pr = null; fs = '#000'; fsc = null }
    };

    return {
      canvas: cvs, api,
      isLost: () => lost,
      resize(w, h) { W = w; H = h; cvs.width = w; cvs.height = h; scX = -1; boundT = null },
      d3: !!P3, stats() { const s = Object.assign({}, ST, { pages: pages.length }); ST.upl = 0; ST.uplPx = 0; ST.recycle = 0; ST.q3 = 0; ST.uplMs = 0; ST.uplC = 0; return s },
      d3q, d3lim(v) { limOn = !!v },
      d3begin(c) {
        if (lost || !P3) return false;
        rec3 = true; live3.length = 0; late3.length = 0; frame3++; dmask3 = true;
        if (hasStencil === null) { try { hasStencil = !!(gl.getContextAttributes() || {}).stencil } catch (e) { hasStencil = false } }
        gl.useProgram(P3);
        gl.uniform2f(U3.uCam, c.x, c.y); gl.uniform2f(U3.uDir, c.dx, c.dy); gl.uniform1f(U3.uFo, c.f);
        gl.uniform1f(U3.uA, ZA); gl.uniform1f(U3.uB, ZB); gl.uniform1i(U3.uT, 0); gl.uniform3f(U3.uFog, 9 / 255, 14 / 255, 24 / 255);
        gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
        if (!c.keep) { gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT) }   // keep: a second 3D pass in the same frame (props)
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        return true;
      },
      // a picture seen only through openings (the street through the shop windows): holes() emits the openings, which mark
      // the stencil wherever they are not hidden; back() is then drawn only there, ignoring depth (the floor's depth is a
      // stand-in "far" value, so a real backdrop quad would otherwise cover the shop floor too). False: no stencil, caller falls back.
      d3portal(holes, back) {
        if (!rec3 || !hasStencil || lost) return false;
        flush3();
        gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 1, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        gl.colorMask(false, false, false, false); gl.depthMask(true);   // openings write depth: nothing past the glass (another window's posters) shows through later

        try { holes(); flush3() } finally {
          gl.colorMask(true, true, true, true); gl.stencilFunc(gl.EQUAL, 1, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); dmask3 = false;
          try { back(); flush3() } finally { gl.disable(gl.STENCIL_TEST); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); dmask3 = true }
        }
        return true;
      },
      d3end() {
        flush3(); rec3 = false;
        gl.depthMask(false);   // the column loop's strips are tested against the scene but never hide each other
        useMain(); gl.enable(gl.SCISSOR_TEST); scX = -1; boundT = null; curZ = -1;
      },
      begin() { frameNo++; subN++; frameNow = performance.now(); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.DEPTH_TEST); curZ = -1; rec3 = false; upF = 0; upMsF = 0; limHit = false; n = 0; bStart = 0; batches.length = 0; curT = null; boundT = null },
      floor(p) {
        if (lost) return;
        const mr = o.matRev(); if (mr !== matRev) { matRev = mr; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, matT); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 128, 0, gl.RGBA, gl.UNSIGNED_BYTE, u8(o.matPx)) }
        gl.useProgram(PF);
        for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i);
        gl.bindBuffer(gl.ARRAY_BUFFER, fbuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.uniform2f(UF.uRes, W, H); gl.uniform2f(UF.uP, p.x, p.y); gl.uniform2f(UF.uD, p.dx, p.dy); gl.uniform2f(UF.uA, p.ax, p.ay);
        gl.uniform1f(UF.uMid, p.mid); gl.uniform1f(UF.uExp, p.exposure); gl.uniform1f(UF.uRaise, p.raise);
        if (p.d3) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clearDepth(1); gl.clearStencil(0); gl.clear(gl.DEPTH_BUFFER_BIT | (hasStencil ? gl.STENCIL_BUFFER_BIT : 0)) }   // 3D frame: the floor goes into the depth buffer too
        gl.uniform1i(UF.uFloor, 1); gl.uniform1i(UF.uLane, 2); gl.uniform1i(UF.uCe0, 3); gl.uniform1i(UF.uCe1, 4); gl.uniform1i(UF.uMat, 5); gl.uniform1i(UF.uLG, 6);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.SCISSOR_TEST);
        useMain(); scX = -1; n = 0; bStart = 0; batches.length = 0; curT = null; boundT = null;
      },
      end() { submit(); gl.disable(gl.DEPTH_TEST); gl.depthMask(true) }
    };
  }
  window.xvGL = { create };
})();
