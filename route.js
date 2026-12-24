'use strict';
/* The order of lessons and the track of the plan (docs/superpowers/specs/2026-12-23-lesson-order-design.md).
   curriculum.js and journey.js are original files: this one adds the rule «only the next lesson is open» and finishes the page
   they draw. The rule is asked by app.js (the lesson's address), access.js (locks on links) and the learning path. */
(() => {
  const C = window.TARIH_COURSE, J = window.TARIH_JOURNEY, KEY = 'tarih-atlas-v1';
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const ui = s => esc(window.SANA_I18N?.ui ? window.SANA_I18N.ui(s) : s);
  const list = v => Array.isArray(v) ? v : [];
  const passed = (unit, state) => list(state.passedUnits).includes(unit.id);
  const teacher = state => window.SANA_HOME?.view({completed: list(state.completed)}).kind === 'teacher';

  /* ---------- the track of the plan ---------- */
  /* the student's choice; before there was one, the last track opened, if most lessons were read there */
  function startOf(state) {
    const own = C.tracks.find(t => t.id === state.start?.track);
    if (own) return {track: own.id};
    const read = t => t.units.flatMap(u => u.lessons).filter(l => list(state.completed).includes(l.id)).length;
    const last = C.tracks.find(t => t.id === state.lastTrack);
    return {track: last && C.tracks.every(t => t === last || read(t) < read(last)) ? last.id : C.tracks[0].id};
  }
  /* a finished track gives way to the other */
  function mainTrack(state) {
    const own = C.tracks.find(t => t.id === startOf(state).track), left = t => t.units.some(u => !passed(u, state));
    return left(own) ? own : C.tracks.find(left) || own;
  }
  const planUnit = state => { const track = mainTrack(state); return track.units[C.currentIndex(track, state)]; };

  /* ---------- the order ---------- */
  const unitState = (track, unit, state) => passed(unit, state) ? 'passed'
    : teacher(state) || track.units[C.currentIndex(track, state)] === unit ? 'current' : 'locked';
  /* which lessons are open now: the function is made once for many links */
  function openLessons(state) {
    if (teacher(state)) return () => true;
    const open = new Set(list(state.completed)), plan = window.SANA_ENT_PLAN?.day?.();
    for (const track of C.tracks) {
      for (const unit of track.units) if (passed(unit, state)) unit.lessons.forEach(l => open.add(l.id));
      const next = track.units[C.currentIndex(track, state)].lessons.find(l => !open.has(l.id));
      if (next) open.add(next.id);
    }
    for (const hw of window.SANA_CLASS?.homework?.()?.list || []) list(hw.lessons).forEach(id => open.add(id));
    if (plan?.lesson) open.add(plan.lesson);
    /* the demo promises the yurt lesson */
    if (window.SANA_ACCESS && !window.SANA_ACCESS.full()) open.add('yurt');
    return id => open.has(id) || !C.lessonLocation.has(id);
  }
  const lessonOpen = (id, state) => openLessons(state)(id);
  /* the same for the links (access.js), by the saved progress */
  function openNow() {
    let state = {};
    try { state = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
    return openLessons({...state, completed: list(state.completed), passedUnits: list(state.passedUnits)});
  }
  Object.assign(C, {startOf, mainTrack, planUnit, unitState, lessonOpen, openNow, closedPage: (...args) => closedPage(...args)});

  /* ---------- the address of a closed lesson ---------- */
  const asked = new Set(); // the class list is asked once for a lesson: the teacher may have just given it
  function closedPage(lesson, {state, ic, crumbs}) {
    const {track} = C.lessonLocation.get(lesson.id), unit = track.units[C.currentIndex(track, state)];
    const next = unit.lessons.find(l => !state.completed.includes(l.id)), show = l => esc((window.SANA_I18N?.lesson?.(l) || l).title);
    document.getElementById('main').innerHTML = `<div class="shell inner">${crumbs([['Оқу жолы', J.pathUrl(track)], [lesson.title]])}
      <section class="acc-page closed-lesson" data-i18n-skip><span class="acc-page-icon">${ic('lock')}</span>
        <h1>${pick('Сабақ әзірге жабық', 'Урок пока закрыт', 'This lesson is still closed')}</h1><p><b>${show(lesson)}</b></p>
        <p>${next ? pick(`Сабақтар ретімен ашылады. Алдымен мына сабақты өт: «${show(next)}».`, `Уроки открываются по порядку. Сначала пройди урок «${show(next)}».`, `Lessons open in order. First finish the lesson “${show(next)}”.`)
          : pick(`Сабақтар ретімен ашылады. Алдымен «${ui(unit.name)}» деңгейінің сынағынан өт.`, `Уроки открываются по порядку. Сначала пройди проверку уровня «${ui(unit.name)}».`, `Lessons open in order. First pass the check of the level “${ui(unit.name)}”.`)}</p>
        <div class="acc-actions"><a class="btn" href="${next ? '#lesson/' + next.id : '#checkpoint/' + track.id + '/' + unit.id}">${next ? pick('Осы сабаққа өту', 'Перейти к этому уроку', 'Go to that lesson') : pick('Сынақтан өту', 'Пройти проверку', 'Take the check')}</a>
          <a class="outline-btn" href="${J.pathUrl(track)}">${pick('Барлық сабақ', 'Все уроки', 'All lessons')}</a></div>
        <p class="closed-note">${pick('Мұғалім берген тапсырмадағы сабақ бірден ашылады.', 'Урок из задания учителя открывается сразу.', 'A lesson your teacher sets as homework opens at once.')}</p></section></div>`;
    if (!asked.has(lesson.id)) { asked.add(lesson.id); window.SANA_CLASS?.refreshHomework?.(); }
  }

  function offerTrack(after, track, {state, save}) {
    /* the other track: the plan goes there when the student says so (the personal ЕНТ plan leads the day by itself) */
    const main = mainTrack(state);
    if (track === main || teacher(state) || window.SANA_ENT_PLAN?.day?.() || track.units.every(u => passed(u, state))) return;
    after.insertAdjacentHTML('afterend', `<div class="route-start" data-i18n-skip><p>${pick(`Күн жоспары «${ui(main.name)}» бағытымен жүріп жатыр.`,
      `План на день идёт по направлению «${ui(main.name)}».`, `The plan for the day follows the track “${ui(main.name)}”.`)}</p>
      <button type="button" class="outline-btn" data-route="track">${pick('Жоспарды осы бағытқа ауыстыру', 'Вести план по этому направлению', 'Move the plan to this track')}</button></div>`);
    const box = after.nextElementSibling;
    box.querySelector('[data-route="track"]').onclick = () => {
      state.start = {track: track.id};
      save();
      window.SANA_HOMEWORK?.replan(state);
      box.innerHTML = `<p role="status" tabindex="-1">${pick('Дайын. Күн жоспары енді осы бағытпен жүреді.', 'Готово. Теперь план на день идёт по этому направлению.', 'Done. The plan for the day now follows this track.')} <a href="#homework">${pick('Жоспарды ашу', 'Открыть план', 'Open the plan')}</a></p>`;
      box.firstElementChild.focus({preventScroll: true});
    };
  }
  C.offerTrack = offerTrack;

  /* ---------- the learning path (a teacher's list; a student sees the road, road.js) ---------- */
  const draw = J.pathPage;
  J.pathPage = (track, unit, ctx) => {
    draw(track, unit, ctx);
    const {state, ic} = ctx, page = document.querySelector('.path-page'), open = openLessons(state);
    page.querySelectorAll('.lesson-nodes .node').forEach((node, i) => {
      const id = unit.lessons[i].id, done = state.completed.includes(id);
      if (!open(id)) return;
      /* open out of order (done before, homework, a teacher): journey.js draws it sealed */
      if (node.classList.contains('sealed')) {
        const box = node.firstElementChild, link = document.createElement('a');
        link.href = '#lesson/' + id;
        link.innerHTML = box.innerHTML;
        link.querySelector('.node-coin').innerHTML = ic(done ? 'check' : 'book');
        node.classList.replace('sealed', done ? 'complete' : 'playable');
        box.replaceWith(link);
      }
      const word = node.querySelector('.node-state');
      word.textContent = done ? pick('Қайталау', 'Повторить', 'Review') : pick('Оқу', 'Читать', 'Read');
      word.setAttribute('data-i18n-skip', '');
    });
    /* the library is no way around the order: the old words of this link said it was */
    const shelf = page.querySelector('.path-footer a');
    shelf.setAttribute('data-i18n-skip', '');
    shelf.textContent = pick('Кітапханадан қарау', 'Смотреть в библиотеке', 'See it in the library');
    /* on a phone the levels are a row: the chosen one is in sight */
    const chosen = page.querySelector('.unit-pick.selected'), row = chosen?.closest('ol');
    if (row && row.scrollWidth > row.clientWidth) row.scrollLeft += chosen.getBoundingClientRect().left - row.getBoundingClientRect().left - 12;

    offerTrack(page.querySelector('.path-heading'), track, ctx);
  };
})();
