'use strict';
/* Otrar layout, autumn 1219: the shahristan on its mound with the citadel, the rabad around it, the potters,
   the caravanserai, the Arys with its fields and tugai woods, the mausoleum of Arystan Bab, and the Mongol camp
   to the north. Produces geometry, colliders, props, NPC anchors, a street graph and the map layers. */
(() => {
  const S = window.SANA3D, K = S.kit, {T, box, R, rand, pick} = K;
  const H = 5, HC = 11;
  const TOP = [-180, 180, -150, 150], TOE = [-190, 190, -160, 160];

  /* streets on the mound and on the plain: [x0, z0, x1, z1, width]; also the walkers' graph */
  const IN_STREETS = [[0, -146, 0, 146, 7], [-176, 0, 176, 0, 7], [-170, -90, 170, -90, 5], [-100, -140, -100, 140, 5], [80, -140, 80, 0, 5], [140, -140, 140, 0, 4], [-170, 40, 0, 40, 5], [0, 80, 53, 80, 6]];
  const OUT_STREETS = [[0, 146, 0, 330, 7], [0, -146, 0, -300, 6], [176, 0, 500, 0, 6], [-176, 0, -330, 0, 6],
    [-215, -185, 215, -185, 6], [215, -185, 215, 185, 6], [-215, 185, 215, 185, 6], [-215, -185, -215, 185, 6], [0, 256, 64, 256, 5]];
  const OUT_ROADS = [[0, 330, 0, 940, 7], [0, -300, 0, -820, 6], [500, 0, 860, 0, 6], [-330, 0, -860, 0, 6], [440, 0, 440, 120, 4]];
  const RIVER = {w: 30, pts: [[-900, 470], [-620, 452], [-420, 462], [-220, 446], [-60, 432], [0, 430], [120, 440], [300, 428], [520, 446], [900, 432]]};
  const RESERVED_IN = [[-66, -2, -64, -18], [-134, -104, -52, -32], [-96, -64, -62, -22], [-136, -106, 50, 72], [-72, 14, 62, 142], [97, 123, -125, -99], [48, 172, 18, 140]];

  const inRect = (x, z, r, m = 0) => x > r[0] - m && x < r[1] + m && z > r[2] - m && z < r[3] + m;
  const rectHits = (a, r, m = 0) => a[1] > r[0] - m && a[0] < r[1] + m && a[3] > r[2] - m && a[2] < r[3] + m;
  const streetRect = s => [Math.min(s[0], s[2]) - s[4] / 2, Math.max(s[0], s[2]) + s[4] / 2, Math.min(s[1], s[3]) - s[4] / 2, Math.max(s[1], s[3]) + s[4] / 2];
  const clip = (r, c) => [Math.max(r[0], c[0]), Math.min(r[1], c[1]), Math.max(r[2], c[2]), Math.min(r[3], c[3])];
  /* distance from (x, z) to the river centre line */
  function riverDist(x, z) {
    let best = 1e9; const P = RIVER.pts;
    for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
    return best;
  }
  /* smooth strip along a polyline (river water, its sandy banks) */
  function strip(pts, w, y) {
    const P = [], U = [], I = []; let along = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i], [px, pz] = pts[Math.max(0, i - 1)], [nx, nz] = pts[Math.min(pts.length - 1, i + 1)];
      let tx = nx - px, tz = nz - pz; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      if (i) along += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
      P.push(x - tz * w / 2, y, z + tx * w / 2, x + tz * w / 2, y, z - tx * w / 2); U.push(0, along, w, along);
      if (i) { const k = (i - 1) * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { I.reverse(); g.setIndex(I); g.computeVertexNormals(); }
    return g;
  }

  S.buildOtrar = function (engine) {
    const scene = engine.scene, M = S.otrarMaterials(), C = new K.Colliders(10), CK = S.cityKit, AR = S.otrarArchitecture;
    const FLAT = 420, B = new K.Batcher(96, {street: FLAT, grass: FLAT, fieldGreen: FLAT, fieldGold: FLAT, fieldMelon: FLAT, water: FLAT, loess: 600, ground: 600});
    const ctx = {B, C, M, PROPS: [], SPOTS: {}, EMIT: [], TREES: [], lights: [], map: {blocks: [], fields: [], water: [], roads: [], walls: [], landmarks: [], yurts: [], mounds: []}};

    /* ---- ground plane ---- */
    const gg = new T.PlaneGeometry(3200, 3200, 1, 1); gg.rotateX(-Math.PI / 2);
    { const uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3200, uv.getY(i) * 3200); }
    gg.setAttribute('color', new T.Float32BufferAttribute(new Array(gg.attributes.position.count * 3).fill(1), 3));
    const ground = new T.Mesh(gg, M.ground); ground.receiveShadow = true; scene.add(ground);
    const flat = (key, x0, x1, z0, z1, y = .02) => { if (x1 - x0 < .2 || z1 - z0 < .2) return; const g = new T.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) + x0, uv.getY(i) * (z1 - z0) - z1); B.add(key, g, (x0 + x1) / 2, y, (z0 + z1) / 2); };

    /* ---- the mounds: shahristan (5 m) and citadel (11 m) ---- */
    AR.mound(ctx, TOP, 0, H, 10, {mapColor: 'rgba(176,140,98,.45)'});
    for (const [x, zt, ze, along] of [[0, 150, 160, false], [0, -150, -160, false], [0, 180, 190, true], [0, -180, -190, true]]) AR.ramp(ctx, x, zt, ze, H, 0, 8, along);

    /* ---- streets ---- */
    IN_STREETS.forEach(s => { const r = clip(streetRect(s), TOP); flat('street', r[0], r[1], r[2], r[3], H + .015); });
    OUT_STREETS.concat(OUT_ROADS).forEach(s => {
      const r = streetRect(s);
      /* keep plain-level streets off the mound and its slope (only the ramps climb it) */
      if (rectHits(r, TOE)) {
        if (r[3] > TOE[3]) flat('street', r[0], r[1], Math.max(r[2], TOE[3]), r[3], .015);
        if (r[2] < TOE[2]) flat('street', r[0], r[1], r[2], Math.min(r[3], TOE[2]), .015);
        if (r[1] > TOE[1]) flat('street', Math.max(r[0], TOE[1]), r[1], r[2], r[3], .015);
        if (r[0] < TOE[0]) flat('street', r[0], Math.min(r[1], TOE[0]), r[2], r[3], .015);
      } else flat('street', r[0], r[1], r[2], r[3], .015);
    });
    flat('street', -66, -2, -64, -20, H + .012); /* the mosque plaza */
    flat('street', 440, 458, 116, 124, .015);
    ctx.map.roads.push(...OUT_ROADS); ctx.map.outRoads = OUT_ROADS;

    /* ---- landmarks ---- */
    AR.cityWall(ctx, [-176, 176, -146, 146], {t: 3.6, h: 7.5, key: 'pakhsa', y: H, towerR: 3.6, spacing: 36, gateTower: 4.4,
      gates: [{side: 's', at: 0, w: 6}, {side: 'n', at: 0, w: 6}, {side: 'e', at: 0, w: 6}, {side: 'w', at: 0, w: 6}]});
    AR.citadel(ctx, H, HC); AR.mosque(ctx, H); AR.library(ctx, H); AR.bath(ctx, H); AR.bazaar(ctx, H);
    AR.potters(ctx); AR.caravanserai(ctx); AR.arystanBab(ctx); AR.siegeCamp(ctx);

    /* madrasa garden between the library and the mosque: a pool and old trees */
    { const P = new (S.turkestanArchitecture.Place)(ctx, -80, -42, 0, H);
      P.box('stone', 7, .45, 5, 0, 0, 0); P.box('water', 6, .04, 4, 0, .43, 0); P.col(7, 5, 0, 0, .45);
      for (const [x, z] of [[-11, -14], [11, -14], [-11, 14], [11, 14], [0, -15], [0, 15]]) ctx.TREES.push({x: -80 + x, z: -42 + z, y: H, s: R(1.1, 1.35), k: pick(['elm', 'mulberry'])});
      for (const [x, z, ry] of [[-5.4, 0, Math.PI / 2], [5.4, 0, -Math.PI / 2]]) { P.box('wood', 2, .45, 3, x, 0, z); P.box('carpet', 1.7, .03, 2.6, x, .45, z); P.col(2, 3, x, z, .5); P.spot('sitter', x, z, ry); }
      flat('grass', -96, -64, -62, -22, H + .01); }

    /* ---- featured house (open courtyard, well, sufa, tashnau) ---- */
    CK.house(ctx, 110, -112, 22, 20, -Math.PI / 2, {open: true, well: true, gx: 0, tint: 0xf2e2c6, y: H});
    { const x0 = 100, x1 = 120, z0 = -123, z1 = -101, y = H;
      C.box(x0, x1, z0, z0 + .45, y + 3); C.box(x0, x1, z1 - .45, z1, y + 3); C.box(x1 - .45, x1, z0, z1, y + 3);
      C.box(x0, x0 + .45, z0, -112.8, y + 3); C.box(x0, x0 + .45, -111.2, z1, y + 3); C.box(x1 - 5.1, x1, z0, z1, y + 4.4);
      B.add('adobeLight', box(3.4, .45, 2.2), 108, y + .225, -105); C.box(106.3, 109.7, -106.1, -103.9, y + .45);      /* sufa */
      B.add('carpet', box(3, .03, 1.9), 108, y + .465, -105);
      B.add('stone', box(.9, .06, .9), 104, y + .03, -118); B.add('shadow', box(.4, .02, .4), 104, y + .07, -118);   /* tashnau */
      ctx.map.blocks.push([110, -112, 20, 22]);
      ctx.SPOTS.resident = [{x: 104, z: -108, ry: 1}, {x: 112, z: -117, ry: -1.6}]; }

    /* ---- residential quarters on the mound ---- */
    const inStreetRects = IN_STREETS.map(streetRect);
    const reservedIn = RESERVED_IN.concat(inStreetRects);
    const LIM = [-169, 169, -139, 139];
    const fitsIn = rr => rr[0] > LIM[0] && rr[1] < LIM[1] && rr[2] > LIM[2] && rr[3] < LIM[3] && !reservedIn.some(r => rectHits(rr, r, 1.2)) && C.freeRect(rr[0], rr[1], rr[2], rr[3], 1.2);
    const facing = (x, z, list) => {
      let best = 0, bd = 1e9;
      list.forEach(s => { const r = streetRect(s); const dx = Math.max(r[0] - x, 0, x - r[1]), dz = Math.max(r[2] - z, 0, z - r[3]), dd = Math.hypot(dx, dz); if (dd < bd) { bd = dd; best = Math.abs(dx) > Math.abs(dz) ? (x < r[0] ? Math.PI / 2 : -Math.PI / 2) : (z < r[2] ? 0 : Math.PI); } });
      return best;
    };
    const fill = (area, fits, list, y, gardenK = .08) => {
      for (let gx = area[0]; gx < area[1]; gx += 17) for (let gz = area[2]; gz < area[3]; gz += 16) {
        let w, d, x, z, rr, ok = false;
        for (const [w0, w1] of [[12, 15], [9, 11], [7, 8.5]]) {
          w = R(w0, w1); d = R(w0 - .5, w1 - .5);
          for (const [ox, oz] of [[0, 0], [17 - w - 1.5, 0], [0, 16 - d - 1.5], [17 - w - 1.5, 16 - d - 1.5]]) { x = gx + ox + w / 2 + R(-.6, .6); z = gz + oz + d / 2 + R(-.6, .6); rr = [x - w / 2, x + w / 2, z - d / 2, z + d / 2]; if (fits(rr)) { ok = true; break; } }
          if (ok) break;
        }
        if (!ok) continue;
        if (rand() < gardenK) { for (let i = 0; i < 5; i++) ctx.TREES.push({x: R(rr[0] + 2, rr[1] - 2), z: R(rr[2] + 2, rr[3] - 2), y, s: R(.8, 1.1), k: pick(['apricot', 'mulberry'])}); C.box(rr[0], rr[1], rr[2], rr[3], y + .1); continue; }
        const f = facing(x, z, list), sw = f % Math.PI !== 0;
        CK.house(ctx, x, z, sw ? d : w, sw ? w : d, f, {y});
      }
    };
    fill([-172, 172, -142, 142], fitsIn, IN_STREETS, H);

    /* ---- rabad: houses and orchards on the plain around the mound ---- */
    const outStreetRects = OUT_STREETS.concat(OUT_ROADS).map(streetRect);
    const RAB = [-330, 330, -200, 330], NO = [[TOE[0] - 34, TOE[1] + 34, TOE[2] - 30, TOE[3] + 30], [-300, -205, -30, 60], [62, 134, 222, 292], [-30, 30, 160, 175]];
    const fitsOut = rr => rr[0] > RAB[0] && rr[1] < RAB[1] && rr[2] > RAB[2] && rr[3] < RAB[3] && !NO.concat(outStreetRects).some(r => rectHits(r, rr, 1.5)) && C.freeRect(rr[0], rr[1], rr[2], rr[3], 1.5) && rand() < .42;
    fill([-326, 326, -196, 326], fitsOut, OUT_STREETS, 0, .2);

    /* ---- fields, canals and the Arys ---- */
    const bankG = strip(RIVER.pts, RIVER.w + 18, .012), waterG = strip(RIVER.pts, RIVER.w, .04);
    B.add('street', bankG); B.add('water', waterG);
    ctx.map.river = RIVER;
    /* wooden bridge where the south road crosses the river */
    { const P = new (S.turkestanArchitecture.Place)(ctx, 0, 430, 0, 0), L = 46;
      P.box('woodDark', 6.4, .25, L, 0, .2, 0); C.box(-3.2, 3.2, 430 - L / 2, 430 + L / 2, .45);
      for (const s of [-1, 1]) { P.box('wood', .14, .14, L, s * 3.1, 1.25, 0); for (let z = -L / 2; z <= L / 2; z += 3.8) { P.box('wood', .16, 1.1, .16, s * 3.1, .3, z); } C.box(s * 3.1 - .12, s * 3.1 + .12, 430 - L / 2, 430 + L / 2, 1.4); }
      for (const z of [-12, 0, 12]) for (const s of [-1, 1]) P.cyl('woodDark', .22, .26, 1.4, s * 2.4, -1.1, z, 8); }
    const outReserved = OUT_ROADS.concat(OUT_STREETS).map(streetRect).concat([[RAB[0] - 12, RAB[1] + 12, RAB[2] - 12, RAB[3] + 12], [-220, 320, -480, -196], [420, 520, 70, 170]]);
    const fieldKeys = ['fieldGreen', 'fieldGold', 'fieldGold', 'fieldMelon', 'grass'];
    for (let fx = -820; fx < 820; fx += R(46, 70)) for (let fz = -760; fz < 880; fz += R(40, 64)) {
      const w = R(32, 58), d = R(28, 50), rr = [fx, fx + w, fz, fz + d];
      if (Math.hypot(fx + w / 2, fz + d / 2) > 880) continue;
      if (outReserved.some(r => rectHits(rr, r, 4))) continue;
      if (riverDist(fx + w / 2, fz + d / 2) < RIVER.w / 2 + 14 + Math.max(w, d) / 2) continue;
      const k = pick(fieldKeys); flat(k, rr[0], rr[1], rr[2], rr[3], .02); ctx.map.fields.push([...rr, k]);
      if (rand() < .55) { flat('water', rr[0], rr[1], rr[3] + .8, rr[3] + 1.9, .03); ctx.map.water.push([rr[0], rr[1], rr[3] + .8, rr[3] + 1.9]); for (let t = rr[0] + 2; t < rr[1]; t += 7) if (rand() < .55) ctx.TREES.push({x: t, z: rr[3] + 3.2, s: R(.9, 1.2), k: rand() < .7 ? 'poplar' : 'mulberry'}); }
      if (k === 'fieldGold' && rand() < .65) for (let i = 0; i < 3; i++) { const hx = R(rr[0] + 3, rr[1] - 3), hz = R(rr[2] + 3, rr[3] - 3); ctx.PROPS.push({type: 'hay', x: hx, y: 0, z: hz, s: R(.8, 1.1), ry: 0, color: 0xcfae62}); C.circle(hx, hz, 1.4, 2.2); }
      if (k === 'grass' && rand() < .25) ctx.SPOTS.flocks = (ctx.SPOTS.flocks || []).concat({x: (rr[0] + rr[1]) / 2, z: (rr[2] + rr[3]) / 2, r: Math.min(w, d) / 2.6, n: 6 + Math.floor(rand() * 7)});
    }
    /* tugai woods and reeds along the river */
    const reeds = [];
    for (let i = 1; i < RIVER.pts.length; i++) {
      const [ax, az] = RIVER.pts[i - 1], [bx, bz] = RIVER.pts[i], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L;
      for (let t = 0; t < L; t += 9) for (const s of [-1, 1]) {
        const x = ax + (bx - ax) * t / L, z = az + (bz - az) * t / L;
        if (Math.abs(x) < 14) continue; /* leave the bridge approach clear */
        if (rand() < .55) ctx.TREES.push({x: x + nx * s * R(26, 44), z: z + nz * s * R(26, 44), s: R(.8, 1.25), k: pick(['poplar', 'elm', 'elm', 'mulberry'])});
        for (let k = 0; k < 6; k++) { const o = R(14.5, 22) * s; reeds.push({x: x + nx * o + R(-3, 3), z: z + nz * o + R(-3, 3), s: R(.9, 1.5), ry: rand() * 6, h: R(.5, .8)}); }
      }
    }
    /* poplar rows along the main roads and orchards in the rabad */
    for (const s of OUT_ROADS.slice(0, 4)) { const Hh = s[1] === s[3], a = Hh ? s[0] : s[1], b = Hh ? s[2] : s[3]; for (let t = a; Math.abs(t - a) < Math.abs(b - a); t += Math.sign(b - a) * 10) for (const o of [-6.5, 6.5]) { if (rand() < .18) continue; const tx = Hh ? t : s[0] + o, tz = Hh ? s[1] + o : t; if (riverDist(tx, tz) < RIVER.w / 2 + 4 || inRect(tx, tz, [-220, 320, -480, -196])) continue; ctx.TREES.push({x: tx + R(-.6, .6), z: tz + R(-.6, .6), s: R(.9, 1.2), k: 'poplar'}); } }
    ctx.SPOTS.farmer = [{x: 160, z: 520, ry: 0}, {x: -260, z: 560, ry: 1}, {x: 340, z: 340, ry: 2}, {x: -420, z: 260, ry: 0}, {x: -140, z: 380, ry: 1.2}];
    ctx.SPOTS.herder = (ctx.SPOTS.herder || []).concat({x: -380, z: 120, ry: 0});

    /* ---- far mountains: Karatau to the north-east, low hills elsewhere ---- */
    engine.mountains([
      {a0: -1.45, a1: -.15, r: 2700, h: 250, color: 0x8a8173, rough: .7, seed: 4},
      {a0: -2.2, a1: -1.3, r: 3000, h: 120, color: 0x958a7a, rough: .5, seed: 11},
      {a0: .1, a1: 3.9, r: 3300, h: 45, color: 0xa39785, rough: .4, seed: 7}
    ]);

    /* ---- commit geometry ---- */
    const meshes = B.build(scene, M, {ground: {cast: false}, street: {cast: false}, grass: {cast: false}, fieldGreen: {cast: false}, fieldGold: {cast: false}, fieldMelon: {cast: false}, water: {cast: false}, windowGlow: {cast: false}, loess: {cast: false}, lampGlow: {cast: false}});
    /* grass tufts on the slopes and pastures, reeds on the river banks */
    {
      const tufts = [], dens = engine.low ? .45 : 1;
      const spread = (r, n, y = 0) => { n = Math.round(n * dens); for (let i = 0; i < n; i++) { const x = R(r[0] + .5, r[1] - .5), z = R(r[2] + .5, r[3] - .5); if (!C.solidAt(x, y + .3, z, .3)) tufts.push({x, y, z, s: R(.4, .8), ry: rand() * 6, h: R(.2, .28)}); } };
      ctx.map.fields.forEach(f => { if (f[4] === 'grass' || f[4] === 'fieldGreen') spread(f, Math.min(260, (f[1] - f[0]) * (f[3] - f[2]) / (f[4] === 'grass' ? 14 : 30))); });
      spread([-96, -64, -62, -22], 140, H);
      reeds.forEach(r => { if (rand() < dens) tufts.push(Object.assign(r, {y: 0})); });
      const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
      for (let i = 0; i < 22; i++) { const x = 6 + Math.random() * 52, h = 30 + Math.random() * 32; g.strokeStyle = `hsl(${55 + Math.random() * 35},${30 + Math.random() * 20}%,${30 + Math.random() * 25}%)`; g.lineWidth = 2 + Math.random() * 2; g.beginPath(); g.moveTo(32 + (x - 32) * .3, 64); g.quadraticCurveTo(x, 64 - h * .6, x + (Math.random() - .5) * 14, 64 - h); g.stroke(); }
      const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding;
      const tm = new T.MeshStandardMaterial({map: tx, alphaTest: .45, side: T.DoubleSide, roughness: 1});
      const a = new T.PlaneGeometry(1.1, .55); a.translate(0, .27, 0); const b = a.clone(); b.rotateY(Math.PI / 2); const tg = K.merge([a, b]);
      const q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(), up = new T.Vector3(0, 1, 0);
      engine.cull(K.scatter(scene, tg, tm, tufts, (t, m, col) => { q.setFromAxisAngle(up, t.ry); m.compose(v.set(t.x, t.y || 0, t.z), q, sc.set(t.s, t.s * t.h / .27, t.s)); col.setHSL(.15 + rand() * .07, .3, .5 + rand() * .2); }, {cell: 60, height: 6, maxScale: 3, cast: false}), 150, .65);
    }
    CK.buildTrees(scene, ctx.TREES, C, engine);
    const stoneG = new T.DodecahedronGeometry(.32, 0).scale(1, .8, 1).translate(0, .25, 0);
    if (S.eraProps) ctx.PROPS = S.eraProps(ctx.PROPS);
    engine.cull(CK.buildProps(scene, ctx.PROPS, {stone: stoneG}), 360, .7);
    const DETAIL = {shadow: 650, door: 520, wood: 650, woodDark: 650, carpet: 380, awningRed: 520, awningBlue: 520, awningOchre: 520, canvas: 520, reed: 650, bronze: 650, iron: 300, ember: 380, cloth: 520, windowGlow: 520, terracotta: 700, books: 120, lampGlow: 200, banner: 900};
    meshes.forEach(m => engine.cull(m, DETAIL[m.userData.key] || 2400, .75));
    ctx.lights.forEach(l => { const p = new T.PointLight(l.color, l.intensity, l.dist, 1.6); p.position.set(l.x, l.y, l.z); scene.add(p); });

    /* ---- walkers, crowd zones, caravan, pilgrims, birds ---- */
    const graph = CK.streetGraph(IN_STREETS.concat(OUT_STREETS).map(s => s.slice(0, 4)));
    ctx.map.streets = IN_STREETS.concat(OUT_STREETS);
    ctx.map.landmarks.push([-252, 18, 70, 6]);
    ctx.SPOTS.bazaarZones = [[-66, -14, 66, 96], [-66, -14, 112, 140], [-3, 3, 64, 140], [-28, -14, 96, 112], [5.8, 8.2, 66, 140], [-8.2, -5.8, 66, 140]];
    ctx.SPOTS.caravanPath = [[2, 900], [2, 600], [2, 330], [2, 262], [40, 259], [64, 257], [86, 256]];
    ctx.SPOTS.pilgrimPath = [[300, 2], [380, 2], [440, 4], [441, 60], [441, 112], [452, 119], [460, 120]];
    ctx.SPOTS.pilgrims = 10; ctx.SPOTS.walkers = 84;
    ctx.SPOTS.birds = [[-29, -20], [40, -360]]; ctx.SPOTS.birdY = 6;
    return {ctx, colliders: C, graph, meshes, materials: M};
  };
  (S.cityBuilders = S.cityBuilders || {}).otrar = S.buildOtrar;
})();
