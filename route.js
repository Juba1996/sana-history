'use strict';
/* Open lessons and the route of the plan (docs/superpowers/specs/2026-12-23-open-lessons-design.md).
   curriculum.js and journey.js are original files: this one changes what a level's state means and finishes the page they draw.
   Every lesson is open; the check gives a level the mark «passed». The plan goes by the course from state.start
   ({track, unit}, the history track by default) and moves only with passed levels, or when the student says so on a level's page. */
(() => {
  const C = window.TARIH_COURSE, J = window.TARIH_JOURNEY;
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const ui = s => esc(window.SANA_I18N?.ui ? window.SANA_I18N.ui(s) : s);
  const passed = (unit, state) => (state.passedUnits || []).includes(unit.id);

  /* a saved choice that is still in the course; before there was one, the last track opened, if most lessons were read there */
  function startOf(state) {
    const track = C.tracks.find(t => t.id === state.start?.track), unit = track?.units.find(u => u.id === state.start.unit);
    if (track) return unit ? {track: track.id, unit: unit.id} : {track: track.id};
    const read = t => t.units.flatMap(u => u.lessons).filter(l => (state.completed || []).includes(l.id)).length;
    const last = C.tracks.find(t => t.id === state.lastTrack);
    return {track: last && C.tracks.every(t => t === last || read(t) < read(last)) ? last.id : C.tracks[0].id};
  }
  /* the track of the plan; a finished one gives way to the other */
  function mainTrack(state) {
    const own = C.tracks.find(t => t.id === startOf(state).track), open = t => t.units.some(u => !passed(u, state));
    return open(own) ? own : C.tracks.find(open) || own;
  }
  /* the first level not passed yet, from the start; the levels before the start come after the last one */
  function currentIndex(track, state) {
    const start = startOf(state), from = track.id === start.track ? Math.max(0, track.units.findIndex(u => u.id === start.unit)) : 0;
    const left = track.units.map((u, i) => i).filter(i => !passed(track.units[i], state));
    return left.find(i => i >= from) ?? left[0] ?? track.units.length - 1;
  }
  const unitState = (track, unit, state) => passed(unit, state) ? 'passed' : track.units[currentIndex(track, state)] === unit ? 'current' : 'open';
  function nextIn(track, state) {
    const unit = track.units[currentIndex(track, state)];
    return unit.lessons.find(l => !state.completed.includes(l.id)) || unit.lessons[0];
  }
  const planUnit = state => { const track = mainTrack(state); return track.units[currentIndex(track, state)]; };
  Object.assign(C, {startOf, mainTrack, currentIndex, unitState, nextIn, planUnit});

  /* not for a teacher, not for a level closed to a guest, not while the personal ЕНТ plan leads the day */
  const canStart = (unit, state) => window.SANA_HOME?.view(state).kind !== 'teacher' && !window.SANA_ENT_PLAN?.day()
    && (!window.SANA_ACCESS || window.SANA_ACCESS.allowed('lesson', unit.lessons[0].id));

  const draw = J.pathPage;
  J.pathPage = (track, unit, ctx) => {
    draw(track, unit, ctx);
    const {state, save, ic} = ctx, page = document.querySelector('.path-page');
    /* the lessons after the next one: journey.js draws them sealed */
    page.querySelectorAll('.lesson-nodes .node').forEach((node, i) => {
      if (!state.completed.includes(unit.lessons[i].id)) {
        const word = node.querySelector('.node-state');
        word.textContent = pick('Оқу', 'Читать', 'Read');
        word.setAttribute('data-i18n-skip', '');
      }
      if (!node.classList.contains('sealed')) return;
      const box = node.firstElementChild, link = document.createElement('a');
      link.href = '#lesson/' + unit.lessons[i].id;
      link.innerHTML = box.innerHTML;
      link.querySelector('.node-coin').innerHTML = ic('book');
      node.classList.remove('sealed');
      box.replaceWith(link);
    });
    /* on a phone the levels are a row: the chosen one is in sight */
    const chosen = page.querySelector('.unit-pick.selected'), row = chosen?.closest('ol');
    if (row && row.scrollWidth > row.clientWidth) row.scrollLeft += chosen.getBoundingClientRect().left - row.getBoundingClientRect().left - 12;
    const badge = page.querySelector('.level-state'), done = passed(unit, state);
    const mark = () => {
      const here = planUnit(state) === unit;
      badge.hidden = !done && !here;
      badge.setAttribute('data-i18n-skip', '');
      badge.innerHTML = done ? ic('check') + pick('Тапсырылды', 'Сдано', 'Passed') : ic('compass') + pick('Жоспарың осында', 'Твой план здесь', 'Your plan is here');
      return here;
    };
    if (mark() || done || !canStart(unit, state)) return;
    page.querySelector('.unit-intro').insertAdjacentHTML('afterend', `<div class="route-start" data-i18n-skip><p>${pick(`Қазір күн жоспары «${ui(planUnit(state).name)}» деңгейімен жүріп жатыр.`,
      `Сейчас план на день идёт по уровню «${ui(planUnit(state).name)}».`, `The plan for the day now follows the level “${ui(planUnit(state).name)}”.`)}</p>
      <button type="button" class="outline-btn" data-route="start">${pick('Жоспарды осы деңгейден жүргізу', 'Вести план с этого уровня', 'Start my plan here')}</button></div>`);
    page.querySelector('[data-route="start"]').onclick = () => {
      state.start = {track: track.id, unit: unit.id};
      save();
      window.SANA_HOMEWORK?.replan(state);
      mark();
      const box = page.querySelector('.route-start');
      box.innerHTML = `<p role="status" tabindex="-1">${pick('Дайын. Күн жоспары енді осы деңгеймен жүреді.', 'Готово. Теперь план на день идёт по этому уровню.', 'Done. The plan for the day now follows this level.')} <a href="#homework">${pick('Жоспарды ашу', 'Открыть план', 'Open the plan')}</a></p>`;
      box.firstElementChild.focus({preventScroll: true});
    };
  };
})();
