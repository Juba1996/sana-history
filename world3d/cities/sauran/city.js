'use strict';
/* Sauran layout, 16th century: the inner city inside a double ring of walls (simplified to rectangles),
   the central square with two madrasas and the legendary twin minarets, the Friday mosque, bazaar and bath,
   potters and a caravanserai outside the gates, a karez chain from the north feeding the oasis fields,
   and a Kazakh aul to the east. There is no river: water comes from the karez and canals.
   Reuses Otrar's builders (walls, mosque, bazaar, bath, potters, caravanserai, yurt) on the plain (y = 0). */
(() => {
  const S = window.SANA3D, K = S.kit, {T, R, rand, pick} = K;
  const INNER = [-176, 176, -146, 146], OUTER = [-200, 200, -170, 170];

  /* streets inside the inner wall and on the plain: [x0, z0, x1, z1, width]; also the walkers' graph */
  const IN_STREETS = [[0, -146, 0, 146, 7], [-176, 0, 176, 0, 7], [-170, -90, 170, -90, 5], [-100, -140, -100, 140, 5], [150, -140, 150, 140, 5], [-170, 40, 0, 40, 5], [0, -10, 24, -10, 6], [0, 60, 170, 60, 5]];
  const OUT_STREETS = [[0, 146, 0, 340, 7], [0, -146, 0, -300, 6], [176, 0, 520, 0, 6], [-176, 0, -330, 0, 6], [0, 256, 64, 256, 5], [-188, -160, 188, -160, 4], [-188, 160, 188, 160, 4], [-188, -160, -188, 160, 4], [188, -160, 188, 160, 4]];
  const OUT_ROADS = [[0, 340, 0, 900, 7], [0, -300, 0, -820, 6], [520, 0, 860, 0, 6], [-330, 0, -860, 0, 6]];
  /* places the house filler keeps clear of: mosque + minaret, madrasa square, bazaar, bath, featured lanes */
  const RESERVED_IN = [[-66, -30, -64, -18], [-36, -22, -28, -12], [24, 140, -64, 44], [-72, 14, 62, 142], [-136, -106, 50, 72]];

  const rectHits = (a, r, m = 0) => a[1] > r[0] - m && a[0] < r[1] + m && a[3] > r[2] - m && a[2] < r[3] + m;
  const streetRect = s => [Math.min(s[0], s[2]) - s[4] / 2, Math.max(s[0], s[2]) + s[4] / 2, Math.min(s[1], s[3]) - s[4] / 2, Math.max(s[1], s[3]) + s[4] / 2];
  const clip = (r, c) => [Math.max(r[0], c[0]), Math.min(r[1], c[1]), Math.max(r[2], c[2]), Math.min(r[3], c[3])];

  S.buildSauran = function (engine) {
    const scene = engine.scene, M = S.otrarMaterials(), C = new K.Colliders(10), CK = S.cityKit, AR = S.otrarArchitecture, SA = S.sauranArchitecture;
    const FLAT = 420, B = new K.Batcher(96, {street: FLAT, grass: FLAT, fieldGreen: FLAT, fieldGold: FLAT, fieldMelon: FLAT, water: FLAT, loess: 600, ground: 600});
    const ctx = {B, C, M, PROPS: [], SPOTS: {}, EMIT: [], TREES: [], lights: [], map: {blocks: [], fields: [], water: [], roads: [], walls: [], landmarks: [], yurts: [], mounds: []}};

    /* ---- ground plane ---- */
    const gg = new T.PlaneGeometry(3200, 3200, 1, 1); gg.rotateX(-Math.PI / 2);
    { const uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3200, uv.getY(i) * 3200); }
    gg.setAttribute('color', new T.Float32BufferAttribute(new Array(gg.attributes.position.count * 3).fill(1), 3));
    const ground = new T.Mesh(gg, M.ground); ground.receiveShadow = true; scene.add(ground);
    const flat = (key, x0, x1, z0, z1, y = .02) => { if (x1 - x0 < .2 || z1 - z0 < .2) return; const g = new T.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) + x0, uv.getY(i) * (z1 - z0) - z1); B.add(key, g, (x0 + x1) / 2, y, (z0 + z1) / 2); };

    /* ---- streets ---- */
    IN_STREETS.forEach(s => { const r = clip(streetRect(s), INNER); flat('street', r[0], r[1], r[2], r[3], .016); });
    OUT_STREETS.concat(OUT_ROADS).forEach(s => { const r = streetRect(s); flat('street', r[0], r[1], r[2], r[3], .015); });
    flat('street', 24, 116, -30, 10, .018); /* the central square (registan) */
    flat('street', -66, -2, -64, -20, .017); /* the mosque plaza */
    ctx.map.roads.push(...OUT_ROADS); ctx.map.outRoads = OUT_ROADS;

    /* ---- the double ring of walls: a lower outer wall and a taller inner one, gates on the four roads ---- */
    const gates = [{side: 's', at: 0, w: 6}, {side: 'n', at: 0, w: 6}, {side: 'e', at: 0, w: 6}, {side: 'w', at: 0, w: 6}];
    AR.cityWall(ctx, OUTER, {t: 3, h: 6, key: 'pakhsa', y: 0, towerR: 3.2, spacing: 40, gateTower: 4, gates});
    AR.cityWall(ctx, INNER, {t: 3.6, h: 8.5, key: 'pakhsa', y: 0, towerR: 3.8, spacing: 34, gateTower: 4.6, gates});
    /* a dry ditch in front of the outer wall */
    for (const [x0, x1, z0, z1] of [[-212, 212, 176, 184], [-212, 212, -184, -176], [206, 214, -176, 176], [-214, -206, -176, 176]]) {
      if (x1 - x0 > z1 - z0) { flat('loess', x0, -6, z0, z1, .01); flat('loess', 6, x1, z0, z1, .01); }
      else { flat('loess', x0, x1, z0, -6, .01); flat('loess', x0, x1, 6, z1, .01); }
    }

    /* ---- landmarks ---- */
    AR.mosque(ctx, 0); AR.bath(ctx, 0); AR.bazaar(ctx, 0); AR.potters(ctx); AR.caravanserai(ctx);
    SA.madrasa(ctx, 70, -46, 0);         /* north madrasa, portal facing south onto the square */
    SA.madrasa(ctx, 70, 26, Math.PI);    /* south madrasa, portal facing north */
    SA.twinMinarets(ctx, 124, -10, 14);
    const outlet = SA.karez(ctx, 60, -760, -184);
    SA.aul(ctx, 430, -40);

    /* plane trees and benches on the square */
    for (const [x, z] of [[30, -22], [30, 2], [110, -22], [110, 2]]) ctx.TREES.push({x, z, y: 0, s: R(1.1, 1.3), k: 'elm'});
    { const P = new (S.turkestanArchitecture.Place)(ctx, 70, -10, 0, 0);
      P.cyl('stone', 1.6, 1.8, .7, 0, 0, 0, 20); P.box('water', 2.4, .04, 2.4, 0, .66, 0); P.circle(0, 0, 1.8, .7);
      for (const [x, z, ry] of [[-14, -6, 0], [14, -6, 0], [-14, 6, Math.PI], [14, 6, Math.PI]]) { P.box('wood', 3, .45, 1, x, 0, z); P.col(3, 1, x, z, .45); P.spot('sitter', x, z, ry); } }

    /* small quarter mosques */
    S.turkestanArchitecture.guzarMosque(ctx, -138, -118, 0);
    S.turkestanArchitecture.guzarMosque(ctx, 126, 112, Math.PI);

    /* ---- residential quarters inside the inner wall ---- */
    const inStreetRects = IN_STREETS.map(streetRect);
    const reservedIn = RESERVED_IN.concat(inStreetRects);
    const LIM = [-169, 169, -139, 139];
    const fitsIn = rr => rr[0] > LIM[0] && rr[1] < LIM[1] && rr[2] > LIM[2] && rr[3] < LIM[3] && !reservedIn.some(r => rectHits(rr, r, 1.2)) && C.freeRect(rr[0], rr[1], rr[2], rr[3], 1.2);
    const facing = (x, z, list) => {
      let best = 0, bd = 1e9;
      list.forEach(s => { const r = streetRect(s); const dx = Math.max(r[0] - x, 0, x - r[1]), dz = Math.max(r[2] - z, 0, z - r[3]), dd = Math.hypot(dx, dz); if (dd < bd) { bd = dd; best = Math.abs(dx) > Math.abs(dz) ? (x < r[0] ? Math.PI / 2 : -Math.PI / 2) : (z < r[2] ? 0 : Math.PI); } });
      return best;
    };
    const fill = (area, fits, list, gardenK) => {
      for (let gx = area[0]; gx < area[1]; gx += 17) for (let gz = area[2]; gz < area[3]; gz += 16) {
        let w, d, x, z, rr, ok = false;
        for (const [w0, w1] of [[12, 15], [9, 11], [7, 8.5]]) {
          w = R(w0, w1); d = R(w0 - .5, w1 - .5);
          for (const [ox, oz] of [[0, 0], [17 - w - 1.5, 0], [0, 16 - d - 1.5], [17 - w - 1.5, 16 - d - 1.5]]) { x = gx + ox + w / 2 + R(-.6, .6); z = gz + oz + d / 2 + R(-.6, .6); rr = [x - w / 2, x + w / 2, z - d / 2, z + d / 2]; if (fits(rr)) { ok = true; break; } }
          if (ok) break;
        }
        if (!ok) continue;
        if (rand() < gardenK) { for (let i = 0; i < 5; i++) ctx.TREES.push({x: R(rr[0] + 2, rr[1] - 2), z: R(rr[2] + 2, rr[3] - 2), y: 0, s: R(.8, 1.1), k: pick(['apricot', 'mulberry'])}); C.box(rr[0], rr[1], rr[2], rr[3], .1); continue; }
        const f = facing(x, z, list), sw = f % Math.PI !== 0;
        CK.house(ctx, x, z, sw ? d : w, sw ? w : d, f, {y: 0});
      }
    };
    fill([-172, 172, -142, 142], fitsIn, IN_STREETS, .1);

    /* ---- the oasis: fields fed by the karez and canals, orchards, poplar rows ---- */
    const outReserved = OUT_ROADS.concat(OUT_STREETS).map(streetRect).concat([[-226, 226, -196, 196], [-305, -200, -35, 65], [60, 140, 220, 296], [330, 540, -150, 70], [30, 90, -800, -170]]);
    const fieldKeys = ['fieldGreen', 'fieldGold', 'fieldGold', 'fieldMelon', 'grass', 'grass'];
    for (let fx = -820; fx < 820; fx += R(46, 70)) for (let fz = -760; fz < 860; fz += R(40, 64)) {
      const w = R(32, 58), d = R(28, 50), rr = [fx, fx + w, fz, fz + d];
      if (Math.hypot(fx + w / 2, fz + d / 2) > 860) continue;
      if (outReserved.some(r => rectHits(rr, r, 4))) continue;
      /* farther out the oasis gives way to dry steppe */
      const far = Math.hypot(fx + w / 2, fz + d / 2) > 520;
      const k = far ? (rand() < .7 ? 'grass' : 'fieldGold') : pick(fieldKeys);
      flat(k, rr[0], rr[1], rr[2], rr[3], .02); ctx.map.fields.push([...rr, k]);
      if (!far && rand() < .55) { flat('water', rr[0], rr[1], rr[3] + .8, rr[3] + 1.9, .03); ctx.map.water.push([rr[0], rr[1], rr[3] + .8, rr[3] + 1.9]); for (let t = rr[0] + 2; t < rr[1]; t += 7) if (rand() < .5) ctx.TREES.push({x: t, z: rr[3] + 3.2, s: R(.9, 1.2), k: rand() < .7 ? 'poplar' : 'mulberry'}); }
      if (k === 'fieldGold' && rand() < .6) for (let i = 0; i < 3; i++) { const hx = R(rr[0] + 3, rr[1] - 3), hz = R(rr[2] + 3, rr[3] - 3); ctx.PROPS.push({type: 'hay', x: hx, y: 0, z: hz, s: R(.8, 1.1), ry: 0, color: 0xcfae62}); C.circle(hx, hz, 1.4, 2.2); }
      if (k === 'grass' && rand() < .22) ctx.SPOTS.flocks = (ctx.SPOTS.flocks || []).concat({x: (rr[0] + rr[1]) / 2, z: (rr[2] + rr[3]) / 2, r: Math.min(w, d) / 2.6, n: 6 + Math.floor(rand() * 7)});
    }
    /* the canal from the karez outlet runs along the north road towards the gate */
    flat('water', 58.8, 61.2, outlet + 3.5, -172, .03); ctx.map.water.push([58.8, 61.2, outlet + 3.5, -172]);
    for (let z = outlet + 8; z < -176; z += 6) ctx.TREES.push({x: 64.5, z, s: R(.9, 1.15), k: 'poplar'});
    for (const s of OUT_ROADS) { const Hh = s[1] === s[3], a = Hh ? s[0] : s[1], b = Hh ? s[2] : s[3]; for (let t = a; Math.abs(t - a) < Math.abs(b - a) && Math.abs(t) < 520; t += Math.sign(b - a) * 10) for (const o of [-6.5, 6.5]) { if (rand() < .25) continue; const tx = Hh ? t : s[0] + o, tz = Hh ? s[1] + o : t; if (Math.abs(tx - 60) < 8 && tz < -170) continue; ctx.TREES.push({x: tx + R(-.6, .6), z: tz + R(-.6, .6), s: R(.9, 1.2), k: 'poplar'}); } }
    ctx.SPOTS.farmer = (ctx.SPOTS.farmer || []).concat({x: 160, z: 420, ry: 0}, {x: -260, z: 380, ry: 1}, {x: 300, z: 300, ry: 2}, {x: -400, z: -260, ry: 0}, {x: -140, z: 380, ry: 1.2});

    /* ---- far mountains: the Karatau ridge to the north-east ---- */
    engine.mountains([
      {a0: -1.9, a1: -.3, r: 2600, h: 320, color: 0x8a8173, rough: .75, seed: 5},
      {a0: -2.6, a1: -1.7, r: 3000, h: 140, color: 0x958a7a, rough: .5, seed: 12},
      {a0: .1, a1: 3.9, r: 3300, h: 40, color: 0xa39785, rough: .4, seed: 8}
    ]);

    /* ---- commit geometry ---- */
    const meshes = B.build(scene, M, {ground: {cast: false}, street: {cast: false}, grass: {cast: false}, fieldGreen: {cast: false}, fieldGold: {cast: false}, fieldMelon: {cast: false}, water: {cast: false}, windowGlow: {cast: false}, loess: {cast: false}, lampGlow: {cast: false}});
    /* grass tufts on the pastures and between the walls */
    {
      const tufts = [], dens = engine.low ? .45 : 1;
      const spread = (r, n) => { n = Math.round(n * dens); for (let i = 0; i < n; i++) { const x = R(r[0] + .5, r[1] - .5), z = R(r[2] + .5, r[3] - .5); if (!C.solidAt(x, .3, z, .3)) tufts.push({x, y: 0, z, s: R(.4, .8), ry: rand() * 6, h: R(.2, .28)}); } };
      ctx.map.fields.forEach(f => { if (f[4] === 'grass' || f[4] === 'fieldGreen') spread(f, Math.min(260, (f[1] - f[0]) * (f[3] - f[2]) / (f[4] === 'grass' ? 14 : 30))); });
      for (const r of [[-196, 196, -166, -150], [-196, 196, 150, 166], [-196, -180, -150, 150], [180, 196, -150, 150]]) spread(r, 220);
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
    const DETAIL = {shadow: 650, door: 520, wood: 650, woodDark: 650, carpet: 380, awningRed: 520, awningBlue: 520, awningOchre: 520, canvas: 520, reed: 650, bronze: 650, iron: 300, ember: 380, cloth: 520, windowGlow: 520, terracotta: 700, girikh: 900, lampGlow: 200};
    meshes.forEach(m => engine.cull(m, DETAIL[m.userData.key] || 2400, .75));
    ctx.lights.forEach(l => { const p = new T.PointLight(l.color, l.intensity, l.dist, 1.6); p.position.set(l.x, l.y, l.z); scene.add(p); });

    /* ---- walkers, crowd zones, caravan, pilgrims, birds ---- */
    const graph = CK.streetGraph(IN_STREETS.concat(OUT_STREETS).map(s => s.slice(0, 4)));
    ctx.map.streets = IN_STREETS.concat(OUT_STREETS);
    ctx.SPOTS.bazaarZones = [[-66, -14, 66, 96], [-66, -14, 112, 140], [-3, 3, 64, 140], [-28, -14, 96, 112], [5.8, 8.2, 66, 140], [-8.2, -5.8, 66, 140]];
    ctx.SPOTS.caravanPath = [[2, 880], [2, 600], [2, 340], [2, 262], [40, 259], [64, 257], [86, 256]];
    ctx.SPOTS.pilgrimPath = [[2, 340], [2, 150], [2, -8], [22, -10], [50, -10], [64, -12]];
    ctx.SPOTS.pilgrims = 8; ctx.SPOTS.walkers = 80;
    ctx.SPOTS.birds = [[124, -10], [-29, -20]]; ctx.SPOTS.birdY = 6;
    return {ctx, colliders: C, graph, meshes, materials: M};
  };
  (S.cityBuilders = S.cityBuilders || {}).sauran = S.buildSauran;
})();
