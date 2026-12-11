'use strict';
/* Otrar landmark builders (autumn 1219). Same contract as Turkestan: geometry into the Batcher (ctx.B),
   footprints into the Colliders (ctx.C), instanced props, NPC anchors. The Place frame comes from Turkestan
   and carries a base height (oy), because the shahristan stands on a 5 m mound and the citadel on an 11 m one.
   Thin panels always stand ≥ 4 cm proud of the wall behind them (no z-fighting, see textures.js). */
(() => {
  const S = window.SANA3D, K = S.kit, {T, box, cyl, archWall, archSolid, dome, R, rand, pick} = K;
  const TA = () => S.turkestanArchitecture, Place = (...a) => new (TA().Place)(...a);

  /* ---------- city mound (tobe): smooth loess slopes, flat top, and walkable step colliders under the slope ----------
     top: [x0, x1, z0, z1] at height `top`; the slope runs `slope` metres outward down to `base`. */
  function mound(ctx, rect, base, top, slope, opt = {}) {
    const [x0, x1, z0, z1] = rect, X0 = x0 - slope, X1 = x1 + slope, Z0 = z0 - slope, Z1 = z1 + slope, h = top - base;
    const P = [], U = [], I = [];
    /* a,b bottom edge; c,d top edge. u = world coordinate along the edge, v = metres up the slope:
       a trapezoid mapped this way has no shear, so the erosion runnels run straight down the slope */
    const sl = Math.hypot(slope, h);
    const quad = (a, b, c, d, axis, sign) => {
      const k = P.length / 3, u = p => p[axis] * sign;
      P.push(...a, ...b, ...c, ...d); U.push(u(a), 0, u(b), 0, u(c), sl, u(d), sl); I.push(k, k + 1, k + 2, k, k + 2, k + 3);
    };
    quad([X0, base, Z1], [X1, base, Z1], [x1, top, z1], [x0, top, z1], 0, 1);    /* south */
    quad([X1, base, Z0], [X0, base, Z0], [x0, top, z0], [x1, top, z0], 0, -1);   /* north */
    quad([X1, base, Z1], [X1, base, Z0], [x1, top, z0], [x1, top, z1], 2, -1);   /* east */
    quad([X0, base, Z0], [X0, base, Z1], [x0, top, z1], [x0, top, z0], 2, 1);    /* west */
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    ctx.B.add('loess', g);
    /* flat top with metric UVs */
    const tg = new T.PlaneGeometry(x1 - x0, z1 - z0); tg.rotateX(-Math.PI / 2);
    { const uv = tg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) + x0, uv.getY(i) * (z1 - z0) - z1); }
    ctx.B.add(opt.topKey || 'ground', tg, (x0 + x1) / 2, top, (z0 + z1) / 2);
    /* nested boxes 0.25 m apart in height: you can climb the slope anywhere, but never sink into it */
    const n = Math.max(1, Math.round(h / .25));
    for (let i = 0; i < n; i++) { const s = slope * (i + 1) / n, c = ctx.C.box(X0 + s, X1 - s, Z0 + s, Z1 - s, base + h * (i + 1) / n); c.terrain = true; }
    ctx.map.mounds.push([X0, X1, Z0, Z1, opt.mapColor]);
  }
  /* a road ramp laid on a mound slope (visual only — the step colliders already carry the walker) */
  function ramp(ctx, x, zTop, zToe, yTop, yToe, w, alongX = false) {
    const g = new T.PlaneGeometry(w, Math.hypot(zToe - zTop, yTop - yToe)), a = Math.atan2(yTop - yToe, Math.abs(zToe - zTop));
    g.rotateX(-Math.PI / 2 + a * Math.sign(zToe - zTop)); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * 12);
    if (alongX) g.rotateY(Math.PI / 2);
    const cx = alongX ? (zTop + zToe) / 2 : x, cz = alongX ? x : (zTop + zToe) / 2;
    ctx.B.add('street', g, cx, (yTop + yToe) / 2 + .12, cz);
  }

  /* ---------- walls: pakhsa curtain, round towers, battlements, gates between two towers ---------- */
  function cityWall(ctx, rect, o) {
    const [x0, x1, z0, z1] = rect, t = o.t, h = o.h, key = o.key, y = o.y, P = Place(ctx, 0, 0, 0, y), C = ctx.C;
    const sides = {n: [x0, z0, x1, z0], s: [x0, z1, x1, z1], w: [x0, z0, x0, z1], e: [x1, z0, x1, z1]};
    for (const [name, [ax, az, bx, bz]] of Object.entries(sides)) {
      const horiz = az === bz, a = horiz ? ax : az, b = horiz ? bx : bz, gt = o.gateTower;
      const gates = o.gates.filter(g => g.side === name).sort((p, q) => p.at - q.at);
      let cur = a; const pieces = [];
      for (const g of gates) { pieces.push([cur, g.at - g.w / 2 - gt * 1.08]); cur = g.at + g.w / 2 + gt * 1.08; }
      pieces.push([cur, b]);
      for (const [p0, p1] of pieces) {
        const len = p1 - p0; if (len < .5) continue; const mid = (p0 + p1) / 2;
        if (horiz) { P.box(key, len, h, t, mid, 0, az); P.box(key, len, .9, t + 1.2, mid, 0, az); TA().merlons(P, len, p0, az + t * .3, 1, 0, h, t, key); C.box(p0, p1, az - t / 2, az + t / 2, y + h + 1.2); }
        else { P.box(key, t, h, len, ax, 0, mid); P.box(key, t + 1.2, .9, len, ax, 0, mid); TA().merlons(P, len, ax + t * .3, p0, 0, 1, h, t, key); C.box(ax - t / 2, ax + t / 2, p0, p1, y + h + 1.2); }
        const n = Math.floor(len / o.spacing);
        for (let i = 1; i <= n; i++) { const s = p0 + len * i / (n + 1); horiz ? TA().tower(P, s, az, o.towerR, h + 2.2, key) : TA().tower(P, ax, s, o.towerR, h + 2.2, key); }
      }
      for (const g of gates) {
        const gx = horiz ? g.at : ax, gz = horiz ? az : g.at, ry = horiz ? 0 : Math.PI / 2;
        const G = Place(ctx, gx, gz, ry, y), tx = g.w / 2 + gt * 1.08, aw = g.w + gt * 1.7;
        for (const s of [-1, 1]) TA().tower(G, s * tx, 0, gt, h + 4, key);
        G.geo(key, archWall(aw, h + 2.6, t + 1.4, g.w, h * .45, g.w * .5), 0, 0, 0);
        G.box(key, aw, .7, t + 1.8, 0, h + 2.6, 0);
        for (const s of [-1, 1]) G.col(gt * .85, t + 1.4, s * (g.w / 2 + gt * .42), 0, h + 3.3);
        /* heavy leaves swung open against the passage walls */
        for (const s of [-1, 1]) { const d = new T.BoxGeometry(g.w / 2 - .1, h * .45 + g.w * .25, .16); d.translate(s * (g.w / 4), (h * .45 + g.w * .25) / 2, 0); d.rotateY(s * 1.45); G.geo('woodDark', d, s * g.w / 2 - s * .15, 0, -(t / 2 + .5)); }
        G.spot('guard', -g.w / 2 + .9, t / 2 + 2.6, 0); G.spot('guard', g.w / 2 - .9, t / 2 + 2.6, 0);
        G.spot('guard', g.w / 2 - 1, -t / 2 - 2.4, Math.PI);
      }
    }
    for (const [cx, cz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) TA().tower(P, cx, cz, o.towerR * 1.3, h + 3, key);
    ctx.map.walls.push(rect);
  }

  /* ======================= Citadel of Qayir Khan ======================= */
  function citadel(ctx, H, HC) {
    const top = [60, 160, 30, 128];
    mound(ctx, top, H, HC, 8, {mapColor: 'rgba(150,112,76,.6)'});
    cityWall(ctx, [63, 157, 33, 125], {t: 3, h: 6, key: 'pakhsa', y: HC, towerR: 3, spacing: 30, gateTower: 3.4, gates: [{side: 'w', at: 80, w: 4.6}]});
    /* ramp from the shahristan up to the citadel gate */
    ramp(ctx, 80, 60, 52, HC, H, 6, true);
    /* palace: courtyard house of the governor, iwan portal facing west, domed audience hall behind it */
    const P = Place(ctx, 118, 79, -Math.PI / 2, HC); /* local +z → world −x (faces the gate) */
    P.box('stone', 30, .3, 26, 0, 0, 0); P.col(30, 26, 0, 0, .3);
    for (const s of [-1, 1]) { P.box('adobeLight', 6, 6.5, 22, s * 12, .3, -1, 0, 0xf2e2c6); P.col(6, 22, s * 12, -1, 6.8); P.box('roof', 6.4, .3, 22.4, s * 12, 6.8, -1); }
    P.box('karBrick', 18, 9, 7, 0, .3, -8.5); P.col(18, 7, 0, -8.5, 9.3);
    /* iwan: tall arched portal with terracotta frame */
    P.geo('karBrick', archWall(14, 12, 2.4, 6, 5.5, 3.2), 0, .3, -4.2); P.col(4, 2.4, -5, -4.2, 12.3); P.col(4, 2.4, 5, -4.2, 12.3);
    for (const s of [-1, 1]) P.box('terracotta', 3, 9, .1, s * 5.4, 1.5, -2.96);
    P.box('terracotta', 14, 1.6, .1, 0, 10.2, -2.96); P.box('band', 14.2, .5, .14, 0, 9.6, -2.94);
    /* domed hall above the back block */
    P.geo('karBrick', cyl(5.2, 5.2, 2, 24, true), 0, 10.3, -8.5); P.geo('brickDome', dome(5.2, 4.6, 28, 10), 0, 11.3, -8.5);
    P.box('woodDark', 1.4, 2.2, .12, 0, .3, -4.95 + 1.1 - 1.2 + .03);
    /* keep (keshk): square tower in the north-east corner of the citadel */
    const Q = Place(ctx, 146, 44, 0, HC);
    Q.box('pakhsa', 11, 15, 11, 0, 0, 0); Q.col(11, 11, 0, 0, 15.4); Q.box('pakhsa', 12, .8, 12, 0, 15, 0);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const a = i * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a); Q.box('pakhsa', i % 2 ? 1.1 : 1.6, 1.1, i % 2 ? 1.6 : 1.1, nx * 5.4 + nz * s * 3.2, 15.8, nz * 5.4 - nx * s * 3.2); }
    for (const [x, z] of [[-3, 5.56], [3, 5.56]]) Q.geo('shadow', archSolid(.7, 1.4, .5, .08), x, 9, z);
    /* stores for the siege: jars of grain and water, piles of stones on the wall walk */
    for (let i = 0; i < 10; i++) { const lx = R(-12, 12), lz = R(4, 10); P.prop('khum', lx, .3, lz, R(.9, 1.2), 0, 0xa8754a); P.circle(lx, lz, .6, 1.8); }
    for (let i = 0; i < 18; i++) ctx.PROPS.push({type: 'stone', x: R(70, 150), y: HC, z: pick([R(36, 40), R(118, 122)]), s: R(.8, 1.3), ry: R(0, 6), color: 0x9a8f80});
    ctx.TREES.push({x: 132, z: 100, y: HC, s: 1.2, k: 'elm'}, {x: 96, z: 58, y: HC, s: 1, k: 'mulberry'});
    P.spot('guard', 6, 4, 0); P.spot('guard', -6, 4, 0); P.spot('sitter', 0, 1.6, 0);
    ctx.map.landmarks.push([110, 79, 30, 26]);
  }

  /* ======================= Friday mosque and minaret ======================= */
  function mosque(ctx, H) {
    const P = Place(ctx, -48, -42, Math.PI / 2, H); /* front (+z local) faces east, onto the plaza */
    const W = 36, D = 30, wh = 7, t = 1.2;
    P.box('stone', W + 1, .3, D + 1, 0, 0, 0); P.col(W + 1, D + 1, 0, 0, .3);
    const y0 = .3;
    /* outer walls (front wall split around the portal) */
    P.box('karBrick', W, wh, t, 0, y0, -D / 2 + t / 2); P.col(W, t, 0, -D / 2 + t / 2, wh + y0);
    for (const s of [-1, 1]) { P.box('karBrick', t, wh, D, s * (W / 2 - t / 2), y0, 0); P.col(t, D, s * (W / 2 - t / 2), 0, wh + y0); }
    for (const s of [-1, 1]) { P.box('karBrick', W / 2 - 6, wh, t, s * (W / 4 + 3), y0, D / 2 - t / 2); P.col(W / 2 - 6, t, s * (W / 4 + 3), D / 2 - t / 2, wh + y0); }
    /* cornice: four strips on the outer faces (not a slab — the courtyard stays open to the sky) */
    for (const s of [-1, 1]) { P.box('band', W + .3, .6, .14, 0, y0 + wh - .5, s * (D / 2 + .07)); P.box('band', .14, .6, D + .3, s * (W / 2 + .07), y0 + wh - .5, 0); }
    /* portal (pishtaq) */
    P.geo('karBrick', archWall(12, 12.5, 2.6, 4.6, 5, 2.6), 0, y0, D / 2 + .1); P.col(3.7, 2.6, -4.15, D / 2 + .1, 12.8); P.col(3.7, 2.6, 4.15, D / 2 + .1, 12.8);
    for (const s of [-1, 1]) P.box('terracotta', 2.6, 9.6, .1, s * 4.4, y0 + 1.2, D / 2 + 1.46);
    P.box('terracotta', 12, 2, .1, 0, y0 + 10.2, D / 2 + 1.46); P.box('band', 12.2, .5, .14, 0, y0 + 9.6, D / 2 + 1.48);
    /* prayer hall at the back: flat roof on wooden columns, dome over the mihrab bay */
    const hz0 = -D / 2 + t, hz1 = -3;
    P.box('roof', W - 2 * t, .4, hz1 - hz0, 0, y0 + 5.2, (hz0 + hz1) / 2);
    P.box('woodDark', W - 2 * t, .3, .4, 0, y0 + 4.9, hz1 - .2);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) { const lx = -14.4 + i * 4.8, lz = hz0 + 2.6 + j * 3.6; if (Math.abs(lx) < 3 && j < 2) continue; P.cyl('wood', .16, .2, 4.9, lx, y0, lz, 8); P.box('woodDark', .6, .3, .6, lx, y0 + 4.6, lz); P.circle(lx, lz, .22, 5); }
    P.box('karBrick', 7.2, 1.2, 7.2, 0, y0 + 5.6, hz0 + 4.6); P.geo('karBrick', cyl(3.2, 3.2, 1.6, 24, true), 0, y0 + 7.6, hz0 + 4.6); P.geo('brickDome', dome(3.3, 3.4, 28, 10), 0, y0 + 8.4, hz0 + 4.6);
    P.geo('shadow', archSolid(2, 2.6, 1, .1), 0, y0, hz0 + .08); P.geo('terracotta', archSolid(3, 3.4, 1.3, .06), 0, y0, hz0 + .02);
    /* side galleries */
    for (const s of [-1, 1]) {
      P.box('roof', 4, .35, D - 2 * t - (hz1 - hz0), s * (W / 2 - t - 2), y0 + 4.4, (hz1 + D / 2 - t) / 2);
      for (let lz = hz1 + 2; lz < D / 2 - t - 1; lz += 3.4) { P.cyl('wood', .14, .17, 4.4, s * (W / 2 - t - 4), y0, lz, 8); P.circle(s * (W / 2 - t - 4), lz, .2, 4.6); }
    }
    /* courtyard: paving, ablution pool, two trees */
    P.box('stone', 18, .06, 13, 0, y0, 5); P.box('stone', 3.4, .45, 3.4, 0, y0, 5.5); P.box('water', 2.8, .04, 2.8, 0, y0 + .43, 5.5); P.col(3.4, 3.4, 0, 5.5, y0 + .45);
    { const [ax, az] = P.w(-6, 8), [bx, bz] = P.w(6, 8); ctx.TREES.push({x: ax, z: az, y: H + y0, s: 1, k: 'elm'}, {x: bx, z: bz, y: H + y0, s: 1, k: 'elm'}); }
    P.spot('sitter', -3, -6, Math.PI); P.spot('sitter', 2.5, -6.5, Math.PI); P.spot('pilgrim', 1, 3, Math.PI);
    /* minaret: tapering brick shaft with patterned bands and an arcaded lantern (Karakhanid type) */
    const M = Place(ctx, -29, -20, 0, H);
    M.box('karBrick', 7.4, 2.6, 7.4, 0, 0, 0); M.col(7.4, 7.4, 0, 0, 34);
    let y = 2.6, r = 3.1;
    const seg = [[4.5, 'karBrick'], [1.6, 'brickOrn'], [6, 'karBrick'], [1.4, 'brickOrn'], [5.5, 'karBrick'], [1.2, 'brickOrn'], [4.8, 'karBrick']];
    for (const [h, k] of seg) { const r2 = r - h * .03; M.geo(k, cyl(r2, r, h, 28), 0, y + h / 2, 0); y += h; r = r2; }
    M.geo('karBrick', cyl(r + .55, r, .8, 28), 0, y + .4, 0); y += .8;               /* corbelled balcony */
    M.geo('band', cyl(r + .58, r + .58, .3, 28, true), 0, y - .15, 0);
    const lr = r - .2; M.geo('karBrick', cyl(lr, lr, 3, 24, true), 0, y + 1.5, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, g = archSolid(.8, 1.5, .5, .1); g.rotateY(a); M.geo('shadow', g, Math.sin(a) * (lr + .03), y + .6, Math.cos(a) * (lr + .03)); }
    M.geo('karBrick', cyl(lr + .3, lr + .3, .5, 24), 0, y + 3.25, 0); M.geo('brickDome', dome(lr, 1.8, 20, 8), 0, y + 3.5, 0);
    M.cyl('bronze', .05, .1, 1.4, 0, y + 5.2, 0, 6);
    ctx.map.landmarks.push([-48, -42, D + 1, W + 1]);
  }

  /* ======================= Library (walk-in interior) ======================= */
  function library(ctx, H) {
    /* interior: local x ±7.4, z ±11.4, floor at +0.3, ceiling underside at +6.3; door in the +z wall (east) */
    const P = Place(ctx, -120, -42, Math.PI / 2, H), y0 = .3, ih = 6, ix = 7.4, iz = 11.4, t = 1;
    P.box('stone', 2 * (ix + t) + .8, y0, 2 * (iz + t) + .8, 0, 0, 0); P.col(2 * (ix + t) + .8, 2 * (iz + t) + .8, 0, 0, y0);
    /* walls: brick outside, plaster lining inside (lining is a separate thin box: its back face sits on the
       brick's inner face but both are hidden behind the lining, so nothing visible is coplanar) */
    const wall = (w, d, lx, lz, lining) => { P.box('karBrick', w, ih + .9, d, lx, y0, lz); P.col(w, d, lx, lz, ih + 1.2 + y0); P.box('ganch', lining[0], ih, lining[1], lining[2], y0, lining[3]); };
    for (const s of [-1, 1]) wall(t, 2 * (iz + t), s * (ix + t / 2), 0, [.1, 2 * iz, s * (ix - .05), 0]);
    wall(2 * ix, t, 0, -(iz + t / 2), [2 * ix, .1, 0, -(iz - .05)]);
    /* front wall with the door */
    P.geo('karBrick', archWall(2 * ix + 2 * t, ih + .9, t, 2.4, 2.6, 1.1), 0, y0, iz + t / 2);
    P.geo('ganch', archWall(2 * ix, ih, .1, 2.4, 2.6, 1.1), 0, y0, iz - .05);
    for (const s of [-1, 1]) P.col(ix + t - 1.2, t, s * ((ix + t) / 2 + .6), iz + t / 2, ih + 1.2 + y0);
    for (const s of [-1, 1]) P.box('terracotta', .7, 3.9, .06, s * 1.6, y0, iz + t + .03);
    P.box('terracotta', 3.9, .7, .06, 0, y0 + 3.9, iz + t + .03);
    P.box('band', 2 * (ix + t) + .2, .5, 2 * (iz + t) + .2, 0, y0 + ih + .6, 0);
    /* ceiling: dark wooden beams over a reed-and-clay roof; three small domes outside on top */
    P.box('roof', 2 * (ix + t), .6, 2 * (iz + t), 0, y0 + ih, 0);
    P.box('woodDark', 2 * ix, .06, 2 * iz, 0, y0 + ih - .06, 0);
    for (let lz = -iz + 1.2; lz < iz; lz += 1.6) P.box('wood', 2 * ix, .22, .22, 0, y0 + ih - .28, lz);
    for (const lz of [-6, 0, 6]) { P.geo('karBrick', cyl(1.8, 1.8, .8, 20, true), 0, y0 + ih + .6, lz); P.geo('brickDome', dome(1.8, 1.6, 20, 7), 0, y0 + ih + 1, lz); }
    /* high windows (glowing grilles) along the side walls, just under the beams */
    for (const s of [-1, 1]) for (const lz of [-7, -2.4, 2.4, 7]) { const g = archSolid(.8, .9, .45, .06); g.rotateY(-s * Math.PI / 2); P.geo('windowGlow', g, s * (ix - .14), y0 + ih - 1.9, lz); }
    /* shelves of manuscripts along both long walls */
    for (const s of [-1, 1]) for (let lz = -iz + 1.6; lz < iz - 2.4; lz += 2.7) {
      const sx = s * (ix - .36);
      P.box('woodDark', .06, 3.4, 2.4, s * (ix - .13), y0, lz);
      for (const yy of [0, .82, 1.64, 2.46, 3.3]) P.box('wood', .5, .08, 2.5, sx, y0 + yy, lz);
      for (const ss of [-1, 1]) P.box('wood', .5, 3.4, .08, sx, y0, lz + ss * 1.24);
      const g = box(2.36, 3.25, .02); g.rotateY(-s * Math.PI / 2); P.geo('books', g, s * (ix - .19), y0 + .08 + 3.25 / 2, lz);
      P.col(.6, 2.6, sx, lz, 3.4 + y0);
    }
    /* back wall: a big carved niche and two scroll racks */
    P.geo('terracotta', archSolid(4, 3.8, 1.8, .06), 0, y0, -(iz - .14));
    for (const s of [-1, 1]) { P.box('wood', 1.8, 1.4, .6, s * 4.6, y0, -(iz - .4)); P.col(1.8, .6, s * 4.6, -(iz - .4), 1.4 + y0); for (let i = 0; i < 6; i++) P.prop('roll', s * 4.6 + (i % 3 - 1) * .5, y0 + 1.4 + Math.floor(i / 3) * .36, -(iz - .4), .8, 0, pick([0xe8dcbc, 0xd9c49a, 0xefe3c8])); }
    /* fired-brick floor, a carved plaster frieze around the hall */
    P.box('stone', 2 * ix, .04, 2 * iz, 0, y0, 0, 0, 0xd8b88e); /* smooth warm floor: fine brick joints shimmer at grazing angles */
    for (const s of [-1, 1]) { P.box('band', .05, .45, 2 * iz - .2, s * (ix - .125), y0 + 3.75, 0); }
    for (const s of [-1, 1]) P.box('band', 2 * ix - .2, .45, .05, 0, y0 + 3.75, s * (iz - .125));
    /* reading carpet with low book stands (rahle) and cushions */
    P.box('carpet', 6, .03, 9, 0, y0 + .04, -1);
    for (const [lx, lz] of [[-1.6, -3.2], [1.6, -3.2], [-1.6, 1.4], [1.6, 1.4]]) {
      const st = new T.BoxGeometry(.5, .45, .04); st.rotateX(.6); P.geo('wood', st, lx, y0 + .3, lz);
      const bk = new T.BoxGeometry(.46, .3, .02); bk.rotateX(.6); P.geo('canvas', bk, lx, y0 + .5, lz + .02, 0, 0xf2e8d0);
      P.box('awningRed', .7, .14, .7, lx, y0 + .03, lz + .9);
    }
    /* hanging oil lamps (one real light for the whole hall) */
    for (const lz of [-5, 0, 5]) { P.cyl('bronze', .02, .02, 1.2, 0, y0 + ih - 1.2, lz, 4); P.geo('lampGlow', new T.SphereGeometry(.16, 10, 8), 0, y0 + ih - 1.4, lz); P.cyl('bronze', .22, .12, .12, 0, y0 + ih - 1.58, lz, 10); }
    { const [lx, lz] = P.w(0, 0); ctx.lights.push({x: lx, y: H + y0 + ih - 1.6, z: lz, color: 0xffc98a, intensity: 1.15, dist: 20}); }
    P.spot('sitter', -1.6, -2.4, Math.PI); P.spot('sitter', 1.6, 2.2, Math.PI); P.spot('trader', 3.8, -7.5, -Math.PI / 2);
    ctx.map.landmarks.push([-120, -42, 2 * (iz + t), 2 * (ix + t)]);
  }

  /* ======================= Bathhouse ======================= */
  function bath(ctx, H) {
    const P = Place(ctx, -122, 60, 0, H);
    P.box('karBrick', 18, 2, 13, 0, 0, 0); P.box('adobe', 18.6, .25, 13.6, 0, 2, 0);
    for (const [x, z, r] of [[-5.5, -3, 2.2], [0, -3, 2.6], [5.5, -3, 2.2], [-5.5, 3, 1.9], [0, 3, 2.2], [5.5, 3, 1.9]]) {
      P.geo('brickDome', dome(r, r * .8, 22, 7), x, 2.25, z); P.cyl('stone', .25, .3, .45, x, 2.25 + r * .8 - .1, z, 8);
    }
    P.box('karBrick', 3.8, 3.4, 1.2, 0, 0, 7); TA().closedDoor(P, 1.3, 1.7, .65, 7.62);
    P.box('karBrick', 2.4, 3.2, 2.4, 9.6, 0, -2); P.box('ember', .9, .5, .1, 9.6, .2, -.78); P.emit('smoke', 9.6, 3.4, -2); P.emit('steam', 0, 4.4, -3);
    P.box('woodDark', 1.4, .9, 1.6, 11.6, 0, 1); /* firewood stack */
    P.col(18.6, 13.6, 0, 0, 2.3); P.col(3.8, 1.2, 0, 7, 3.4); P.col(2.4, 2.4, 9.6, -2, 3.2);
    ctx.map.landmarks.push([-122, 60, 18, 13]);
  }

  /* ======================= Bazaar on the mound ======================= */
  const GOODS = [['pot', [0xd2b060, 0x3f8f6e, 0xe8e0c8, 0xb5764a]], ['roll', [0x8a2a22, 0x2a4a86, 0xe8dcc0, 0x3f6e3a, 0xc48a2c]], ['pile', [0xd7892e, 0xc9772a]], ['pile', [0x5b2f2a, 0x7a4a2a]], ['melon', [0xc9c060, 0xa5b04a]], ['sack', [0xd8c8a6, 0xcab48a]], ['iron', [0x4a4642, 0x5a5550]]];
  function stall(ctx, x, z, ry, awn, y) {
    const P = Place(ctx, x, z, ry, y);
    P.box('adobe', 3.4, 2.6, .5, 0, 0, -1.5);
    for (const s of [-1, 1]) { P.box('wood', .14, 2.4, .14, s * 1.55, 0, 1.2); P.box('wood', .14, 2.8, .14, s * 1.55, 0, -1.2); }
    const a = new T.PlaneGeometry(3.5, 3); a.rotateX(-Math.PI / 2 + .22); P.geo(awn, a, 0, 2.55, 0);
    P.box('wood', 3, .8, .9, 0, 0, .7);
    const [type, cols] = pick(GOODS);
    for (let i = 0; i < 3; i++) P.prop(type, -1 + i, .8, .7, type === 'roll' || type === 'pile' ? .8 : .6, R(0, 3), pick(cols));
    P.col(3.4, 3.2, 0, -.1, 2.6); P.spot('merchant', 0, -.6, 0);
  }
  function bazaar(ctx, H) {
    const awn = ['awningRed', 'awningBlue', 'awningOchre', 'canvas'];
    for (let x = -64; x <= -16; x += 6.5) for (const z of [72, 88, 104, 120, 134]) { if (x > -40 && x < -30 && z > 95 && z < 112) continue; stall(ctx, x, z, rand() < .5 ? 0 : Math.PI, pick(awn), H); }
    /* covered rows (rasta) along the main street */
    const P = Place(ctx, 0, 0, 0, H), C = ctx.C;
    for (const s of [-1, 1]) {
      const gap = z => s > 0 && Math.abs(z - 80) < 4.6; /* passage east to the citadel ramp */
      for (let z = 66; z < 142; z += 3) { if (gap(z)) continue; P.box('wood', .16, 3.2, .16, s * 5.2, 0, z); P.circle(s * 5.2, z, .18, 3.2); }
      P.box('wood', .2, .25, 76, s * 5.2, 3.2, 104); P.geo('reed', box(4.6, .12, 76), s * 7.4, 3.35, 104);
      for (let z = 67.5; z < 140; z += 3.6) {
        if (gap(z)) continue;
        P.box('adobe', 4, 3.8, 3.4, s * 11.6, 0, z); C.box(s > 0 ? 8.6 : -13.6, s > 0 ? 13.6 : -8.6, z - 1.75, z + 1.75, H + 3.8);
        P.geo('shadow', box(.05, 2.4, 2.4), s * 9.55, 1.2, z); P.box('wood', .9, .7, 2.8, s * 9.1, 0, z);
        const [type, cols] = pick(GOODS); P.prop(type, s * 9.1, .7, z - .7, .7, R(0, 3), pick(cols)); P.prop(type, s * 9.1, .7, z + .7, .7, R(0, 3), pick(cols));
        if (rand() < .7) P.spot('merchant', s * 8.05, z, s > 0 ? -Math.PI / 2 : Math.PI / 2);
      }
      if (s > 0) { P.box('roof', 4.2, .25, 75.4 - 66, s * 11.6, 3.8, (65.8 + 75.4) / 2); P.box('roof', 4.2, .25, 141.6 - 84.6, s * 11.6, 3.8, (84.6 + 141.6) / 2); }
      else P.box('roof', 4.2, .25, 74, s * 11.6, 3.8, 104);
    }
    /* well in the middle of the square */
    P.cyl('stone', .9, 1, .8, -35, 0, 104, 16); P.box('water', 1.1, .02, 1.1, -35, .72, 104); P.circle(-35, 104, 1.05, 1.2);
    P.box('wood', .12, 2, .12, -35.9, .8, 104); P.box('wood', .12, 2, .12, -34.1, .8, 104); P.box('wood', 2, .12, .12, -35, 2.7, 104);
    ctx.map.bazaar = [-70, 14, 62, 142];
  }

  /* ======================= Potters' quarter (rabad, west) ======================= */
  function potters(ctx) {
    const P = Place(ctx, 0, 0, 0, 0);
    const kiln = (x, z) => { P.geo('adobe', cyl(2.1, 2.3, 1.6, 20), x, .8, z); P.geo('adobe', dome(2.1, 2, 20, 8, 0, 0, t => Math.cos(t * Math.PI / 2) ** .6), x, 1.6, z); P.box('shadow', .9, .9, .3, x, .3, z + 2.2); P.box('ember', .7, .4, .1, x, .35, z + 2.34); P.circle(x, z, 2.3, 3.6); P.emit('smoke', x, 3.7, z); };
    const shed = (x, z, w, d) => {
      P.box('adobe', w, 3, .5, x, 0, z - d / 2); P.col(w, .5, x, z - d / 2, 3);
      for (const s of [-1, 1]) { P.box('adobe', .5, 3, d, x + s * w / 2, 0, z); P.col(.5, d, x + s * w / 2, z, 3); }
      for (const s of [-1, 1]) P.box('wood', .16, 3, .16, x + s * (w / 2 - .4), 0, z + d / 2 - .2);
      P.geo('reed', box(w + .6, .14, d + .6), x, 3.05, z);
    };
    for (const [x, z] of [[-236, -16], [-262, -18], [-238, 34], [-266, 38]]) kiln(x, z);
    shed(-284, 14, 10, 6); shed(-218, 16, 8, 6);
    for (let i = 0; i < 8; i++) { P.box('wood', 2.6, .08, .6, -250 + (i % 4) * 3.2 - 4, .9 + Math.floor(i / 4) * .8, 6); }
    for (let i = 0; i < 26; i++) P.prop('pot', -254 + (i % 13) * .6, .98 + Math.floor(i / 13) * .8, 6, .5, 0, pick([0xd2b060, 0x3f8f6e, 0xe8e0c8, 0xb5764a, 0xa86c45]));
    P.col(13, .8, -250, 6, 2);
    for (let i = 0; i < 16; i++) { const x = R(-292, -212), z = pick([R(-8, -4), R(24, 28)]); P.prop(rand() < .4 ? 'khum' : 'pot', x, 0, z, R(.6, 1), 0, pick([0xb07a4e, 0xa86c45, 0xc28a5a])); P.circle(x, z, .5, 1.4); }
    P.box('stone', 4, .1, 3, -250, 0, 42); P.box('roof', 3.4, .04, 2.4, -250, .1, 42, 0, 0x8a6a4a); /* clay pit */
    P.spot('potter', -286, 15.5, 0); P.spot('potter', -218, 17.5, 0); P.spot('trader', -246, -4, .4);
    ctx.map.landmarks.push([-252, 18, 70, 6]);
  }

  /* ======================= Caravanserai (rabad, south) ======================= */
  function caravanserai(ctx) {
    const x0 = 70, x1 = 126, z0 = 230, z1 = 282, cz = 256, D = 6, Hh = 5.4, gw = 4.6, P = Place(ctx, 0, 0, 0, 0), C = ctx.C;
    const blocks = [[x0, x1, z0, z0 + D, 's'], [x0, x1, z1 - D, z1, 'n'], [x1 - D, x1, z0 + D, z1 - D, 'w'], [x0, x0 + D, z0 + D, cz - gw / 2, 'e'], [x0, x0 + D, cz + gw / 2, z1 - D, 'e']];
    for (const [a, b, c, d, face] of blocks) {
      const w = b - a, dd = d - c, mx = (a + b) / 2, mz = (c + d) / 2;
      P.box('adobe', w, Hh, dd, mx, 0, mz); P.box('roof', w + .3, .3, dd + .3, mx, Hh, mz); C.box(a, b, c, d, Hh + .3);
      const horiz = face === 's' || face === 'n', len = horiz ? w - 2 * D : dd, n = Math.max(1, Math.floor(len / 4));
      const fz = face === 's' ? d + .35 : face === 'n' ? c - .35 : 0, fx = face === 'w' ? a - .35 : face === 'e' ? b + .35 : 0;
      for (let i = 0; i < n; i++) {
        const u = (horiz ? a + D : c) + (i + .5) * len / n, g = archWall(len / n, Hh - .2, .7, len / n - 1.1, 2.2, 1.1);
        if (!horiz) g.rotateY(Math.PI / 2);
        P.geo('adobeLight', g, horiz ? u : fx, 0, horiz ? fz : u);
        const sh = box(horiz ? len / n - 1 : .05, 3.2, horiz ? .05 : len / n - 1);
        P.geo('shadow', sh, horiz ? u : fx + (face === 'w' ? .32 : -.32), 1.6, horiz ? fz + (face === 's' ? -.32 : .32) : u);
      }
    }
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { P.cyl('adobe', 2.4, 2.8, 7.4, x, 0, z, 16); C.circle(x, z, 2.8); }
    const G = Place(ctx, x0 - .6, cz, -Math.PI / 2, 0);
    G.geo('karBrick', archWall(12, 10.5, 2.4, gw, 3.6, 2.3), 0, 0, 0);
    for (const s of [-1, 1]) G.box('terracotta', 2.6, 7.4, .1, s * 4.3, 1, -1.26);
    G.box('band', 12.1, 1, 2.5, 0, 8.6, 0);
    C.box(x0 - 1.8, x0 + .6, cz - 6, cz - gw / 2); C.box(x0 - 1.8, x0 + .6, cz + gw / 2, cz + 6);
    P.box('stone', 5, .45, 5, 98, 0, 256); P.box('water', 4.2, .05, 4.2, 98, .42, 256); C.box(95.5, 100.5, 253.5, 258.5, .45);
    P.cyl('stone', .8, .9, .25, 110, 0, 268, 12); P.box('ember', .6, .12, .6, 110, .2, 268); P.emit('smoke', 110, .5, 268);
    for (let i = 0; i < 18; i++) { const x = R(80, 116), z = pick([R(239, 245), R(267, 273)]); P.prop(rand() < .5 ? 'bale' : 'sack', x, 0, z, R(.8, 1.2), R(0, 3), pick([0xcab48a, 0xb9a27a, 0xd8c8a6, 0x9c7a52])); C.circle(x, z, .7, 1.2); }
    for (let i = 0; i < 6; i++) ctx.SPOTS.camelRest = (ctx.SPOTS.camelRest || []).concat({x: R(84, 112), z: R(249, 263), ry: R(0, 6)});
    for (let i = 0; i < 4; i++) ctx.SPOTS.horse = (ctx.SPOTS.horse || []).concat({x: 78.5, z: 240 + i * 2.6, ry: Math.PI / 2});
    for (const [x, z] of [[88, 262], [106, 248], [94, 270]]) P.spot('trader', x, z, R(0, 6));
    ctx.map.landmarks.push([98, 256, 56, 52]);
  }

  /* ======================= Mausoleum of Arystan Bab ======================= */
  function arystanBab(ctx) {
    const P = Place(ctx, 470, 120, -Math.PI / 2, 0); /* portal faces west (local +z → world −x) */
    P.box('stone', 13, .35, 13, 0, 0, 0); P.col(13, 13, 0, 0, .35);
    P.box('karBrick', 9, 6.2, 9, 0, .35, -.5); P.col(9, 9, 0, -.5, 6.6);
    P.geo('karBrick', archWall(8, 8.6, 1.6, 2.6, 2.9, 1.4), 0, .35, 4.8); P.col(2.7, 1.6, -2.65, 4.8, 9); P.col(2.7, 1.6, 2.65, 4.8, 9);
    TA().closedDoor(P, 1.4, 2, .7, 4.02, .35);
    for (const s of [-1, 1]) P.box('terracotta', 1.6, 5.6, .1, s * 3, 1.4, 5.65);
    P.box('band', 8.2, .5, 1.8, 0, 7.4, 4.8);
    P.geo('karBrick', cyl(3.8, 3.8, 1.5, 28, true), 0, 7.3, -.5); P.geo('brickDome', dome(3.9, 4, 30, 10), 0, 8.05, -.5);
    P.cyl('bronze', .05, .1, 1.2, 0, 12, -.5, 6);
    /* the old cemetery around it */
    for (let i = 0; i < 46; i++) {
      const a = rand() * Math.PI * 2, r = R(10, 30), x = 470 + Math.cos(a) * r, z = 120 + Math.sin(a) * r;
      if (x < 470 && Math.abs(z - 120) < 6) continue;
      ctx.PROPS.push({type: rand() < .55 ? 'grave' : 'grave2', x, y: 0, z, s: R(.9, 1.2), ry: R(-.3, .3) + Math.PI / 2, color: pick([0xb3a58e, 0xa79a83, 0xc2b59c, 0x8f8574])});
      ctx.C.circle(x, z, .6, 1);
    }
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + .3; ctx.TREES.push({x: 470 + Math.cos(a) * 36, z: 120 + Math.sin(a) * 36, s: R(.9, 1.2), k: pick(['elm', 'mulberry', 'poplar'])}); }
    ctx.map.landmarks.push([470, 120, 9, 9]);
  }

  /* ======================= The Mongol siege camp ======================= */
  function yurt(ctx, x, z, r, face, dark) {
    const P = Place(ctx, x, z, face, 0), wh = 1.7;
    P.geo(dark ? 'feltDark' : 'felt', cyl(r, r, wh, 24, true), 0, wh / 2, 0);
    const prof = []; for (let i = 0; i <= 6; i++) { const t = i / 6; prof.push(new T.Vector2(r * (1 - t * .86) + .05, wh + r * .5 * Math.sin(t * Math.PI / 2) ** .8)); }
    P.geo(dark ? 'feltDarkRoof' : 'feltRoof', new T.LatheGeometry(prof, 24), 0, 0, 0);
    P.geo('woodDark', new T.TorusGeometry(r * .14 + .05, .07, 6, 14).rotateX(Math.PI / 2), 0, wh + r * .5, 0);
    P.geo('door', new T.BoxGeometry(1, 1.5, .08), 0, .75, r + .03);
    P.circle(0, 0, r + .1, 3.4);
    ctx.map.yurts.push([x, z]);
  }
  /* counterweight trebuchet (manjaniq), ~11 m tall, with a wicker mantlet in front of it */
  function trebuchet(ctx, x, z, face) {
    const P = Place(ctx, x, z, face, 0), k = 1.35;
    for (const s of [-1, 1]) {
      P.box('woodDark', .42 * k, .42 * k, 7.4 * k, s * 1.5 * k, 0, 0);
      for (const d of [-1, 1]) { const a = new T.BoxGeometry(.34 * k, 6.8 * k, .34 * k); a.rotateX(.4 * d); P.geo('wood', a, s * 1.5 * k, 3.15 * k, -1.32 * k * d); }
      const br = new T.BoxGeometry(.2 * k, .2 * k, 4.6 * k); P.geo('wood', br, s * 1.5 * k, 2.2 * k, 0);
    }
    for (const lz of [-3.2, 0, 3.2]) P.box('woodDark', 3.4 * k, .32 * k, .32 * k, 0, .4 * k, lz * k);
    P.box('woodDark', 3.6 * k, .36 * k, .36 * k, 0, 6.25 * k, 0);
    const arm = new T.BoxGeometry(.34 * k, .34 * k, 12 * k); arm.rotateX(-.6); P.geo('wood', arm, 0, 6.4 * k, -1.4 * k);
    P.box('woodDark', 1.9 * k, 1.6 * k, 1.6 * k, 0, 8.2 * k, 3.5 * k);
    for (const s of [-1, 1]) P.box('iron', .08, 1.6 * k, .08, s * .7 * k, 8.2 * k + .2, 3.5 * k);
    const rope = new T.CylinderGeometry(.035, .035, 3.6 * k, 4); rope.rotateX(.3); P.geo('woodDark', rope, 0, 1.9 * k, -6.2 * k);
    P.col(3.8 * k, 7.8 * k, 0, 0, 5);
    /* mantlet: slanted screen of planks on props, toward the city */
    const sc = new T.BoxGeometry(6, 2.8, .16); sc.rotateX(-.35); P.geo('wood', sc, 0, 1.35, 9 * k);
    for (const s of [-1, 1]) P.box('woodDark', .16, 1.6, 1.4, s * 2.6, 0, 8.6 * k);
    P.col(6, 1.2, 0, 9 * k, 2.6);
    for (let i = 0; i < 14; i++) ctx.PROPS.push({type: 'stone', x: x + R(-2.6, 2.6), y: 0, z: z + R(5.8, 8), s: R(1.1, 1.9), ry: R(0, 6), color: pick([0x9a8f80, 0x8a8072, 0xa69a88])});
  }
  function siegeCamp(ctx) {
    const P = Place(ctx, 0, 0, 0, 0);
    for (const [x, z] of [[-110, -236], [-46, -244], [22, -240], [92, -246], [158, -238]]) trebuchet(ctx, x, z, 0);
    /* the princes' tents (white), with horse-tail standards */
    yurt(ctx, 30, -372, 5.2, 0, false); yurt(ctx, 52, -366, 4.4, -.4, false);
    for (const [x, z] of [[24, -360], [36, -360]]) { P.cyl('woodDark', .07, .09, 8, x, 0, z, 6); P.geo('banner', new T.ConeGeometry(.42, 1.6, 8).rotateX(Math.PI), x, 7.2, z, 0, 0xf2ede2); P.circle(x, z, .2, 8); }
    /* campaign yurts in loose rows */
    for (let i = 0; i < 150; i++) {
      const x = R(-180, 280), z = R(-455, -292);
      if (Math.hypot(x - 40, z - 368) < 22 || Math.abs(x) < 8) continue;
      if (ctx.map.yurts.some(([a, b]) => Math.hypot(a - x, b - z) < 8.5)) continue;
      yurt(ctx, x, z, R(2.6, 3.4), R(-3, 3), true);
    }
    /* camp fires with warriors around them */
    for (let i = 0; i < 9; i++) {
      const x = R(-150, 250), z = R(-440, -290); if (Math.abs(x) < 8) continue;
      P.cyl('stone', .7, .8, .2, x, 0, z, 10); P.box('ember', .5, .1, .5, x, .15, z); P.emit('smoke', x, .4, z);
      for (let k = 0; k < 3; k++) { const a = k * 2.1 + rand(); P.spot('sitter', x + Math.cos(a) * 1.6, z + Math.sin(a) * 1.6, Math.atan2(-Math.cos(a), -Math.sin(a))); }
    }
    for (const [x, z] of [[-110, -236], [-46, -244], [22, -240], [92, -246], [158, -238]]) { P.spot('guard', x + 4.5, z - 3, 0); P.spot('guard', x - 4.5, z - 2, 0); P.spot('herder', x + 2, z - 4, 0); }
    /* standards along the camp front */
    for (let x = -160; x <= 260; x += 42) { const z = -296; P.cyl('woodDark', .06, .08, 6, x, 0, z, 6); P.geo('banner', new T.ConeGeometry(.32, 1.3, 8).rotateX(Math.PI), x, 5.3, z, 0, pick([0x2a2420, 0xf2ede2])); P.circle(x, z, .2, 6); }
    for (let i = 0; i < 10; i++) ctx.SPOTS.horse = (ctx.SPOTS.horse || []).concat({x: R(-120, 200), z: R(-470, -455), ry: R(-.5, .5), free: true});
    for (let i = 0; i < 8; i++) ctx.SPOTS.horse = (ctx.SPOTS.horse || []).concat({x: 60 + i * 2.8, z: -352, ry: 0});
    P.box('wood', 24, .05, .05, 70, 1.3, -350.6); P.box('wood', .12, 1.4, .12, 58, 0, -350.6); P.box('wood', .12, 1.4, .12, 82, 0, -350.6);
    ctx.SPOTS.herder = (ctx.SPOTS.herder || []).concat({x: 30, z: -452, ry: 0}, {x: 150, z: -450, ry: 1});
  }

  S.otrarArchitecture = {mound, ramp, cityWall, citadel, mosque, library, bath, bazaar, potters, caravanserai, arystanBab, siegeCamp, yurt, trebuchet};
})();
