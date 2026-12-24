'use strict';
/* «Сабақтар» for a student: the level is a road with a yurt for every lesson, and the snow leopard stands at the next one.
   It takes the place of the list that journey.js and route.js draw; a teacher keeps the list. The order itself is route.js. */
(() => {
  const C = window.TARIH_COURSE, J = window.TARIH_JOURNEY, KEY = 'sana-road';
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const plain = s => window.SANA_I18N?.ui ? window.SANA_I18N.ui(s) : s, ui = s => esc(plain(s));
  const title = l => esc((window.SANA_I18N?.lesson?.(l) || l).title);
  const short = l => { const n = window.SANA_ROAD_NAMES?.[l.id]; return n ? pick(...n) : (window.SANA_I18N?.lesson?.(l) || l).title; };

  /* The picture assets/road/road.webp, measured as 390 × 844. at: the middle, the foot and the width of a yurt; stop: where the leopard waits
     on the road. A level with fewer lessons uses the first places, its check stands at the next one. */
  const PLACES = [{at: [112, 762, 112], stop: .62}, {at: [312, 682, 118], stop: 1.02}, {at: [92, 586, 118], stop: 1.5}, {at: [300, 459, 84], stop: 2.42}, {at: [178, 372, 62], stop: 3.55, side: true}];
  const P = [[330, 1720], [300, 1560], [640, 1500], [600, 1370], [560, 1240], [170, 1250], [190, 1100], [210, 960], [600, 990], [570, 850], [545, 740], [330, 755], [350, 665], [368, 600], [450, 600], [440, 560]];
  function along(v) {
    const i = Math.min(4, Math.floor(v)), t = v - i, [a, b, c, d] = P.slice(i * 3, i * 3 + 4), f = k => ((1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * b[k] + 3 * (1 - t) * t * t * c[k] + t ** 3 * d[k]) / 2;
    return [f(0), f(1)];
  }
  const X = v => +(v / 3.9).toFixed(2) + '%', Y = v => +(v / 8.44).toFixed(2) + '%';

  /* where the leopard was last seen, so that it walks on from there */
  const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const keep = (unit, place) => { try { sessionStorage.setItem(KEY, JSON.stringify({unit, place})); } catch {} };
  /* a lesson is about to be done: the walk starts at its yurt */
  function leave(id) { const {unit} = C.lessonLocation.get(id) || {}; if (unit) keep(unit.id, unit.lessons.findIndex(l => l.id === id)); }

  function draw(track, unit, ctx) {
    const {state, ic} = ctx, n = unit.lessons.length, status = C.unitState(track, unit, state), closed = status === 'locked', passed = status === 'passed';
    const done = l => state.completed.includes(l.id), seen = unit.lessons.filter(done).length, next = closed ? null : unit.lessons.find(l => !done(l)), ready = !closed && !next;
    const at = track.units.indexOf(unit), first = track.units[C.currentIndex(track, state)];
    const spot = i => { const {at: [x, y, w], side} = PLACES[i]; return `style="left:${X(x)};top:${Y(y)};width:${X(w)}"${side ? ' data-side' : ''}`; };
    const yurt = (href, shut, look, tag, word) => { const inside = `<img src="assets/road/y-${look}.webp" alt=""><span class="rd-tag" aria-hidden="true">${tag}</span><span class="sr">${word}</span>`;
      return href ? `<a href="${href}">${inside}</a>` : `<button type="button" aria-disabled="true" data-shut="${shut}">${inside}</button>`; };
    const open = id => C.lessonOpen(id, state);
    const nodes = unit.lessons.map((l, i) => {
      const was = done(l), is = open(l.id), look = was ? 'done' : is ? 'now' : 'lock', tone = was ? 'complete' : is ? 'playable' : 'sealed';
      const word = `${title(l)}. ${was ? pick('Өтілді, қайталауға болады', 'Пройден, можно повторить', 'Done, you can review it') : is ? pick('Ашық', 'Открыт', 'Open') : pick('Әзірге жабық', 'Пока закрыт', 'Still closed')}`;
      return `<li class="node ${tone}${l === next ? ' is-next' : ''}" ${spot(i)}>${yurt(is && '#lesson/' + l.id, i, look, esc(short(l)), word)}</li>`;
    });
    const check = pick('Деңгей сынағы', 'Проверка уровня', 'Level check'), can = ready || passed;
    nodes.push(`<li class="checkpoint-row ${passed ? 'complete' : ready ? 'ready is-next' : 'sealed'}" ${spot(n)}>${yurt(can && `#checkpoint/${track.id}/${unit.id}`, 'check', passed ? 'done' : ready ? 'now' : 'lock', check, `${check}. ${passed ? pick('Өтілді', 'Пройдена', 'Passed') : ready ? pick('Ашық', 'Открыта', 'Open') : pick('Әзірге жабық', 'Пока закрыта', 'Still closed')}`)}${ready ? '<p class="rd-hint"></p>' : ''}</li>`); // check.js writes what is needed to pass
    const turn = (u, way, word) => u ? `<a class="rd-turn is-${way}" href="${J.pathUrl(track, u)}" aria-label="${word}: ${ui(u.name)}">${ic(way)}</a>` : '';
    const count = closed ? pick('Деңгей әзірге жабық', 'Уровень пока закрыт', 'This level is still closed') : passed ? pick('Деңгей өтілді', 'Уровень пройден', 'Level passed')
      : pick(`${n} сабақтан ${seen} өтілді`, `Пройдено уроков: ${seen} из ${n}`, `${seen} of ${n} lessons done`);
    document.getElementById('main').innerHTML = `<div class="path-page rd" data-i18n-skip>
      <section class="rd-road${closed ? ' is-closed' : ''}">
        <div class="rd-head">${turn(track.units[at - 1], 'left', pick('Алдыңғы деңгей', 'Предыдущий уровень', 'Previous level'))}<div><h1>${ui(unit.name)}</h1><p class="rd-count">${pick(`${at + 1}-деңгей`, `Уровень ${at + 1}`, `Level ${at + 1}`)}. ${count}</p></div>${turn(track.units[at + 1], 'right', pick('Келесі деңгей', 'Следующий уровень', 'Next level'))}</div>
        <ol class="lesson-nodes rd-stops">${nodes.join('')}</ol>${closed ? '' : '<div class="rd-walker"></div>'}<p class="rd-note" role="status"></p></section>
      <section class="rd-side"><nav class="track-tabs" aria-label="${pick('Оқу бағыты', 'Направление', 'Track')}">${C.tracks.map(t => `<a href="${J.pathUrl(t)}"${t === track ? ' aria-current="page"' : ''}>${ic(t.icon)}${ui(t.name)}</a>`).join('')}</nav>
        <h2>${pick('Барлық деңгей', 'Все уровни', 'All levels')}</h2>
        <ol class="rd-levels">${track.units.map((u, i) => { const s = C.unitState(track, u, state), k = u.lessons.filter(done).length;
          return `<li><a class="is-${s}" href="${J.pathUrl(track, u)}"${u === unit ? ' aria-current="page"' : ''}><span class="rd-medal">${s === 'passed' ? ic('check') : s === 'locked' ? ic('lock') : i + 1}</span><span><b>${ui(u.name)}</b><small>${s === 'locked' && !k ? pick('Әзірге жабық', 'Пока закрыт', 'Still closed') : pick(`${u.lessons.length} сабақтан ${k} өтілді`, `Пройдено уроков: ${k} из ${u.lessons.length}`, `${k} of ${u.lessons.length} lessons done`)}</small></span></a></li>`; }).join('')}</ol></section></div>`;
    const page = document.querySelector('.rd'), note = page.querySelector('.rd-note');
    let hush = 0;
    const say = text => { note.textContent = text; note.classList.add('is-on'); clearTimeout(hush); hush = setTimeout(() => note.classList.remove('is-on'), 4200); };
    /* a closed yurt says what comes first */
    const firstHere = first.lessons.find(l => !done(l));
    page.querySelectorAll('[data-shut]').forEach(b => b.onclick = () => say(closed ? pick(`Алдымен «${plain(first.name)}» деңгейін өт.`, `Сначала пройди уровень «${plain(first.name)}».`, `First finish the level “${plain(first.name)}”.`)
      : pick(`Алдымен «${short(firstHere)}» сабағын өт.`, `Сначала пройди урок «${short(firstHere)}».`, `First finish the lesson “${short(firstHere)}”.`)));
    C.offerTrack?.(page.querySelector('.track-tabs'), track, ctx);
    if (!closed) walk(page.querySelector('.rd-walker'), unit, next ? unit.lessons.indexOf(next) : n);
  }

  function walk(w, unit, place) {
    const old = read(), from = old.unit === unit.id && PLACES[old.place] ? old.place : place, a = PLACES[from].stop, b = PLACES[place].stop;
    keep(unit.id, place);
    const put = v => { const [x, y] = along(v); w.style.left = X(x); w.style.top = Y(y); w.style.width = X(20 + (y - 280) / 340 * 28); };
    put(PLACES[0].stop); // the biggest size: the picture is made once
    const bars = window.SANA_BARS && new SANA_BARS(w, 'walk', pick('Барыс келесі сабақтың жанында тұр', 'Барс стоит у следующего урока', 'The leopard stands at the next lesson'));
    if (a === b || !window.SANA_BARS?.isMoving) return put(b);
    put(a);
    const start = performance.now() + 600, long = Math.min(4500, 3000 * Math.abs(b - a) / .6);
    const step = now => { if (!w.isConnected) return; const k = Math.max(0, Math.min(1, (now - start) / long)); bars.walking = k > 0 && k < 1; put(a + (b - a) * k * k * (3 - 2 * k)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  const list = J.pathPage;
  J.pathPage = (track, unit, ctx) => window.SANA_HOME.view(ctx.state).kind === 'teacher' ? list(track, unit, ctx) : draw(track, unit, ctx);
  window.SANA_ROAD = {leave, short, PLACES};
})();
