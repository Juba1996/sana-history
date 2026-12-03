'use strict';
/* Turkestan materials: every texture is painted procedurally on a canvas (no downloads),
   the same approach as the Astana reference. UVs are in metres, so `tex(c, m)` = tile size in metres. */
(() => {
  const S = window.SANA3D, K = S.kit, {T, cv, tex, speckle, shade, rand, R, pick} = K;

  function noiseFill(g, w, h, base, spots, n, a0, a1, r0, r1) { g.fillStyle = base; g.fillRect(0, 0, w, h); speckle(g, w, h, n, spots, a0, a1, r0, r1); }

  /* fired buff brick, Timurid square-ish bricks with thick light mortar */
  function brickCanvas(base = '#c99f72', mortar = '#e3cfaa', rough = false) {
    const W = 256, c = cv(W), g = c.getContext('2d');
    g.fillStyle = mortar; g.fillRect(0, 0, W, W);
    const bh = 16, bw = 58;
    for (let y = 0, row = 0; y < W; y += bh, row++) {
      for (let x = (row % 2) * -bw / 2; x < W; x += bw) {
        g.fillStyle = shade(base, .82 + rand() * .3 - (rough && rand() < .1 ? .25 : 0));
        g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        if (rough && rand() < .25) { g.fillStyle = 'rgba(60,40,25,.25)'; g.fillRect(x + 2 + rand() * 30, y + 3, 6 + rand() * 12, bh - 6); }
      }
    }
    speckle(g, W, W, 900, ['#6b4a2f', '#f1dfbf', '#8d6a48'], .04, .12, .5, 2);
    return c;
  }
  /* glazed mosaic (girikh): lattice of 8-pointed stars and crosses in cobalt, turquoise and white over brick */
  function girikhCanvas() {
    const W = 256, c = cv(W), g = c.getContext('2d');
    g.drawImage(brickCanvas('#c39a6c', '#dcc7a2'), 0, 0);
    const star = (cx, cy, r, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + Math.PI / 8, rr = i % 2 ? r * .62 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill(); };
    const cells = 2, s = W / cells;
    for (let i = 0; i <= cells; i++) for (let j = 0; j <= cells; j++) {
      const cx = i * s, cy = j * s;
      star(cx, cy, s * .42, '#1d3f8f'); star(cx, cy, s * .3, '#2aa6b5'); star(cx, cy, s * .14, '#f2ede0');
      const mx = cx + s / 2, my = cy + s / 2;
      g.fillStyle = '#1d3f8f'; g.save(); g.translate(mx, my); g.rotate(Math.PI / 4); g.fillRect(-s * .2, -s * .2, s * .4, s * .4); g.restore();
      g.fillStyle = '#d9c9a0'; g.save(); g.translate(mx, my); g.rotate(Math.PI / 4); g.fillRect(-s * .1, -s * .1, s * .2, s * .2); g.restore();
    }
    g.strokeStyle = 'rgba(242,237,224,.9)'; g.lineWidth = 3;
    for (let i = 0; i <= cells; i++) for (let j = 0; j <= cells; j++) { g.beginPath(); g.moveTo(i * s - s / 2, j * s); g.lineTo(i * s + s / 2, j * s); g.moveTo(i * s, j * s - s / 2); g.lineTo(i * s, j * s + s / 2); g.stroke(); }
    speckle(g, W, W, 500, ['#000', '#fff'], .02, .06, .5, 2);
    return c;
  }
  /* epigraphic frieze, stylised as square-kufic-like blocks (decorative, not a real text) */
  function bandCanvas() {
    const W = 512, H = 128, c = cv(W, H), g = c.getContext('2d');
    g.fillStyle = '#1b357c'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#f0e7d2'; g.fillRect(0, 6, W, 5); g.fillRect(0, H - 11, W, 5);
    g.fillStyle = '#2bb0bd'; g.fillRect(0, 14, W, 3); g.fillRect(0, H - 17, W, 3);
    for (let x = 6; x < W; x += 22) {
      const h = 30 + Math.floor(rand() * 4) * 12; g.fillStyle = '#f0e7d2';
      g.fillRect(x, H - 24 - h, 7, h);
      if (rand() < .6) g.fillRect(x, H - 24 - h, 16, 6);
      if (rand() < .5) g.fillRect(x + 9, H - 36, 7, 12);
      g.fillStyle = '#2bb0bd'; if (rand() < .4) g.fillRect(x + 10, 26 + rand() * 20, 6, 6);
    }
    return c;
  }
  /* turquoise-green glazed dome tiles with a golden hexagon net */
  function domeCanvas() {
    const W = 128, c = cv(W), g = c.getContext('2d');
    g.fillStyle = '#2f9e9a'; g.fillRect(0, 0, W, W);
    speckle(g, W, W, 260, ['#3ec0b6', '#237f80', '#59cfc2'], .2, .5, 2, 6);
    g.strokeStyle = '#d6b45a'; g.lineWidth = 3;
    const r = W / 4;
    for (let row = -1; row < 5; row++) for (let col = -1; col < 4; col++) {
      const cx = col * r * 1.5 * 1.155 + (row % 2) * r * .87, cy = row * r * .87 * 1.2;
      g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2; g.lineTo(cx + Math.cos(a) * r * .55, cy + Math.sin(a) * r * .55); } g.stroke();
    }
    return c;
  }
  function drumCanvas() {
    const W = 256, H = 128, c = cv(W, H), g = c.getContext('2d');
    g.fillStyle = '#c69b6c'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#1d3f8f'; g.fillRect(0, 16, W, H - 32);
    for (let x = 0; x < W; x += 32) {
      g.fillStyle = '#2aa6b5'; g.beginPath(); g.moveTo(x + 16, 22); g.lineTo(x + 30, 64); g.lineTo(x + 16, 106); g.lineTo(x + 2, 64); g.closePath(); g.fill();
      g.fillStyle = '#f2ede0'; g.beginPath(); g.moveTo(x + 16, 44); g.lineTo(x + 24, 64); g.lineTo(x + 16, 84); g.lineTo(x + 8, 64); g.closePath(); g.fill();
    }
    g.fillStyle = '#f2ede0'; g.fillRect(0, 12, W, 4); g.fillRect(0, H - 16, W, 4);
    return c;
  }
  /* sun-dried earth plaster (saman): ochre with straw specks and fine cracks */
  function adobeCanvas(base = '#cfb08a') {
    const W = 256, c = cv(W), g = c.getContext('2d');
    noiseFill(g, W, W, base, ['#b8946c', '#dcc39f', '#a88258', '#e6d2b0'], 1400, .05, .2, 2, 12);
    g.strokeStyle = 'rgba(160,128,80,.55)'; g.lineWidth = 1;
    for (let i = 0; i < 160; i++) { const x = rand() * W, y = rand() * W, a = rand() * 6.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 2); g.stroke(); }
    g.strokeStyle = 'rgba(90,65,40,.28)';
    for (let i = 0; i < 14; i++) { let x = rand() * W, y = rand() * W; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += R(-10, 10); y += R(2, 14); g.lineTo(x, y); } g.stroke(); }
    return c;
  }
  /* raw mud-brick masonry (fortress walls) */
  function mudbrickCanvas() {
    const W = 256, c = cv(W), g = c.getContext('2d');
    noiseFill(g, W, W, '#bf9d74', ['#a8845c', '#d2b48d'], 600, .06, .2, 2, 10);
    const bh = 26, bw = 64;
    for (let y = 0, row = 0; y < W; y += bh, row++) for (let x = (row % 2) * -bw / 2; x < W; x += bw) {
      g.strokeStyle = 'rgba(110,80,50,.35)'; g.lineWidth = 2; g.strokeRect(x + 1 + R(-1, 1), y + 1, bw - 2, bh - 2);
      g.fillStyle = `rgba(${rand() < .5 ? '255,240,210' : '90,60,35'},${.04 + rand() * .07})`; g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
    }
    speckle(g, W, W, 300, ['#8a6640'], .08, .2, 1, 3);
    return c;
  }
  function roofCanvas() {
    const W = 128, c = cv(W), g = c.getContext('2d');
    noiseFill(g, W, W, '#a88a66', ['#94764f', '#bba07c', '#7f6444'], 700, .08, .25, 1, 6);
    g.strokeStyle = 'rgba(220,200,150,.4)'; for (let i = 0; i < 120; i++) { const x = rand() * W, y = rand() * W; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-5, 5), y + R(-5, 5)); g.stroke(); }
    return c;
  }
  function woodCanvas(base = '#7a5636') {
    const W = 128, c = cv(W), g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${rand() < .5 ? '40,25,12' : '170,130,90'},${.15 + rand() * .2})`; g.lineWidth = 1 + rand() * 2; const x = rand() * W; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + R(-6, 6), W * .3, x + R(-6, 6), W * .7, x + R(-4, 4), W); g.stroke(); }
    return c;
  }
  /* carved double door: panels with geometric rosettes (Central-Asian carved wood) */
  function doorCanvas() {
    const W = 128, H = 256, c = cv(W, H), g = c.getContext('2d');
    g.drawImage(woodCanvas('#6a4527'), 0, 0, W, H);
    g.strokeStyle = 'rgba(30,18,8,.75)'; g.lineWidth = 3;
    for (const x of [6, 66]) for (let y = 10; y < H - 20; y += 60) {
      g.strokeRect(x, y, 56, 52);
      g.beginPath(); g.arc(x + 28, y + 26, 16, 0, 7); g.stroke();
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.beginPath(); g.moveTo(x + 28, y + 26); g.lineTo(x + 28 + Math.cos(a) * 16, y + 26 + Math.sin(a) * 16); g.stroke(); }
    }
    g.fillStyle = 'rgba(30,18,8,.8)'; g.fillRect(62, 0, 4, H);
    g.fillStyle = '#b48a3c'; g.beginPath(); g.arc(56, H / 2, 4, 0, 7); g.arc(72, H / 2, 4, 0, 7); g.fill();
    return c;
  }
  function groundCanvas(base = '#c7ad86') {
    const W = 512, c = cv(W), g = c.getContext('2d');
    noiseFill(g, W, W, base, ['#b59a72', '#d6bf99', '#a98d67', '#8f7a5a', '#a2a070'], 3200, .04, .16, 2, 18);
    speckle(g, W, W, 900, ['#6e5c44', '#e9dcc0'], .1, .3, .6, 1.6);
    return c;
  }
  function grassCanvas() {
    const W = 256, c = cv(W), g = c.getContext('2d');
    noiseFill(g, W, W, '#8f9a5a', ['#7c8a48', '#a3a865', '#6c7a3c', '#b4a774'], 1800, .08, .25, 2, 10);
    g.strokeStyle = 'rgba(70,90,40,.35)'; for (let i = 0; i < 700; i++) { const x = rand() * W, y = rand() * W; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-1, 1), y - R(2, 5)); g.stroke(); }
    return c;
  }
  function fieldCanvas(a, b, rows = 16) {
    const W = 256, c = cv(W), g = c.getContext('2d');
    g.fillStyle = '#9b8158'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < rows; i++) { const y = i * W / rows; g.fillStyle = a; g.fillRect(0, y + 2, W, W / rows * .62); speckle(g, W, 0, 0, [b]); }
    speckle(g, W, W, 1800, [a, b, shade(a, 1.2)], .2, .5, 1, 3);
    return c;
  }
  function stripeCanvas(c1, c2, w = 16) {
    const W = 128, c = cv(W), g = c.getContext('2d');
    for (let x = 0; x < W; x += w * 2) { g.fillStyle = c1; g.fillRect(x, 0, w, W); g.fillStyle = c2; g.fillRect(x + w, 0, w, W); }
    speckle(g, W, W, 200, ['#000', '#fff'], .03, .08, 1, 3);
    return c;
  }
  /* white felt of a yurt with a red ornamental band (v≈0.58) */
  function feltCanvas() {
    const W = 256, c = cv(W), g = c.getContext('2d');
    noiseFill(g, W, W, '#ece4d3', ['#d9cfba', '#f7f1e4', '#cfc3aa'], 900, .1, .3, 2, 9);
    g.fillStyle = '#9a2f25'; g.fillRect(0, W * .36, W, 16);
    g.fillStyle = '#ece4d3'; for (let x = 0; x < W; x += 32) { g.beginPath(); g.arc(x + 16, W * .36 + 8, 5, 0, 7); g.fill(); }
    g.fillStyle = '#5a3b26'; g.fillRect(0, W * .36 - 3, W, 2); g.fillRect(0, W * .36 + 17, W, 2);
    return c;
  }
  function carpetCanvas() {
    const W = 128, c = cv(W), g = c.getContext('2d');
    g.fillStyle = '#8a2a22'; g.fillRect(0, 0, W, W);
    g.strokeStyle = '#e1c27a'; g.lineWidth = 6; g.strokeRect(8, 8, W - 16, W - 16);
    g.fillStyle = '#1f3a6a'; g.beginPath(); g.moveTo(W / 2, 24); g.lineTo(W - 24, W / 2); g.lineTo(W / 2, W - 24); g.lineTo(24, W / 2); g.closePath(); g.fill();
    g.fillStyle = '#e1c27a'; g.beginPath(); g.arc(W / 2, W / 2, 10, 0, 7); g.fill();
    return c;
  }

  S.turkestanMaterials = function () {
    /* colours are authored in sRGB; the renderer works in linear space */
    const lin = extra => { const e = Object.assign({}, extra); for (const k of ['color', 'emissive']) if (e[k] != null) e[k] = new T.Color(e[k]).convertSRGBToLinear(); return e; };
    const std = (map, extra = {}) => new T.MeshStandardMaterial(Object.assign({map, roughness: .9, metalness: 0, vertexColors: true}, lin(extra)));
    const col = (color, extra = {}) => new T.MeshStandardMaterial(Object.assign({roughness: .85, metalness: 0, vertexColors: true}, lin(Object.assign({color}, extra))));
    const domeT = new T.CanvasTexture(domeCanvas()); domeT.wrapS = domeT.wrapT = T.RepeatWrapping; domeT.repeat.set(16, 5); domeT.encoding = T.sRGBEncoding; domeT.anisotropy = S.maxAniso || 4;
    const drumT = tex(drumCanvas(), [4, 3]);
    const brickDomeT = new T.CanvasTexture(brickCanvas('#c49a6d', '#dac39c')); brickDomeT.wrapS = brickDomeT.wrapT = T.RepeatWrapping; brickDomeT.repeat.set(36, 9); brickDomeT.encoding = T.sRGBEncoding;
    const feltT = new T.CanvasTexture(feltCanvas()); feltT.wrapS = feltT.wrapT = T.RepeatWrapping; feltT.repeat.set(4, 1); feltT.encoding = T.sRGBEncoding;
    const doorT = new T.CanvasTexture(doorCanvas()); doorT.encoding = T.sRGBEncoding;
    const M = {
      brick: std(tex(brickCanvas(), 1.4), {roughness: .88}),
      brickRough: std(tex(brickCanvas('#b8916a', '#cdb894', true), 1.6), {roughness: .95}),
      girikh: std(tex(girikhCanvas(), 3.2), {roughness: .45, metalness: .05}),
      band: std(tex(bandCanvas(), [5, 1.25]), {roughness: .4}),
      domeTile: std(domeT, {roughness: .32, metalness: .1}),
      drumTile: std(drumT, {roughness: .4}),
      brickDome: std(brickDomeT, {roughness: .9}),
      ganch: col(0xd8ccb2, {roughness: .95, side: T.DoubleSide, envMapIntensity: .25}),
      shadow: col(0x2a1f17, {roughness: 1}),
      windowGlow: col(0xffe0a8, {emissive: new T.Color(0xffd59a), emissiveIntensity: .9}),
      adobe: std(tex(adobeCanvas(), 2.4)),
      adobeLight: std(tex(adobeCanvas('#dcc3a0'), 2.4)),
      mudbrick: std(tex(mudbrickCanvas(), 2.2)),
      roof: std(tex(roofCanvas(), 3)),
      wood: std(tex(woodCanvas(), [.6, 2])),
      woodDark: std(tex(woodCanvas('#4f3420'), [.6, 2])),
      door: std(doorT, {roughness: .7}),
      reed: std(tex(stripeCanvas('#b59a62', '#9f8550', 4), [1, 1]), {side: T.DoubleSide}),
      awningRed: std(tex(stripeCanvas('#a8342a', '#e8d9b8', 12), 1.6), {side: T.DoubleSide}),
      awningBlue: std(tex(stripeCanvas('#2a4a86', '#e8dfc8', 10), 1.6), {side: T.DoubleSide}),
      awningOchre: std(tex(stripeCanvas('#c48a2c', '#5a3a22', 14), 1.6), {side: T.DoubleSide}),
      canvas: col(0xe6dcc6, {side: T.DoubleSide}),
      felt: std(feltT, {side: T.DoubleSide}),
      feltRoof: col(0xe2d8c3, {side: T.DoubleSide}),
      carpet: std(tex(carpetCanvas(), 1.4)),
      bronze: col(0x8c6a3a, {roughness: .38, metalness: .85}),
      iron: col(0x3d3a37, {roughness: .5, metalness: .7}),
      ember: col(0xff7a2a, {emissive: new T.Color(0xff5a10), emissiveIntensity: 1.6}),
      water: new T.MeshStandardMaterial({color: 0x4f7f86, roughness: .12, metalness: .3, vertexColors: true}),
      stone: col(0xb9a991, {roughness: .9}),
      ground: std(tex(groundCanvas(), 7), {roughness: 1}),
      street: std(tex(groundCanvas('#d3bb93'), 6), {roughness: 1}),
      grass: std(tex(grassCanvas(), 5), {roughness: 1}),
      fieldGreen: std(tex(fieldCanvas('#7f9a46', '#617a35'), [8, 8]), {roughness: 1}),
      fieldGold: std(tex(fieldCanvas('#cfae5a', '#b08f3e'), [8, 8]), {roughness: 1}),
      fieldMelon: std(tex(fieldCanvas('#7d8f4a', '#c9b05a', 10), [10, 10]), {roughness: 1}),
      goods: col(0xffffff, {roughness: .75}),
      cloth: col(0xffffff, {roughness: .9}),
      hay: col(0xcfb06a, {roughness: 1}),
      crown: col(0xffffff, {roughness: .85, flatShading: true}),
      trunk: col(0x6e5238, {roughness: .9})
    };
    for (const k of ['ground', 'street', 'grass', 'fieldGreen', 'fieldGold', 'fieldMelon']) { M[k].polygonOffset = true; M[k].polygonOffsetFactor = k === 'ground' ? 2 : -1; M[k].polygonOffsetUnits = k === 'ground' ? 2 : -2; }
    M.water.polygonOffset = true; M.water.polygonOffsetFactor = -2; M.water.polygonOffsetUnits = -3;
    /* thin panels laid a few cm over a wall (window shadows, doors, tiles, friezes): pull them toward the
       camera in depth so they never z-fight with the wall behind — that was the black/white flicker on
       houses seen from the air */
    for (const k of ['shadow', 'door', 'girikh', 'band', 'windowGlow', 'carpet']) { M[k].polygonOffset = true; M[k].polygonOffsetFactor = -1.5; M[k].polygonOffsetUnits = -6; }
    /* double-sided thin interior plaster: cast from the back faces only (no self-shadow acne inside the hall) */
    M.ganch.shadowSide = T.BackSide;
    /* matte surfaces: keep the painted environment from washing them out */
    for (const k in M) if (M[k].metalness < .3) M[k].envMapIntensity = .5;
    return M;
  };
})();
