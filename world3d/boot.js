'use strict';
/* SANA 3D · boot — assembles a city page: engine → city geometry → life → player → sound → UI.
   The city id comes from <body data-city>, defaulting to Turkestan; new cities register
   S.cityData[id] and S.cityBuilders[id]. */
(() => {
  /* demo mode (access.js): before registration only Sauran opens; the site sets sana-auth-full once access is full */
  try {
    if ((document.body.dataset.city || 'turkestan') !== 'sauran' && localStorage.getItem('sana-auth-full') !== '1') { location.replace('../#worlds'); return; }
  } catch {}
  const S = window.SANA3D || {}, $ = s => document.querySelector(s);
  const bar = v => { const b = $('#ldBar'); if (b) b.style.width = Math.round(v * 100) + '%'; };
  const fail = e => {
    console.error(e);
    const el = $('#ldErr'); if (!el) return;
    el.hidden = false;
    el.textContent = (!window.THREE ? 'Three.js жүктелмеді — интернет байланысын тексеріңіз. / Не удалось загрузить Three.js — проверьте интернет. ' : 'Қате / Ошибка: ') + (e && e.message || e);
  };
  const next = fn => new Promise(r => setTimeout(() => { fn(); r(); }, 30));
  addEventListener('error', e => { if (!S.ready) fail(e.error || e.message); });

  async function boot() {
    if (!window.THREE) throw new Error('THREE');
    const id = document.body.dataset.city || 'turkestan', data = S.cityData[id];
    const build = (S.cityBuilders || {})[id] || S.buildTurkestan;
    let engine, city, life, player, audio, ui;
    /* the year shown: ?era= in the address (core/eras.js) */
    const era = S.pickEra ? S.pickEra(id) : null;
    if (era && era.label) data.era = era.label;
    await next(() => { engine = new S.Engine($('#c'), Object.assign({sunDir: [.5, .36, .79], fogNear: 260, fogFar: 1800, exposure: .95}, data.look || {}, (era && era.look) || {})); engine.resize(); bar(.15); });
    await next(() => { city = build(engine); if (S.applyEra) S.applyEra(city, engine, data); bar(.7); });
    await next(() => {
      const st = data.start;
      /* the Kazandyk hall has a ceiling: flying and the 3rd-person camera stop below it */
      /* zones[0] is the city's walk-in interior: flying and the 3rd-person camera stop below its ceiling */
      const ceil = data.ceiling || 20.2, ceilingAt = (x, z) => data.zones[0].test(x, z) ? ceil : Infinity;
      player = new S.Player(engine, city.colliders, {start: [st.x, 0, st.z], yaw: st.yaw, bounds: data.bounds, ceilingAt});
      /* the student's own hero from the site (hero-core.js); null keeps the old traveller */
      let hero = null;
      try { hero = window.SANA_HERO_CORE ? window.SANA_HERO_CORE.fromStorage(localStorage) : null; } catch {}
      player.avatar = S.makeAvatar(engine.scene, hero);
      player.teleport(st.x, st.z, st.yaw);
      const at = S.eraAt && S.eraAt(); if (at) player.teleport(at[0], at[1], at[2]);
      if (S.placeTalkers) S.placeTalkers(data, city.ctx.SPOTS, city.colliders);
      life = new S.Life(engine, city.colliders, city.graph, city.ctx.SPOTS, city.ctx.EMIT);
      life.player = player.pos;
      player.dynamic = (q, r) => life.pushPlayer(q, r);
      engine.dust(engine.low ? 300 : 600, 40);
      engine.clouds(engine.low ? 14 : 28);
      shafts(engine, city.ctx.shafts || []);
      bar(.88);
    });
    await next(() => {
      audio = new S.Ambience();
      ui = new S.UI({engine, player, data, audio, life, layers: city.ctx.map});
      if (S.eraUI) { ui.era = S.eraUI(ui); if (ui.era) ui.era.lang(); }
      const crowd = data.crowd || [[0, 205, 1, 70], [70, 285, .55, 45], [-160, 156, .45, 60], [62, -52, .3, 30]];
      let indoor = false; const base = engine.renderer.toneMappingExposure;
      life.onHammer = p => audio.clink(.22 * Math.max(0, 1 - Math.hypot(p.x - player.pos.x, p.z - player.pos.z) / 40));
      player.onStep = k => audio.step(k, indoor);
      engine.onUpdate((dt, t) => {
        player.update(dt);
        indoor = data.zones[0].test(player.pos.x, player.pos.z) && player.pos.y < (data.indoorTop || 19);
        const ex = indoor ? (data.indoorExposure || .58) : base; engine.renderer.toneMappingExposure += (ex - engine.renderer.toneMappingExposure) * Math.min(1, dt * 2.5);
        life.update(dt, t, engine.focus);
        player.avatar.update(dt, t, player.speed, player.onGround, player.flying, player.vy);
        beacons.update(t);
        audio.update(dt, player.pos, {crowd, indoor});
      });
      const beacons = makeBeacons(engine, data, ui, player);
      engine.afterRender = dt => ui.update(dt);
      /* compile shaders before revealing the start screen */
      engine.renderer.compile(engine.scene, engine.camera);
      engine.start();
      bar(1);
    });
    S.ready = true;
    S.app = {engine, city, life, player, audio, ui};
    $('#start').hidden = false;
    $('#loading').classList.add('out');
    setTimeout(() => $('#loading').remove(), 700);
  }
  /* golden light pillars over places not yet studied — the guided one shines brightest */
  function makeBeacons(engine, data, ui, player) {
    const T = THREE, list = [];
    const mat = () => new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
      uniforms: {k: {value: 0}, t: {value: 0}, col: {value: new T.Color(0xffc870)}},
      vertexShader: 'varying float vY; varying vec2 vU; void main(){ vY = position.y; vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float k,t; uniform vec3 col; varying float vY; varying vec2 vU; void main(){ float h = clamp(vY/120., 0., 1.); float a = pow(1.-h, 2.2)*k*(.75+.25*sin(t*2.+vY*.08)); float edge = .55+.45*sin(vU.x*6.2832*3.+t*.7); gl_FragColor = vec4(col*(1.+ (1.-h)*.6), a*edge*.55); }'});
    for (const p of data.pois) {
      if (p.indoor) continue;
      const g = new T.CylinderGeometry(1.1, 2.4, 120, 18, 1, true); g.translate(0, 60, 0);
      const m = new T.Mesh(g, mat()); m.position.set(p.x, 0, p.z); m.frustumCulled = false; m.renderOrder = 3;
      const ring = new T.Mesh(new T.RingGeometry(2.2, 3, 32), new T.MeshBasicMaterial({color: 0xffc870, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false}));
      ring.rotation.x = -Math.PI / 2; const gy = player.col.terrainAt(p.x, p.z); ring.position.set(p.x, gy + .06, p.z); m.position.y = gy; engine.scene.add(m, ring); list.push({p, m, ring, k: 0});
    }
    return {update(t) {
      const L = ui.learned(), tg = ui.tgt(), P = player.pos;
      for (const b of list) {
        const d = Math.hypot(b.p.x - P.x, b.p.z - P.z), want = L.includes(b.p.id) ? 0 : (b.p === tg ? 1 : .35) * Math.min(1, Math.max(0, (d - 8) / 25));
        b.k += (want - b.k) * .05; b.m.material.uniforms.k.value = b.k; b.m.material.uniforms.t.value = t; b.m.visible = b.k > .01;
        b.ring.material.opacity = b.k * (.5 + .3 * Math.sin(t * 3)); b.ring.scale.setScalar(1 + (t * .6 % 1) * .6); b.ring.visible = b.m.visible;
      }
    }};
  }
  /* sunbeams falling from the drum windows into a domed hall */
  function shafts(engine, list) {
    const T = THREE, d = engine.sunDir;
    for (const s of list) {
      const a0 = Math.atan2(d.x, d.z);
      for (let i = -2; i <= 2; i++) {
        const a = a0 + i * .39, top = new T.Vector3(s.x + Math.sin(a) * s.r, s.y, s.z + Math.cos(a) * s.r);
        const bot = new T.Vector3(s.x - Math.sin(a) * s.r * .35, .45, s.z - Math.cos(a) * s.r * .35), len = top.distanceTo(bot);
        const g = new T.CylinderGeometry(.45, 1.3, len, 10, 1, true); g.translate(0, -len / 2, 0);
        const m = new T.Mesh(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
          uniforms: {len: {value: len}}, vertexShader: 'varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader: 'uniform float len; varying float vY; void main(){ float h = -vY/len; gl_FragColor = vec4(1.,.86,.6, .09*(1.-h)*smoothstep(0.,.15,h)); }'}));
        m.position.copy(top); m.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), bot.clone().sub(top).normalize()); m.renderOrder = 4; engine.scene.add(m);
      }
    }
  }
  boot().catch(fail);
})();
