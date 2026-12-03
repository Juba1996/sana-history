'use strict';
/* Otrar materials. The common palette (adobe, mud brick, wood, ground, fields, water, felt …) is shared with
   Turkestan (cities/turkestan/textures.js must be loaded first); here we add what makes pre-Mongol Otrar look
   different: Karakhanid fired brick with patterned brickwork, carved terracotta, layered pakhsa walls,
   the loess slopes of the city mound and the dark felt of the Mongol camp. All painted procedurally. */
(() => {
  const S = window.SANA3D, K = S.kit, {T, cv, tex, speckle, shade, rand, R} = K;

  /* Karakhanid fired brick: square-ish, warm pink-buff, thin dark joints */
  function karBrick(base = '#c48d66', mortar = '#d9b791') {
    const W = 256, c = cv(W), g = c.getContext('2d');
    g.fillStyle = mortar; g.fillRect(0, 0, W, W);
    const bh = 14, bw = 30;
    for (let y = 0, row = 0; y < W; y += bh, row++) for (let x = (row % 2) * -bw / 2; x < W; x += bw) {
      g.fillStyle = shade(base, .84 + rand() * .28); g.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
    }
    speckle(g, W, W, 900, ['#6a4128', '#ecd2b0', '#8c5b3c'], .04, .12, .5, 2);
    return c;
  }
  /* patterned brickwork band (Burana / Kalyan style): rows of bricks set on edge, chevrons and lozenges in relief */
  function brickOrn() {
    const W = 256, c = cv(W), g = c.getContext('2d');
    g.drawImage(karBrick('#c99268', '#e0c19a'), 0, 0);
    const shadow = 'rgba(70,40,22,.55)', light = 'rgba(255,236,206,.35)';
    /* chevron band */
    for (let x = 0; x < W; x += 32) for (const [y0, dir] of [[20, 1], [212, -1]]) {
      g.fillStyle = shadow; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + 16, y0 + 14 * dir); g.lineTo(x + 32, y0); g.lineTo(x + 32, y0 + 6 * dir); g.lineTo(x + 16, y0 + 20 * dir); g.lineTo(x, y0 + 6 * dir); g.closePath(); g.fill();
    }
    /* lozenge lattice in the middle */
    for (let x = -32; x < W + 32; x += 32) for (let y = 64; y < 196; y += 32) {
      const ox = ((y / 32) % 2) * 16;
      g.strokeStyle = shadow; g.lineWidth = 4; g.beginPath(); g.moveTo(x + ox, y); g.lineTo(x + ox + 16, y + 16); g.lineTo(x + ox, y + 32); g.lineTo(x + ox - 16, y + 16); g.closePath(); g.stroke();
      g.strokeStyle = light; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + ox, y + 2); g.lineTo(x + ox + 14, y + 16); g.stroke();
      g.fillStyle = shadow; g.fillRect(x + ox - 3, y + 13, 6, 6);
    }
    g.fillStyle = shadow; g.fillRect(0, 50, W, 5); g.fillRect(0, 200, W, 5);
    g.fillStyle = light; g.fillRect(0, 48, W, 2); g.fillRect(0, 198, W, 2);
    return c;
  }
  /* carved terracotta panel: interlaced rosettes */
  function terracotta() {
    const W = 256, c = cv(W), g = c.getContext('2d');
    g.fillStyle = '#b8794f'; g.fillRect(0, 0, W, W);
    speckle(g, W, W, 600, ['#9a5f3b', '#d29a6e'], .1, .25, 1, 4);
    /* two large interlaced rosettes per tile, a lozenge net between them */
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const cx = 64 + i * 128, cy = 64 + j * 128;
      g.strokeStyle = 'rgba(70,35,18,.65)'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, 50, 0, 7); g.stroke();
      g.lineWidth = 4; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24, 22, 0, 7); g.stroke(); }
      g.fillStyle = 'rgba(70,35,18,.55)'; g.beginPath(); g.arc(cx, cy, 7, 0, 7); g.fill();
      g.strokeStyle = 'rgba(245,205,165,.32)'; g.lineWidth = 2; g.beginPath(); g.arc(cx - 2, cy - 2, 50, 3.4, 5.4); g.stroke();
    }
    g.strokeStyle = 'rgba(70,35,18,.45)'; g.lineWidth = 3;
    for (const [x, y] of [[128, 0], [0, 128], [128, 128], [256, 128], [128, 256]]) { g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 14, y); g.lineTo(x, y + 14); g.lineTo(x - 14, y); g.closePath(); g.stroke(); }
    return c;
  }
  /* pakhsa: rammed clay in horizontal courses (each ~0.8 m), with erosion runnels */
  function pakhsa() {
    const W = 256, c = cv(W), g = c.getContext('2d');
    g.fillStyle = '#c4a47c'; g.fillRect(0, 0, W, W);
    for (let y = 0; y < W; y += 64) {
      g.fillStyle = shade('#c4a47c', .92 + rand() * .14); g.fillRect(0, y, W, 60);
      g.fillStyle = 'rgba(95,68,42,.35)'; g.fillRect(0, y + 60, W, 4);
      g.fillStyle = 'rgba(255,240,210,.18)'; g.fillRect(0, y, W, 2);
    }
    speckle(g, W, W, 1300, ['#a8875f', '#dcc29c', '#8f7050'], .05, .18, 1, 7);
    g.strokeStyle = 'rgba(100,72,45,.22)'; g.lineWidth = 2;
    for (let i = 0; i < 22; i++) { let x = rand() * W, y = rand() * W * .5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += R(-3, 3); y += R(6, 14); g.lineTo(x, y); } g.stroke(); }
    return c;
  }
  /* loess of the mound slopes: pale earth, eroded gullies, a few grass tufts */
  function loess() {
    const W = 512, c = cv(W), g = c.getContext('2d');
    g.fillStyle = '#b48f66'; g.fillRect(0, 0, W, W);
    speckle(g, W, W, 3000, ['#a37e56', '#c9a97f', '#957350', '#8f8458'], .06, .2, 2, 16);
    g.strokeStyle = 'rgba(96,68,40,.35)'; g.lineWidth = 3;
    for (let i = 0; i < 40; i++) { let x = rand() * W, y = 0; g.beginPath(); g.moveTo(x, y); while (y < W) { x += R(-6, 6); y += R(10, 24); g.lineTo(x, y); } g.stroke(); }
    speckle(g, W, W, 260, ['#7d8a4a', '#94985a'], .25, .5, 2, 5);
    return c;
  }
  /* dark grey-brown felt of the Mongol campaign yurts, with a lighter binding band */
  function feltDark() {
    const W = 256, c = cv(W), g = c.getContext('2d');
    g.fillStyle = '#7a6c5c'; g.fillRect(0, 0, W, W);
    speckle(g, W, W, 1400, ['#6a5c4c', '#8c7e6c', '#5c5044'], .1, .3, 2, 9);
    g.fillStyle = '#b9a98f'; g.fillRect(0, W * .4, W, 10); g.fillStyle = '#4a3c30'; g.fillRect(0, W * .4 + 10, W, 3);
    return c;
  }
  /* book spines on a shelf: leather bindings in rows */
  function booksCanvas() {
    const W = 256, H = 128, c = cv(W, H), g = c.getContext('2d');
    g.fillStyle = '#3a2516'; g.fillRect(0, 0, W, H);
    for (let row = 0; row < 2; row++) {
      let x = 2; const y0 = row * 64 + 6;
      while (x < W - 4) {
        const w = 6 + rand() * 10, h = 40 + rand() * 16;
        g.fillStyle = ['#7a2a1e', '#5a3a1e', '#2a4060', '#6a5a2a', '#3e5a34', '#8a6a3a', '#4a2a30'][Math.floor(rand() * 7)];
        g.fillRect(x, y0 + 56 - h, w, h);
        g.fillStyle = 'rgba(230,190,110,.55)'; g.fillRect(x + 1, y0 + 56 - h + 6, w - 2, 2); g.fillRect(x + 1, y0 + 56 - 10, w - 2, 2);
        x += w + 1;
      }
      g.fillStyle = '#5a3b22'; g.fillRect(0, y0 + 56, W, 6);
    }
    return c;
  }

  S.otrarMaterials = function () {
    const M = S.turkestanMaterials();
    const lin = c => new T.Color(c).convertSRGBToLinear();
    const std = (map, extra = {}) => new T.MeshStandardMaterial(Object.assign({map, roughness: .9, metalness: 0, vertexColors: true, envMapIntensity: .5}, extra));
    Object.assign(M, {
      karBrick: std(tex(karBrick(), 1.2), {roughness: .86}),
      brickOrn: std(tex(brickOrn(), [2.4, 2.4]), {roughness: .84}),
      terracotta: std(tex(terracotta(), 1.8), {roughness: .8}),
      pakhsa: std(tex(pakhsa(), [3.2, 3.2])),
      loess: std(tex(loess(), 9), {roughness: 1}),
      feltDark: std((() => { const t = new T.CanvasTexture(feltDark()); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 1); t.encoding = T.sRGBEncoding; return t; })(), {side: T.DoubleSide}),
      feltDarkRoof: new T.MeshStandardMaterial({color: lin(0x6e6152), roughness: .95, side: T.DoubleSide, vertexColors: true, envMapIntensity: .5}),
      books: std((() => { const t = new T.CanvasTexture(booksCanvas()); t.encoding = T.sRGBEncoding; t.anisotropy = S.maxAniso || 4; return t; })(), {roughness: .75}),
      lampGlow: new T.MeshStandardMaterial({color: lin(0xffe2a8), emissive: lin(0xffb860), emissiveIntensity: 1.4, vertexColors: true}),
      banner: new T.MeshStandardMaterial({color: lin(0xf0ebe0), roughness: .9, side: T.DoubleSide, vertexColors: true, envMapIntensity: .5}),
      stoneAmmo: new T.MeshStandardMaterial({color: lin(0x9a8f80), roughness: .95, flatShading: true, vertexColors: true, envMapIntensity: .5})
    });
    /* thin panels laid over walls: keep them in front in depth (no z-fighting from far away) */
    for (const k of ['terracotta', 'books']) { M[k].polygonOffset = true; M[k].polygonOffsetFactor = -1.5; M[k].polygonOffsetUnits = -6; }
    M.loess.polygonOffset = true; M.loess.polygonOffsetFactor = 1; M.loess.polygonOffsetUnits = 1;
    return M;
  };
})();
