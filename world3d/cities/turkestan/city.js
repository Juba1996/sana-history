'use strict';
/* Turkestan layout: walls, streets, quarters, outskirts. Produces geometry, colliders, props,
   NPC anchors, a street graph for walkers and vector layers for the map. */
(() => {
  const S = window.SANA3D, K = S.kit, A = () => S.turkestanArchitecture, {T, box, cyl, dome, R, rand, pick, clamp, tint} = K;

  const CITADEL = [-105, 105, -95, 105], CITY = [-280, 280, -230, 330];
  /* streets: [x0,z0,x1,z1,width] — also the walkers' graph */
  const STREETS = [
    [0, 330, 0, 108, 8], [0, -98, 0, -230, 7], [-280, 140, 280, 140, 7],
    [-150, -225, -150, 325, 5], [150, -225, 150, 325, 5],
    [-280, 20, -121, 20, 5], [121, 20, 280, 20, 5], [-280, -160, 280, -160, 5],
    [-280, 280, -62, 280, 5], [120, 280, 280, 280, 5], [0, 285, 42, 285, 5],
    [-121, -111, 121, -111, 6], [-121, 121, 121, 121, 6], [-121, -111, -121, 121, 6], [121, -111, 121, 121, 6],
    [-62, 121, -62, 325, 5], [120, 121, 120, 325, 5], [205, -225, 205, 140, 4], [-215, -225, -215, 140, 4],
    [-280, -70, -150, -70, 4], [150, -70, 280, 70, 0], [150, 75, 280, 75, 4], [-280, 230, -150, 230, 4], [150, 220, 280, 220, 4]
  ].filter(s => s[4] > 0);
  /* paths inside the citadel (not used for house exclusion) */
  const PATHS = [[0, 108, 0, 36, 6], [-58, 60, 52, 60, 4], [0, -98, 0, -36, 5], [0, -60, 62, -60, 4], [-72, -12, -72, 60, 3], [-72, 60, -58, 60, 3]];
  const RESERVED = [
    [-123, 123, -113, 123], [-50, 50, 153, 252], [36, 104, 253, 317], [-245, -195, 145, 170], [-198, -170, 145, 170], [-133, -107, 145, 170], [161, 189, 36, 64],
    [-188, -160, 22, 46], [180, 204, -132, -110]
  ];
  const inRect = (x, z, r, m = 0) => x > r[0] - m && x < r[1] + m && z > r[2] - m && z < r[3] + m;
  const rectHits = (a, r, m = 0) => a[1] > r[0] - m && a[0] < r[1] + m && a[3] > r[2] - m && a[2] < r[3] + m;
  const streetRect = s => [Math.min(s[0], s[2]) - s[4] / 2, Math.max(s[0], s[2]) + s[4] / 2, Math.min(s[1], s[3]) - s[4] / 2, Math.max(s[1], s[3]) + s[4] / 2];

  /* ---------- a courtyard house (hauli) ---------- */
  const WALL_TINTS = [0xffffff, 0xf4e8d6, 0xebdcc6, 0xfff3e2, 0xe2d0b8, 0xf0dfc4];
  function house(ctx, x, z, w, d, ry, opt = {}) {
    const P = new (A().Place)(ctx, x, z, ry, opt.y || 0), col = opt.tint || pick(WALL_TINTS), t = .45, hw = 2.6 + rand() * .5;
    const gateW = 1.6;
    /* perimeter wall with a gate on the front (+z local) */
    P.box('adobe', w, hw, t, 0, 0, -d / 2 + t / 2, 0, col);
    P.box('adobe', t, hw, d, -w / 2 + t / 2, 0, 0, 0, col); P.box('adobe', t, hw, d, w / 2 - t / 2, 0, 0, 0, col);
    const gx = opt.gx != null ? opt.gx : R(-w / 2 + 2.5, w / 2 - 2.5);
    P.box('adobe', gx - gateW / 2 + w / 2, hw, t, (-w / 2 + gx - gateW / 2) / 2, 0, d / 2 - t / 2, 0, col);
    P.box('adobe', w / 2 - gx - gateW / 2, hw, t, (w / 2 + gx + gateW / 2) / 2, 0, d / 2 - t / 2, 0, col);
    P.box('adobe', gateW + .3, .6, t + .1, gx, hw - .1, d / 2 - t / 2, 0, col);
    if (opt.open) { const g = new T.BoxGeometry(gateW / 2, 2.1, .08); g.translate(gateW / 4, 1.05, 0); g.rotateY(-1.3); P.geo('door', g, gx - gateW / 2, 0, d / 2 - t / 2); }
    else P.geo('door', new T.BoxGeometry(gateW, 2.1, .08), gx, 1.05, d / 2 - t / 2 + .09);
    /* main living wing along the back + aywan */
    const wd = Math.min(4.6, d * .38), rh = R(3.2, 4.1);
    P.box('adobe', w - .9, rh, wd, 0, 0, -d / 2 + t + wd / 2, 0, col);
    P.box('roof', w - .5, .3, wd + .5, 0, rh, -d / 2 + t + wd / 2);
    P.box('adobe', w - .5, .35, .25, 0, rh + .3, -d / 2 + t + wd + .1, 0, col);
    for (let i = 0; i < Math.floor((w - 2) / 3); i++) P.geo('shadow', box(.9, 1.3, .05), -w / 2 + 2 + i * 3 + R(-.3, .3), 1.4, -d / 2 + t + wd + .07);
    const ay = rand() < .7;
    if (ay) {
      const n = Math.max(2, Math.floor(w / 3.2));
      for (let i = 0; i < n; i++) P.cyl('wood', .1, .12, rh - .1, -w / 2 + 1.2 + i * (w - 2.4) / (n - 1), 0, -d / 2 + t + wd + 1.8, 6);
      P.geo('woodDark', box(w - .9, .22, 2.1), 0, rh - .1, -d / 2 + t + wd + 1);
      P.box('wood', w - 1.2, .25, 2, 0, 0, -d / 2 + t + wd + 1);
    }
    /* side wing */
    if (!opt.open && rand() < .55 && d > 12) { const sw = 3.8, s = rand() < .5 ? -1 : 1, len = d - wd - 3.5; P.box('adobe', sw, rh - .4, len, s * (w / 2 - t - sw / 2), 0, -d / 2 + t + wd + len / 2 + .2, 0, col); P.box('roof', sw + .4, .25, len + .3, s * (w / 2 - t - sw / 2), rh - .4, -d / 2 + t + wd + len / 2 + .2); }
    /* balakhana: small upper room on the roof */
    if (!opt.open && rand() < .3) { const bx = R(-w / 4, w / 4); P.box('adobe', 3.2, 2.5, 3, bx, rh + .3, -d / 2 + t + wd / 2, 0, col); P.box('roof', 3.6, .25, 3.4, bx, rh + 2.8, -d / 2 + t + wd / 2); P.geo('shadow', box(1, 1.1, .05), bx, rh + 1.6, -d / 2 + t + wd / 2 + 1.57); }
    /* courtyard life: tree, tandyr, well, drying laundry */
    const [cx, cz] = P.w(R(-w / 4, w / 4), R(0, d / 4));
    if (rand() < .65) ctx.TREES.push({x: cx, z: cz, y: P.oy, s: R(.8, 1.15), k: pick(['mulberry', 'apricot', 'apricot', 'elm'])});
    if (rand() < .4) { const [tx, tz] = P.w(w / 2 - 1.6, d / 2 - 1.8); ctx.B.add('adobe', dome(.55, .9, 10, 4), tx, P.oy, tz); }
    if (opt.well || rand() < .12) { P.cyl('stone', .7, .75, .7, -w / 4, 0, d / 6, 14); P.box('water', .9, .02, .9, -w / 4, .62, d / 6); P.box('wood', .1, 1.6, .1, -w / 4 - .7, .6, d / 6); P.box('wood', .1, 1.6, .1, -w / 4 + .7, .6, d / 6); P.box('wood', 1.6, .1, .1, -w / 4, 2.15, d / 6); P.circle(-w / 4, d / 6, .85, 1.2); }
    if (opt.open) return P;
    P.col(w, d, 0, 0, hw + .2);
    ctx.map.blocks.push([x, z, ry % Math.PI ? d : w, ry % Math.PI ? w : d]);
    return P;
  }

  /* ---------- trees, props: instancing ---------- */
  function buildTrees(scene, trees, C, engine) {
    const kinds = {
      mulberry: {crown: [2.3, 2.0, 2.3], y: 3.6, h: 2.6, col: [.24, .45, .3]},
      apricot: {crown: [1.7, 1.5, 1.7], y: 2.8, h: 2, col: [.25, .42, .34]},
      elm: {crown: [2.8, 2.5, 2.8], y: 4.6, h: 3.4, col: [.22, .38, .28]},
      poplar: {crown: [1, 4.6, 1], y: 6.2, h: 3.2, col: [.2, .36, .32]}
    };
    const trunkM = new T.MeshStandardMaterial({color: new T.Color(0x6e5238).convertSRGBToLinear(), roughness: .9});
    const crownM = new T.MeshStandardMaterial({color: 0xffffff, roughness: .85, flatShading: true});
    const trunkG = new T.CylinderGeometry(.14, .24, 1, 6).translate(0, .5, 0), crownG = new T.IcosahedronGeometry(1, 1), crownFar = new T.IcosahedronGeometry(1, 0);
    const e = new T.Euler(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3();
    trees.forEach(t => {
      const k = kinds[t.k] || kinds.apricot, s = t.s;
      t.r1 = rand() * 6; t.tilt = [R(-.1, .1), rand() * 6, R(-.1, .1)]; t.cs = [k.crown[0] * s * R(.85, 1.15), k.crown[1] * s * R(.9, 1.15), k.crown[2] * s * R(.85, 1.15)];
      t.hsl = [k.col[0] + R(-.02, .03), k.col[1] + R(-.06, .06), k.col[2] + R(-.05, .05)];
      C.circle(t.x, t.z, .3 * s, 6 + (t.y || 0));
    });
    const trunk = (t, m) => { const k = kinds[t.k] || kinds.apricot, s = t.s; q.setFromEuler(e.set(0, t.r1, 0)); m.compose(v.set(t.x, t.y || 0, t.z), q, sc.set(s * 1.1, k.h * s * (t.k === 'poplar' ? 1.6 : 1), s * 1.1)); return false; };
    const crown = (t, m, c) => { const k = kinds[t.k] || kinds.apricot, s = t.s; q.setFromEuler(e.set(...t.tilt)); m.compose(v.set(t.x, (t.y || 0) + k.y * s * (t.k === 'poplar' ? 1.25 : 1), t.z), q, sc.set(...t.cs)); c.setHSL(...t.hsl); };
    /* LOD: detailed crowns near the viewer, 20-triangle crowns farther out (4× fewer triangles) */
    engine.cull(K.scatter(scene, trunkG, trunkM, trees, trunk, {height: 12, maxScale: 1, cell: 90}), 520, .7);
    engine.cull(K.scatter(scene, crownG, crownM, trees, crown, {height: 14, maxScale: 6, cell: 90}), 300, .7);
    engine.cull(K.scatter(scene, crownFar, crownM, trees, crown, {height: 14, maxScale: 6, cell: 90}), 1300, .75, 300);
  }
  const PROP_GEO = () => {
    const pot = new T.LatheGeometry([[.0, 0], [.16, .02], [.24, .14], [.26, .3], [.2, .44], [.1, .5], [.12, .56], [.0, .56]].map(p => new T.Vector2(p[0], p[1])), 12);
    const khum = new T.LatheGeometry([[.0, 0], [.22, .03], [.5, .5], [.56, .9], [.42, 1.35], [.3, 1.45], [.34, 1.5], [.0, 1.5]].map(p => new T.Vector2(p[0], p[1])), 14);
    return {
      pile: new T.SphereGeometry(.45, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .7, 1),
      melon: new T.SphereGeometry(.2, 10, 8).scale(1.25, .9, .9).translate(0, .18, 0),
      pot, khum,
      roll: new T.CylinderGeometry(.18, .18, 1.1, 10).rotateZ(Math.PI / 2).translate(0, .18, 0),
      sack: new T.CylinderGeometry(.3, .34, .75, 9).translate(0, .37, 0),
      bale: new T.BoxGeometry(1.1, .65, .7).translate(0, .33, 0),
      iron: new T.BoxGeometry(.4, .08, .14).translate(0, .04, 0),
      ball: new T.SphereGeometry(.12, 8, 6).translate(0, .12, 0),
      hay: new T.ConeGeometry(1.6, 2.2, 9).translate(0, 1.1, 0),
      grave: new T.BoxGeometry(.5, .9, .14).translate(0, .45, 0),
      grave2: new T.BoxGeometry(.9, .45, 2).translate(0, .22, 0)
    };
  };
  function buildProps(scene, props, extra) {
    const G = Object.assign(PROP_GEO(), extra || {}), by = {};
    props.forEach(p => (by[p.type] = by[p.type] || []).push(p));
    const mat = new T.MeshStandardMaterial({color: 0xffffff, roughness: .8}), out = [];
    const m = new T.Matrix4(), q = new T.Quaternion(), c = new T.Color(), up = new T.Vector3(0, 1, 0);
    for (const [type, list] of Object.entries(by)) {
      if (!G[type]) continue;
      out.push(...K.scatter(scene, G[type], mat, list, (p, mm, cc) => { q.setFromAxisAngle(up, p.ry || 0); mm.compose(new T.Vector3(p.x, p.y, p.z), q, new T.Vector3(p.s, p.s, p.s)); cc.set(p.color); }, {height: 4, maxScale: 2, cast: type !== 'grave' && type !== 'grave2'}));
    }
    return out;
  }

  /* ---------- street graph for walkers ---------- */
  function streetGraph(segs) {
    const nodes = [], key = (x, z) => Math.round(x) + ',' + Math.round(z), index = new Map();
    const node = (x, z) => { const k = key(x, z); if (!index.has(k)) { index.set(k, nodes.length); nodes.push({x, z, n: []}); } return index.get(k); };
    const link = (a, b) => { if (a !== b && !nodes[a].n.includes(b)) { nodes[a].n.push(b); nodes[b].n.push(a); } };
    segs.forEach(s => {
      const pts = [[s[0], s[1]], [s[2], s[3]]];
      segs.forEach(o => {
        if (o === s) return;
        /* intersection of axis-aligned segments */
        const sH = s[1] === s[3], oH = o[1] === o[3];
        if (sH === oH) { /* collinear touching ends */ for (const p of [[o[0], o[1]], [o[2], o[3]]]) if (sH ? p[1] === s[1] && p[0] > Math.min(s[0], s[2]) && p[0] < Math.max(s[0], s[2]) : p[0] === s[0] && p[1] > Math.min(s[1], s[3]) && p[1] < Math.max(s[1], s[3])) pts.push(p); return; }
        const hx = sH ? s : o, vx = sH ? o : s;
        const x = vx[0], z = hx[1];
        if (x >= Math.min(hx[0], hx[2]) - .5 && x <= Math.max(hx[0], hx[2]) + .5 && z >= Math.min(vx[1], vx[3]) - .5 && z <= Math.max(vx[1], vx[3]) + .5) pts.push(sH ? [x, s[1]] : [s[0], z]);
      });
      const H = s[1] === s[3];
      pts.sort((a, b) => H ? a[0] - b[0] : a[1] - b[1]);
      for (let i = 1; i < pts.length; i++) link(node(pts[i - 1][0], pts[i - 1][1]), node(pts[i][0], pts[i][1]));
    });
    return nodes;
  }

  /* shared with other cities (Otrar builds its quarters with the same house, trees, props and street graph) */
  S.cityKit = {house, buildTrees, buildProps, streetGraph, PROP_GEO};

  S.buildTurkestan = function (engine) {
    const scene = engine.scene, M = S.turkestanMaterials(), C = new K.Colliders(10);
    /* flat ground layers are merged into big chunks: ~600 tiny meshes became a few dozen draw calls */
    const FLAT = 420, B = new K.Batcher(96, {street: FLAT, grass: FLAT, fieldGreen: FLAT, fieldGold: FLAT, fieldMelon: FLAT, water: FLAT});
    const ctx = {B, C, M, PROPS: [], SPOTS: {}, EMIT: [], TREES: [], lights: [], map: {blocks: [], fields: [], water: [], roads: []}};
    const AR = A();

    /* ---- ground ---- */
    const gg = new T.PlaneGeometry(3200, 3200, 1, 1); gg.rotateX(-Math.PI / 2);
    { const uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3200, uv.getY(i) * 3200); }
    gg.setAttribute('color', new T.Float32BufferAttribute(new Array(gg.attributes.position.count * 3).fill(1), 3));
    const ground = new T.Mesh(gg, M.ground); ground.receiveShadow = true; ground.position.y = 0; scene.add(ground);
    const flat = (key, x0, x1, z0, z1, y = .02) => { const g = new T.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) + x0, uv.getY(i) * (z1 - z0) - z1); B.add(key, g, (x0 + x1) / 2, y, (z0 + z1) / 2); };
    STREETS.forEach(s => { const r = streetRect(s); flat('street', r[0], r[1], r[2], r[3], .015); });
    PATHS.forEach(s => { const r = streetRect(s); flat('street', r[0], r[1], r[2], r[3], .015); });
    flat('street', -45, 45, 158, 250, .012);
    /* citadel grounds: grass around the mausoleum */
    for (const r of [[-95, -30, 20, 95], [30, 95, 20, 95], [-95, -30, -85, 10], [30, 95, -85, -70]]) flat('grass', r[0], r[1], r[2], r[3], .01);

    /* ---- fortifications ---- */
    AR.wallRing(ctx, CITADEL, {t: 4, h: 9, key: 'mudbrick', towerR: 4, spacing: 42, gateTower: 5, gates: [{side: 's', at: 0, w: 6}, {side: 'n', at: 0, w: 6}]});
    AR.wallRing(ctx, CITY, {t: 3, h: 6.5, key: 'mudbrick', towerR: 3.2, spacing: 48, gateTower: 4, gates: [{side: 's', at: 0, w: 8}, {side: 'n', at: 0, w: 7}, {side: 'w', at: 140, w: 7}, {side: 'e', at: 140, w: 7}]});

    /* ---- landmarks ---- */
    AR.mausoleum(ctx); AR.rabiga(ctx); AR.hilvet(ctx); AR.bath(ctx); AR.orda(ctx);
    AR.caravanserai(ctx); AR.bazaar(ctx); AR.pottery(ctx); AR.smithy(ctx); AR.weaving(ctx);
    AR.guzarMosque(ctx, -174, 34, Math.PI / 2); AR.guzarMosque(ctx, 192, -121, 0);
    /* necropolis behind the mausoleum: rows of tombstones (kulpytas) */
    for (let x = -38; x <= 38; x += 3.2) for (let z = -78; z <= -46; z += 4) {
      if (Math.abs(x) < 4 || Math.abs(z + 60) < 2.6 || rand() < .3) continue;
      const gx = x + R(-.4, .4), gz = z + R(-.4, .4);
      ctx.PROPS.push({type: rand() < .6 ? 'grave' : 'grave2', x: gx, y: 0, z: gz, s: R(.9, 1.2), ry: R(-.08, .08), color: pick([0xb3a58e, 0xa79a83, 0xc2b59c, 0x8f8574])});
      C.circle(gx, gz, .6, 1);
    }
    for (const [x, z] of [[-30, -62], [28, -70]]) { B.add('brick', box(4, 3, 4), x, 1.5, z); B.add('brickDome', dome(2, 1.8, 16, 6), x, 3, z); C.box(x - 2, x + 2, z - 2, z + 2); }
    /* trees inside the citadel */
    for (let i = 0; i < 40; i++) { const x = pick([R(-95, -35), R(35, 95)]), z = R(-85, 95); if (Math.hypot(x - 52, z - 66) < 9 || Math.hypot(x + 58, z - 74) < 10 || Math.hypot(x + 72, z + 24) < 12 || Math.hypot(x - 62, z + 52) < 16 || (z > -80 && z < -42 && Math.abs(x) < 42)) continue; if (PATHS.some(p => inRect(x, z, streetRect(p), 2))) continue; ctx.TREES.push({x, z, s: R(.9, 1.3), k: pick(['elm', 'mulberry', 'poplar'])}); }

    /* ---- featured house (open, with a well) ---- */
    house(ctx, 175, 50, 22, 20, -Math.PI / 2, {open: true, well: true, gx: 0, tint: 0xf4e8d6});
    {
      /* colliders for its walls only (the courtyard is walkable); gate faces west (local +z → world -x) */
      const x0 = 165, x1 = 185, z0 = 39, z1 = 61;
      C.box(x0, x1, z0, z0 + .45, 3); C.box(x0, x1, z1 - .45, z1, 3); C.box(x1 - .45, x1, z0, z1, 3);
      C.box(x0, x0 + .45, z0, 49.2, 3); C.box(x0, x0 + .45, 50.8, z1, 3);
      C.box(x1 - 5.1, x1, z0, z1, 4.4);
      ctx.map.blocks.push([175, 50, 20, 22]);
      ctx.SPOTS.resident = [{x: 169, z: 47.5, ry: 1}, {x: 176.5, z: 57, ry: -1.6}];
    }

    /* ---- residential quarters ---- */
    const reservedRects = RESERVED.concat(STREETS.map(streetRect));
    const fits = rr => !(rr[0] < CITY[0] + 6 || rr[1] > CITY[1] - 6 || rr[2] < CITY[2] + 6 || rr[3] > CITY[3] - 6) && !reservedRects.some(r => rectHits(rr, r, 1.2)) && C.freeRect(rr[0], rr[1], rr[2], rr[3], 1.2);
    for (let gx = CITY[0] + 8; gx < CITY[1] - 8; gx += 17) for (let gz = CITY[2] + 8; gz < CITY[3] - 8; gz += 16) {
      let w, d, x, z, rr, ok = false;
      for (const [w0, w1, d0, d1] of [[12, 15.5], [9, 11], [7, 8.5]].map(([a, b]) => [a, b, a - .5, b - .5])) {
        w = R(w0, w1); d = R(d0, d1);
        for (const [ox, oz] of [[0, 0], [17 - w - 1.5, 0], [0, 16 - d - 1.5], [17 - w - 1.5, 16 - d - 1.5]]) { x = gx + ox + w / 2 + R(-.6, .6); z = gz + oz + d / 2 + R(-.6, .6); rr = [x - w / 2, x + w / 2, z - d / 2, z + d / 2]; if (fits(rr)) { ok = true; break; } }
        if (ok) break;
      }
      if (!ok) continue;
      if (rand() < .1) { /* garden plot */ for (let i = 0; i < 6; i++) ctx.TREES.push({x: R(rr[0] + 2, rr[1] - 2), z: R(rr[2] + 2, rr[3] - 2), s: R(.8, 1.1), k: pick(['apricot', 'mulberry'])}); for (const [a, b, c2, d2] of [[rr[0], rr[1], rr[2], rr[2] + .4], [rr[0], rr[1], rr[3] - .4, rr[3]]]) { B.add('adobe', box(b - a, 1.4, d2 - c2), (a + b) / 2, .7, (c2 + d2) / 2); C.box(a, b, c2, d2, 1.5); } continue; }
      /* entrance faces the nearest street */
      let best = 0, bd = 1e9;
      STREETS.forEach(s => { const r = streetRect(s); const dx = Math.max(r[0] - x, 0, x - r[1]), dz = Math.max(r[2] - z, 0, z - r[3]); const dd = Math.hypot(dx, dz); if (dd < bd) { bd = dd; best = Math.abs(dx) > Math.abs(dz) ? (x < r[0] ? Math.PI / 2 : -Math.PI / 2) : (z < r[2] ? 0 : Math.PI); } });
      const sw = best % Math.PI !== 0;
      house(ctx, x, z, sw ? d : w, sw ? w : d, best);
    }

    /* ---- outskirts: roads, fields, aryks, poplar rows, farmsteads, nomad aul ---- */
    const OUT_ROADS = [[0, 334, 0, 920, 7], [0, -234, 0, -720, 6], [-284, 140, -760, 140, 6], [284, 140, 760, 140, 6]];
    OUT_ROADS.forEach(s => { const r = streetRect(s); flat('street', r[0], r[1], r[2], r[3], .015); ctx.map.roads.push(s); });
    const outReserved = OUT_ROADS.map(s => streetRect(s)).concat([[CITY[0] - 14, CITY[1] + 14, CITY[2] - 14, CITY[3] + 14], [420, 540, 60, 190]]);
    for (const s of OUT_ROADS) { const H = s[1] === s[3], a = H ? s[0] : s[1], b = H ? s[2] : s[3]; for (let t = a; Math.abs(t - a) < Math.abs(b - a); t += Math.sign(b - a) * 9) for (const o of [-6.5, 6.5]) { if (rand() < .15) continue; const tx = H ? t : s[0] + o, tz = H ? s[1] + o : t; ctx.TREES.push({x: tx + R(-.6, .6), z: tz + R(-.6, .6), s: R(.9, 1.2), k: 'poplar'}); } }
    const fieldKeys = ['fieldGreen', 'fieldGreen', 'fieldGold', 'fieldMelon', 'grass'];
    for (let fx = -720; fx < 720; fx += R(46, 70)) for (let fz = -640; fz < 860; fz += R(40, 64)) {
      const w = R(32, 60), d = R(28, 52), rr = [fx, fx + w, fz, fz + d];
      if (Math.hypot(fx + w / 2, fz + d / 2 - 50) > 900) continue;
      if (outReserved.some(r => rectHits(rr, r, 4))) continue;
      const k = pick(fieldKeys);
      flat(k, rr[0], rr[1], rr[2], rr[3], .02); ctx.map.fields.push([...rr, k]);
      /* aryk along the field edge with poplars or mulberries */
      if (rand() < .6) { flat('water', rr[0], rr[1], rr[3] + .8, rr[3] + 1.9, .03); ctx.map.water.push([rr[0], rr[1], rr[3] + .8, rr[3] + 1.9]); for (let t = rr[0] + 2; t < rr[1]; t += 7) if (rand() < .6) ctx.TREES.push({x: t, z: rr[3] + 3.2, s: R(.9, 1.2), k: rand() < .7 ? 'poplar' : 'mulberry'}); }
      if (k === 'fieldGold' && rand() < .6) for (let i = 0; i < 3; i++) { const hx = R(rr[0] + 3, rr[1] - 3), hz = R(rr[2] + 3, rr[3] - 3); ctx.PROPS.push({type: 'hay', x: hx, y: 0, z: hz, s: R(.8, 1.1), ry: 0, color: 0xcfae62}); C.circle(hx, hz, 1.4, 2.2); }
      if (k === 'grass' && rand() < .22) ctx.SPOTS.flocks = (ctx.SPOTS.flocks || []).concat({x: (rr[0] + rr[1]) / 2, z: (rr[2] + rr[3]) / 2, r: Math.min(w, d) / 2.6, n: 6 + Math.floor(rand() * 7)});
    }
    /* orchards and farmsteads near the walls */
    for (let i = 0; i < 26; i++) {
      const a = rand() * Math.PI * 2, r = R(380, 640), x = Math.cos(a) * r, z = Math.sin(a) * r * .9 + 60;
      const rr = [x - 12, x + 12, z - 11, z + 11];
      if (outReserved.some(q => rectHits(rr, q, 3)) || !C.freeRect(rr[0], rr[1], rr[2], rr[3], 2)) continue;
      house(ctx, x, z, R(16, 22), R(15, 20), pick([0, Math.PI / 2, Math.PI, -Math.PI / 2]));
      for (let k = 0; k < 14; k++) { const tx = x + R(14, 30) * (rand() < .5 ? -1 : 1), tz = z + R(-14, 14); if (!outReserved.some(q => inRect(tx, tz, q, 2))) ctx.TREES.push({x: tx, z: tz, s: R(.8, 1.1), k: pick(['apricot', 'mulberry', 'apricot'])}); }
    }
    /* a nomad aul to the north-east, near the pastures */
    [[470, 110, 3.2], [484, 124, 3], [462, 132, 2.8], [494, 102, 3.1], [448, 104, 2.7]].forEach(([x, z, r], i) => AR.yurt(ctx, x, z, r, R(-3, 3), i % 2 ? 0xd9cfbd : 0xc9bfad));
    ctx.SPOTS.flocks = (ctx.SPOTS.flocks || []).concat({x: 500, z: 160, r: 16, n: 26}, {x: 438, z: 168, r: 12, n: 14});
    for (let i = 0; i < 6; i++) ctx.SPOTS.horse = (ctx.SPOTS.horse || []).concat({x: 456 + i * 3, z: 148, ry: R(-.4, .4), free: true});
    ctx.SPOTS.herder = [{x: 506, z: 146, ry: 0}, {x: 442, z: 154, ry: 1}, {x: 474, z: 118, ry: 2}];
    ctx.SPOTS.farmer = [{x: 40, z: 430, ry: 0}, {x: -60, z: 470, ry: 1}, {x: 70, z: 520, ry: 2}, {x: -340, z: 160, ry: 0}, {x: 360, z: 200, ry: 1}];

    /* ---- far mountains: Karatau to the north-east, low hills elsewhere ---- */
    engine.mountains([
      {a0: -1.55, a1: .75, r: 2600, h: 260, color: 0x8c8274, rough: .7, seed: 3},
      {a0: -1.9, a1: -1.0, r: 2900, h: 160, color: 0x958a7a, rough: .5, seed: 9},
      {a0: .9, a1: 4.5, r: 3300, h: 55, color: 0xa29684, rough: .4, seed: 5}
    ]);

    /* ---- commit geometry ---- */
    const meshes = B.build(scene, M, {ground: {cast: false}, street: {cast: false}, grass: {cast: false}, fieldGreen: {cast: false}, fieldGold: {cast: false}, fieldMelon: {cast: false}, water: {cast: false}, windowGlow: {cast: false}});
    /* grass tufts on lawns, pastures and field edges */
    {
      const tufts = [], lawns = [[-95, -30, 20, 95], [30, 95, 20, 95], [-95, -30, -85, 10], [30, 95, -85, -70]];
      const dens = engine.low ? .45 : 1, spread = (r, n) => { n = Math.round(n * dens); for (let i = 0; i < n; i++) { const x = R(r[0] + .5, r[1] - .5), z = R(r[2] + .5, r[3] - .5); if (!C.solidAt(x, .3, z, .3)) tufts.push({x, z, s: R(.4, .8), ry: rand() * 6, h: R(.2, .28)}); } };
      lawns.forEach(r => spread(r, (r[1] - r[0]) * (r[3] - r[2]) / 7));
      ctx.map.fields.forEach(f => { if (f[4] === 'grass' || f[4] === 'fieldGreen') spread(f, Math.min(260, (f[1] - f[0]) * (f[3] - f[2]) / (f[4] === 'grass' ? 14 : 30))); });
      const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
      for (let i = 0; i < 22; i++) { const x = 6 + Math.random() * 52, h = 30 + Math.random() * 32; g.strokeStyle = `hsl(${70 + Math.random() * 30},${35 + Math.random() * 20}%,${30 + Math.random() * 25}%)`; g.lineWidth = 2 + Math.random() * 2; g.beginPath(); g.moveTo(32 + (x - 32) * .3, 64); g.quadraticCurveTo(x, 64 - h * .6, x + (Math.random() - .5) * 14, 64 - h); g.stroke(); }
      const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
      const tm = new T.MeshStandardMaterial({map: tex, alphaTest: .45, side: T.DoubleSide, roughness: 1});
      const a = new T.PlaneGeometry(1.1, .55); a.translate(0, .27, 0); const b = a.clone(); b.rotateY(Math.PI / 2); const tg = K.merge([a, b]);
      const q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(), up = new T.Vector3(0, 1, 0);
      engine.cull(K.scatter(scene, tg, tm, tufts, (t, m, col) => { q.setFromAxisAngle(up, t.ry); m.compose(v.set(t.x, 0, t.z), q, sc.set(t.s, t.s * t.h / .27, t.s)); col.setHSL(.2 + rand() * .05, .3, .55 + rand() * .2); }, {cell: 60, height: 1, maxScale: 2, cast: false}), 140, .65);
    }
    buildTrees(scene, ctx.TREES, C, engine);
    if (S.eraProps) ctx.PROPS = S.eraProps(ctx.PROPS);
    engine.cull(buildProps(scene, ctx.PROPS), 360, .7);
    /* small details of merged buildings fade into the haze long before the fog ends */
    const DETAIL = {shadow: 650, door: 520, wood: 650, woodDark: 650, carpet: 380, awningRed: 520, awningBlue: 520, awningOchre: 520, canvas: 520, reed: 650, bronze: 650, iron: 300, ember: 380, cloth: 520, windowGlow: 520};
    meshes.forEach(m => engine.cull(m, DETAIL[m.userData.key] || 2400, .75));
    ctx.lights.forEach(l => { const p = new T.PointLight(l.color, l.intensity, l.dist, 1.6); p.position.set(l.x, l.y, l.z); scene.add(p); });

    /* ---- walkers' graph and map layers ---- */
    const graph = streetGraph(STREETS.concat(PATHS).map(s => s.slice(0, 4)));
    ctx.map.streets = STREETS.concat(PATHS); ctx.map.walls = [CITADEL, CITY]; ctx.map.outRoads = OUT_ROADS;
    ctx.map.landmarks = [[0, 0, 46, 63], [52, 66, 11, 11], [-58, 74, 14, 9], [-72, -24, 16, 12], [70, 285, 56, 52], [-185, 156, 14, 14], [-120, 156, 12, 13], [-232, 156, 13, 13], [-174, 34, 13, 12], [192, -121, 12, 9]];
    ctx.map.bazaar = [-45, 45, 158, 250];
    ctx.map.yurts = [[62, -52], [52, -46], [72, -45], [470, 110], [484, 124], [462, 132], [494, 102], [448, 104]];
    ctx.SPOTS.caravanPath = [[2, 900], [2, 600], [2, 340], [2, 285], [36, 285], [55, 285], [70, 278]];
    /* bazaar crowd wander zones */
    ctx.SPOTS.bazaarZones = [[-35, -23.5, 162, 246], [23.5, 35, 214, 246], [-3.5, 3.5, 158, 250], [23.5, 35, 162, 198], [5.8, 8.2, 162, 248], [-8.2, -5.8, 162, 248]];
    return {ctx, colliders: C, graph, meshes, materials: M};
  };
})();
