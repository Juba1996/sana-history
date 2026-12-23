'use strict';
/* #checkpoint — the level check (docs/superpowers/specs/2026-12-23-honest-check-design.md): one attempt per question, nothing is
   said until the end, 70% passes. The attempt is kept in sana-check-v1, so a closed page goes on from the same question. */
(() => {
  const KEY = 'sana-check-v1';
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const ui = s => (window.SANA_I18N?.ui ? window.SANA_I18N.ui(s) : s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const C = () => globalThis.SANA_CHECK_CORE;
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
  const write = (id, rec) => { const all = read(); all[id] = rec; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {} };
  const shown = lesson => window.SANA_I18N?.lesson?.(lesson) || lesson;
  const title = () => pick('Деңгей сынағы', 'Проверка уровня', 'Level check');

  /* the unfinished attempt of a level, null when there is none (or its questions are no longer in the course) */
  function running(unit) {
    const run = read()[unit.id]?.run;
    return run && Array.isArray(run.keys) && run.keys.length && run.qa && run.keys.every(k => C().find(unit.lessons, k)) ? run : null;
  }
  const keep = (unit, run) => write(unit.id, {...read()[unit.id], run});

  function render(track, unit, ctx) {
    const {state, save, ic, crumbs} = ctx, main = document.getElementById('main'), J = window.TARIH_JOURNEY;
    if (window.TARIH_COURSE.unitState(track, unit, state) === 'locked' || !unit.lessons.every(l => state.completed.includes(l.id))) { J.pathPage(track, unit, ctx); return unit.name; }
    const total = C().pick(unit.lessons, unit.id).length, need = C().need(total), at = track.units.indexOf(unit),
      next = [...track.units.slice(at + 1), ...track.units.slice(0, at)].find(u => !state.passedUnits.includes(u.id)); // the next one still to pass
    main.innerHTML = `<div class="shell inner exam-page">${crumbs([['Оқу жолы', J.pathUrl(track, unit)], ['Деңгей сынағы']])}
      <h1 class="page-title">${esc(unit.name)}</h1><section class="quiz exam-card" id="exam-quiz" data-i18n-skip></section></div>`;
    const root = main.querySelector('#exam-quiz');

    function start() {
      const last = read()[unit.id]?.last;
      root.innerHTML = `<h2 tabindex="-1">${title()}</h2>
        <ul class="chk-rules"><li>${pick(`Осы деңгейдің сабақтарынан ${total} сұрақ.`, `Вопросов по урокам этого уровня: ${total}.`, `${total} questions from the lessons of this level.`)}</li>
          <li>${pick('Әр сұраққа бір рет қана жауап бересің.', 'На каждый вопрос одна попытка.', 'One attempt per question.')}</li>
          <li>${pick(`Өту үшін кемінде ${need} дұрыс жауап керек.`, `Чтобы пройти, нужно верных ответов: ${need} или больше.`, `You need ${need} right answers or more to pass.`)}</li>
          <li>${pick('Нәтиже соңында көрсетіледі.', 'Результат покажем в конце.', 'You will see the result at the end.')}</li></ul>
        ${last && !last.passed ? `<p class="chk-last">${pick(`Өткен жолғы нәтиже: ${last.total} сұрақтан ${last.score}.`, `В прошлый раз: ${last.score} из ${last.total}.`, `Last time: ${last.score} of ${last.total}.`)}</p>` : ''}
        <button type="button" class="btn" data-chk="start">${pick('Сынақты бастау', 'Начать проверку', 'Start the check')}</button>`;
    }
    function begin() {
      const seed = unit.id + ':' + Date.now();
      keep(unit, {seed, keys: C().pick(unit.lessons, seed), qa: {}});
      ask(true);
    }

    function ask(focus) {
      const run = running(unit);
      if (!run) return start();
      const at = run.keys.findIndex(k => !run.qa[k]);
      if (at < 0) return finish(run);
      const item = C().find(unit.lessons, run.keys[at]), t = shown(item.lesson), q = item.which === 'main' ? t : t[item.which] || item.q, typed = !!item.q.type;
      root.innerHTML = `<div class="task-top"><b>${title()}</b><span>${at + 1} / ${run.keys.length}</span></div>
        <div class="task-meter" aria-hidden="true">${run.keys.map((_, n) => `<i class="${n <= at ? 'lit' : ''}"></i>`).join('')}</div>
        <form data-key="${esc(item.key)}"><fieldset><legend tabindex="-1">${esc(ui(q.question))}</legend>
          ${q.context ? `<p class="chk-context">${esc(ui(q.context))}</p>` : ''}
          ${typed ? '<div class="activity-host"></div>' : C().order(item.q, run.seed + item.key).map(i => `<label class="answer"><input type="radio" name="answer" value="${i}"><span>${esc(ui(q.options[i]))}</span></label>`).join('')}</fieldset>
          <button class="btn" disabled>${at + 1 < run.keys.length ? pick('Жауап беріп, әрі қарай', 'Ответить и дальше', 'Answer and go on') : pick('Жауап беріп, аяқтау', 'Ответить и закончить', 'Answer and finish')}</button></form>`;
      const form = root.querySelector('form'), button = form.querySelector('button.btn:not(.activity-host *)');
      let activity = null, sent = false;
      const changed = () => { button.disabled = typed ? !activity?.ready() : !form.querySelector('input:checked'); };
      if (typed) { activity = window.TARIH_ACTIVITIES.mount(form.querySelector('.activity-host'), item.q, changed); translate(form.querySelector('.activity-host')); }
      else form.onchange = changed;
      if (focus) { root.querySelector('legend').focus({preventScroll: true}); if (root.getBoundingClientRect().top < 0) root.scrollIntoView({block: 'start'}); }
      form.onsubmit = e => {
        e.preventDefault();
        if (sent || button.disabled) return;
        sent = true;
        const chosen = typed ? null : Number(form.querySelector('input:checked').value), ok = typed ? !!activity.check() : chosen === item.q.correct;
        run.qa[item.key] = {ok, ...(typed ? {} : {c: chosen})};
        keep(unit, run);
        if (typed) { if (window.TARIH_TUTOR.observe(state, item.lesson.id, ok)) save(); }
        else if (!ok) window.SANA_MISTAKES?.add('lesson:' + item.key);
        ask(true);
      };
    }
    /* the activities are drawn in Kazakh by their own code: this part of the page is translated, also when it changes */
    function translate(host) {
      root.removeAttribute('data-i18n-skip');
      root.querySelectorAll('.task-top,.task-meter,legend,.chk-context,form>button').forEach(n => n.setAttribute('data-i18n-skip', ''));
      window.SANA_I18N?.translate?.(host);
    }

    function finish(run) {
      root.setAttribute('data-i18n-skip', '');
      const wrong = run.keys.filter(k => !run.qa[k].ok), all = run.keys.length, score = all - wrong.length, ok = C().passed(score, all);
      const fresh = ok && !state.passedUnits.includes(unit.id);
      write(unit.id, {last: {score, total: all, passed: ok, t: Date.now()}});
      delete state.exerciseSteps['checkpoint-' + unit.id]; // a half-done check of the older kind
      if (fresh) state.passedUnits.push(unit.id);
      if (fresh || ok) save();
      const lessons = unit.lessons.map(l => [l, wrong.filter(k => k.startsWith(l.id + ':')).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).map(([l]) => l);
      const rest = ok ? window.SANA_HOMEWORK?.restAfter(unit.id, state) : '';
      const link = (href, text, cls) => `<a class="${cls}" href="${esc(href)}">${text}</a>`;
      const go = next ? pick('Келесі деңгейге өту', 'Перейти на следующий уровень', 'Go to the next level') : pick('Оқу жолын көру', 'Посмотреть путь обучения', 'See the learning path');
      const review = wrong.length ? window.SANA_LESSON_REVIEW?.summary(wrong.map(k => ({item: C().find(unit.lessons, k), chosen: run.qa[k].c === undefined ? [] : [run.qa[k].c]})), {hide: !ok}) || '' : '';
      root.innerHTML = `<div class="exam-win earned-screen${ok ? '' : ' chk-fail'}" tabindex="-1"><span class="big-medal">${ic(ok ? 'award' : 'book')}</span>
        <h2>${ok ? next ? pick('Деңгей аяқталды!', 'Уровень пройден!', 'Level passed!') : pick('Бағытты аяқтадың!', 'Весь путь пройден!', 'The whole track is done!') : pick('Әзірге өтпедің', 'Пока не получилось', 'Not yet')}</h2>
        <p class="chk-score"><b>${score}/${all}</b> ${pick('дұрыс жауап', 'верных ответов', 'right answers')}</p>
        <p>${ok ? (fresh ? pick('Сыйлығың: 30 Сана-коин және 20 тәжірибе ұпайы.', 'Награда: 30 Сана-коинов и 20 очков опыта.', 'Reward: 30 Sana-coins and 20 experience points.') : pick('Сынақты қайталадың.', 'Ты повторил(а) проверку.', 'You took the check again.')) + (next ? ` ${pick('Келесі деңгей', 'Следующий уровень', 'The next level')}: «${esc(ui(next.name))}».` : '')
          : pick(`Өту үшін ${need} керек. Қате кеткен сабақтарды қайталап, тағы байқап көр.`, `Нужно ${need}. Повтори уроки, где были ошибки, и попробуй ещё раз.`, `You need ${need}. Go over the lessons with mistakes and try again.`)}</p>
        <div class="win-actions">${ok ? (rest ? link(rest, pick('Күн жоспарын жалғастыру', 'Продолжить план на день', 'Back to the plan for today'), 'btn') : '') + link(J.pathUrl(track, next), go, rest ? 'outline-btn' : 'btn')
          : `${link('#lesson/' + lessons[0].id, `${pick('Сабақты қайталау', 'Повторить урок', 'Repeat the lesson')}: ${esc(shown(lessons[0]).title)}`, 'btn')}<button type="button" class="outline-btn" data-chk="start">${pick('Қайта тапсыру', 'Пройти ещё раз', 'Try again')}</button>`}</div></div>
        ${wrong.some(k => run.qa[k].c !== undefined) ? `<p class="chk-note">${pick('Қате кеткен сұрақтар күн жоспарында қайта келеді.', 'Вопросы с ошибками вернутся в плане на день.', 'The questions you got wrong come back in the plan for the day.')}</p>` : ''}${review}`;
      const win = root.querySelector('.exam-win');
      win.focus({preventScroll: true});
      if (root.getBoundingClientRect().top < 0) root.scrollIntoView({block: 'start'});
    }

    root.addEventListener('click', e => { if (e.target.closest('[data-chk="start"]')) begin(); });
    ask(false);
    return title();
  }

  /* on the learning path: what is needed, and how it went last time */
  function hint(unit, state) {
    const p = document.querySelector('.checkpoint-row.ready p');
    if (!p || state.passedUnits.includes(unit.id)) return;
    const last = read()[unit.id]?.last, total = C().pick(unit.lessons, unit.id).length, need = C().need(total);
    p.setAttribute('data-i18n-skip', '');
    p.textContent = running(unit) ? pick('Сынақ басталды, жалғастыр.', 'Проверка начата, продолжи её.', 'The check is under way, go on with it.')
      : `${pick(`${total} сұрақ, кемінде ${need} дұрыс жауап керек.`, `Вопросов: ${total}, нужно верных: ${need}.`, `${total} questions, ${need} right answers to pass.`)}${last ? ` ${pick(`Өткен жолы: ${last.score}.`, `В прошлый раз: ${last.score}.`, `Last time: ${last.score}.`)}` : ''}`;
  }
  window.SANA_CHECK = {render, hint};
})();
