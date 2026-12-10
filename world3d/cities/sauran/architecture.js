'use strict';
/* Sauran landmark builders (16th century): the madrasa pair on the central square, the legendary twin minarets
   joined by an arch, a chain of karez shafts with its outlet pool, and a Kazakh nomad camp by the city.
   Same contract as Turkestan/Otrar: geometry into the Batcher (ctx.B), footprints into the Colliders (ctx.C),
   props and NPC anchors. Walls, the Friday mosque, bazaar, bath, potters and caravanserai reuse Otrar's builders. */
(() => {
  const S = window.SANA3D, K = S.kit, {T, box, cyl, archWall, archSolid, dome, R, rand, pick} = K;
  const Place = (...a) => new (S.turkestanArchitecture.Place)(...a);

  /* ---------- madrasa: hujra ranges around a courtyard, a tall pishtaq with tiled panels, a domed hall ----------
     local +z is the front (the portal); W × D footprint centred on (x, z) */
  function madrasa(ctx, x, z, ry) {
    const P = Place(ctx, x, z, ry, 0), W = 40, D = 30, h = 7, t = 4.2;
    P.box('stone', W + 1, .3, D + 1, 0, 0, 0); P.col(W + 1, D + 1, 0, 0, .3);
    const y0 = .3;
    /* back and side ranges of hujras (rooms) — solid blocks with arched niches facing the courtyard */
    P.box('brick', W, h, t, 0, y0, -D / 2 + t / 2); P.col(W, t, 0, -D / 2 + t / 2, h + y0);
    for (const s of [-1, 1]) { P.box('brick', t, h, D - 2 * t, s * (W / 2 - t / 2), y0, 0); P.col(t, D - 2 * t, s * (W / 2 - t / 2), 0, h + y0); }
    /* front range split around the portal */
    for (const s of [-1, 1]) { P.box('brick', W / 2 - 7, h, t, s * (W / 4 + 3.5), y0, D / 2 - t / 2); P.col(W / 2 - 7, t, s * (W / 4 + 3.5), D / 2 - t / 2, h + y0); }
    /* hujra doors around the courtyard */
    const niche = (lx, lz, rot) => { const g = archSolid(1.6, 2.2, .8, .08); g.rotateY(rot); P.geo('shadow', g, lx, y0, lz); };
    for (let lx = -W / 2 + t + 2.4; lx < W / 2 - t - 1.5; lx += 3.6) niche(lx, -D / 2 + t + .05, 0);
    for (const s of [-1, 1]) for (let lz = -D / 2 + t + 2.4; lz < D / 2 - t - 1.5; lz += 3.6) niche(s * (W / 2 - t - .05), lz, s * -Math.PI / 2);
    /* cornice bands and tiled frieze outside */
    for (const s of [-1, 1]) { P.box('band', W + .3, .6, .14, 0, y0 + h - .6, s * (D / 2 + .07)); P.box('band', .14, .6, D + .3, s * (W / 2 + .07), y0 + h - .6, 0); }
    P.box('girikh', W - 14, 1.2, .1, 0, y0 + h - 2.2, D / 2 + .1);
    /* portal (pishtaq) with tiled spandrels and a deep arch */
    P.geo('brick', archWall(13, 15, 3, 6, 7.4, 3), 0, y0, D / 2 + .4); P.col(3.4, 3, -4.8, D / 2 + .4, 15.5); P.col(3.4, 3, 4.8, D / 2 + .4, 15.5);
    for (const s of [-1, 1]) P.box('girikh', 2.6, 12, .1, s * 4.6, y0 + 1, D / 2 + 1.96);
    P.box('girikh', 13, 2.4, .1, 0, y0 + 12.2, D / 2 + 1.96); P.box('band', 13.2, .5, .14, 0, y0 + 11.6, D / 2 + 1.98);
    P.geo('shadow', archSolid(5.4, 6.6, 2.4, .08), 0, y0, D / 2 - 1.04);
    /* corner turrets (guldasta) */
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      P.cyl('brick', 1.1, 1.3, h + 2.4, sx * W / 2, 0, sz * D / 2, 12); P.cyl('drumTile', 1.15, 1.15, .7, sx * W / 2, h + 2, sz * D / 2, 12);
      P.geo('domeTile', dome(1.1, 1, 12, 5), sx * W / 2, h + 2.7, sz * D / 2); P.circle(sx * W / 2, sz * D / 2, 1.3, h + 3.6);
    }
    /* domed lecture hall (darskhana) over the back range, with a tiled drum */
    P.box('brick', 9, 2, 9, 0, y0 + h, -D / 2 + t / 2 + 1);
    P.geo('drumTile', cyl(3.9, 3.9, 2.4, 28), 0, y0 + h + 3.2, -D / 2 + t / 2 + 1);
    P.geo('domeTile', dome(4, 4.6, 28, 10, 16), 0, y0 + h + 4.4, -D / 2 + t / 2 + 1);
    P.cyl('bronze', .05, .1, 1.2, 0, y0 + h + 9, -D / 2 + t / 2 + 1, 6);
    /* courtyard: paving, a hauz and four trees; students sitting by the rooms */
    P.box('stone', W - 2 * t - 2, .06, D - 2 * t - 2, 0, y0, 0);
    P.box('stone', 3.2, .45, 3.2, 0, y0, 1); P.box('water', 2.6, .04, 2.6, 0, y0 + .43, 1); P.col(3.2, 3.2, 0, 1, y0 + .45);
    for (const [lx, lz] of [[-8, -4], [8, -4], [-8, 6], [8, 6]]) { const [wx, wz] = P.w(lx, lz); ctx.TREES.push({x: wx, z: wz, y: y0, s: R(.9, 1.1), k: pick(['elm', 'mulberry'])}); }
    P.spot('sitter', -10, -D / 2 + t + 1.2, 0); P.spot('sitter', 6, -D / 2 + t + 1.2, 0); P.spot('sitter', W / 2 - t - 1.2, 2, -Math.PI / 2); P.spot('pilgrim', 2, 4, Math.PI);
    const [lx0, lz0] = P.w(0, 0); ctx.map.landmarks.push([lx0, lz0, Math.abs(Math.sin(ry)) > .5 ? D + 1 : W + 1, Math.abs(Math.sin(ry)) > .5 ? W + 1 : D + 1]);
  }

  /* ---------- the legendary twin minarets joined by an arch (artistic image after Vasifi’s story) ---------- */
  function twinMinarets(ctx, x, z, gap = 14) {
    const P = Place(ctx, x, z, 0, 0), top = 24;
    for (const s of [-1, 1]) {
      const lz = s * gap / 2;
      P.box('brick', 5, 2.4, 5, 0, 0, lz); P.col(5, 5, 0, lz, top + 6);
      let y = 2.4, r = 2.1;
      for (const [h, k] of [[6, 'brick'], [1.2, 'girikh'], [6, 'brick'], [1, 'girikh'], [5.4, 'brick']]) { const r2 = r - h * .025; P.geo(k, cyl(r2, r, h, 24), 0, y + h / 2, lz); y += h; r = r2; }
      P.geo('brick', cyl(r + .5, r, .7, 24), 0, y + .35, lz); y += .7;
      P.geo('band', cyl(r + .52, r + .52, .25, 24, true), 0, y - .12, lz);
      P.geo('brick', cyl(r - .15, r - .15, 2.4, 20, true), 0, y + 1.2, lz);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, g = archSolid(.7, 1.2, .4, .1); g.rotateY(a); P.geo('shadow', g, Math.sin(a) * (r - .12), y + .5, lz + Math.cos(a) * (r - .12)); }
      P.geo('domeTile', dome(r - .1, 1.4, 18, 6), 0, y + 2.4, lz);
    }
    /* the connecting arch, high between the shafts */
    const g = archWall(gap - 3.2, 4.2, 1.6, gap - 5, 1.6, 2.2); g.rotateY(Math.PI / 2);
    P.geo('brick', g, 0, 13.6, 0); P.box('girikh', .1, 1, gap - 4, .84, 16.6, 0); P.box('girikh', .1, 1, gap - 4, -.84, 16.6, 0);
    ctx.map.landmarks.push([x, z, 6, gap + 6]);
  }

  /* ---------- karez: a straight chain of shafts with spoil rings, ending in an open outlet pool and canal ----------
     from (x, z0) at the foothills down to (x, z1) by the city; shafts every `step` metres */
  function karez(ctx, x, z0, z1, step = 22) {
    const P = Place(ctx, 0, 0, 0, 0);
    const dir = Math.sign(z1 - z0);
    for (let z = z0; dir * (z1 - 30 - z) > 0; z += dir * step) {
      const jx = x + R(-1.2, 1.2), r = R(2.6, 3.4);
      /* spoil heap: a low ring of earth around a dark shaft mouth */
      P.geo('loess', cyl(r * .45, r, .9, 16), jx, .45, z);
      P.geo('shadow', cyl(.75, .75, .04, 12), jx, .93, z);
      P.geo('wood', box(.12, .12, 2), jx, 1.05, z); /* plank across the shaft */
      P.circle(jx, z, r * .7, .9);
      ctx.map.mounds.push([jx - r, jx + r, z - r, z + r, 'rgba(176,140,98,.6)']);
    }
    /* outlet: the water comes to the surface in a stone-lined pool and runs on in an open canal (aryk) */
    const oz = z1 - 18 * dir;
    P.box('stone', 10, .5, 7, x, 0, oz); P.box('water', 8.6, .05, 5.6, x, .45, oz); ctx.C.box(x - 5, x + 5, oz - 3.5, oz + 3.5, .5);
    P.box('stone', 2.2, 1.2, 1.4, x, 0, oz - dir * 4.2); P.geo('shadow', archSolid(1.2, .5, .5, .06), x, .1, oz - dir * 3.48);
    P.spot('sitter', x + 6.2, oz, -Math.PI / 2); P.spot('farmer', x - 7, oz + dir * 4, 0);
    ctx.map.landmarks.push([x, oz, 10, 7]);
    return oz;
  }

  /* ---------- a Kazakh aul by the city: white yurts, a horse line, a cauldron on the fire ---------- */
  function aul(ctx, x, z) {
    const O = S.otrarArchitecture, P = Place(ctx, x, z, 0, 0);
    const spots = [[0, 0, 3.4], [14, -6, 3], [-12, -8, 2.8], [8, 14, 3.1], [-10, 12, 2.7], [22, 10, 2.6]];
    for (const [lx, lz, r] of spots) O.yurt(ctx, x + lx, z + lz, r, Math.atan2(-lx, -lz) || 0, false);
    P.cyl('stone', .8, .9, .25, 2, 0, 8, 12); P.box('ember', .6, .12, .6, 2, .2, 8); P.emit('smoke', 2, .5, 8);
    P.geo('iron', cyl(.7, .45, .6, 12, true), 2, .55, 8);
    for (let i = 0; i < 5; i++) ctx.SPOTS.horse = (ctx.SPOTS.horse || []).concat({x: x - 24, z: z - 6 + i * 2.6, ry: Math.PI / 2});
    P.box('wood', .14, 1.3, 14, -25.2, 0, 0); P.circle(-25.2, -6, .2, 1.3); P.circle(-25.2, 6, .2, 1.3);
    ctx.SPOTS.herder = (ctx.SPOTS.herder || []).concat({x: x + 40, z: z - 30, ry: 0}, {x: x - 50, z: z + 40, ry: 2});
    ctx.SPOTS.flocks = (ctx.SPOTS.flocks || []).concat({x: x + 60, z: z - 50, r: 22, n: 12}, {x: x - 70, z: z + 60, r: 18, n: 9});
    P.spot('trader', 6, 6, 2.4); P.spot('sitter', -2, 6, .6);
  }

  S.sauranArchitecture = {madrasa, twinMinarets, karez, aul};
})();
