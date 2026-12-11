'use strict';
/* Turkestan landmark builders. Every builder writes merged geometry into the Batcher (B),
   solid footprints into the Colliders (C), instanced props into PROPS and NPC anchor points into SPOTS. */
(() => {
  const S = window.SANA3D, K = S.kit, {T, box, cyl, archWall, archSolid, dome, R, rand, pick, tint} = K;

  /* Local frame: build in local coords, then rotate (ry ∈ multiples of 90° for colliders) and move. */
  class Place {
    /* oy: base height of the place (0 on the plain; cities on a mound build on top of it) */
    constructor(ctx, ox, oz, ry = 0, oy = 0) { Object.assign(this, ctx); this.ox = ox; this.oz = oz; this.ry = ry; this.oy = oy; }
    w(lx, lz) { const c = Math.cos(this.ry), s = Math.sin(this.ry); return [this.ox + lx * c + lz * s, this.oz - lx * s + lz * c]; }
    geo(key, g, lx = 0, y = 0, lz = 0, lry = 0, color) { if (lry) g.rotateY(lry); g.translate(lx, y, lz); if (color != null) tint(g, color); return this.B.add(key, g, this.ox, this.oy, this.oz, this.ry); }
    box(key, w, h, d, lx, y0, lz, lry = 0, color) { return this.geo(key, box(w, h, d), lx, y0 + h / 2, lz, lry, color); }
    cyl(key, rt, rb, h, lx, y0, lz, seg = 16, color) { return this.geo(key, cyl(rt, rb, h, seg), lx, y0 + h / 2, lz, 0, color); }
    col(w, d, lx, lz, y1 = 50, lry = 0, y0 = 0) { const [x, z] = this.w(lx, lz); return this.C.obox(x, z, w, d, this.ry + lry, y1 + this.oy, y0 ? y0 + this.oy : 0); }
    circle(lx, lz, r, y1 = 50) { const [x, z] = this.w(lx, lz); return this.C.circle(x, z, r, y1 + this.oy); }
    prop(type, lx, y, lz, s = 1, ry = 0, color = 0xffffff) { const [x, z] = this.w(lx, lz); this.PROPS.push({type, x, y: y + this.oy, z, s, ry: ry + this.ry, color}); }
    spot(kind, lx, lz, face = 0, extra = {}) { const [x, z] = this.w(lx, lz); (this.SPOTS[kind] = this.SPOTS[kind] || []).push(Object.assign({x, z, ry: face + this.ry}, extra)); }
    emit(kind, lx, y, lz) { const [x, z] = this.w(lx, lz); this.EMIT.push({kind, x, y: y + this.oy, z}); }
  }

  /* ======================= Mausoleum of Khoja Ahmed Yasawi ======================= */
  function mausoleum(ctx) {
    const P = new Place(ctx, 0, 0, 0), yb = .4;
    /* stone platform */
    P.box('stone', 52, yb, 70, 0, 0, 0); P.col(52, 70, 0, 0, yb);
    /* ---- main portal (left unfinished in 1405: raw brick, beam ends sticking out) ---- */
    for (const s of [-1, 1]) {
      P.box('brickRough', 12.9, 37.5, 9, s * 16.45, yb, 26.85);
      P.cyl('brickRough', 2.8, 3.1, 37.2, s * 22.9, yb, 31.35, 20);
      P.circle(s * 22.9, 31.35, 3.1);
      for (let y = 5; y < 36; y += 3.1) for (let x = 11.2; x < 21; x += 2.05) P.box('woodDark', .2, .2, .8, s * x, yb + y, 31.55);
      for (let y = 4; y < 34; y += 3.1) P.box('woodDark', .8, .2, .2, s * 9.15, yb + y, 27 + (y % 2));
    }
    P.geo('brickRough', archWall(20, 37.5, 9, 18, 19, 11), 0, yb, 26.85);
    P.geo('brickRough', archWall(18.2, 30, 2, 4.2, 4.4, 2.2), 0, yb, 21.4);
    /* carved wooden door, both leaves swung open */
    for (const s of [-1, 1]) { const g = new T.BoxGeometry(2.05, 5.4, .14); g.translate(-s * 1.02, 2.7, 0); g.rotateY(s * 1.95); P.geo('door', g, s * 2.1, yb, 22.48); }
    P.col(13.9, 9, -15.95, 26.85); P.col(13.9, 9, 15.95, 26.85);
    P.col(7, 2, -5.6, 21.4); P.col(7, 2, 5.6, 21.4);
    /* ---- main mass, around the Kazandyk hall ---- */
    P.box('brick', 11.8, 20, 53.7, -17, yb, -4.5); P.box('brick', 11.8, 20, 53.7, 17, yb, -4.5);
    P.box('brick', 22.2, 20, 31.55, 0, yb, -15.575);
    P.box('brick', 2, 20, 22.2, -10.1, yb, 11.3); P.box('brick', 2, 20, 22.2, 10.1, yb, 11.3);
    P.col(13.8, 53.7, -16, -4.5); P.col(13.8, 53.7, 16, -4.5); P.col(18.2, 33.55, 0, -14.575);
    /* roof slab over the Kazandyk with a round opening for the inner dome */
    {
      const sh = new T.Shape([new T.Vector2(-11.1, -11.1), new T.Vector2(11.1, -11.1), new T.Vector2(11.1, 11.1), new T.Vector2(-11.1, 11.1)]);
      const h = new T.Path(); h.absarc(0, 0, 9.1, 0, Math.PI * 2, true); sh.holes.push(h);
      const g = new T.ExtrudeGeometry(sh, {depth: .7, bevelEnabled: false, curveSegments: 24}); g.rotateX(-Math.PI / 2);
      P.geo('brick', g, 0, yb + 20, 11.3);
    }
    /* outer dome of the Kazandyk: 18.2 m hall, the largest surviving brick dome of Central Asia */
    P.geo('brick', cyl(11.1, 11.1, 3.6, 48, true), 0, yb + 22.5, 11.3);
    P.geo('brickDome', dome(11.1, 14.6, 48, 16, 0, 0, t => Math.cos(t * Math.PI / 2) ** .8), 0, yb + 24.2, 11.3);
    P.cyl('bronze', .08, .14, 2.2, 0, yb + 38.6, 11.3, 6);
    /* gurkhana (tomb chamber): tiled drum + ribbed turquoise dome */
    P.geo('drumTile', cyl(6.1, 6.1, 3.4, 40, true), 0, yb + 22.3, -15.5);
    P.geo('band', cyl(6.15, 6.15, 1.1, 40, true), 0, yb + 20.4, -15.5);
    P.geo('domeTile', dome(6.4, 6.6, 48, 16, 28, .08, t => Math.sqrt(Math.max(0, 1 - t * t)) * (1 + .18 * Math.sin(t * Math.PI * .9))), 0, yb + 24, -15.5);
    P.cyl('bronze', .06, .12, 2.4, 0, yb + 30.4, -15.5, 6);
    const ball = new T.SphereGeometry(.28, 10, 8); P.geo('bronze', ball, 0, yb + 32.2, -15.5);
    /* smaller domes over the side rooms (mosque, library …) */
    for (const [x, z, r] of [[-16, -20, 3.4], [16, -20, 3.4], [-16, 6, 3], [16, 6, 3]]) {
      P.geo('brick', cyl(r, r, 1.2, 24, true), x, yb + 20.6, z);
      P.geo(x < 0 && z < 0 ? 'domeTile' : 'brickDome', dome(r, r * .9, 24, 8), x, yb + 21.2, z);
    }
    /* rear corner towers */
    for (const s of [-1, 1]) { P.cyl('brick', 3.1, 3.4, 21.5, s * 22.9, yb, -31.35, 24); P.geo('girikh', cyl(3.18, 3.3, 8, 24, true), s * 22.9, yb + 10, -31.35); P.circle(s * 22.9, -31.35, 3.4); }
    /* glazed facades: mosaic field, epigraphic frieze, rows of deep arched niches */
    const facade = (len, cx, cz, nx, nz) => {
      const ry = Math.atan2(nx, nz);
      const g1 = box(len, 12.5, .08); g1.rotateY(ry); P.geo('girikh', g1, cx + nx * .04, yb + 3 + 6.25, cz + nz * .04);
      const g2 = box(len + .2, 3, .12); g2.rotateY(ry); P.geo('band', g2, cx + nx * .06, yb + 16.2 + 1.5, cz + nz * .06);
      for (let x = -len / 2 + 4; x <= len / 2 - 4; x += 5.6) {
        const g = archSolid(2.4, 4.2, 1.5, .1); g.rotateY(ry);
        const [ax, az] = nz ? [cx + x * Math.sign(nz), cz] : [cx, cz + x * Math.sign(nx)];
        P.geo('shadow', g, ax + nx * .1, yb + 5.2, az + nz * .1);
      }
    };
    /* note: box() is centred on y — shift field boxes by half their height */
    facade(50, 22.9, -4.5, 1, 0); facade(50, -22.9, -4.5, -1, 0); facade(41, 0, -31.35, 0, -1);
    /* ---- Kazandyk interior: whitewashed ganch, great arched niches, inner dome, the Taikazan ---- */
    const zc = 11.3;
    P.box('stone', 18.2, .04, 18.2, 0, yb, zc);
    P.geo('ganch', archWall(18.2, 20, .12, 4.2, 4.4, 2.2), 0, yb, zc + 9.04);
    P.box('ganch', 18.2, 20, .12, 0, yb, zc - 9.04); P.box('ganch', .12, 20, 18.2, -9.04, yb, zc); P.box('ganch', .12, 20, 18.2, 9.04, yb, zc);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a);
      if (i === 0) continue; /* the entrance wall keeps the door arch */
      const g = archSolid(11, 7, 5, .06); g.rotateY(a + Math.PI); P.geo('stone', g, nx * 8.92, yb + 1.2, zc + nz * 8.92, 0, 0xd8cbb0);
      for (const o of [-6.7, 6.7]) { const g2 = archSolid(2.2, 3.4, 1.2, .05); g2.rotateY(a + Math.PI); P.geo('shadow', g2, nx * 8.92 + nz * o, yb + 1.4, zc + nz * 8.92 - nx * o); }
    }
    /* transition zone: ganch ceiling ring with four corner squinches, a drum with 16 windows, the inner dome */
    {
      const sh = new T.Shape([new T.Vector2(-9.1, -9.1), new T.Vector2(9.1, -9.1), new T.Vector2(9.1, 9.1), new T.Vector2(-9.1, 9.1)]);
      const h = new T.Path(); h.absarc(0, 0, 8.95, 0, Math.PI * 2, true); sh.holes.push(h);
      const g = new T.ShapeGeometry(sh, 32); g.rotateX(Math.PI / 2); P.geo('ganch', g, 0, yb + 19.98, zc);
      P.geo('band', cyl(8.96, 8.96, .9, 48, true), 0, yb + 19.45, zc);
    }
    /* r 9.0, not 9.1: the roof-slab opening is exactly 9.1 and the two surfaces z-fought as a flickering ring */
    P.geo('ganch', cyl(9, 9, 1.6, 48, true), 0, yb + 20.8, zc);
    P.geo('ganch', dome(9, 9.4, 48, 16), 0, yb + 21.6, zc);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, g = archSolid(.8, .9, .4, .1); g.rotateY(a + Math.PI); P.geo('windowGlow', g, Math.sin(a) * 8.9, yb + 20.2, zc + Math.cos(a) * 8.9); }
    /* light shafts from the drum windows */
    ctx.shafts = (ctx.shafts || []).concat({x: 0, y: yb + 20.6, z: zc, r: 8.6});
    /* Taikazan (1399): bronze cauldron on a pedestal */
    P.cyl('stone', 1.1, 1.25, .5, 0, yb, zc, 24);
    const prof = [[.55, 0], [.9, .12], [1.12, .45], [1.22, .85], [1.2, 1.25], [1.14, 1.4], [1.22, 1.46], [1.2, 1.5]].map(p => new T.Vector2(p[0], p[1]));
    P.geo('bronze', new T.LatheGeometry(prof, 40), 0, yb + .5, zc);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, t = new T.TorusGeometry(.16, .045, 6, 10, Math.PI); t.rotateY(-a + Math.PI / 2); P.geo('bronze', t, Math.cos(a) * 1.2, yb + 1.85, zc + Math.sin(a) * 1.2); }
    P.circle(0, zc, 1.5, 2.4);
    ctx.lights.push({x: 0, y: 12, z: zc, color: 0xffd59a, intensity: .9, dist: 26});
    /* pilgrims gather at the portal and inside */
    P.spot('pilgrim', 0, 34); P.spot('pilgrim', 4, 15); P.spot('pilgrim', -3.5, 8);
  }

  /* closed carved door in a carved stone surround — reads clearly as a door, not as an opening */
  function closedDoor(P, w, spring, rise, lz, y = 0) {
    P.geo('stone', archSolid(w + .7, spring + .3, rise + .35, .08), 0, y, lz, 0, 0xcdbb98);
    P.geo('band', archSolid(w + .36, spring + .15, rise + .18, .1), 0, y, lz + .03);
    P.geo('door', archSolid(w, spring, rise, .12), 0, y, lz + .06);
    P.box('woodDark', .06, spring + rise * .7, .03, 0, y, lz + .13);
    for (const s of [-1, 1]) P.geo('bronze', new T.SphereGeometry(.07, 8, 6), s * .22, y + spring * .55, lz + .15);
  }

  /* ======================= small domed monuments ======================= */
  function rabiga(ctx) {
    const P = new Place(ctx, 52, 66, 0);
    P.box('stone', 11, .3, 11, 0, 0, 0); P.box('brick', 9, 8.5, 9, 0, .3, 0);
    P.box('girikh', 9.1, 4, 9.1, 0, 4.5, 0);
    P.box('brick', 7.2, 10.6, 1.4, 0, .3, 5.1); closedDoor(P, 2.2, 3.2, 1.1, 5.82, .3);
    P.box('band', 7.3, 1.1, 1.5, 0, 9.6, 5.1);
    P.geo('drumTile', cyl(3.6, 3.6, 2.2, 32, true), 0, 8.8, 0);
    P.geo('domeTile', dome(3.9, 4.6, 32, 12, 16, .06), 0, 9.9, 0);
    P.col(11, 12.6, 0, .8);
  }
  function hilvet(ctx) {
    const P = new Place(ctx, -58, 74, 0);
    P.box('brick', 14, 3, 9, 0, 0, 0); P.box('adobeLight', 14.3, .3, 9.3, 0, 3, 0);
    for (const x of [-4.5, 0, 4.5]) { P.geo('brick', cyl(1.7, 1.7, .6, 16, true), x, 3.3, 0); P.geo('brickDome', dome(1.7, 1.6, 16, 6), x, 3.6, 0); }
    P.box('brick', 4.4, 4.8, 1.2, 0, 0, 5); closedDoor(P, 1.5, 1.9, .75, 5.62);
    P.box('stone', 2.2, .15, 1.6, 0, 0, 6.4);
    P.col(14.4, 11.4, 0, .8);
  }
  function bath(ctx) {
    const P = new Place(ctx, -72, -24, 0);
    P.box('brick', 16, 1.8, 12, 0, 0, 0); P.box('adobe', 16.6, .25, 12.6, 0, 1.8, 0);
    for (const [x, z, r] of [[-5, -3, 2.1], [0, -3, 2.4], [5, -3, 2.1], [-5, 3, 1.8], [0, 3, 2.1], [5, 3, 1.8]]) {
      P.geo('brickDome', dome(r, r * .8, 20, 6), x, 2.05, z);
      P.cyl('stone', .25, .3, .5, x, 2.05 + r * .8 - .1, z, 8);
    }
    P.box('brick', 3.6, 3.4, 1, 0, 0, 6.4); closedDoor(P, 1.3, 1.6, .65, 6.92);
    P.col(16.6, 13.6, 0, .5);
    P.emit('steam', 0, 3.4, 3);
  }

  /* ======================= Fortification walls ======================= */
  function merlons(P, len, x0, z0, dx, dz, y, t, key) {
    for (let s = 1; s < len - .8; s += 2.4) P.box(key, dx ? 1.2 : t * .55, 1.1, dz ? 1.2 : t * .55, x0 + dx * s, y, z0 + dz * s);
  }
  function tower(P, x, z, r, h, key, crown = true) {
    P.cyl(key, r * .9, r * 1.08, h, x, 0, z, 18);
    P.cyl(key, r, r, .6, x, h - .3, z, 18);
    if (crown) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; P.box(key, 1, 1.1, 1, x + Math.cos(a) * r * .86, h + .3, z + Math.sin(a) * r * .86, -a); }
    P.circle(x, z, r * 1.05);
  }
  /* rectangular ring of walls with towers and gates. gates: [{side:'n'|'s'|'e'|'w', at, w}] */
  function wallRing(ctx, rect, o) {
    const [x0, x1, z0, z1] = rect, P = new Place(ctx, 0, 0, 0), t = o.t, h = o.h, key = o.key;
    const sides = {n: [x0, z0, x1, z0], s: [x0, z1, x1, z1], w: [x0, z0, x0, z1], e: [x1, z0, x1, z1]};
    for (const [name, [ax, az, bx, bz]] of Object.entries(sides)) {
      const horiz = az === bz, a = horiz ? ax : az, b = horiz ? bx : bz;
      const gates = o.gates.filter(g => g.side === name).sort((p, q) => p.at - q.at);
      let cur = a; const pieces = [];
      for (const g of gates) { pieces.push([cur, g.at - g.w / 2 - o.gateTower * 1.08]); cur = g.at + g.w / 2 + o.gateTower * 1.08; }
      pieces.push([cur, b]);
      for (const [p0, p1] of pieces) {
        const len = p1 - p0; if (len < .5) continue; const mid = (p0 + p1) / 2;
        if (horiz) { P.box(key, len, h, t, mid, 0, az); P.box(key, len, .8, t + 1.4, mid, 0, az); merlons(P, len, p0, az + t * .3, 1, 0, h, t, key); ctx.C.box(p0, p1, az - t / 2, az + t / 2); }
        else { P.box(key, t, h, len, ax, 0, mid); P.box(key, t + 1.4, .8, len, ax, 0, mid); merlons(P, len, ax + t * .3, p0, 0, 1, h, t, key); ctx.C.box(ax - t / 2, ax + t / 2, p0, p1); }
        /* intermediate towers */
        const n = Math.floor(len / o.spacing);
        for (let i = 1; i <= n; i++) { const s = p0 + len * i / (n + 1); if (horiz) tower(P, s, az, o.towerR, h + 2.5, key); else tower(P, ax, s, o.towerR, h + 2.5, key); }
      }
      for (const g of gates) {
        const gx = horiz ? g.at : ax, gz = horiz ? az : g.at, ry = horiz ? 0 : Math.PI / 2;
        const G = new Place(ctx, gx, gz, ry), gt = o.gateTower;
        /* gate towers stand beside the opening, not inside it (they used to squeeze a 6 m gate to ~1.5 m) */
        const tx = g.w / 2 + gt * 1.08, aw = g.w + gt * 1.7;
        for (const s of [-1, 1]) tower(G, s * tx, 0, gt, h + 4.5, key);
        G.geo(key, archWall(aw, h + 3.2, t + 1.6, g.w, h * .42, g.w * .5), 0, 0, 0);
        G.box(key, aw, .7, t + 2, 0, h + 3.2, 0);
        for (const s of [-1, 1]) G.col(gt * .85, t + 1.6, s * (g.w / 2 + gt * .42), 0, h + 3.9);
        for (const s of [-1, 1]) { const d = new T.BoxGeometry(g.w / 2 - .1, h * .42 + g.w * .25, .16); d.translate(s * (g.w / 4), (h * .42 + g.w * .25) / 2, 0); d.rotateY(s * 1.35); G.geo('woodDark', d, s * g.w / 2, 0, t / 2 + .4); }
        G.spot('guard', -g.w / 2 + .9, t / 2 + 2.2, 0); G.spot('guard', g.w / 2 - .9, t / 2 + 2.2, 0);
        G.spot('guard', g.w / 2 - .9, -t / 2 - 2.2, Math.PI);
      }
    }
    for (const [cx, cz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) tower(P, cx, cz, o.towerR * 1.25, h + 3, key);
  }

  /* ======================= Caravanserai ======================= */
  function caravanserai(ctx) {
    const x0 = 42, x1 = 98, z0 = 259, z1 = 311, cz = 285, P = new Place(ctx, 0, 0, 0), C = ctx.C;
    const D = 6, H = 5.4, gw = 4.5;
    /* room blocks + arcades facing the courtyard */
    const blocks = [[x0, x1, z0, z0 + D, 's'], [x0, x1, z1 - D, z1, 'n'], [x1 - D, x1, z0 + D, z1 - D, 'w'], [x0, x0 + D, z0 + D, cz - gw / 2, 'e'], [x0, x0 + D, cz + gw / 2, z1 - D, 'e']];
    for (const [a, b, c, d, face] of blocks) {
      const w = b - a, dd = d - c, mx = (a + b) / 2, mz = (c + d) / 2;
      P.box('adobe', w, H, dd, mx, 0, mz); P.box('roof', w + .3, .3, dd + .3, mx, H, mz);
      C.box(a, b, c, d, H + .3);
      /* arcade */
      const horiz = face === 's' || face === 'n', len = horiz ? w - (face === 's' || face === 'n' ? 2 * D : 0) : dd, n = Math.max(1, Math.floor(len / 4));
      const fz = face === 's' ? d + .35 : face === 'n' ? c - .35 : 0, fx = face === 'w' ? a - .35 : face === 'e' ? b + .35 : 0;
      for (let i = 0; i < n; i++) {
        const u = (horiz ? a + D : c) + (i + .5) * len / n;
        const g = archWall(len / n, H - .2, .7, len / n - 1.1, 2.2, 1.1);
        if (!horiz) g.rotateY(Math.PI / 2);
        P.geo('adobeLight', g, horiz ? u : fx, 0, horiz ? fz : u);
        const sh = box(horiz ? len / n - 1 : .05, 3.2, horiz ? .05 : len / n - 1);
        P.geo('shadow', sh, horiz ? u : fx + (face === 'w' ? .32 : -.32), 1.6, horiz ? fz + (face === 's' ? -.32 : .32) : u);
      }
    }
    /* outer parapet and corner towers */
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { P.cyl('adobe', 2.4, 2.8, 7.6, x, 0, z, 16); C.circle(x, z, 2.8); }
    /* main portal (pishtak) on the west side */
    const G = new Place(ctx, x0 - .6, cz, -Math.PI / 2);
    G.geo('brick', archWall(12, 10.5, 2.4, gw, 3.6, 2.2), 0, 0, 0);
    G.box('band', 12.1, 1, 2.5, 0, 8.6, 0);
    C.box(x0 - 1.8, x0 + .6, cz - 6, cz - gw / 2); C.box(x0 - 1.8, x0 + .6, cz + gw / 2, cz + 6);
    /* courtyard: water tank, fire place, goods, animals */
    P.box('stone', 5, .45, 5, 70, 0, 285); P.box('water', 4.2, .05, 4.2, 70, .42, 285); C.box(67.5, 72.5, 282.5, 287.5, .45);
    P.cyl('stone', .8, .9, .25, 82, 0, 296, 12); P.box('ember', .6, .12, .6, 82, .2, 296); P.emit('smoke', 82, .5, 296);
    for (let i = 0; i < 16; i++) { const x = R(53, 88), z = pick([R(267, 274), R(297, 302)]); P.prop(rand() < .5 ? 'bale' : 'sack', x, 0, z, R(.8, 1.2), R(0, 3), pick([0xcab48a, 0xb9a27a, 0xd8c8a6, 0x9c7a52])); C.circle(x, z, .7, 1.2); }
    for (let i = 0; i < 7; i++) ctx.SPOTS.camelRest = (ctx.SPOTS.camelRest || []).concat({x: R(55, 85), z: R(276, 294), ry: R(0, 6)});
    for (let i = 0; i < 5; i++) ctx.SPOTS.horse = (ctx.SPOTS.horse || []).concat({x: 50.5, z: 268 + i * 2.6, ry: Math.PI / 2});
    P.box('wood', .12, .12, 13, 49.3, 1.1, 274); P.col(.3, 13, 49.3, 274, 1.3);
    for (const [x, z] of [[60, 290], [78, 280], [66, 300]]) P.spot('trader', x, z, R(0, 6));
  }

  /* ======================= Bazaar ======================= */
  const GOODS = [
    ['pile', [0xd7892e, 0xc9772a, 0xe3a14a]], ['pile', [0x5b2f2a, 0x3e2620, 0x7a4a2a]], ['pile', [0xd9b45a, 0xc79f45, 0xe8cf86]],
    ['melon', [0xc9c060, 0xa5b04a, 0xe1cf6a]], ['pot', [0xb5764a, 0x9e6440, 0x2aa0a8]], ['roll', [0x8a2a22, 0x2a4a86, 0xe8dcc0, 0x3f6e3a, 0xc48a2c]],
    ['sack', [0xd8c8a6, 0xcab48a]], ['pile', [0xece5d2, 0xd9cdb2]], ['iron', [0x4a4642, 0x5a5550]]
  ];
  function stall(ctx, x, z, ry, awn) {
    const P = new Place(ctx, x, z, ry);
    P.box('adobe', 3.4, 2.6, .5, 0, 0, -1.5);
    for (const s of [-1, 1]) { P.box('wood', .14, 2.4, .14, s * 1.55, 0, 1.2); P.box('wood', .14, 2.8, .14, s * 1.55, 0, -1.2); }
    const a = new T.PlaneGeometry(3.5, 3); a.rotateX(-Math.PI / 2 + .22); P.geo(awn, a, 0, 2.55, 0);
    P.box('wood', 3, .8, .9, 0, 0, .7);
    const [type, cols] = pick(GOODS);
    for (let i = 0; i < 3; i++) P.prop(type, -1 + i, .8, .7, type === 'roll' || type === 'pile' ? .8 : .6, R(0, 3), pick(cols));
    if (rand() < .5) P.box('carpet', 1.6, 1.3, .05, 0, .9, -1.22);
    P.col(3.4, 3.2, 0, -.1, 2.6);
    P.spot('merchant', 0, -.6, 0);
  }
  function bazaar(ctx) {
    const P = new Place(ctx, 0, 0, 0), C = ctx.C;
    /* covered rows (rasta) along the main street: reed roof on posts, shops behind */
    for (const s of [-1, 1]) {
      for (let z = 162; z < 248; z += 3) { P.box('wood', .16, 3.2, .16, s * 5.2, 0, z); C.circle(s * 5.2, z, .18, 3.2); }
      P.box('wood', .2, .25, 86, s * 5.2, 3.2, 205);
      const roof = box(4.6, .12, 86); P.geo('reed', roof, s * 7.4, 3.35, 205);
      for (let z = 163.5; z < 247; z += 3.5) {
        if ((z > 186 && z < 194) || (z > 217 && z < 225)) continue; /* passages to the market squares */
        P.box('adobe', 4, 3.8, 3.4, s * 11.6, 0, z); C.box(s > 0 ? 8.6 : -13.6, s > 0 ? 13.6 : -8.6, z - 1.75, z + 1.75, 3.8);
        P.geo('shadow', box(.05, 2.4, 2.4), s * 9.57, 1.2, z);
        P.box('wood', .9, .7, 2.8, s * 9.1, 0, z);
        const [type, cols] = pick(GOODS);
        P.prop(type, s * 9.1, .7, z - .7, .7, R(0, 3), pick(cols)); P.prop(type, s * 9.1, .7, z + .7, .7, R(0, 3), pick(cols));
        if (rand() < .7) P.spot('merchant', s * 8.05, z, s > 0 ? -Math.PI / 2 : Math.PI / 2);
      }
      for (const [a, b] of [[161.8, 186.5], [193.5, 217.5], [224.5, 248.2]]) P.box('roof', 4.2, .25, b - a, s * 11.6, 3.8, (a + b) / 2);
    }
    /* open market squares with awning stalls */
    const awn = ['awningRed', 'awningBlue', 'awningOchre', 'canvas'];
    for (const s of [-1, 1]) for (const lx of [22, 36]) for (let z = 168; z < 244; z += 5) {
      if (s > 0 && lx === 22 && z > 192 && z < 220) continue; /* room for the hauz */
      if (s < 0 && lx === 36 && z < 192) continue; /* livestock corner */
      stall(ctx, s * lx + s * (lx === 22 ? -2 : 2), z, s > 0 ? (lx === 22 ? Math.PI / 2 : -Math.PI / 2) : (lx === 22 ? -Math.PI / 2 : Math.PI / 2), pick(awn));
    }
    /* hauz (pool) with a mulberry tree and wooden platforms */
    P.box('stone', 8, .5, 8, 27, 0, 206); P.box('water', 7, .05, 7, 27, .46, 206); C.box(23, 31, 202, 210, .5);
    ctx.TREES.push({x: 32.5, z: 211, s: 1.5, k: 'mulberry'});
    for (const [x, z, ry] of [[21.5, 206, 0], [27, 200.5, Math.PI / 2]]) { P.box('wood', 3, .45, 2, x, 0, z, ry); P.box('carpet', 2.6, .04, 1.6, x, .45, z, ry); C.obox(x, z, 3, 2, ry, .5); }
    P.spot('sitter', 21.5, 206, Math.PI / 2); P.spot('sitter', 27, 200.5, 0);
    /* livestock corner: sheep pen and tethered horses — the steppe comes to town */
    const pen = [-44, -30, 166, 186];
    for (let x = pen[0]; x <= pen[1]; x += 2) for (const z of [pen[2], pen[3]]) P.box('wood', .12, 1.1, .12, x, 0, z);
    for (let z = pen[2]; z <= pen[3]; z += 2) for (const x of [pen[0], pen[1]]) P.box('wood', .12, 1.1, .12, x, 0, z);
    P.box('wood', 14, .1, .08, -37, .9, pen[2]); P.box('wood', 14, .1, .08, -37, .9, pen[3]); P.box('wood', .08, .1, 20, pen[0], .9, 176); P.box('wood', .08, .1, 20, pen[1], .9, 176);
    C.box(pen[0] - .1, pen[1] + .1, pen[2] - .1, pen[2] + .1, 1.2); C.box(pen[0] - .1, pen[1] + .1, pen[3] - .1, pen[3] + .1, 1.2); C.box(pen[0] - .1, pen[0] + .1, pen[2], pen[3], 1.2); C.box(pen[1] - .1, pen[1] + .1, pen[2], pen[3], 1.2);
    ctx.SPOTS.flocks = (ctx.SPOTS.flocks || []).concat({x: -37, z: 176, r: 6, n: 14, pen: true});
    for (let i = 0; i < 4; i++) ctx.SPOTS.horse = (ctx.SPOTS.horse || []).concat({x: -27.5, z: 168 + i * 2.8, ry: -Math.PI / 2});
    P.box('wood', .12, .12, 12, -26.4, 1.1, 172); C.box(-26.6, -26.2, 166, 178, 1.3);
    P.spot('trader', -28, 182, 0); P.spot('trader', -33, 190, 2);
  }

  /* ======================= Workshops ======================= */
  function workshopShell(P, w, d) {
    P.box('adobe', w, 3.8, 4.5, 0, 0, -d / 2 + 2.25); P.box('roof', w + .4, .3, 4.9, 0, 3.8, -d / 2 + 2.25);
    for (const s of [-1, 1]) P.box('adobe', .6, 2.6, d - 4.5, s * (w / 2 - .3), 0, 2.25);
    for (const s of [-1, 1]) P.box('wood', .2, 3, .2, s * (w / 2 - 1.2), 0, -d / 2 + 6);
    P.geo('reed', box(w - 1, .12, 2.2), 0, 3.1, -d / 2 + 5.4);
    P.geo('shadow', box(2.2, 2.6, .05), 0, 1.3, -d / 2 + 4.52);
    P.col(w, 4.5, 0, -d / 2 + 2.25, 4.1); P.col(.6, d - 4.5, -(w / 2 - .3), 2.25, 2.6); P.col(.6, d - 4.5, w / 2 - .3, 2.25, 2.6);
  }
  function pottery(ctx) {
    const P = new Place(ctx, -185, 156, Math.PI); workshopShell(P, 14, 14);
    /* kiln */
    P.geo('adobe', dome(2, 2.8, 20, 8, 0, 0, t => Math.cos(t * Math.PI / 2) ** .6), -4, 0, 1.5); P.box('shadow', .9, .9, .3, -4, .3, 3.4); P.box('ember', .7, .4, .1, -4, .35, 3.52);
    P.circle(-4, 1.5, 2.1, 3); P.emit('smoke', -4, 2.9, 1.5);
    /* wheel */
    P.cyl('wood', .5, .5, .1, 2, .55, .4, 20); P.cyl('woodDark', .08, .08, .55, 2, 0, .4, 6); P.circle(2, .4, .55, .7);
    P.spot('potter', 2, -.4, 0);
    /* drying shelves and big storage jars (khum) */
    P.box('wood', 4, .1, .7, 4.2, .9, -3.6); P.box('wood', 4, .1, .7, 4.2, 1.7, -3.6);
    for (let i = 0; i < 6; i++) { P.prop('pot', 2.6 + i * .6, 1.0, -3.6, .55, 0, pick([0xb5764a, 0xa86c45, 0x9e6440])); P.prop('pot', 2.6 + i * .6, 1.8, -3.6, .5, 0, pick([0x2aa0a8, 0x3d8e6e, 0xb5764a])); }
    for (const [x, z] of [[-5.5, -2.5], [-4, -3.2], [5.8, 2.5]]) { P.prop('khum', x, 0, z, 1, 0, 0xb07a4e); P.circle(x, z, .6, 1.6); }
    for (let i = 0; i < 10; i++) P.prop('pot', R(-2, 1), 0, R(2.5, 5.5), R(.5, .8), 0, pick([0xb5764a, 0xa86c45, 0xc28a5a]));
  }
  function smithy(ctx) {
    const P = new Place(ctx, -120, 156, Math.PI); workshopShell(P, 12, 13);
    P.box('brick', 1.8, 1, 1.4, -2.6, 0, -1.6); P.box('ember', 1.1, .14, .8, -2.6, 1, -1.6);
    P.box('brick', 1.4, 2.6, .9, -2.6, 1, -2.1); P.emit('smoke', -2.6, 3.8, -2.1); P.emit('sparks', -2.6, 1.1, -1.6);
    P.col(1.8, 1.6, -2.6, -1.7, 3.6);
    P.box('woodDark', 1.1, .6, .7, -4.3, 0, -1.4);
    P.cyl('woodDark', .32, .36, .7, 1, 0, .3, 10); P.box('iron', .9, .25, .35, 1, .7, .3); P.circle(1, .3, .45, 1);
    P.cyl('woodDark', .4, .4, .8, 3.6, 0, -2.4, 12); P.box('water', .7, .02, .7, 3.6, .79, -2.4);
    for (let i = 0; i < 5; i++) P.prop('iron', 3.2 + i * .45, 1.35, -3.9, .5, 0, 0x4a4642);
    P.box('wood', 2.6, .1, .5, 4.1, 1.3, -3.9);
    P.spot('smith', 1, 1.2, Math.PI);
  }
  function weaving(ctx) {
    const P = new Place(ctx, -232, 156, Math.PI); workshopShell(P, 13, 13);
    /* horizontal loom: frame, warp, woven part */
    for (const [x, z] of [[-1.2, -2], [1.2, -2], [-1.2, 2.4], [1.2, 2.4]]) P.box('wood', .12, .5, .12, x, 0, z);
    P.box('wood', 2.6, .1, .12, 0, .5, -2); P.box('wood', 2.6, .1, .12, 0, .5, 2.4);
    const warp = new T.PlaneGeometry(2.2, 4.4); warp.rotateX(-Math.PI / 2); P.geo('awningBlue', warp, 0, .52, .2);
    P.box('wood', 2.6, .5, .1, 0, .55, .9); P.col(2.6, 4.6, 0, .2, .8);
    P.spot('weaver', 0, 3, Math.PI);
    /* drying line with alasha strips */
    for (const x of [-5.6, 5.6]) P.box('wood', .1, 2.6, .1, x, 0, 4.6);
    P.box('wood', 11.2, .04, .04, 0, 2.5, 4.6);
    ['awningRed', 'awningBlue', 'awningOchre', 'carpet'].forEach((k, i) => { const g = new T.PlaneGeometry(1.4, 1.8); P.geo(k, g, -4 + i * 2.6, 1.6, 4.6); });
    for (let i = 0; i < 8; i++) P.prop('ball', R(-5, -3), R(0, .2), R(-1, 1.5), .4, 0, pick([0x8a2a22, 0x2a4a86, 0xc48a2c, 0xe8dcc0, 0x3f6e3a]));
    for (let i = 0; i < 4; i++) P.prop('roll', 3.5 + i * .3, .2, -1 + i * .7, .8, Math.PI / 2, pick([0x8a2a22, 0x2a4a86, 0xe8dcc0]));
  }

  /* ======================= Yurts ======================= */
  function yurt(ctx, x, z, r, face = 0, roofCol) {
    const P = new Place(ctx, x, z, face), wh = 1.75;
    P.geo('felt', cyl(r, r, wh, 28, true), 0, wh / 2, 0);
    const roofProf = []; for (let i = 0; i <= 6; i++) { const t = i / 6; roofProf.push(new T.Vector2(r * (1 - t * .86) + .05, wh + r * .52 * Math.sin(t * Math.PI / 2) ** .8)); }
    P.geo('feltRoof', new T.LatheGeometry(roofProf, 28), 0, 0, 0, 0, roofCol);
    P.geo('woodDark', new T.TorusGeometry(r * .14 + .05, .07, 6, 16).rotateX(Math.PI / 2), 0, wh + r * .52, 0);
    const d = new T.BoxGeometry(1, 1.55, .08); P.geo('door', d, 0, .78, r + .02);
    P.circle(0, 0, r + .1);
  }
  function orda(ctx) {
    const P = new Place(ctx, 62, -52, 0);
    yurt(ctx, 62, -52, 4.2, 0, 0xf4efe4); yurt(ctx, 52, -46, 3, .6, 0xefe8da); yurt(ctx, 72, -45, 3, -.6, 0xefe8da);
    /* standard (tug) and hitching line */
    P.cyl('woodDark', .06, .08, 7, 0, 0, 8, 6); P.geo('cloth', new T.ConeGeometry(.35, 1.1, 8).rotateX(Math.PI), 0, 6.4, 8, 0, 0x2a2420); P.circle(0, 8, .2);
    P.box('wood', .12, 1.4, .12, -8, 0, 6); P.box('wood', .12, 1.4, .12, 8, 0, 6); P.box('wood', 16, .05, .05, 0, 1.3, 6);
    for (let i = 0; i < 5; i++) ctx.SPOTS.horse = (ctx.SPOTS.horse || []).concat({x: 56 + i * 3, z: -52 + 7.2, ry: 0});
    P.box('carpet', 5, .03, 3, 0, 0, 6.8 - 4);
    P.spot('guard', -2.5, 9, 0); P.spot('guard', 2.5, 9, 0); P.spot('sitter', -.8, 3.2, 0); P.spot('sitter', .8, 3.4, 0);
  }

  /* ======================= Neighbourhood mosque & house helpers ======================= */
  function guzarMosque(ctx, x, z, ry) {
    const P = new Place(ctx, x, z, ry);
    P.box('adobeLight', 12, 5, 9, 0, 0, -1.5); P.box('roof', 12.4, .3, 9.4, 0, 5, -1.5);
    for (let i = 0; i < 6; i++) { const lx = -5.5 + i * 2.2; P.cyl('wood', .14, .17, 4.4, lx, 0, 4.3, 8); P.box('woodDark', .5, .3, .5, lx, 4.4, 4.3); }
    P.box('woodDark', 12.4, .35, 6.4, 0, 4.7, 1.5 + .6);
    P.geo('shadow', box(9, 3.4, .05), 0, 1.7, 2.98); P.box('stone', 12, .3, 3.4, 0, 0, 4.2);
    P.cyl('brick', 1, 1.25, 11, -7.5, 0, -4.5, 12); P.cyl('brick', 1.4, 1.4, .5, -7.5, 11, -4.5, 12); P.geo('brickDome', dome(1, 1.2, 12, 5), -7.5, 11.5, -4.5);
    P.col(12, 9, 0, -1.5, 5.3); P.col(12, 3.4, 0, 4.2, .3); P.circle(-7.5, -4.5, 1.3);
  }

  S.turkestanArchitecture = {Place, closedDoor, merlons, tower, mausoleum, rabiga, hilvet, bath, wallRing, caravanserai, bazaar, pottery, smithy, weaving, yurt, orda, guzarMosque};
})();
