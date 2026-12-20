'use strict';
/* SANA 3D · life — instanced people, animals, birds and particle emitters.
   Cheap by design: every body part / animal kind is one InstancedMesh; behaviours are simple
   (walk a street graph, wander a zone, stand and gesture, work, graze) but together read as a living town. */
(() => {
  const S = window.SANA3D, {T, R, rand, pick, clamp} = S.kit;
  const _m = new T.Matrix4(), _b = new T.Matrix4(), _l = new T.Matrix4(), _q = new T.Quaternion(), _v = new T.Vector3(), _s = new T.Vector3(), _e = new T.Euler(), _c = new T.Color(), UP = new T.Vector3(0, 1, 0);

  /* ---------- appearance palettes (period dress: chapan robes, turbans, kalpaks, kimeshek) ---------- */
  const LOOKS = {
    town: {robe: [0x2f3f6e, 0x7a2e26, 0x6b4a2e, 0x3f5a3a, 0xa07a36, 0x4a3a5e, 0x8a5a2a, 0x2a4a5a], hat: ['turban', 'turban', 'skullcap'], hatCol: [0xf2ede0, 0xe8e0cc, 0x2a2a3a, 0x6a2a2a]},
    merchant: {robe: [0x5a2a6e, 0x2a4a86, 0x8a2a22, 0x2f5a4a, 0x7a5a2a], hat: ['turban'], hatCol: [0xf4efe4, 0xe0c890, 0xffffff]},
    nomad: {robe: [0x3a2a20, 0x2a2a30, 0x5a3a24, 0x23324a, 0x4a2a22], hat: ['kalpak', 'borik', 'kalpak'], hatCol: [0xf0ebe0, 0x3a2a20]},
    woman: {robe: [0x8a2a3a, 0x2a4a6e, 0x6e4a7a, 0x3f6e5a, 0xb07a3a, 0x5a2a2a], hat: ['kimeshek'], hatCol: [0xf6f2e8, 0xefe6d2]},
    guard: {robe: [0x5a2420, 0x4a3a2a, 0x3a2a24], hat: ['helmet'], hatCol: [0x8a8a88]},
    worker: {robe: [0x8a6a4a, 0x6a5a48, 0x5a4a3a, 0x9a8466], hat: ['skullcap', 'turban'], hatCol: [0xe8e0cc, 0x2a2a3a]}
  };
  const SKIN = [0xd9a77c, 0xc99470, 0xb98262, 0xe0b48c];

  /* ---------- geometries ---------- */
  function lathe(points, seg = 12) { const pts = points[0][1] > points[points.length - 1][1] ? points.slice().reverse() : points; return new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg); }
  function personGeos() {
    return {
      robe: lathe([[.0, .02], [.27, .04], [.25, .5], [.21, .95], [.2, 1.18], [.23, 1.3], [.16, 1.38], [.0, 1.4]], 9),
      dress: lathe([[.0, .02], [.3, .04], [.26, .6], [.19, 1.0], [.2, 1.2], [.22, 1.3], [.15, 1.38], [.0, 1.4]], 9),
      belt: new T.CylinderGeometry(.215, .215, .08, 12).translate(0, .98, 0),
      boots: new T.BoxGeometry(.32, .1, .22).translate(0, .05, .04),
      head: new T.SphereGeometry(.12, 9, 7).translate(0, 1.51, 0),
      arm: new T.BoxGeometry(.11, .56, .12).translate(0, -.27, 0),
      hand: new T.SphereGeometry(.055, 6, 5).translate(0, -.58, 0),
      turban: new T.SphereGeometry(.16, 9, 6).scale(1, .62, 1).translate(0, 1.6, 0),
      skullcap: new T.CylinderGeometry(.115, .125, .09, 4).translate(0, 1.6, 0),
      kalpak: (() => { const g = lathe([[.0, 1.84], [.06, 1.8], [.13, 1.66], [.15, 1.58], [.17, 1.57], [.17, 1.6], [.0, 1.6]], 10); return g; })(),
      borik: lathe([[.0, 1.72], [.12, 1.72], [.14, 1.6], [.17, 1.58], [.17, 1.54], [.0, 1.54]], 10),
      kimeshek: new T.SphereGeometry(.15, 9, 6).scale(1, 1.1, 1).translate(0, 1.53, -.01),
      helmet: lathe([[.0, 1.86], [.05, 1.78], [.13, 1.64], [.14, 1.58], [.0, 1.58]], 10),
      spear: new T.CylinderGeometry(.018, .022, 2.5, 5).translate(0, 1.25, 0),
      tip: new T.ConeGeometry(.04, .24, 5).translate(0, 2.6, 0),
      beard: new T.ConeGeometry(.07, .16, 6).rotateX(Math.PI).translate(0, 1.4, .08)
    };
  }
  function mergeGeos(list) { return S.kit.merge(list); }
  function animalGeos() {
    const E = (rx, ry, rz, x, y, z) => new T.SphereGeometry(1, 8, 6).scale(rx, ry, rz).translate(x, y, z);
    const leg = (x, z, h, r = .06) => new T.CylinderGeometry(r * .8, r, h, 5).translate(x, h / 2, z);
    const camelBody = () => [E(.5, .45, 1.05, 0, 1.75, 0), E(.28, .32, .3, 0, 2.2, .35), E(.28, .32, .3, 0, 2.2, -.35), new T.CylinderGeometry(.12, .18, .9, 6).rotateX(.9).translate(0, 2.05, 1.05), E(.12, .13, .3, 0, 2.4, 1.45)];
    return {
      camel: mergeGeos([...camelBody(), leg(.25, .65, 1.45, .08), leg(-.25, .65, 1.45, .08), leg(.25, -.65, 1.45, .08), leg(-.25, -.65, 1.45, .08)]),
      camelRest: mergeGeos([E(.55, .42, 1.05, 0, .62, 0), E(.28, .3, .3, 0, 1.05, .35), E(.28, .3, .3, 0, 1.05, -.35), new T.CylinderGeometry(.12, .18, .9, 6).rotateX(.7).translate(0, .95, 1.1), E(.12, .13, .3, 0, 1.35, 1.5), E(.5, .14, .8, 0, .14, 0)]),
      load: mergeGeos([new T.BoxGeometry(.5, .5, .8).translate(.55, 1.95, 0), new T.BoxGeometry(.5, .5, .8).translate(-.55, 1.95, 0), new T.BoxGeometry(1.2, .1, 1).translate(0, 2.46, 0)]),
      horse: mergeGeos([E(.3, .34, .78, 0, 1.15, 0), new T.CylinderGeometry(.13, .2, .7, 6).rotateX(-.75).translate(0, 1.5, .72), E(.11, .13, .3, 0, 1.75, 1.05), new T.BoxGeometry(.05, .25, .5).rotateX(-.75).translate(0, 1.62, .66), new T.CylinderGeometry(.05, .1, .6, 5).rotateX(.4).translate(0, 1.0, -.88), leg(.17, .5, .95, .055), leg(-.17, .5, .95, .055), leg(.17, -.5, .95, .055), leg(-.17, -.5, .95, .055)]),
      sheep: mergeGeos([E(.3, .26, .42, 0, .55, 0), E(.11, .12, .17, 0, .66, .46), E(.13, .12, .1, 0, .5, -.42), leg(.12, .22, .34, .035), leg(-.12, .22, .34, .035), leg(.12, -.22, .34, .035), leg(-.12, -.22, .34, .035)]),
      bird: (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, .25, -.55, .08, -.12, 0, 0, -.15, 0, 0, .25, .55, .08, -.12, 0, 0, -.15], 3)); g.computeVertexNormals(); return g; })()
    };
  }

  /* ---------- particles (smoke, steam, sparks) with per-particle size/alpha ---------- */
  class Emitters {
    constructor(scene, list) {
      this.list = list; const per = {smoke: 26, steam: 18, sparks: 22}, P = [], A = [], Z = [], C = [];
      this.parts = [];
      list.forEach(e => { const n = per[e.kind] || 16; for (let i = 0; i < n; i++) { this.parts.push({e, t: rand(), life: e.kind === 'sparks' ? R(.4, .9) : R(4, 7), vx: R(-.3, .3), vz: R(-.3, .3)}); P.push(0, -99, 0); A.push(0); Z.push(1); const col = e.kind === 'sparks' ? [1, .65, .25] : e.kind === 'steam' ? [.95, .95, .95] : [.55, .5, .46]; C.push(...col); } });
      const g = this.g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aAlpha', new T.Float32BufferAttribute(A, 1)); g.setAttribute('aSize', new T.Float32BufferAttribute(Z, 1)); g.setAttribute('aColor', new T.Float32BufferAttribute(C, 3));
      const mat = new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {map: {value: S.kit.glowTex()}, scale: {value: 600}},
        vertexShader: 'attribute float aAlpha; attribute float aSize; attribute vec3 aColor; varying float vA; varying vec3 vC; uniform float scale; void main(){ vA = aAlpha; vC = aColor; vec4 mv = modelViewMatrix*vec4(position,1.); gl_PointSize = aSize*scale/max(1.,-mv.z); gl_Position = projectionMatrix*mv; }',
        fragmentShader: 'uniform sampler2D map; varying float vA; varying vec3 vC; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC, t.a*vA); }'});
      this.mat = mat;
      this.pts = new T.Points(g, mat); this.pts.frustumCulled = false; scene.add(this.pts);
      this.burst = 0;
    }
    update(dt, focus) {
      const p = this.g.attributes.position.array, a = this.g.attributes.aAlpha.array, z = this.g.attributes.aSize.array;
      this.parts.forEach((q, i) => {
        const e = q.e;
        if (Math.abs(e.x - focus.x) > 160 || Math.abs(e.z - focus.z) > 160) { a[i] = 0; return; }
        q.t += dt / q.life; if (q.t > 1) { q.t -= 1; q.vx = R(-.3, .3); q.vz = R(-.3, .3); }
        const t = q.t, age = t * q.life;
        if (e.kind === 'sparks') {
          const on = this.burst > 0;
          p[i * 3] = e.x + q.vx * age * 3; p[i * 3 + 1] = e.y + age * 2.8 - age * age * 4; p[i * 3 + 2] = e.z + q.vz * age * 3;
          a[i] = on ? (1 - t) : Math.max(0, a[i] - dt * 3); z[i] = .06;
        } else {
          const rise = e.kind === 'steam' ? .5 : .9;
          p[i * 3] = e.x + q.vx * age + age * .25; p[i * 3 + 1] = e.y + age * rise; p[i * 3 + 2] = e.z + q.vz * age;
          a[i] = Math.sin(t * Math.PI) * (e.kind === 'steam' ? .25 : .32); z[i] = .5 + t * (e.kind === 'steam' ? 2 : 3.2);
        }
      });
      this.burst = Math.max(0, this.burst - dt);
      this.g.attributes.position.needsUpdate = this.g.attributes.aAlpha.needsUpdate = this.g.attributes.aSize.needsUpdate = true;
    }
  }

  class Life {
    constructor(engine, colliders, graph, spots, emitList) {
      this.e = engine; this.C = colliders; this.graph = graph; this.spots = spots; this.people = []; this.animals = [];
      this.player = null; this.onHammer = null;
      const scene = engine.scene;
      this.G = personGeos();
      /* ---- spawn people ---- */
      const add = (role, look, x, z, ry, extra = {}) => { const L = LOOKS[look]; const hat = pick(L.hat); this.people.push(Object.assign({role, style: look, x, z, ry, y: colliders.terrainAt(x, z), hat, robe: pick(L.robe), hatCol: pick(L.hatCol), skin: pick(SKIN), ph: rand() * 6, sp: 0, swing: 0, armL: 0, armR: 0, dress: look === 'woman', beard: look !== 'woman' && rand() < .5, spear: look === 'guard'}, extra)); };
      for (const s of spots.merchant || []) add('stand', rand() < .8 ? 'merchant' : 'town', s.x, s.z, s.ry, {gesture: true});
      for (const s of spots.guard || []) add('guard', 'guard', s.x, s.z, s.ry, {home: [s.x, s.z]});
      for (const s of spots.trader || []) add('stand', pick(['merchant', 'nomad']), s.x, s.z, s.ry, {gesture: true});
      for (const s of spots.sitter || []) add('sit', pick(['town', 'merchant', 'nomad']), s.x, s.z, s.ry);
      for (const s of spots.smith || []) add('work', 'worker', s.x, s.z, s.ry, {work: 'smith'});
      for (const s of spots.potter || []) add('work', 'worker', s.x, s.z, s.ry, {work: 'potter'});
      for (const s of spots.weaver || []) add('work', 'woman', s.x, s.z, s.ry, {work: 'weaver'});
      for (const s of spots.resident || []) add('stand', 'woman', s.x, s.z, s.ry, {gesture: rand() < .5});
      for (const s of spots.herder || []) add('stand', 'nomad', s.x, s.z, s.ry, {spear: true, noTip: true});
      for (const s of spots.farmer || []) add('work', 'worker', s.x, s.z, s.ry, {work: 'hoe'});
      for (const s of spots.pilgrim || []) add('stand', pick(['town', 'nomad', 'woman']), s.x, s.z, s.ry);
      /* walkers on the street graph */
      if (graph.length) for (let i = 0, n = spots.walkers != null ? spots.walkers : 90; i < n; i++) {
        const a = Math.floor(rand() * graph.length), n = graph[a].n; if (!n.length) continue;
        add('walk', pick(['town', 'town', 'nomad', 'woman', 'worker', 'merchant']), graph[a].x, graph[a].z, 0, {a, b: pick(n), prev: -1, t: rand(), lat: R(-1.6, 1.6), speed: R(1.05, 1.45)});
      }
      /* bazaar crowd */
      (spots.bazaarZones || []).forEach((zr, zi) => { for (let i = 0, n = [20, 16, 34, 14, 10, 10][zi] || 12; i < n; i++) { const x = R(zr[0], zr[1]), z = R(zr[2], zr[3]); add('wander', pick(['town', 'nomad', 'woman', 'woman', 'merchant']), x, z, R(0, 6), {zone: zr, tx: x, tz: z, wait: R(0, 4), speed: R(.9, 1.3)}); } });
      /* pilgrims walking to the mausoleum and into the Kazandyk */
      const pilgrimPath = spots.pilgrimPath || [[0, 112], [0, 60], [0, 36], [0, 26], [0, 21], [1.6, 15], [2.4, 13.6]];
      for (let i = 0, n = spots.pilgrims != null ? spots.pilgrims : 12; i < n; i++) add('path', pick(['town', 'nomad', 'woman', 'woman']), pilgrimPath[0][0], pilgrimPath[0][1], 0, {path: pilgrimPath, k: Math.floor(rand() * 5), dir: 1, t: rand(), wait: R(0, 6), speed: R(.9, 1.2), lat: R(-1.2, 1.2), deep: rand() < .4});
      /* camel caravan with its driver */
      this.caravan = null;
      if (spots.caravanPath) {
        this.caravan = {path: spots.caravanPath, s: 0, len: 0, wait: 0, n: 5};
        let L = 0; for (let i = 1; i < spots.caravanPath.length; i++) L += Math.hypot(spots.caravanPath[i][0] - spots.caravanPath[i - 1][0], spots.caravanPath[i][1] - spots.caravanPath[i - 1][1]); this.caravan.len = L;
        add('caravan', 'nomad', 0, 0, 0, {lead: true});
      }
      /* townspeople you can talk to (data in core/talk.js): an existing figure standing at the matched spot
         takes the role, otherwise a new one is placed on free ground near the place */
      for (const t of spots.talkers || []) {
        let p = t.match ? this.people.find(q => !q.talk && q.x === t.x && q.z === t.z) : null;
        if (!p) { add(t.def.role || 'stand', t.def.look || 'town', t.x, t.z, t.ry, {work: t.def.work}); p = this.people[this.people.length - 1]; }
        if (t.def.look && p.style !== t.def.look && t.def.look !== 'guard') { const L = LOOKS[t.def.look]; Object.assign(p, {style: t.def.look, hat: pick(L.hat), robe: pick(L.robe), hatCol: pick(L.hatCol), dress: t.def.look === 'woman', beard: t.def.look !== 'woman' && rand() < .6}); }
        Object.assign(p, {talk: t.def, ry0: p.ry, gesture: p.role === 'stand' ? false : p.gesture});
      }
      this.buildPeople(scene);
      this.buildAnimals(scene, spots);
      this.emit = new Emitters(scene, emitList || []);
    }
    buildPeople(scene) {
      const N = this.people.length, G = this.G, std = c => new T.MeshStandardMaterial({color: new T.Color(c).convertSRGBToLinear(), roughness: .85});
      const mk = (geo, n, mat = std(0xffffff)) => { const im = new T.InstancedMesh(geo, mat, Math.max(1, n)); im.castShadow = true; im.frustumCulled = false; scene.add(im); im.count = n; return im; };
      /* every optional part gets only as many instances as people who wear it */
      const n = {robe: 0, dress: 0, beard: 0, spear: 0, tip: 0, hat: {}};
      this.people.forEach(p => { p.sBody = p.dress ? n.dress++ : n.robe++; p.sHat = p.hat ? (n.hat[p.hat] = (n.hat[p.hat] || 0) + 1) - 1 : -1; p.sBeard = p.beard ? n.beard++ : -1; p.sSpear = p.spear ? n.spear++ : -1; p.sTip = p.spear && !p.noTip ? n.tip++ : -1; });
      this.robe = mk(G.robe, n.robe); this.dress = mk(G.dress, n.dress); this.belt = mk(G.belt, N); this.boots = mk(G.boots, N, std(0x2a2018)); this.head = mk(G.head, N);
      this.arms = mk(G.arm, N * 2); this.hands = mk(G.hand, N * 2); this.beard = mk(G.beard, n.beard, std(0x2a2220));
      this.hats = {}; for (const h of ['turban', 'skullcap', 'kalpak', 'borik', 'kimeshek', 'helmet']) if (n.hat[h]) this.hats[h] = mk(G[h], n.hat[h], h === 'helmet' ? new T.MeshStandardMaterial({color: 0x8a8a88, roughness: .4, metalness: .7}) : std(0xffffff));
      this.spear = mk(G.spear, n.spear, std(0x6a4a2a)); this.tip = mk(G.tip, n.tip, new T.MeshStandardMaterial({color: 0xaaaaaa, roughness: .3, metalness: .8}));
      const zero = new T.Matrix4().makeScale(0, 0, 0), lin = h => _c.set(h).convertSRGBToLinear();
      this.people.forEach((p, i) => {
        (p.dress ? this.dress : this.robe).setColorAt(p.sBody, lin(p.robe));
        lin(p.robe).multiplyScalar(.85); this.arms.setColorAt(i * 2, _c); this.arms.setColorAt(i * 2 + 1, _c);
        this.belt.setColorAt(i, lin(pick([0xc9a25a, 0x8a2a22, 0xe8dcc0, 0x2a4a86, 0x3a2a20])));
        lin(p.skin); this.head.setColorAt(i, _c); this.hands.setColorAt(i * 2, _c); this.hands.setColorAt(i * 2 + 1, _c);
        if (p.sHat >= 0) this.hats[p.hat].setColorAt(p.sHat, lin(p.hatCol));
      });
      [this.robe, this.dress, this.arms, this.belt, this.head, this.hands, ...Object.values(this.hats)].forEach(m => { if (m.instanceColor) m.instanceColor.needsUpdate = true; });
      this.zero = zero;
    }
    buildAnimals(scene, spots) {
      const G = animalGeos(), mat = c => new T.MeshStandardMaterial({color: new T.Color(c).convertSRGBToLinear(), roughness: .9});
      const list = this.animals;
      for (const s of spots.camelRest || []) list.push({kind: 'camelRest', x: s.x, z: s.z, ry: s.ry, ph: rand() * 6});
      for (const s of spots.horse || []) list.push({kind: 'horse', x: s.x, z: s.z, ry: s.ry, ph: rand() * 6, free: !!s.free, hx: s.x, hz: s.z, tx: s.x, tz: s.z, wait: R(2, 8), col: pick([0x6a3a1e, 0x8a5a2e, 0x3a2418, 0x9a8a7a, 0x2a1e18, 0xb08a5a])});
      for (const f of spots.flocks || []) for (let i = 0; i < f.n; i++) { const a = rand() * 6.3, r = Math.sqrt(rand()) * f.r; list.push({kind: 'sheep', x: f.x + Math.cos(a) * r, z: f.z + Math.sin(a) * r, ry: rand() * 6, ph: rand() * 6, flock: f, tx: 0, tz: 0, wait: R(0, 6), col: pick([0xe8dfcc, 0xe8dfcc, 0xd9cdb5, 0x6a5040, 0x2a2420, 0xc9b89a])}); }
      if (this.caravan) for (let i = 0; i < this.caravan.n; i++) list.push({kind: 'camel', caravanIdx: i, x: 0, z: 0, ry: 0, ph: rand() * 6, col: pick([0xb89466, 0xa88456, 0xc4a070])});
      const by = {}; list.forEach(a => (by[a.kind] = by[a.kind] || []).push(a));
      this.animalMeshes = {};
      const colors = {camel: 0xb89466, camelRest: 0xb08c60, horse: 0xffffff, sheep: 0xffffff};
      for (const [k, arr] of Object.entries(by)) {
        const im = new T.InstancedMesh(G[k], mat(k === 'horse' || k === 'sheep' || k === 'camel' ? 0xffffff : colors[k]), arr.length);
        im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
        arr.forEach((a, i) => { a.i = i; if (a.col) { _c.set(a.col).convertSRGBToLinear(); im.setColorAt(i, _c); } });
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        this.animalMeshes[k] = im;
      }
      if (this.caravan) { const im = new T.InstancedMesh(G.load, mat(0x8a6a44), this.caravan.n); im.castShadow = true; im.frustumCulled = false; scene.add(im); this.loads = im; }
      /* birds circling over the domes and the bazaar */
      this.birds = []; const bm = new T.InstancedMesh(G.bird, new T.MeshStandardMaterial({color: 0x3a3632, roughness: .8, side: T.DoubleSide}), 34);
      const BC = spots.birds || [[0, 0], [0, 205]]; for (let i = 0; i < 34; i++) this.birds.push({cx: BC[i < 20 ? 0 : 1][0], cz: BC[i < 20 ? 0 : 1][1], r: R(18, 55), a: rand() * 7, y: R(30, 55) + (spots.birdY || 0), v: R(.25, .45) * (rand() < .5 ? -1 : 1), ph: rand() * 6});
      bm.frustumCulled = false; scene.add(bm); this.birdMesh = bm;
    }
    /* keep the player out of NPC / animal bodies */
    pushPlayer(p, r) {
      const test = (x, z, rr) => { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = rr + r; if (d < m && d > 1e-4) { p.x = x + dx / d * m; p.z = z + dz / d * m; } };
      for (const q of this.people) if (Math.abs(q.x - p.x) < 2 && Math.abs(q.z - p.z) < 2) test(q.x, q.z, .26);
      for (const a of this.animals) if (Math.abs(a.x - p.x) < 3 && Math.abs(a.z - p.z) < 3) test(a.x, a.z, a.kind === 'sheep' ? .3 : .55);
    }
    near(x, z, d) { const pl = this.player; return pl && Math.abs(pl.x - x) < d && Math.abs(pl.z - z) < d && Math.hypot(pl.x - x, pl.z - z) < d; }
    stepTo(p, tx, tz, dt) {
      const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
      if (d < .05) return true;
      /* wait politely when the player stands right in front */
      if (this.player) { const px = this.player.x - p.x, pz = this.player.z - p.z, ahead = (px * dx + pz * dz) / d; if (ahead > 0 && ahead < 1.4 && Math.abs(px * dz - pz * dx) / d < .7) { p.sp = 0; return false; } }
      const s = Math.min(d, p.speed * dt); p.x += dx / d * s; p.z += dz / d * s;
      let tr = Math.atan2(dx, dz) - p.ry; tr = Math.atan2(Math.sin(tr), Math.cos(tr)); p.ry += tr * Math.min(1, dt * 8);
      p.sp = p.speed; return s >= d - 1e-4;
    }
    update(dt, t, focus) {
      const g = this.graph, far = 230;
      for (const p of this.people) {
        p.sp = 0;
        const dist = Math.abs(p.x - focus.x) + Math.abs(p.z - focus.z);
        if (p.role === 'walk') {
          const A = g[p.a], Bn = g[p.b], L = Math.hypot(Bn.x - A.x, Bn.z - A.z) || 1;
          const lx = A.x + (Bn.x - A.x) * p.t, lz = A.z + (Bn.z - A.z) * p.t, nx = -(Bn.z - A.z) / L, nz = (Bn.x - A.x) / L;
          const tx = A.x + (Bn.x - A.x) * Math.min(1, p.t + 2 / L) + nx * p.lat, tz = A.z + (Bn.z - A.z) * Math.min(1, p.t + 2 / L) + nz * p.lat;
          const wasX = p.x, wasZ = p.z;
          if (dist > far) { p.t += p.speed * dt / L; p.x = lx + nx * p.lat; p.z = lz + nz * p.lat; p.ry = Math.atan2(Bn.x - A.x, Bn.z - A.z); p.sp = p.speed; }
          else { this.stepTo(p, tx, tz, dt); const moved = Math.hypot(p.x - wasX, p.z - wasZ); p.t += moved / L; }
          if (p.t >= 1) { const opts = Bn.n.filter(n => n !== p.a); p.prev = p.a; p.a = p.b; p.b = opts.length ? pick(opts) : p.prev; p.t = 0; }
        } else if (p.role === 'wander') {
          if (p.wait > 0) { p.wait -= dt; if (p.wait <= 0) { p.tx = R(p.zone[0], p.zone[1]); p.tz = R(p.zone[2], p.zone[3]); } }
          else if (this.stepTo(p, p.tx, p.tz, dt)) p.wait = R(2, 7);
        } else if (p.role === 'path') {
          if (p.wait > 0) p.wait -= dt;
          else {
            const end = p.deep ? p.path.length - 1 : 2, nk = clamp(p.k + p.dir, 0, end), [tx, tz] = p.path[nk];
            const lat = nk >= 3 ? 0 : p.lat;
            if (this.stepTo(p, tx + lat, tz, dt)) { p.k = nk; if (p.k === end || p.k === 0) { p.dir *= -1; p.wait = R(5, 14); } }
          }
        } else if (p.role === 'guard') {
          /* guards shift weight and look around */
          p.look = Math.sin(t * .3 + p.ph) * .5;
        } else if (p.role === 'caravan') {
          const c = this.caravan; const pos = this.alongPath(c.path, c.s + 4.5); p.x = pos[0]; p.z = pos[1]; p.ry = pos[2]; p.sp = c.wait > 0 ? 0 : 1;
        }
        /* a talker turns to face the player who comes close, and back to work when left alone */
        if (p.talk && this.player) {
          const dx = this.player.x - p.x, dz = this.player.z - p.z, d = Math.hypot(dx, dz);
          p.facing = p.talking || d < 3.6; if (p.facing) p.look = 0;
          let tr = (p.facing ? Math.atan2(dx, dz) : p.ry0) - p.ry; tr = Math.atan2(Math.sin(tr), Math.cos(tr)); p.ry += tr * Math.min(1, dt * 4);
        }
        p.y = this.C.groundAt(p.x, p.z, p.y + .3, .6) + (p.role === 'sit' ? -.5 : 0) + (p.baseY || 0);
      }
      /* caravan progression */
      if (this.caravan) {
        const c = this.caravan;
        if (c.wait > 0) { c.wait -= dt; if (c.wait <= 0) c.s = 0; }
        else { const leadX = this.alongPath(c.path, c.s + 4.5); if (!this.near(leadX[0], leadX[1], 2.2)) c.s += .95 * dt; if (c.s > c.len - 4.5) { c.s = c.len - 4.5; c.wait = 25; } }
      }
      this.updateAnimals(dt, t);
      this.writePeople(t);
      this.emit.update(dt, focus);
    }
    alongPath(path, s) {
      for (let i = 1; i < path.length; i++) {
        const [ax, az] = path[i - 1], [bx, bz] = path[i], L = Math.hypot(bx - ax, bz - az);
        if (s <= L || i === path.length - 1) { const k = clamp(s / L, 0, 1); return [ax + (bx - ax) * k, az + (bz - az) * k, Math.atan2(bx - ax, bz - az)]; }
        s -= L;
      }
      return [path[0][0], path[0][1], 0];
    }
    writePeople(t) {
      const z = this.zero, cam = this.e.camera.position, farP = this.e.hq ? 320 : 200;
      this.people.forEach((p, i) => {
        /* far away: collapse the figure once (no matrix work, no pixels) until it comes back in range */
        const far = Math.abs(p.x - cam.x) + Math.abs(p.z - cam.z) + Math.abs(cam.y) * .5 > farP;
        if (far) { if (!p.hidden) { this.hidePerson(p, i); p.hidden = true; } return; }
        p.hidden = false;
        const walk = p.sp > .1, ph = t * (walk ? 6.5 * p.sp / 1.2 : 1) + p.ph;
        const bob = walk ? Math.abs(Math.sin(ph)) * .04 : Math.sin(t * 1.2 + p.ph) * .006;
        let sway = 0, armL = 0, armR = 0, lean = 0, scaleY = 1;
        if (walk) { armL = Math.sin(ph) * .45; armR = -armL; sway = Math.sin(ph) * .03; }
        else if (p.facing && p.role !== 'sit') { if (p.talking) { const g = Math.max(0, Math.sin(t * 1.6 + p.ph)); armR = -.35 - g * .9; armL = -.15 - g * .25; } }
        else if (p.role === 'work') {
          if (p.work === 'smith') { const k = (t * 1.7 + p.ph) % 1; armR = -2.4 + Math.pow(Math.max(0, Math.sin(k * Math.PI)), .5) * 1.9; armL = -.6; lean = .12; if (k > .92 && k < .96 && this.onHammer && Math.hypot(p.x - this.e.focus.x, p.z - this.e.focus.z) < 40) { this.emit.burst = .35; this.onHammer(p); } }
          else if (p.work === 'potter') { armL = armR = -1.0 + Math.sin(t * 3 + p.ph) * .06; lean = .3; }
          else if (p.work === 'weaver') { armL = -1.1 + Math.sin(t * 2.2 + p.ph) * .25; armR = -1.1 - Math.sin(t * 2.2 + p.ph) * .25; lean = .2; }
          else if (p.work === 'hoe') { const k = Math.sin(t * 1.6 + p.ph); armL = armR = -1.2 - k * .6; lean = .35 + k * .12; }
        } else if (p.role === 'stand' || p.role === 'sit') {
          if (p.gesture) { const g = Math.max(0, Math.sin(t * .7 + p.ph)); armR = -g * 1.3; armL = -g * .3; }
          if (p.role === 'sit') { armL = armR = -.5; scaleY = .72; }
        } else if (p.role === 'guard') { armR = -.25; }
        if (p.spear && !p.talking) armR = -.35;
        if (p.facing && p.role === 'sit' && p.talking) armR = -.6 - Math.max(0, Math.sin(t * 1.6 + p.ph)) * .7;
        _q.setFromEuler(_e.set(lean, p.ry + (p.look || 0), sway, 'YXZ'));
        _b.compose(_v.set(p.x, p.y + bob, p.z), _q, _s.set(1, scaleY, 1));
        (p.dress ? this.dress : this.robe).setMatrixAt(p.sBody, _b);
        this.belt.setMatrixAt(i, p.dress ? z : _b); this.boots.setMatrixAt(i, _b); this.head.setMatrixAt(i, _b);
        if (p.sHat >= 0) this.hats[p.hat].setMatrixAt(p.sHat, _b);
        if (p.sBeard >= 0) this.beard.setMatrixAt(p.sBeard, _b);
        for (let s = 0; s < 2; s++) {
          _l.makeRotationX(s ? armR : armL); _l.setPosition(s ? .25 : -.25, 1.3, 0);
          _m.multiplyMatrices(_b, _l); this.arms.setMatrixAt(i * 2 + s, _m); this.hands.setMatrixAt(i * 2 + s, _m);
        }
        if (p.sSpear >= 0) { _l.makeTranslation(.3, .02, .18); _m.multiplyMatrices(_b, _l); this.spear.setMatrixAt(p.sSpear, _m); if (p.sTip >= 0) this.tip.setMatrixAt(p.sTip, _m); }
      });
      [this.robe, this.dress, this.belt, this.boots, this.head, this.arms, this.hands, this.beard, this.spear, this.tip, ...Object.values(this.hats)].forEach(m => m.instanceMatrix.needsUpdate = true);
    }
    hidePerson(p, i) {
      const z = this.zero;
      (p.dress ? this.dress : this.robe).setMatrixAt(p.sBody, z);
      this.belt.setMatrixAt(i, z); this.boots.setMatrixAt(i, z); this.head.setMatrixAt(i, z);
      if (p.sHat >= 0) this.hats[p.hat].setMatrixAt(p.sHat, z);
      if (p.sBeard >= 0) this.beard.setMatrixAt(p.sBeard, z);
      for (let s = 0; s < 2; s++) { this.arms.setMatrixAt(i * 2 + s, z); this.hands.setMatrixAt(i * 2 + s, z); }
      if (p.sSpear >= 0) { this.spear.setMatrixAt(p.sSpear, z); if (p.sTip >= 0) this.tip.setMatrixAt(p.sTip, z); }
    }
    updateAnimals(dt, t) {
      const M = this.animalMeshes;
      for (const a of this.animals) {
        let y = 0, pitch = 0, walk = false;
        if (a.kind === 'sheep') {
          const f = a.flock;
          if (a.wait > 0) { a.wait -= dt; pitch = .25 + Math.sin(t * 2 + a.ph) * .08; if (a.wait <= 0) { const ang = rand() * 6.3, r = Math.sqrt(rand()) * f.r; a.tx = f.x + Math.cos(ang) * r; a.tz = f.z + Math.sin(ang) * r; } }
          else { const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz); if (d < .1) a.wait = R(3, 12); else { const s = Math.min(d, .55 * dt); a.x += dx / d * s; a.z += dz / d * s; a.ry = Math.atan2(dx, dz); walk = true; } }
          /* flee a little from the player */
          if (this.player) { const dx = a.x - this.player.x, dz = a.z - this.player.z, d = Math.hypot(dx, dz); if (d < 2.5 && d > .01) { a.x += dx / d * dt * 2; a.z += dz / d * dt * 2; a.ry = Math.atan2(dx, dz); walk = true; a.wait = 1; } }
        } else if (a.kind === 'horse') {
          pitch = Math.max(0, Math.sin(t * .35 + a.ph)) * .35;
          if (a.free) { if (a.wait > 0) a.wait -= dt; else { const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz); if (d < .1) { a.wait = R(4, 12); a.tx = a.hx + R(-10, 10); a.tz = a.hz + R(-8, 8); } else { const s = Math.min(d, .7 * dt); a.x += dx / d * s; a.z += dz / d * s; a.ry = Math.atan2(dx, dz); walk = true; } } }
        } else if (a.kind === 'camel') {
          const c = this.caravan, pos = this.alongPath(c.path, Math.max(0, c.s - a.caravanIdx * 3.4)); a.x = pos[0]; a.z = pos[1]; a.ry = pos[2]; walk = c.wait <= 0;
        } else if (a.kind === 'camelRest') { pitch = Math.sin(t * .5 + a.ph) * .05; }
        const ph = t * (a.kind === 'camel' ? 2.6 : 5) + a.ph;
        if (walk) { y = Math.abs(Math.sin(ph)) * (a.kind === 'camel' ? .07 : .03); pitch += Math.sin(ph * 2) * .02; }
        _q.setFromEuler(_e.set(pitch * (a.kind === 'sheep' ? 1 : .4), a.ry, walk ? Math.sin(ph) * .03 : 0, 'YXZ'));
        _m.compose(_v.set(a.x, y + this.C.groundAt(a.x, a.z, .3, .6), a.z), _q, _s.set(1, 1, 1)); /* walks over bridges and low platforms */
        M[a.kind].setMatrixAt(a.i, _m);
        if (a.kind === 'camel' && this.loads) this.loads.setMatrixAt(a.caravanIdx, _m);
      }
      for (const k in M) M[k].instanceMatrix.needsUpdate = true;
      if (this.loads) this.loads.instanceMatrix.needsUpdate = true;
      this.birds.forEach((b, i) => { b.a += b.v * dt; const f = 1 + Math.sin(t * 10 + b.ph) * .55; _q.setFromAxisAngle(UP, -b.a + (b.v > 0 ? 0 : Math.PI)); _m.compose(_v.set(b.cx + Math.cos(b.a) * b.r, b.y + Math.sin(t * .7 + b.ph) * 2, b.cz + Math.sin(b.a) * b.r), _q, _s.set(f, 1, 1)); this.birdMesh.setMatrixAt(i, _m); });
      this.birdMesh.instanceMatrix.needsUpdate = true;
    }
  }

  /* ---------- the player's own character (third-person view) + the flying carpet ---------- */
  /* The student's hero from the site (hero-core.js): sex, skin and the clothes bought with Sana-coins, one simple model
     per clothing key. Without a hero, or if anything about it fails, the old traveller walks instead. */
  function dressHero(hero, H, G, add, M, body) {
    const T3 = T, lin = h => new T3.Color(h).convertSRGBToLinear();
    const metal = c => new T3.MeshStandardMaterial({color: lin(c), roughness: .38, metalness: .65});
    const item = slot => hero.outfit[slot] ? H.item(hero.outfit[slot]) : null;
    const skin = M(H.SKINS[hero.skin]), hair = M(0x2b1d14);
    const parts = [];
    const look = {leg: 0x3a2618, arm: 0xd9d0bd, heel: null, tall: false};
    const BUILD = {
      robe: m => { add(G.robe, M(m.color)); look.arm = m.color; if (m.trim) add(new T3.CylinderGeometry(.205, .262, .05, 12).translate(0, .06, 0), M(m.trim)); },
      dress: m => { add(G.dress, M(m.color)); look.arm = m.color; },
      kamzol: m => { add(G.dress, M(m.color)); look.arm = m.color; add(new T3.CylinderGeometry(.228, .208, .34, 10).translate(0, 1.1, 0), M(m.trim)); },
      armor: m => { add(G.robe, metal(m.color)); look.arm = 0x4f5a5f; },
      boots: m => { look.leg = m.color; },
      tallboots: m => { look.leg = m.color; look.tall = true; },
      heels: m => { look.leg = m.color; look.heel = m.trim; },
      kalpak: m => { add(G.kalpak, M(m.color)); add(new T3.CylinderGeometry(.176, .176, .035, 12).translate(0, 1.59, 0), M(m.trim)); },
      takiya: m => { add(new T3.CylinderGeometry(.11, .125, .07, 8).translate(0, 1.61, 0), M(m.color)); add(new T3.CylinderGeometry(.127, .127, .02, 8).translate(0, 1.585, 0), M(m.trim)); },
      saukele: m => {
        add(new T3.ConeGeometry(.12, .52, 12).translate(0, 1.86, 0), metal(m.color));
        add(new T3.CylinderGeometry(.13, .14, .07, 12).translate(0, 1.6, 0), M(m.trim));
        [-1, 1].forEach(s => { add(new T3.CylinderGeometry(.006, .006, .3, 4).translate(s * .135, 1.45, 0), metal(m.color)); add(new T3.SphereGeometry(.025, 6, 5).translate(s * .135, 1.29, 0), M(m.trim)); });
      },
      helmet: m => { add(G.helmet, metal(m.color)); add(new T3.CylinderGeometry(.008, .012, .14, 5).translate(0, 1.93, 0), metal(m.color)); },
      tymak: m => {
        add(new T3.SphereGeometry(.165, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.55, 0), M(m.color));
        [-1, 1].forEach(s => add(new T3.BoxGeometry(.05, .2, .13).translate(s * .14, 1.46, -.01), M(m.color)));
      },
      borik: m => { add(G.borik, M(m.color)); add(new T3.CylinderGeometry(.178, .178, .07, 12).translate(0, 1.575, 0), M(m.trim)); },
      bow: m => {
        add(new T3.TorusGeometry(.36, .013, 4, 14, Math.PI).rotateZ(Math.PI / 2).translate(-.02, 1.05, -.24), M(m.color));
        add(new T3.CylinderGeometry(.05, .045, .42, 7).rotateZ(.35).translate(.12, 1.12, -.25), M(m.color));
      },
      sholpy: m => {
        const at = hero.sex === 'girl' ? [1.07, -.07, .09] : [1.38, 0, .13];
        [-1, 1].forEach(s => add(new T3.SphereGeometry(.035, 7, 5).translate(s * at[2], at[0], at[1]), metal(m.color)));
      },
      belt: m => { add(G.belt, M(m.color)); add(new T3.BoxGeometry(.07, .08, .02).translate(0, .98, .216), metal(m.trim)); }
    };
    add(G.head, skin);
    if (hero.sex === 'girl') [-1, 1].forEach(s => add(new T3.CylinderGeometry(.028, .022, .44, 5).translate(s * .09, 1.29, -.07), hair));
    for (const slot of H.SLOTS) {
      const it = item(slot), make = it && BUILD[it.model.key];
      if (!make) continue;
      make(it.model);
      parts.push(it.model.key);
    }
    const legs = [-1, 1].map(s => {
      const g = new T3.Group(); g.position.set(s * .1, .5, 0); body.add(g);
      add(G.boots.clone().translate(0, -.5, 0), M(look.leg), g);
      if (look.tall) add(new T3.CylinderGeometry(.07, .075, .34, 7).translate(0, -.29, 0), M(look.leg), g);
      if (look.heel) add(new T3.BoxGeometry(.06, .06, .05).translate(0, -.47, -.06), metal(look.heel), g);
      return g;
    });
    const arms = [-1, 1].map(s => { const g = new T3.Group(); g.position.set(s * .25, 1.3, 0); body.add(g); add(G.arm, M(look.arm), g); add(G.hand, skin, g); return g; });
    return {legs, arms, parts};
  }

  S.makeAvatar = function (scene, hero) {
    const G = personGeos(), lin = h => new T.Color(h).convertSRGBToLinear();
    const M = c => new T.MeshStandardMaterial({color: lin(c), roughness: .8});
    const root = new T.Group();
    let body = new T.Group(); root.add(body);
    let add = (g, m, parent = body) => { const o = new T.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
    const H = window.SANA_HERO_CORE;
    let legs, arms, worn = null, parts = [];
    if (hero && H) {
      try { ({legs, arms, parts} = dressHero(hero, H, G, add, M, body)); worn = {sex: hero.sex, skin: hero.skin, outfit: {...hero.outfit}}; }
      catch (e) { console.warn('hero', e); root.remove(body); body = new T.Group(); root.add(body); parts = []; }
    }
    if (!worn) {
      add = (g, m, parent = body) => { const o = new T.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
      /* a young traveller: blue shapan with gold trim, white kalpak, red sash */
      add(G.robe, M(0x23467a)); add(G.belt, M(0xb0302a)); add(G.head, M(0xd5a27a)); add(G.kalpak, M(0xf1ece0));
      add(new T.CylinderGeometry(.205, .262, .05, 12).translate(0, .06, 0), M(0xd9a63c));
      legs = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * .1, .5, 0); body.add(g); add(G.boots.clone().translate(0, -.5, 0), M(0x3a2618), g); return g; });
      arms = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * .25, 1.3, 0); body.add(g); add(G.arm, M(0x1d3a66), g); add(G.hand, M(0xd5a27a), g); return g; });
    }
    /* carpet: a woven kilem with a fringe, rippling in the wind */
    const cg = new T.PlaneGeometry(2, 1.25, 16, 6); cg.rotateX(-Math.PI / 2);
    const cc = document.createElement('canvas'); cc.width = 256; cc.height = 160; const g = cc.getContext('2d');
    g.fillStyle = '#8e1f22'; g.fillRect(0, 0, 256, 160); g.strokeStyle = '#e2b35a'; g.lineWidth = 8; g.strokeRect(10, 10, 236, 140);
    g.fillStyle = '#1d3a66'; g.fillRect(24, 24, 208, 112); g.fillStyle = '#e2b35a';
    for (let i = 0; i < 4; i++) { const x = 52 + i * 51; g.beginPath(); g.moveTo(x, 50); g.lineTo(x + 18, 80); g.lineTo(x, 110); g.lineTo(x - 18, 80); g.closePath(); g.fill(); }
    g.fillStyle = '#b33a2e'; for (let i = 0; i < 4; i++) { const x = 52 + i * 51; g.beginPath(); g.arc(x, 80, 7, 0, 7); g.fill(); }
    const tex = new T.CanvasTexture(cc); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
    const carpet = new T.Mesh(cg, new T.MeshStandardMaterial({map: tex, roughness: .95, side: T.DoubleSide})); carpet.castShadow = true; carpet.rotation.y = Math.PI / 2;
    const base = cg.attributes.position.array.slice(); root.add(carpet); carpet.visible = false;
    scene.add(root);
    let ph = 0, fly = 0, tilt = 0;
    return {
      root, carpet, hero: worn, parts,
      update(dt, t, speed, onGround, flying, climb) {
        fly += ((flying ? 1 : 0) - fly) * Math.min(1, dt * 4);
        const walk = Math.min(1, speed / 4.3) * (1 - fly); ph += dt * (2 + speed * 1.5);
        const sw = Math.sin(ph) * .55 * walk;
        legs[0].rotation.x = sw; legs[1].rotation.x = -sw;
        arms[0].rotation.x = -sw * .9 + fly * .5; arms[1].rotation.x = sw * .9 + fly * .5;
        arms[0].rotation.z = -fly * .35; arms[1].rotation.z = fly * .35;
        body.position.y = (onGround ? Math.abs(Math.sin(ph)) * .04 * walk : 0) + fly * (.32 + Math.sin(t * 2) * .05);
        /* climb/dive tilt: vertical speed reaches ±34 m/s when boosting, so it must be clamped and smoothed —
           unclamped (vy × 0.08) it rolled the carpet upside down while climbing on Space */
        const want = flying ? -Math.max(-.22, Math.min(.22, (climb || 0) * .018)) : 0; /* nose up on climb */
        tilt += (want - tilt) * Math.min(1, dt * 5);
        body.rotation.x = fly * Math.min(.25, speed * .01) - (onGround ? 0 : .05);
        /* sitting pose on the carpet */
        legs.forEach(l => { l.rotation.x = l.rotation.x * (1 - fly) - fly * 1.35; });
        body.scale.y = 1 - fly * .15;
        carpet.visible = fly > .05; carpet.position.y = .3 + fly * .02 + Math.sin(t * 2) * .05; carpet.scale.setScalar(Math.max(.01, fly));
        carpet.rotation.z = tilt;
        const a = cg.attributes.position.array;
        for (let i = 0; i < a.length; i += 3) a[i + 1] = base[i + 1] + Math.sin(base[i] * 2.2 - t * 6) * .045 * (1 + speed * .03) * (Math.abs(base[i]) / 1.2);
        cg.attributes.position.needsUpdate = true; cg.computeVertexNormals();
      }
    };
  };

  S.Life = Life;
})();
