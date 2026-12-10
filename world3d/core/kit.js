'use strict';
/* SANA 3D · kit — shared low-level helpers for every historical city.
   Technique follows the Astana 3D reference: procedural canvas textures, geometry merged per
   material, instancing for repeated props, spatial-hash colliders. Units: 1 unit = 1 metre. */
(() => {
  const T = window.THREE;
  const S = window.SANA3D = window.SANA3D || {};

  /* ---------- random ---------- */
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const rand = rng(1598);
  const R = (a, b) => a + (b - a) * rand();
  const pick = list => list[Math.floor(rand() * list.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- canvas textures ---------- */
  const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  /* `metres` = how many world metres one texture tile covers (all our UVs are in metres). */
  function tex(canvas, metres = 1, srgb = true) {
    const t = new T.CanvasTexture(canvas);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    const m = Array.isArray(metres) ? metres : [metres, metres];
    t.repeat.set(1 / m[0], 1 / m[1]);
    if (srgb) t.encoding = T.sRGBEncoding;
    t.anisotropy = S.maxAniso || 4;
    return t;
  }
  function speckle(g, w, h, n, colors, a0 = .05, a1 = .18, r0 = 1, r1 = 4) {
    for (let i = 0; i < n; i++) {
      g.globalAlpha = a0 + rand() * (a1 - a0); g.fillStyle = pick(colors);
      const r = r0 + rand() * (r1 - r0); g.beginPath(); g.arc(rand() * w, rand() * h, r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
  function shade(hex, k) { const c = new T.Color(hex); c.r = Math.min(1, c.r * k); c.g = Math.min(1, c.g * k); c.b = Math.min(1, c.b * k); return '#' + c.getHexString(); }

  /* ---------- geometry with metric UVs ---------- */
  /* Box whose UVs are measured in metres on every face, so tiled textures keep a constant scale. */
  function box(w, h, d) {
    const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv;
    for (let f = 0; f < 6; f++) {
      let su, sv;
      if (f < 2) { su = d; sv = h; } else if (f < 4) { su = w; sv = d; } else { su = w; sv = h; }
      for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * su, uv.getY(k) * sv); }
    }
    return g;
  }
  function cyl(rt, rb, h, seg = 16, open = false) {
    const g = new T.CylinderGeometry(rt, rb, h, seg, 1, open), uv = g.attributes.uv;
    const per = Math.PI * 2 * Math.max(rt, rb);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * per, uv.getY(i) * h);
    return g;
  }
  /* Pointed (Central-Asian, two-centred) arch outline from (-w/2,0) up to the apex and back. */
  function archPoints(w, springH, rise, steps = 10) {
    const pts = [], half = w / 2;
    pts.push([-half, 0], [-half, springH]);
    for (let i = 1; i <= steps; i++) { const t = i / steps; pts.push([-half + half * (1 - Math.cos(t * Math.PI / 2)), springH + rise * Math.sin(t * Math.PI / 2) ** 1.15]); }
    for (let i = steps - 1; i >= 0; i--) { const t = i / steps; pts.push([half - half * (1 - Math.cos(t * Math.PI / 2)), springH + rise * Math.sin(t * Math.PI / 2) ** 1.15]); }
    pts.push([half, 0]);
    return pts;
  }
  /* A wall panel (w × h, thickness d) with a pointed-arch opening; UVs in metres. */
  function archWall(w, h, d, ow, oSpring, oRise, oy = 0) {
    let sh;
    if (oy <= 0) {
      /* doorway touching the ground: one outline going around the arch (no hole) */
      const a = archPoints(ow, oSpring, oRise);
      const pts = [[-w / 2, 0], ...a, [w / 2, 0], [w / 2, h], [-w / 2, h]];
      sh = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
    } else {
      sh = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(w / 2, h), new T.Vector2(-w / 2, h)]);
      const hole = new T.Path(); archPoints(ow, oSpring, oRise).slice().reverse().forEach((p, i) => i ? hole.lineTo(p[0], p[1] + oy) : hole.moveTo(p[0], p[1] + oy));
      sh.holes.push(hole);
    }
    const g = new T.ExtrudeGeometry(sh, {depth: d, bevelEnabled: false, curveSegments: 4});
    g.translate(0, 0, -d / 2);
    return g;
  }
  /* Arch-shaped solid (to fill a niche back or build a door leaf). */
  function archSolid(w, spring, rise, d) {
    const sh = new T.Shape(archPoints(w, spring, rise).map(p => new T.Vector2(p[0], p[1])));
    const g = new T.ExtrudeGeometry(sh, {depth: d, bevelEnabled: false, curveSegments: 4});
    g.translate(0, 0, -d / 2); return g;
  }
  /* Dome from a profile function r(t), t∈[0,1] bottom→top; optional ribs (melon dome). */
  function dome(radius, height, seg = 32, rows = 14, ribs = 0, ribDepth = .06, profile = t => Math.cos(t * Math.PI / 2) ** .9) {
    const pts = [];
    for (let i = 0; i <= rows; i++) { const t = i / rows; pts.push(new T.Vector2(Math.max(radius * profile(t), .001), height * t)); }
    const g = new T.LatheGeometry(pts, seg);
    if (ribs) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z);
        const k = 1 + ribDepth * Math.abs(Math.cos(a * ribs / 2));
        p.setX(i, Math.cos(a) * r * k); p.setZ(i, Math.sin(a) * r * k);
      }
      g.computeVertexNormals();
    }
    return g;
  }
  function merge(geos) {
    let vc = 0, ic = 0;
    geos.forEach(g => { vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; });
    const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2), idx = new Uint32Array(ic);
    /* always carry a colour attribute (white by default) so vertex-coloured materials never read black */
    const col = new Float32Array(vc * 3).fill(1);
    let vo = 0, io = 0;
    geos.forEach(g => {
      const n = g.attributes.position.count;
      if (!g.attributes.normal) g.computeVertexNormals();
      pos.set(g.attributes.position.array, vo * 3); nor.set(g.attributes.normal.array, vo * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
      if (g.attributes.color && g.attributes.color.itemSize === 3) col.set(g.attributes.color.array, vo * 3);
      if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) idx[io++] = a[i] + vo; }
      else for (let i = 0; i < n; i++) idx[io++] = vo + i;
      vo += n; g.dispose();
    });
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); out.setAttribute('uv', new T.BufferAttribute(uv, 2));
    out.setAttribute('color', new T.BufferAttribute(col, 3));
    out.setIndex(new T.BufferAttribute(idx, 1)); out.computeBoundingSphere(); out.computeBoundingBox(); return out;
  }
  /* Tint every vertex of a geometry (used to vary merged houses without extra materials). */
  function tint(g, color) {
    const c = new T.Color(color).convertSRGBToLinear(), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
  }

  /* ---------- Batcher: merge static geometry per material AND per spatial chunk ----------
     Chunks keep draw calls low while letting three.js frustum-cull whole districts. */
  class Batcher {
    /* chunkFor: per-material chunk size (flat ground layers are cheap → few big chunks, few draw calls) */
    constructor(chunk = 96, chunkFor = {}) { this.chunk = chunk; this.chunkFor = chunkFor; this.bins = new Map(); }
    /* geo is consumed. Optional transform: position, rotationY, scale. */
    add(key, geo, x = 0, y = 0, z = 0, ry = 0, sx = 1, sy = 1, sz = 1) {
      if (ry || sx !== 1 || sy !== 1 || sz !== 1) { geo.scale(sx, sy, sz); if (ry) geo.rotateY(ry); }
      geo.translate(x, y, z);
      geo.computeBoundingBox(); const b = geo.boundingBox, ch = this.chunkFor[key] || this.chunk;
      const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
      const big = (b.max.x - b.min.x) > ch * 1.5 || (b.max.z - b.min.z) > ch * 1.5;
      const ck = big ? 'big' : Math.floor(cx / ch) + ',' + Math.floor(cz / ch);
      const k = key + '|' + ck;
      if (!this.bins.has(k)) this.bins.set(k, {key, geos: []});
      this.bins.get(k).geos.push(geo);
      return geo;
    }
    build(scene, mats, opts = {}) {
      const meshes = [];
      for (const {key, geos} of this.bins.values()) {
        const mat = mats[key]; if (!mat) { console.warn('SANA3D: no material', key); continue; }
        const m = new T.Mesh(merge(geos), mat); m.userData.key = key;
        const o = opts[key] || {};
        m.castShadow = o.cast !== false; m.receiveShadow = o.receive !== false;
        m.matrixAutoUpdate = false; m.updateMatrix();
        scene.add(m); meshes.push(m);
      }
      this.bins.clear();
      return meshes;
    }
  }

  /* ---------- Colliders: spatial hash with heights ----------
     b: axis box {x0,x1,z0,z1}, c: circle {x,z,r}, o: oriented box {x,z,hx,hz,a}.
     Every collider has y0 (bottom, default 0) and y1 (top). Low tops can be stepped onto. */
  class Colliders {
    constructor(cell = 12) { this.cell = cell; this.hash = new Map(); this.list = []; this.stamp = 1; }
    key(ix, iz) { return ix * 73856093 ^ iz * 19349663; }
    bounds(c) {
      if (c.t === 'b') return [c.x0, c.x1, c.z0, c.z1];
      if (c.t === 'c') return [c.x - c.r, c.x + c.r, c.z - c.r, c.z + c.r];
      const e = Math.abs(Math.cos(c.a)) * c.hx + Math.abs(Math.sin(c.a)) * c.hz, f = Math.abs(Math.sin(c.a)) * c.hx + Math.abs(Math.cos(c.a)) * c.hz;
      return [c.x - e, c.x + e, c.z - f, c.z + f];
    }
    add(c) {
      c.y0 = c.y0 || 0; if (c.y1 == null) c.y1 = 50;
      this.list.push(c); const b = this.bounds(c), s = this.cell;
      for (let ix = Math.floor(b[0] / s); ix <= Math.floor(b[1] / s); ix++) for (let iz = Math.floor(b[2] / s); iz <= Math.floor(b[3] / s); iz++) {
        const k = this.key(ix, iz); if (!this.hash.has(k)) this.hash.set(k, []); this.hash.get(k).push(c);
      }
      return c;
    }
    box(x0, x1, z0, z1, y1 = 50, y0 = 0) { return this.add({t: 'b', x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1}); }
    /* Box of size w×d centred at x,z rotated by ry (matches Batcher rotation). */
    obox(x, z, w, d, ry = 0, y1 = 50, y0 = 0) {
      if (Math.abs(Math.sin(ry * 2)) < 1e-3) { const sw = Math.abs(Math.cos(ry)) > .5; const hx = (sw ? w : d) / 2, hz = (sw ? d : w) / 2; return this.box(x - hx, x + hx, z - hz, z + hz, y1, y0); }
      return this.add({t: 'o', x, z, hx: w / 2, hz: d / 2, a: ry, y0, y1});
    }
    circle(x, z, r, y1 = 50, y0 = 0) { return this.add({t: 'c', x, z, r, y0, y1}); }
    query(x0, x1, z0, z1) {
      this.stamp++; const out = [], s = this.cell;
      for (let ix = Math.floor(x0 / s); ix <= Math.floor(x1 / s); ix++) for (let iz = Math.floor(z0 / s); iz <= Math.floor(z1 / s); iz++) {
        const a = this.hash.get(this.key(ix, iz)); if (!a) continue;
        for (const c of a) if (c._s !== this.stamp) { c._s = this.stamp; out.push(c); }
      }
      return out;
    }
    /* local frame helpers for oriented boxes (same convention as geometry.rotateY) */
    toLocal(c, x, z) { const dx = x - c.x, dz = z - c.z, co = Math.cos(c.a), si = Math.sin(c.a); return [dx * co - dz * si, dx * si + dz * co]; }
    toWorld(c, lx, lz) { const co = Math.cos(c.a), si = Math.sin(c.a); return [c.x + lx * co + lz * si, c.z - lx * si + lz * co]; }
    inside(c, x, z, r = 0) {
      if (c.t === 'b') return x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r;
      if (c.t === 'c') return Math.hypot(x - c.x, z - c.z) < c.r + r;
      const [lx, lz] = this.toLocal(c, x, z); return Math.abs(lx) < c.hx + r && Math.abs(lz) < c.hz + r;
    }
    /* Is the point (x, y, z) inside any solid? (camera collision, flying) */
    solidAt(x, y, z, r = 0) {
      for (const c of this.query(x - r - .1, x + r + .1, z - r - .1, z + r + .1)) if (y > c.y0 - r && y < c.y1 + r && this.inside(c, x, z, r)) return true;
      return false;
    }
    /* Highest walkable top under the point (within `step` of the feet). */
    groundAt(x, z, feet, step = .5) {
      let g = 0;
      for (const c of this.query(x - .1, x + .1, z - .1, z + .1)) if (c.y1 <= feet + step && c.y1 > g && c.walk !== false && this.inside(c, x, z, -.05)) g = c.y1;
      return g;
    }
    /* Height of the terrain (mound) surface under the point; 0 on the plain. */
    terrainAt(x, z) {
      let g = 0;
      for (const c of this.query(x - .1, x + .1, z - .1, z + .1)) if (c.terrain && c.y1 > g && this.inside(c, x, z, -.05)) g = c.y1;
      return g;
    }
    /* Push a circle of radius r (feet..head) out of solid colliders. Returns true if anything hit. */
    pushOut(p, r, feet, head, step = .5) {
      let hit = false;
      for (const c of this.query(p.x - r - 1, p.x + r + 1, p.z - r - 1, p.z + r + 1)) {
        if (c.y1 <= feet + step || c.y0 >= head) continue;
        if (c.t === 'b') {
          const nx = clamp(p.x, c.x0, c.x1), nz = clamp(p.z, c.z0, c.z1), dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz;
          if (d2 < r * r) {
            hit = true;
            if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = nx + dx / d * r; p.z = nz + dz / d * r; }
            else { const l = p.x - c.x0, rr = c.x1 - p.x, t = p.z - c.z0, b = c.z1 - p.z, m = Math.min(l, rr, t, b); if (m === l) p.x = c.x0 - r; else if (m === rr) p.x = c.x1 + r; else if (m === t) p.z = c.z0 - r; else p.z = c.z1 + r; }
          }
        } else if (c.t === 'c') {
          const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r;
          if (d < m) { hit = true; if (d < 1e-4) p.x = c.x + m; else { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } }
        } else {
          let [lx, lz] = this.toLocal(c, p.x, p.z);
          const nx = clamp(lx, -c.hx, c.hx), nz = clamp(lz, -c.hz, c.hz), dx = lx - nx, dz = lz - nz, d2 = dx * dx + dz * dz;
          if (d2 < r * r) {
            hit = true;
            if (d2 > 1e-8) { const d = Math.sqrt(d2); lx = nx + dx / d * r; lz = nz + dz / d * r; }
            else { const ex = c.hx - Math.abs(lx), ez = c.hz - Math.abs(lz); if (ex < ez) lx = Math.sign(lx || 1) * (c.hx + r); else lz = Math.sign(lz || 1) * (c.hz + r); }
            [p.x, p.z] = this.toWorld(c, lx, lz);
          }
        }
      }
      return hit;
    }
    /* Is a rectangle free of tall colliders? (used while placing procedural houses) */
    freeRect(x0, x1, z0, z1, m = 0) {
      for (const c of this.query(x0 - m, x1 + m, z0 - m, z1 + m)) {
        if (c.terrain) continue; /* mound steps are ground, not buildings */
        const b = this.bounds(c);
        if (b[0] < x1 + m && b[1] > x0 - m && b[2] < z1 + m && b[3] > z0 - m) return false;
      }
      return true;
    }
  }

  /* Glow sprite used for lamps, sparks, dust and smoke */
  let glow = null;
  function glowTex() {
    if (glow) return glow;
    const c = cv(64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); glow = new T.CanvasTexture(c); return glow;
  }

  /* ---------- spatially chunked instancing: real frustum culling for scattered objects ----------
     items: [{x, z, ...}], write(item, matrix4, color) → returns false to skip colour. Colours are given in sRGB. */
  function scatter(scene, geo, mat, items, write, opt = {}) {
    const cell = opt.cell || 120, groups = new Map(), m = new T.Matrix4(), c = new T.Color(), meshes = [];
    items.forEach(it => { const k = Math.floor(it.x / cell) + ',' + Math.floor(it.z / cell); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(it); });
    geo.computeBoundingSphere(); const gr = geo.boundingSphere.radius + geo.boundingSphere.center.length();
    for (const list of groups.values()) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; list.forEach(it => { x0 = Math.min(x0, it.x); x1 = Math.max(x1, it.x); z0 = Math.min(z0, it.z); z1 = Math.max(z1, it.z); });
      const g = geo.clone(), im = new T.InstancedMesh(g, mat, list.length);
      let colored = false;
      list.forEach((it, i) => { c.setRGB(1, 1, 1); if (write(it, m, c) !== false) colored = true; im.setMatrixAt(i, m); im.setColorAt(i, c.convertSRGBToLinear()); });
      g.boundingSphere = new T.Sphere(new T.Vector3((x0 + x1) / 2, (opt.height || 4) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0) / 2 + gr * (opt.maxScale || 6) + (opt.height || 4));
      im.instanceColor.needsUpdate = true; im.castShadow = opt.cast !== false; im.receiveShadow = true; im.matrixAutoUpdate = false; im.updateMatrix();
      /* three r128 turns frustum culling OFF for every InstancedMesh; our chunks carry a world-space bounding
         sphere, so turn it back on — otherwise every tree/prop/grass chunk of the map is drawn each frame */
      im.frustumCulled = true;
      scene.add(im); meshes.push(im);
    }
    return meshes;
  }

  S.kit = {T, rng, rand, R, pick, clamp, smooth, cv, tex, speckle, shade, box, cyl, archPoints, archWall, archSolid, dome, merge, tint, Batcher, Colliders, glowTex, scatter};
})();
