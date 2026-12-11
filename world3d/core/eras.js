'use strict';
/* SANA 3D · eras — the same city in different years. The year comes from ?era= in the page address;
   choosing another year reloads the page and the city is rebuilt for it (the player keeps their place).
   A city is built once, as in its main year, and then changed:
     erase  — rectangles whose buildings did not exist yet (sunk below the ground, colliders switched off);
     ruins  — everything outside the `keep` rectangles is cut down to broken walls: roofs, wood, cloth and
              goods disappear, brick and clay walls stand to a noisy height (walls of the fortress higher);
     add    — new buildings (the small first mausoleum of Yasawi);
     people — who walks the streets: everyone, visitors only, or soldiers among the ruins. */
(() => {
  const S = window.SANA3D;
  const L3 = (kk, ru, en) => ({kk, ru, en});
  const FLAT = new Set(['ground', 'loess', 'street', 'grass', 'fieldGreen', 'fieldGold', 'fieldMelon', 'water']);
  const PERISH = new Set(['wood', 'woodDark', 'door', 'roof', 'reed', 'awningRed', 'awningBlue', 'awningOchre', 'canvas', 'carpet', 'cloth', 'shadow',
    'windowGlow', 'lampGlow', 'iron', 'ember', 'bronze', 'books', 'banner', 'felt', 'feltRoof', 'feltDark', 'feltDarkRoof']);
  const WALL = new Set(['mudbrick', 'pakhsa']);

  S.eraData = {
    turkestan: {def: '1600', list: [
      {id: '1166', year: L3('1166', '1166', '1166'), label: L3('Ясы, Қожа Ахмет Ясауи заманы', 'Ясы во времена Ходжи Ахмеда Ясави', 'Yasi in the time of Khoja Ahmed Yasawi'),
        note: L3('Қожа Ахмет Ясауи 1166 жылы қайтыс болып, шағын кесенеге жерленді. Әйгілі үлкен кесене әлі жоқ — оны 1389 жылы Әмір Темір салдыра бастайды. Рабиға Сұлтан Бегім кесенесі де жоқ (XV ғасырдың соңы). Қаланың қалған бөлігі — болжамды реконструкция.',
          'Ходжа Ахмед Ясави умер в 1166 г. и был похоронен в небольшом мавзолее. Огромного мавзолея ещё нет — его начнут строить по приказу Тимура в 1389 г. Нет и мавзолея Рабиги-Султан-Бегим (конец XV в.). Остальной город — предположительная реконструкция.',
          'Khoja Ahmed Yasawi died in 1166 and was buried in a small mausoleum. The great mausoleum does not exist yet — Timur will order it in 1389. Nor is there the mausoleum of Rabiga Sultan Begim (late 15th c.). The rest of the town is a conjectural reconstruction.'),
        erase: [[-27.5, 27.5, -36, 35.5], [45, 59, 59, 73]], firstTomb: true, noIndoor: true},
      {id: '1600', year: L3('1600', '1600', '1600'), label: null, note: null},
      {id: 'today', year: L3('Бүгін', 'Сегодня', 'Today'), label: L3('Бүгін: «Әзірет Сұлтан» қорық-мұражайы', 'Сегодня: музей-заповедник «Азрет-Султан»', 'Today: the “Azret Sultan” museum-reserve'),
        note: L3('Ясауи кесенесі мен Рабиға Сұлтан Бегім кесенесі қалпына келтірілген, цитадель қабырғасының бір бөлігі 1970-жылдары қайта тұрғызылған. Ескі қаланың орамдары — археологиялық ескерткіш: олардан қабырғалардың іргесі ғана қалған. Қазіргі қала модельдің сыртында жатыр.',
          'Мавзолей Ясави и мавзолей Рабиги-Султан-Бегим восстановлены, часть стены цитадели отстроена в 1970-х гг. Кварталы старого города — археологический памятник: от них остались лишь основания стен. Современный город лежит за пределами модели.',
          'The mausoleums of Yasawi and of Rabiga Sultan Begim have been restored, and part of the citadel wall was rebuilt in the 1970s. The old quarters are an archaeological site where only the bases of walls remain. The modern town lies beyond the model.'),
        ruins: {keep: [[-27, 27, -37, 37], [44, 60, 58, 74], [-67, -49, 67, 81], [-83, -61, -33, -15], [-110, 110, 96, 114]], h: [.25, 1.3], wall: [1.5, 4.5]}, people: 'visitors', pilgrims: true}
    ]},
    otrar: {def: '1219', list: [
      {id: '1219', year: L3('1219', '1219', '1219'), label: null, note: null},
      {id: '1220', year: L3('1220', '1220', '1220'), label: L3('1220 жылдың көктемі: қоршаудан кейін', 'Весна 1220 г.: после осады', 'Spring 1220: after the siege'),
        note: L3('Бес айлық қоршаудан кейін, 1220 жылдың басында Отырар құлады. Қала тоналып, қиратылды, Қайыр хан өлтірілді. Модель қираған қаланың болжамды көрінісін көрсетеді. Кейін Отырар қайта көтеріліп, XIII–XV ғасырларда тағы да ірі қала болды.',
          'После пяти месяцев осады, в начале 1220 г., Отрар пал. Город был разграблен и разрушен, Кайыр-хан казнён. Модель показывает предположительный вид развалин. Позже Отрар отстроился и в XIII–XV вв. снова стал крупным городом.',
          'After a five-month siege Otrar fell early in 1220. The city was plundered and destroyed, and Kayir Khan was executed. The model shows a conjectural view of the ruins. Later Otrar was rebuilt and in the 13th–15th centuries became a great city again.'),
        ruins: {keep: [], h: [.6, 3.2], wall: [2.5, 6.5], soot: true}, people: 'soldiers', smoke: 18,
        look: {skyTop: '#6f6a6a', skyHor: '#c9a183', fog: 0xb4977d, fogNear: 140, fogFar: 1200, sunColor: 0xffb47a, exposure: .86}},
      {id: 'today', year: L3('Бүгін', 'Сегодня', 'Today'), label: L3('Бүгін: Отырартөбе қалашығы', 'Сегодня: городище Отрартобе', 'Today: the Otrartobe site'),
        note: L3('Бүгін Отырар — биік төбедегі қалашық. Мұнда 1960-жылдардың соңынан бері археологиялық қазба жүріп жатыр: мешіттің, моншалардың, тұрғын үйлердің және құмыра пештерінің іргесі ашылды. Арыстан баб кесенесі тұр — қазіргі ғимараты 1909 жылы салынған.',
          'Сегодня Отрар — городище на высоком холме. С конца 1960-х гг. здесь ведутся раскопки: открыты основания мечети, бань, жилых домов и гончарных печей. Мавзолей Арыстан-баба стоит — нынешнее здание построено в 1909 г.',
          'Today Otrar is an archaeological site on a high mound. Excavations have gone on since the late 1960s, uncovering the bases of a mosque, baths, houses and potters\' kilns. The mausoleum of Arystan Bab stands — its present building dates from 1909.'),
        ruins: {keep: [[440, 500, 90, 150]], h: [.15, 1.1], wall: [.8, 2.6]}, people: 'visitors'}
    ]},
    sauran: {def: 'xvi', list: [
      {id: 'xvi', year: L3('XVI ғ.', 'XVI в.', '16th c.'), label: null, note: null},
      {id: 'today', year: L3('Бүгін', 'Сегодня', 'Today'), label: L3('Бүгін: Сауран қалашығы', 'Сегодня: городище Сауран', 'Today: the Sauran site'),
        note: L3('Бүгін Сауран — Түркістаннан 40 шақырымдай жердегі қалашық. Қабырғалары алыстан көрінеді, ал ішінде орталық алаң мен медреселердің, мешіттің іргесі қазып ашылған. Мұнаралар сақталмаған. Кәріздердің құдықтар тізбегі әлі көрінеді.',
          'Сегодня Сауран — городище примерно в 40 км от Туркестана. Его стены видны издалека, а внутри раскопаны центральная площадь и основания медресе и мечети. Минареты не сохранились. Цепочки колодцев кяризов видны до сих пор.',
          'Today Sauran is an archaeological site about 40 km from Turkestan. Its walls are visible from afar, and inside, the central square and the bases of madrasas and a mosque have been excavated. The minarets have not survived. The chains of karez shafts can still be seen.'),
        ruins: {keep: [], h: [.15, 1.2], wall: [3, 6.5]}, people: 'visitors'}
    ]}
  };

  /* ---------- which year this page shows ---------- */
  const q = new URLSearchParams(location.search);
  S.pickEra = function (cityId) {
    const d = S.eraData[cityId]; if (!d) return null;
    const want = q.get('era'), era = d.list.find(e => e.id === want) || d.list.find(e => e.id === d.def);
    S.era = Object.assign({def: era.id === d.def, city: cityId}, era);
    return S.era;
  };
  S.eraAt = () => { const a = (q.get('at') || '').split(',').map(Number); return a.length === 3 && a.every(Number.isFinite) ? a : null; };

  /* goods and stalls vanish with the town; gravestones and stones stay */
  S.eraProps = props => {
    const e = S.era; if (!e || e.def) return props;
    if (e.ruins) return props.filter(p => p.type === 'grave' || p.type === 'grave2' || p.type === 'stone' || (p.type === 'khum' && ((p.x * 7 + p.z * 3) | 0) % 3 === 0));
    if (e.erase) return props.filter(p => !e.erase.some(r => inR(p.x, p.z, r)));
    return props;
  };
  const inR = (x, z, r, m = 0) => x > r[0] - m && x < r[1] + m && z > r[2] - m && z < r[3] + m;

  /* smooth value noise, so a wall breaks off along its length rather than per vertex */
  const hash = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, z, s) => { const fx = x / s, fz = z / s, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };

  /* ---------- rebuild the city for the year (after the geometry is built, before people are placed) ---------- */
  S.applyEra = function (city, engine, data) {
    const e = S.era; if (!e || e.def) return;
    const C = city.colliders, T = THREE, K = S.kit;
    const tcache = new Map(), terrain = (x, z) => { const k = Math.round(x / 2) + ',' + Math.round(z / 2); let v = tcache.get(k); if (v === undefined) { v = C.terrainAt(x, z); tcache.set(k, v); } return v; };
    const R = e.ruins, keep = R ? R.keep : [];
    const height = (x, z, wall) => { const [a, b] = wall ? R.wall : R.h; const n = noise(x, z, wall ? 9 : 5); return a + (b - a) * n * n * (wall ? 1 : 1.25); };
    for (const m of city.meshes) {
      const key = m.userData.key; if (FLAT.has(key)) continue;
      const pos = m.geometry.attributes.position, a = pos.array; let changed = false;
      for (let i = 0; i < a.length; i += 3) {
        const x = a[i], y = a[i + 1], z = a[i + 2];
        if (e.erase && e.erase.some(r => inR(x, z, r))) { a[i + 1] = -12; changed = true; continue; }
        if (!R || keep.some(r => inR(x, z, r))) continue;
        const g = terrain(x, z);
        if (PERISH.has(key)) { a[i + 1] = g - 12; changed = true; continue; }
        const top = g + height(x, z, WALL.has(key)) - noise(x * 3.1, z * 3.1, 1.3) * .35;
        if (y > top) { a[i + 1] = Math.max(g - .05, top); changed = true; }
      }
      if (changed) { pos.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); }
    }
    /* soot over the burnt city */
    if (R && R.soot) for (const [k, mat] of Object.entries(city.materials || {})) if (!FLAT.has(k) && mat && mat.color) mat.color.lerp(new T.Color(0x3a2e26), .38);
    /* colliders follow the broken walls */
    for (const c of C.list) {
      const [x0, x1, z0, z1] = C.bounds(c), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (c.terrain) continue;
      if (e.erase && e.erase.some(r => inR(cx, cz, r))) { c.y1 = -20; continue; }
      if (!R || keep.some(r => inR(cx, cz, r))) continue;
      const g = terrain(cx, cz), tall = c.y1 - g > 6.2, top = g + height(cx, cz, tall);
      if (c.y0 > top) c.y1 = -20; else if (c.y1 > top) c.y1 = Math.max(g, top);
    }
    /* the first, small mausoleum over the grave of Yasawi */
    if (e.firstTomb && city.materials) {
      const B = new K.Batcher(96), M = city.materials;
      B.add('brick', K.box(8, 6, 8), 0, 3, 0);
      B.add('band', K.box(8.3, .45, 8.3), 0, 6.1, 0);
      B.add('brick', K.cyl ? K.cyl(3.3, 3.3, 1.4, 20) : K.box(6.6, 1.4, 6.6), 0, 7, 0);
      B.add('brickDome', K.dome(3.5, 3.2, 20, 8), 0, 7.7, 0);
      B.add('brick', K.box(5, 8, 1.4), 0, 4, 4.4);
      B.add('shadow', K.box(2.2, 4.2, .1), 0, 2.1, 5.15);
      city.meshes.push(...B.build(engine.scene, M));
      C.box(-4, 4, -4, 5.1, 8);
    }
    /* fires still smoulder in 1220 */
    if (e.smoke) for (let i = 0, n = 0; i < 400 && n < e.smoke; i++) {
      const x = (hash(i, 7) - .5) * 300, z = (hash(i, 11) - .5) * 260; const g = terrain(x, z);
      city.ctx.EMIT.push({kind: 'smoke', x, y: g + .6, z}); n++;
    }
    if (R) city.ctx.EMIT = city.ctx.EMIT.filter(m => m.kind === 'smoke' && e.smoke);
    if (e.noIndoor || (R && !keep.length) || (R && data.zones[0] && !keep.some(r => r[0] < 0 && r[1] > 0 && r[2] < 10 && r[3] > 10))) {
      const z0 = data.zones[0]; if (z0) data.zones[0] = {id: z0.id, test: () => false};
    }
    /* who is in the streets */
    const sp = city.ctx.SPOTS;
    if (e.people === 'visitors' || e.people === 'soldiers') {
      for (const k of ['merchant', 'trader', 'sitter', 'smith', 'potter', 'weaver', 'resident', 'farmer', 'camelRest', 'pilgrim']) delete sp[k];
      delete sp.caravanPath; sp.bazaarZones = [];
      if (e.people === 'visitors') { delete sp.guard; sp.walkers = 16; sp.pilgrims = e.pilgrims ? 10 : 0; }
      else { delete sp.herder; sp.walkers = 0; sp.pilgrims = 0; }
    }
  };

  /* ---------- the year switch: at the top of the screen and on the start card ---------- */
  S.eraUI = function (ui) {
    const d = S.eraData[ui.data.id]; if (!d || !S.era) return;
    const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
    const bar = document.createElement('div'); bar.id = 'eraBar'; bar.className = 'hud'; bar.setAttribute('role', 'group');
    document.body.appendChild(bar); document.body.classList.add('has-era');
    const pick = document.createElement('div'); pick.className = 'era-pick'; const anchor = $('#sEra'); if (anchor) anchor.after(pick);
    const note = document.createElement('div'); note.id = 'eraNote'; note.className = 'hud'; note.hidden = true; document.body.appendChild(note);
    const go = id => {
      if (id === S.era.id) return;
      const P = ui.player.pos, u = new URL(location.href); u.searchParams.set('era', id); u.searchParams.set('at', [P.x, P.z, ui.player.yaw].map(v => v.toFixed(2)).join(','));
      const t = T[ui.lang] || T.ru, ov = document.createElement('div'); ov.id = 'eraGo'; ov.innerHTML = `<b>${esc(ui.L(d.list.find(x => x.id === id).year))}</b><span>${t[1]}</span>`; document.body.appendChild(ov);
      requestAnimationFrame(() => ov.classList.add('on')); setTimeout(() => location.replace(u.toString()), 380);
    };
    const T = {kk: ['Жыл', 'Қала өзгереді — жүктелуде…', 'Жабу'], ru: ['Год', 'Город перестраивается…', 'Закрыть'], en: ['Year', 'Rebuilding the city…', 'Close']};
    const draw = () => {
      const t = T[ui.lang] || T.ru;
      const btns = d.list.map(x => `<button data-era="${x.id}" aria-pressed="${x.id === S.era.id}">${esc(ui.L(x.year))}</button>`).join('');
      bar.innerHTML = `<span class="era-k">${t[0]}</span>${btns}`; bar.setAttribute('aria-label', t[0]);
      pick.innerHTML = `<span class="era-k">${t[0]}</span><div class="seg">${btns}</div>`;
      [bar, pick].forEach(el => el.querySelectorAll('[data-era]').forEach(b => b.onclick = () => go(b.dataset.era)));
      if (S.era.note) { const yr = ui.L(S.era.year), lb = ui.L(S.era.label); note.innerHTML = `<b>${esc(lb.toLowerCase().includes(yr.toLowerCase()) ? lb : yr + ' · ' + lb)}</b><p>${esc(ui.L(S.era.note))}</p><button aria-label="${t[2]}">×</button>`; note.querySelector('button').onclick = () => { note.hidden = true; ui.store.eraNoteSeen = S.era.id; }; }
      const ld = document.querySelector('#ldText'); if (ld) ld.textContent = t[1];
    };
    draw();
    if (S.era.note) note.hidden = false;
    return {lang: draw};
  };
})();
