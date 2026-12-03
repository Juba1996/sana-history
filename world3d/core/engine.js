'use strict';
/* SANA 3D · engine — renderer, sky, light, atmosphere and the frame loop.
   A city module supplies geometry, content and the sun setup; the engine stays city-agnostic. */
(() => {
  const S = window.SANA3D, {T, cv, clamp, R, rand} = S.kit;

  class Engine {
    constructor(canvas, opt = {}) {
      this.canvas = canvas;
      this.isTouch = matchMedia('(pointer: coarse)').matches;
      /* weak device: phones/tablets, few cores or little memory → lighter defaults (user can still toggle) */
      const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8;
      this.low = this.isTouch || cores <= 4 || mem <= 4;
      const r = this.renderer = new T.WebGLRenderer({canvas, antialias: !this.low, powerPreference: 'high-performance', stencil: false});
      S.maxAniso = Math.min(this.low ? 4 : 8, r.capabilities.getMaxAnisotropy());
      r.outputEncoding = T.sRGBEncoding;
      r.toneMapping = T.ACESFilmicToneMapping;
      r.toneMappingExposure = opt.exposure || 1.05;
      r.shadowMap.enabled = true;
      /* PCF (not PCFSoft): ~4× fewer shadow taps; the map is re-rendered on demand, not every frame */
      r.shadowMap.type = T.PCFShadowMap;
      r.shadowMap.autoUpdate = false;
      this.scene = new T.Scene();
      this.camera = new T.PerspectiveCamera(70, 1, .1, 4200);
      this.updates = [];
      this.clock = new T.Clock();
      this.elapsed = 0;
      this.hq = !this.low;
      /* distance culling: [{o, d}] — objects whose bounding sphere lies beyond d metres are hidden */
      this.culls = []; this.frame = 0;
      /* adaptive resolution: pixel ratio follows the measured frame time */
      this.dprMax = 1; this.dpr = 1; this.ftAvg = 16.7; this.ftN = 0; this.dprCool = 0;
      this.focus = new T.Vector3();
      this.setupLight(opt);
      this.setupSky(opt);
      addEventListener('resize', () => this.resize());
    }
    setupLight(opt) {
      const s = this.scene;
      this.sunDir = new T.Vector3(...(opt.sunDir || [.45, .42, .78])).normalize();
      this.hemi = new T.HemisphereLight(opt.skyLight || 0xb9d3ee, opt.groundLight || 0x8f6a46, opt.hemiIntensity || .62); s.add(this.hemi);
      const sun = this.sun = new T.DirectionalLight(opt.sunColor || 0xffd6a0, opt.sunIntensity || 2.45);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.bias = -.0004; sun.shadow.normalBias = .04;
      const sc = sun.shadow.camera; sc.near = 1; sc.far = 600; sc.left = sc.bottom = -75; sc.right = sc.top = 75;
      s.add(sun); s.add(sun.target);
      /* light-space basis, used to snap the shadow frustum to whole texels (no crawling shadow edges) */
      const lz = this.sunDir.clone(), lx = new T.Vector3(0, 1, 0).cross(lz).normalize(), ly = lz.clone().cross(lx).normalize();
      this.lightBasis = [lx, ly, lz]; this.shadowKey = '';
      this.fogFar = opt.fogFar || 1100; s.fog = new T.Fog(opt.fog || 0xe6d3b5, opt.fogNear || 140, this.fogFar);
    }
    setupSky(opt) {
      const U = this.skyU = {top: {value: new T.Color(opt.skyTop || '#3f78bd')}, hor: {value: new T.Color(opt.skyHor || '#f3d5a8')}, sunCol: {value: new T.Color('#ffe7c2')}, sunDir: {value: this.sunDir.clone()}};
      const mat = new T.ShaderMaterial({uniforms: U, side: T.BackSide, depthWrite: false, fog: false,
        vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'uniform vec3 top,hor,sunCol,sunDir; varying vec3 vD; void main(){ vec3 d = normalize(vD); float h = d.y; vec3 c = h > 0. ? mix(hor, top, pow(clamp(h,0.,1.), .5)) : hor*.92; float s = max(dot(d, normalize(sunDir)), 0.); c += sunCol*(pow(s, 900.)*5. + pow(s, 12.)*.28 + pow(s,3.)*.08); gl_FragColor = vec4(c, 1.); }'});
      this.sky = new T.Mesh(new T.SphereGeometry(3800, 32, 16), mat); this.sky.renderOrder = -1; this.scene.add(this.sky);
      /* environment light from a painted sky gradient (cheap, matches the Astana reference) */
      const c = cv(256, 128), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128);
      gr.addColorStop(0, '#' + U.top.value.getHexString()); gr.addColorStop(.48, '#' + U.hor.value.getHexString()); gr.addColorStop(.52, '#a88a66'); gr.addColorStop(1, '#6e5a44');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
      const et = new T.CanvasTexture(c); et.mapping = T.EquirectangularReflectionMapping; et.encoding = T.sRGBEncoding;
      const pm = new T.PMREMGenerator(this.renderer); this.scene.environment = pm.fromEquirectangular(et).texture; pm.dispose();
    }
    /* Far mountains: a ring of ridges drawn without fog but pre-tinted toward the horizon haze. */
    mountains(spec) {
      const hz = this.skyU.hor.value;
      spec.forEach(({a0, a1, r, h, color, rough = .5, seed = 1}) => {
        const rr = S.kit.rng(seed), P = [], I = [], C = [], n = 90;
        const base = new T.Color(color), haze = base.clone().lerp(hz, .55), top = base.clone().lerp(hz, .25);
        for (let i = 0; i <= n; i++) {
          const a = a0 + (a1 - a0) * i / n, edge = Math.sin(Math.PI * i / n) ** .6;
          let y = 0; for (let o = 1; o <= 4; o++) y += Math.sin(i * .13 * o * o + seed * o) * h / o * rough;
          y = (h * .55 + y * .5 + rr() * h * .12) * edge;
          const x = Math.cos(a) * r, z = Math.sin(a) * r;
          P.push(x * 1.02, -30, z * 1.02, x, Math.max(4, y), z);
          C.push(haze.r, haze.g, haze.b, top.r, top.g, top.b);
          if (i) { const k = (i - 1) * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
        }
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(C, 3)); geo.setIndex(I);
        const m = new T.Mesh(geo, new T.MeshBasicMaterial({vertexColors: true, fog: false, side: T.DoubleSide}));
        m.renderOrder = 0; m.frustumCulled = false; this.scene.add(m); this.mountainsGroup = (this.mountainsGroup || []).concat(m);
      });
    }
    /* Soft cumulus billboards drifting high over the plain (painted once on a canvas). */
    clouds(count = 26) {
      const c = cv(256, 128), g = c.getContext('2d');
      for (let i = 0; i < 26; i++) { const x = 40 + Math.random() * 176, y = 56 + Math.random() * 34, r = 18 + Math.random() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(.6, 'rgba(255,250,242,.35)'); gr.addColorStop(1, 'rgba(255,250,242,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); }
      const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
      const grp = new T.Group(); this.scene.add(grp);
      for (let i = 0; i < count; i++) {
        const m = new T.SpriteMaterial({map: tex, transparent: true, depthWrite: false, fog: false, opacity: R(.55, .9), color: new T.Color().setHSL(.08, .4, R(.9, 1))});
        const s = new T.Sprite(m), a = Math.random() * Math.PI * 2, r = R(900, 2600);
        s.position.set(Math.cos(a) * r, R(260, 620), Math.sin(a) * r); const w = R(420, 900); s.scale.set(w, w * R(.32, .45), 1); s.renderOrder = -1; grp.add(s);
      }
      this.onUpdate((dt, t) => { grp.rotation.y = t * .0025; grp.position.set(this.camera.position.x, 0, this.camera.position.z); });
    }
    /* Floating dust motes around the viewer: sells the warm, dry air of the Syr Darya plain. */
    dust(count = 700, radius = 40, color = 0xf3dcb0) {
      const p = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) { p[i * 3] = R(-radius, radius); p[i * 3 + 1] = R(.2, 14); p[i * 3 + 2] = R(-radius, radius); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
      const pts = new T.Points(g, new T.PointsMaterial({color, size: .09, map: S.kit.glowTex(), transparent: true, opacity: .55, depthWrite: false}));
      pts.frustumCulled = false; this.scene.add(pts);
      this.onUpdate((dt, t) => {
        const a = g.attributes.position.array, f = this.focus;
        for (let i = 0; i < a.length; i += 3) {
          a[i] += Math.sin(t * .3 + i) * dt * .35 + dt * .25; a[i + 1] += Math.sin(t * .5 + i * .7) * dt * .08; a[i + 2] += Math.cos(t * .27 + i) * dt * .3;
          const dx = a[i] - f.x; if (dx > radius) a[i] -= radius * 2; else if (dx < -radius) a[i] += radius * 2;
          const dz = a[i + 2] - f.z; if (dz > radius) a[i + 2] -= radius * 2; else if (dz < -radius) a[i + 2] += radius * 2;
          if (a[i + 1] > 15) a[i + 1] = .2; if (a[i + 1] < .1) a[i + 1] = 14;
        }
        g.attributes.position.needsUpdate = true;
      });
    }
    onUpdate(fn) { this.updates.push(fn); }
    /* hide `obj` (or every mesh in a list) while it is farther than `dist` metres (low quality: ×lowK) */
    /* minDist > 0 makes a far-LOD stand-in: shown only once the camera is that far from the object's centre */
    cull(obj, dist, lowK = .7, minDist = 0) {
      (Array.isArray(obj) ? obj : [obj]).forEach(o => {
        const g = o.geometry; if (!g) return;
        if (!g.boundingSphere) g.computeBoundingSphere();
        this.culls.push({o, d: dist, lk: lowK, min: minDist, c: g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld), r: g.boundingSphere.radius});
      });
    }
    runCull() {
      const p = this.camera.position, far = this.scene.fog.far + 60;
      for (const k of this.culls) {
        const q = this.hq ? 1 : k.lk, lim = Math.min(far, k.d * q), dc = p.distanceTo(k.c), dd = dc - k.r;
        k.o.visible = dd < lim && (!k.min || dc - k.r * .35 > k.min * q);
      }
    }
    setQuality(hq) {
      this.hq = hq;
      /* retina screens: 1.5 is sharp enough; adaptive resolution lowers it further if frames run long */
      this.dprMax = Math.min(devicePixelRatio || 1, hq ? 1.5 : 1);
      this.dpr = Math.min(this.dprMax, hq ? 1.25 : .9); this.renderer.setPixelRatio(this.dpr);
      this.renderer.shadowMap.enabled = true;
      this.sun.shadow.mapSize.set(hq ? 2048 : 1024, hq ? 2048 : 1024);
      if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
      this.shadowKey = ''; this.renderer.shadowMap.needsUpdate = true;
      this.scene.fog.far = hq ? this.fogFar : this.fogFar * .75;
      this.resize(); this.runCull();
    }
    resize() {
      const w = innerWidth, h = innerHeight;
      this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
      this.camera.fov = w < h ? 80 : 70; this.camera.updateProjectionMatrix();
    }
    /* Track the frame time; step the pixel ratio down fast when slow, back up slowly when there is headroom. */
    adapt(ms) {
      this.ftAvg += (ms - this.ftAvg) * .08;
      if (++this.ftN < 30 || --this.dprCool > 0) return;
      let d = this.dpr;
      if (this.ftAvg > 21) d = Math.max(this.hq ? .75 : .6, d - .1);
      else if (this.ftAvg < 17.6 && d < this.dprMax) d = Math.min(this.dprMax, d + .05);
      if (Math.abs(d - this.dpr) > .01) { this.dpr = d; this.renderer.setPixelRatio(d); this.resize(); this.dprCool = 45; this.ftN = 0; }
    }
    /* Sun & shadow frustum follow the viewer, snapped to whole shadow texels so edges never crawl or flicker.
       The shadow map is re-rendered only when that frustum moves, plus every few frames for moving people. */
    updateShadow() {
      const f = this.focus, d = this.sunDir, [lx, ly, lz] = this.lightBasis, sc = this.sun.shadow.camera;
      const texel = (sc.right - sc.left) / this.sun.shadow.mapSize.x, fx = f.x, fz = f.z;
      const a = Math.round((fx * lx.x + fz * lx.z) / texel) * texel, b = Math.round((fx * ly.x + fz * ly.z) / texel) * texel, c = fx * lz.x + fz * lz.z;
      const tx = lx.x * a + ly.x * b + lz.x * c, ty = lx.y * a + ly.y * b + lz.y * c, tz = lx.z * a + ly.z * b + lz.z * c;
      this.sun.target.position.set(tx, ty, tz); this.sun.target.updateMatrixWorld();
      this.sun.position.set(tx + d.x * 300, ty + d.y * 300, tz + d.z * 300);
      const key = a + ',' + b, every = this.hq ? 2 : 3;
      if (key !== this.shadowKey || this.frame % every === 0) { this.shadowKey = key; this.renderer.shadowMap.needsUpdate = true; }
    }
    /* Near plane grows with altitude: depth precision far below stays fine, so thin facade details
       (windows, tiles, doors) no longer z-fight when the city is seen from the air. */
    updateNear() {
      const cam = this.camera, n = clamp(cam.position.y * .008, .1, 2.2);
      if (Math.abs(n - cam.near) > cam.near * .06) { cam.near = n; cam.updateProjectionMatrix(); }
    }
    start() {
      this.setQuality(this.hq);
      let last = performance.now();
      const loop = () => {
        requestAnimationFrame(loop);
        const now = performance.now(), ms = now - last; last = now;
        const dt = Math.min(this.clock.getDelta(), .05); this.elapsed += dt; this.frame++;
        if (this.paused) { this.renderer.render(this.scene, this.camera); return; }
        if (!document.hidden && ms < 250) this.adapt(ms);
        for (const f of this.updates) f(dt, this.elapsed);
        this.updateShadow(); this.updateNear();
        if (this.frame % 6 === 0) this.runCull();
        this.sky.position.copy(this.camera.position);
        this.renderer.render(this.scene, this.camera);
        if (this.afterRender) this.afterRender(dt);
      };
      loop();
    }
  }
  S.Engine = Engine;
})();
