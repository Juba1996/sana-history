'use strict';

/* «Уақыт таспасы» — 100 тұлға мен тарих сабақтарындағы оқиғалар бір шкалада. */
(() => {
  const P = window.TARIH_PLAY;
  const searchPeople=window.TARIH_ATLAS.catalogSearch(window.TARIH_ATLAS.people,p=>[p.name]);
  const NOW = 2026;
  const roman = s => { const v = {I: 1, V: 5, X: 10}; let t = 0; for (let i = 0; i < s.length; i++) { const a = v[s[i]], b = v[s[i + 1]] || 0; t += a < b ? -a : a; } return t; };
  /* Кезең мәтінін [басы, соңы] жылдарына айналдырады. Б.з.б. жылдар теріс сан. */
  function parsePeriod(text) {
    const s = String(text).replace(/Х/g, 'X').replace(/І/g, 'I');
    const bc = /б\.з\.б\./i.test(s);
    let m = /(\d{3,4})\s*[–-]\s*(\d{3,4})/.exec(s);
    if (m) return bc ? [-+m[1], -+m[2]] : [+m[1], +m[2]];
    m = /(\d{4}) жылы туған/.exec(s); if (m) return [+m[1], NOW];
    m = /(\d{4}) жылдан бері/.exec(s); if (m) return [+m[1], NOW];
    m = /(\d{4}) жылдардың басы/.exec(s); if (m) return [+m[1], +m[1] + 3];
    m = /(\d{4})[- ]жыл/.exec(s); if (m) return [+m[1], +m[1]];
    m = /([IVX]+) мыңжылдық(?:[^–]*–\s*([IVX]+) мыңжылдық)?/.exec(s);
    if (m) { const a = roman(m[1]); const b = m[2] ? roman(m[2]) : a - 1; return bc ? [-a * 1000, -(b * 1000) + (m[2] ? 100 : 0)] : [(a - 1) * 1000, a * 1000]; }
    m = /([IVX]+)(?:\s*[–-]\s*([IVX]+))? ғасыр/.exec(s);
    if (m) {
      const tail = /[–-]\s*([IVX]+) ғасыр/.exec(s.slice(m.index + m[0].length));
      const c1 = roman(m[1]), c2 = m[2] ? roman(m[2]) : tail ? roman(tail[1]) : c1;
      let a = (c1 - 1) * 100, b = c2 * 100;
      const [left, right = ''] = s.split(/\s[–-]\s/);
      if (c2 !== c1 || tail) {
        if (/соңы/.test(left)) a = c1 * 100 - 25;
        if (/басы/.test(right || (m[2] ? s : ''))) b = (c2 - 1) * 100 + 25;
      } else {
        if (/басы/.test(s) && !/соңы/.test(s)) b = a + 25;
        if (/соңы/.test(s) && !/басы/.test(s)) a = b - 25;
      }
      if (/бірінші жартысы/.test(s)) b = a + 50;
      if (/екінші жартысы/.test(s)) a = a + 50;
      return bc ? [-b, -a] : [a, b];
    }
    return null;
  }
  const lessonOverride = {'usun-kangju': [-200, 200], 'revolt-1916': [1916, 1916], 'tamgaly-landscape': null, 'silk-road': null, 'otrar-water': null, 'aral-from-space': [1960, 2014], 'khanate': [1465, 1466]};
  const BREAKS = [-4000, -1000, 0, 500, 1000, 1400, 1700, 1800, 1900, 1950, 2000, 2030];
  const WIDTHS = [240, 260, 280, 280, 320, 400, 420, 620, 620, 560, 260];
  const label = y => y < 0 ? `б.з.б. ${-y}` : String(y);
  function scaleX(y, zoom) {
    let x = 40;
    for (let i = 0; i < WIDTHS.length; i++) {
      const a = BREAKS[i], b = BREAKS[i + 1], w = WIDTHS[i] * zoom;
      if (y <= b) return x + Math.max(0, (y - a) / (b - a)) * w;
      x += w;
    }
    return x;
  }
  const totalWidth = zoom => 80 + WIDTHS.reduce((s, w) => s + w * zoom, 0);
  function lanes(items, gap) {
    const ends = [];
    for (const it of items.sort((a, b) => a.x - b.x)) {
      let lane = ends.findIndex(e => e + gap <= it.x);
      if (lane < 0) { if (ends.length < 9) { lane = ends.length; ends.push(-Infinity); } else lane = ends.indexOf(Math.min(...ends)); }
      it.lane = lane; ends[lane] = it.x;
    }
    return Math.max(1, ends.length);
  }

  function render(id, ctx) {
    const {state, save, esc, ic, crumbs} = ctx;
    const atlas = window.TARIH_ATLAS;
    const people = atlas.people.map(p => { const r = parsePeriod(p.period); return r && {p, start: r[0], end: r[1], mid: Math.round((r[0] + r[1]) / 2)}; }).filter(Boolean);
    const history = window.TARIH_CATEGORIES.find(c => c.id === 'history').lessons;
    const events = history.map(l => { const r = Object.hasOwn(lessonOverride, l.id) ? lessonOverride[l.id] : parsePeriod(l.period); return r && {l, start: r[0], end: r[1], mid: r[0]}; }).filter(Boolean);
    let zoom = innerWidth < 700 ? .7 : 1, era = 'all', query = '';
    const seen = new Set(Array.isArray(state.timelineSeen) ? state.timelineSeen : []);
    const main = document.getElementById('main');
    main.innerHTML = `<div class="shell inner pl-timeline">${crumbs([['Тұлғалар', '#people'], ['Уақыт таспасы']])}
      <div class="eyebrow">${ic('time')} ${people.length} тұлға · ${events.length} оқиға</div><h1 class="page-title">Уақыт таспасы</h1>
      <p class="pl-lead">Томиристен бүгінгі чемпиондарға дейін. Жоғарғы қатарда — тарих сабақтарындағы оқиғалар, төменде — тұлғалар. Ежелгі дәуір сығылып, соңғы ғасырлар кеңірек көрсетілген: шкаланың әр бөлігінің ауқымы әртүрлі.</p>
      <div class="pl-tl-tools"><div class="pl-chips"><button type="button" class="chip on" data-era="all">Барлығы</button>${atlas.eras.map((e, i) => `<button type="button" class="chip" data-era="${i}">${esc(e.short)}</button>`).join('')}</div>
        <div class="pl-tl-right"><input id="pl-tl-q" placeholder="Тұлғаны іздеу" aria-label="Тұлғаны іздеу"><button type="button" class="round" id="pl-zo" aria-label="Кішірейту">−</button><button type="button" class="round" id="pl-zi" aria-label="Үлкейту">+</button></div></div>
      <div class="pl-tl-scroll" id="pl-tl" tabindex="0" aria-label="Уақыт таспасы"></div>
      <section class="pl-tl-detail" id="pl-tl-detail" aria-live="polite"><p>Тұлғаның бейнесін не оқиғаны бас — толық мәлімет осы жерде ашылады.</p></section></div>`;
    const box = document.getElementById('pl-tl');
    const detail = document.getElementById('pl-tl-detail');
    function draw() {
      const W = totalWidth(zoom);
      const ev = events.map(e => ({...e, x: scaleX(e.mid, zoom)}));
      const ppl = people.map(e => ({...e, x: scaleX(e.mid, zoom)}));
      const evLanes = lanes(ev, 150), pLanes = lanes(ppl, 40);
      const evH = evLanes * 34 + 16, axisY = evH + 20, pTop = axisY + 58;
      const H = pTop + pLanes * 44 + 20;
      const bands = atlas.eras.map((e, i) => { const xs = ppl.filter(x => x.p.era === i).map(x => x.x); return xs.length && {i, a: Math.min(...xs) - 22, b: Math.max(...xs) + 22, name: e.short}; }).filter(Boolean);
      const q = query.trim();
      const matching=q?new Set(searchPeople(q)):null;
      const dim = x => (era !== 'all' && String(x.p.era) !== era) || (matching && !matching.has(x.p));
      box.innerHTML = `<div class="pl-tl-canvas" style="width:${W}px;height:${H}px">
        ${bands.map(b => `<div class="pl-band tone-${b.i} ${era !== 'all' && String(b.i) !== era ? 'dim' : ''}" style="left:${b.a}px;width:${b.b - b.a}px;top:${pTop - 24}px;height:${H - pTop + 18}px"><span>${esc(b.name)}</span></div>`).join('')}
        <div class="pl-axis" style="top:${axisY}px"></div>
        ${BREAKS.slice(0, -1).map(y => `<div class="pl-tick" style="left:${scaleX(y, zoom)}px;top:${axisY - 6}px"><span>${label(y)}</span></div>`).join('')}
        ${ev.map(e => `<button type="button" class="pl-event" data-ev="${e.l.id}" style="left:${e.x}px;top:${8 + e.lane * 34}px" title="${esc(e.l.period)}"><i></i><span>${esc(e.l.title)}</span></button>`).join('')}
        ${ppl.map(e => `<button type="button" class="pl-person ${dim(e) ? 'dim' : ''} ${q && !dim(e) ? 'hit' : ''} ${seen.has(e.p.id) ? 'seen' : ''}" data-p="${e.p.id}" style="left:${e.x}px;top:${pTop + e.lane * 44}px" aria-label="${esc(e.p.name)}, ${esc(e.p.period)}">${atlas.imageOrSeal(e.p, ctx)}<span class="pl-tip">${esc(e.p.name)}<small>${esc(e.p.period)}</small></span></button>`).join('')}
      </div>`;
      box.querySelectorAll('[data-p]').forEach(b => b.onclick = () => showPerson(b.dataset.p));
      box.querySelectorAll('[data-ev]').forEach(b => b.onclick = () => showEvent(b.dataset.ev));
    }
    function showPerson(pid) {
      const p = atlas.byId.get(pid);
      let extra = '';
      if (!seen.has(pid)) { seen.add(pid); state.timelineSeen = [...seen]; if (seen.size >= 10) extra = P.award(state, 'timeline'); save(); box.querySelector(`[data-p="${pid}"]`)?.classList.add('seen'); }
      detail.innerHTML = `<div class="pl-tl-card"><span class="pl-tl-face">${atlas.imageOrSeal(p, ctx, true)}</span><div><div class="eyebrow">${esc(atlas.eras[p.era].short)} · ${esc(p.period)}</div><h2>${esc(p.name)}</h2><p class="pl-token-role">${esc(p.role)}</p><p>${esc(p.clue)}</p>
        <div class="pl-row"><a class="btn" href="#person/${p.id}">${ic('people')} Өмірбаяны</a><a class="outline-btn" href="#ask/${p.id}">${ic('spark')} Сұрақ қою</a></div>
        <p class="pl-note">Ашылған карточкалар: ${seen.size} / ${people.length}${extra ? ' · ' + esc(extra) : ''}</p></div></div>`;
    }
    function showEvent(lid) {
      const l = history.find(x => x.id === lid);
      detail.innerHTML = `<div class="pl-tl-card event"><span class="pl-tl-face ev">${ic('history')}</span><div><div class="eyebrow">${esc(l.period)}</div><h2>${esc(l.title)}</h2><p>${esc(l.summary)}</p>
        <div class="pl-row"><a class="btn" href="#lesson/${l.id}">${ic('book')} Сабақты оқу</a></div></div></div>`;
    }
    function focusEra() {
      if (era === 'all') return;
      const first = people.filter(x => String(x.p.era) === era).sort((a, b) => a.mid - b.mid)[0];
      if (first) box.scrollTo({left: Math.max(0, scaleX(first.mid, zoom) - 80), behavior: 'smooth'});
    }
    main.querySelectorAll('[data-era]').forEach(b => b.onclick = () => { era = b.dataset.era; main.querySelectorAll('[data-era]').forEach(x => x.classList.toggle('on', x === b)); draw(); focusEra(); });
    document.getElementById('pl-tl-q').oninput = e => {
      query = e.target.value.trim(); draw();
      const hit = box.querySelector('.pl-person.hit');
      if (hit) box.scrollTo({left: Math.max(0, hit.offsetLeft - box.clientWidth / 2), behavior: 'smooth'});
    };
    const rezoom = f => { const c = (box.scrollLeft + box.clientWidth / 2) / totalWidth(zoom); zoom = Math.min(2.2, Math.max(.5, zoom * f)); draw(); box.scrollLeft = c * totalWidth(zoom) - box.clientWidth / 2; };
    document.getElementById('pl-zi').onclick = () => rezoom(1.3);
    document.getElementById('pl-zo').onclick = () => rezoom(1 / 1.3);
    draw();
    if (id && atlas.byId.has(id)) { showPerson(id); const b = box.querySelector(`[data-p="${id}"]`); if (b) box.scrollLeft = b.offsetLeft - box.clientWidth / 2; }
    else box.scrollLeft = scaleX(1400, zoom) - 60;
    return {title: 'Уақыт таспасы'};
  }
  P.register('timeline', {nav: 'people', render});
  window.TARIH_TIMELINE = {parsePeriod,searchPeople};
})();
