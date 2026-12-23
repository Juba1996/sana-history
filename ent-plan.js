'use strict';

/* #ent-plan — the personal ЕНТ plan of SANA Плюс. A diagnostic mock test first; then each day one era: its lesson
   («Терең» when there is one), questions of that era (own mistakes first) and its dates; every seventh day a mock test,
   after which the next week is planned again from the newest results (ent-plan-core.js). The plan lives in
   localStorage (sana-ent-plan-v1), so it follows the account. The tasks of today are done in the plan for the day
   (homework.js, through day() and note()); this page shows the progress and the settings. */
(() => {
  const P = window.TARIH_PLAY, DATA = window.SANA_ENT_DATA, C = window.SANA_ENT_PLAN_CORE, H = window.SANA_HOMEWORK_CORE;
  if (!P || !DATA || !C || !H) return;
  const KEY = 'sana-ent-plan-v1', RESULTS_KEY = 'sana-ent-results', DATES_KEY = 'sana-ent-dates', MISTAKES_KEY = 'sana-ent-mistakes';
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const p = arr => pick(...arr);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
  const dayKey = t => window.SANA_COIN_RULES?.dayKey(t) || new Date(t + 5 * 3600e3).toISOString().slice(0, 10);
  const lang = () => window.SANA_I18N?.lang || 'kk';
  const dateText = day => `${H.dayText(day, lang())} ${day.slice(0, 4)}`;
  const QUESTIONS = new Map(DATA.QUESTIONS.map(q => [q.id, q])), DATES = new Map(DATA.DATES.map(d => [d.id, d]));
  const BANK = DATA.QUESTIONS.map(({id, era}) => ({id, era})), DATE_LIST = DATA.DATES.map(({id, era}) => ({id, era}));
  const eraName = era => esc(p(DATA.ERAS[era] || [era, era, era]));
  const fmtYear = y => y < 0 ? pick(`б.з.б. ${-y} ж.`, `${-y} г. до н. э.`, `${-y} BC`) : String(y);
  const course = () => window.TARIH_COURSE;
  const lessonList = () => (course()?.units || []).flatMap(u => u.lessons.map(l => ({id: l.id, unit: u.id})));
  const lessonTitle = id => { const l = course()?.lessonLocation.get(id)?.unit.lessons.find(l => l.id === id); return l ? (window.SANA_I18N?.lesson?.(l) || l).title : id; };
  let deepIds = null, deep = [];
  const deepList = () => deepIds ||= fetch('deep/index.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : []).catch(() => []);

  let ready = false, settling = null;
  const settle = () => settling ||= Promise.all([Promise.resolve(window.SANA_AUTH?.ready).catch(() => {}), deepList()]).then(([, list]) => { deep = Array.isArray(list) ? list : []; ready = true; });
  const plusOn = () => (window.SANA_AUTH?.user?.plus || 0) > Date.now();
  const validPlan = x => x && x.v === 1 && typeof x.exam === 'string' && C.SIZES[x.minutes] ? x : null;
  const blank = (exam, minutes, today) => ({v: 1, created: today, start: null, exam, minutes, weeks: {}, days: {}, read: []});

  /* the plan's answers of the last two weeks, for the accuracy by era */
  function answers(plan, today) {
    const out = [];
    for (const [day, rec] of Object.entries(plan.days || {})) {
      if (C.daysBetween(day, today) >= 14) continue;
      for (const [id, ok] of Object.entries(rec.qa || {})) { const q = QUESTIONS.get(id); if (q) out.push({era: q.era, ok: ok === 1}); }
    }
    return out;
  }

  /* Works out today from the stored plan and the mock results; fills in what is missing (start, the week, today's tasks). */
  function prepare(plan, today, results, deepNow) {
    if (!plan.start) {
      const from = C.addDays(plan.created, -7), diag = results.filter(r => dayKey(r.t) >= from).at(-1);
      if (diag) { const d = dayKey(diag.t); plan.start = d > plan.created ? d : plan.created; }
    }
    if (!plan.start) return {kind: 'diag', left: C.daysBetween(today, plan.exam)};
    const st = C.stage({start: plan.start, exam: plan.exam, today});
    if (st.kind === 'over') return st;
    plan.weeks ||= {}; plan.days ||= {}; plan.read ||= [];
    const wk = String(st.week);
    if (!Array.isArray(plan.weeks[wk]) || plan.weeks[wk].length !== 6) plan.weeks[wk] = C.schedule(C.accuracy(results, answers(plan, today)));
    for (const k of Object.keys(plan.weeks)) if (+k < st.week - 2) delete plan.weeks[k];
    if (st.kind === 'mock') return {...st, done: results.find(r => dayKey(r.t) === today) || null};
    const era = plan.weeks[wk][st.day], size = C.SIZES[plan.minutes];
    if (plan.days[today]?.era !== era) {
      plan.days[today] = {era, lesson: C.lessonFor({era, lessons: lessonList(), deep: deepNow, read: plan.read}),
        qs: C.questionsFor({era, bank: BANK, mistakes: load(MISTAKES_KEY, {}), seed: today, n: size.q}),
        ds: C.datesFor({era, dates: DATE_LIST, mastery: load(DATES_KEY, {}), seed: today, n: size.d}), done: {}, qa: {}, da: {}};
    }
    plan.days = C.prune(plan.days, today);
    return {...st, era, rec: plan.days[today]};
  }

  function yearOptions(d, rand) {
    const years = [...new Set(DATA.DATES.map(x => x.y))];
    let pool = H.shuffle(years.filter(y => y !== d.y && DATA.DATES.some(x => x.y === y && x.era === d.era)), rand);
    if (d.y < 0) pool = [d.y - 38, d.y + 46, d.y - 91];
    if (pool.length < 3) pool = pool.concat(years.filter(y => y !== d.y && !pool.includes(y)).sort((a, b) => Math.abs(a - d.y) - Math.abs(b - d.y)));
    return H.shuffle([d.y, ...pool.slice(0, 3)], rand);
  }
  /* a date as a question of the day's plan: the options carry their years */
  function dateQuestion(id, rand) {
    const d = DATES.get(id);
    return d && {text: `${p(d.e)}. ${pick('Бұл қай жылы болды?', 'В каком году это было?', 'What year was it?')}`, options: yearOptions(d, rand).map(y => ({text: fmtYear(y), i: y})), correct: d.y, explanation: '', from: p(DATA.ERAS[d.era]), link: ''};
  }

  /* ---------- views ---------- */
  const sizeText = m => ({20: pick('сабақ, 5 сұрақ, 5 дата', 'урок, 5 вопросов, 5 дат', 'a lesson, 5 questions, 5 dates'),
    40: pick('сабақ, 10 сұрақ, 5 дата', 'урок, 10 вопросов, 5 дат', 'a lesson, 10 questions, 5 dates'),
    60: pick('сабақ, 15 сұрақ, 10 дата', 'урок, 15 вопросов, 10 дат', 'a lesson, 15 questions, 10 dates')})[m];

  function preview(signedIn) {
    return `<section class="ep-preview">
      <p class="ep-lead">${pick('ҰБТ-ға дейін күн сайын не оқу керегін сайт өзі айтады. Жоспар сенің қателеріңе қарай құрылады және әр апта сайын жаңарады.',
        'Сайт сам говорит, что учить каждый день до ЕНТ. План строится по твоим ошибкам и обновляется каждую неделю.',
        'The site tells you what to study every day until the UNT. The plan is built from your mistakes and renewed every week.')}</p>
      <ol class="ep-how">
        <li><b>${pick('Сынақ тест', 'Пробный тест', 'Mock test')}</b> — ${pick('неден бастайтыныңды және әлсіз кезеңдерді көрсетеді.', 'показывает, с чего начать и какие периоды слабые.', 'shows where you start and which periods are weak.')}</li>
        <li><b>${pick('Күн сайын 20–60 минут', 'Каждый день 20–60 минут', '20–60 minutes a day')}</b> — ${pick('бір кезеңнің сабағы, сол кезеңнің сұрақтары (алдымен өз қателерің) және даталары.', 'урок одного периода, вопросы по нему (сначала свои ошибки) и даты.', 'a lesson of one period, its questions (your own mistakes first) and its dates.')}</li>
        <li><b>${pick('Аптасына бір сынақ тест', 'Раз в неделю пробный тест', 'A mock test every week')}</b> — ${pick('содан кейін жоспар әлсіз кезеңдерге көбірек күн береді.', 'после него план даёт слабым периодам больше дней.', 'then the plan gives weak periods more days.')}</li></ol>
      <div class="ep-sample"><h3>${pick('Бір күннің мысалы', 'Пример одного дня', 'A sample day')} · ${eraName('soviet')}</h3><ol>
        <li>${pick('Сабақ: «Ашаршылық және қуғын-сүргін» (Терең нұсқасы)', 'Урок: «Голод и репрессии» (версия «Терең»)', 'Lesson: «Famine and repression» (the «Терең» version)')}</li>
        <li>${pick('10 сұрақ — алдымен бұрын қате жауап бергендерің', '10 вопросов — сначала те, где ты ошибался', '10 questions — the ones you got wrong first')}</li>
        <li>${pick('5 дата — әлі жатталмағандары', '5 дат — те, что ещё не выучены', '5 dates — the ones not learned yet')}</li></ol></div>
      ${signedIn ? '' : `<p class="ep-signin">${pick('Жоспар аккаунтқа сақталады. Алдымен мәзірдегі «Google арқылы кіру» батырмасымен кіріңіз.', 'План сохраняется в аккаунте. Сначала войдите через Google в меню.', 'The plan is kept in your account. Sign in with Google from the menu first.')}</p>`}
      <p>${pick('Жоспар — SANA Плюс мүмкіндігі. Сынақ тест, даталар және қателер дәптері бәріне тегін.', 'План — возможность SANA Плюс. Пробный тест, даты и тетрадь ошибок бесплатны для всех.', 'The plan is part of SANA Plus. The mock test, dates and the mistakes notebook are free for everyone.')}</p>
      <div class="ep-cta"><a class="btn" href="#plus">${pick('SANA Плюс туралы', 'О SANA Плюс', 'About SANA Plus')}</a><a class="outline-btn" href="#ent">${pick('Сынақ тест — тегін', 'Пробный тест — бесплатно', 'Mock test — free')}</a></div></section>`;
  }

  function examFields(plan, today) {
    const min = C.addDays(today, 7), max = C.addDays(today, 365), minutes = plan?.minutes || 40;
    return `<label class="ep-field"><span>${pick('ҰБТ күні', 'Дата ЕНТ', 'UNT date')}</span><input type="date" name="exam" min="${min}" max="${max}" value="${esc(plan?.exam || '')}" required></label>
      <fieldset class="ep-minutes"><legend>${pick('Күніне қанша уақыт?', 'Сколько времени в день?', 'How much time a day?')}</legend>
        ${[20, 40, 60].map(m => `<label><input type="radio" name="minutes" value="${m}"${m === minutes ? ' checked' : ''}><b>${m} ${pick('минут', 'минут', 'minutes')}</b><small>${sizeText(m)}</small></label>`).join('')}</fieldset>`;
  }
  const startForm = today => `<form class="ep-form" novalidate><h2>${pick('Жоспарды бастау', 'Начать план', 'Start the plan')}</h2>${examFields(null, today)}
    <div class="ep-nav"><button type="submit" class="btn">${pick('Жоспарды бастау', 'Начать план', 'Start the plan')}</button></div><p class="ep-msg" role="status"></p></form>`;

  const leftText = (left, exam, minutes) => `<p class="ep-left">${pick(`ҰБТ-ға <b>${left}</b> күн қалды`, `До ЕНТ осталось дней: <b>${left}</b>`, `<b>${left}</b> days to the UNT`)} · ${esc(dateText(exam))} · ${pick(`күніне ${minutes} минут`, `${minutes} минут в день`, `${minutes} minutes a day`)}</p>`;

  function stepsView(st) {
    const rec = st.rec, done = rec.done || {}, count = (ids, got) => `${ids.filter(id => id in (got || {})).length}/${ids.length}`;
    const all = (done.lesson || !rec.lesson) && done.q && done.d;
    const row = (ok, text) => `<li${ok ? ' class="ep-step-done"' : ''}><span class="ep-mark${ok ? ' ep-ok' : ''}" aria-hidden="true">${ok ? '✓' : '○'}</span>${text}</li>`;
    return `<section class="ep-today${all ? ' ep-day-done' : ''}"><h2>${pick('Бүгін', 'Сегодня', 'Today')}: ${eraName(st.era)}</h2><ul class="ep-steps">
      ${rec.lesson ? row(done.lesson, `${pick('Сабақ', 'Урок', 'Lesson')}: ${esc(lessonTitle(rec.lesson))}`) : ''}
      ${row(done.q, `${pick('Сұрақтар', 'Вопросы', 'Questions')}: ${count(rec.qs, rec.qa)}`)}${row(done.d, `${pick('Даталар', 'Даты', 'Dates')}: ${count(rec.ds, rec.da)}`)}</ul>
      <div class="ep-nav"><a class="${all ? 'outline-btn' : 'btn'}" href="#homework">${pick('Күн жоспарын ашу', 'Открыть план на день', 'Open the plan for today')}</a></div></section>`;
  }

  function weekView(plan, st, today, results) {
    const week = plan.weeks[String(st.week)] || [];
    return `<section class="ep-box"><h2>${pick(`${st.week + 1}-апта`, `Неделя ${st.week + 1}`, `Week ${st.week + 1}`)}</h2><ol class="ep-week">
      ${Array.from({length: 7}, (_, i) => {
        const day = C.addDays(plan.start, st.week * 7 + i), rec = plan.days[day];
        const ok = i === 6 ? results.some(r => dayKey(r.t) === day) : !!(rec && (rec.done?.lesson || !rec.lesson) && rec.done?.q && rec.done?.d);
        const cls = day === today ? ' ep-wd-today' : day < today ? (ok ? ' ep-wd-ok' : ' ep-wd-miss') : '';
        return `<li class="ep-wd${cls}"><small>${esc(H.dayText(day, lang()))}</small><span>${i === 6 ? pick('Сынақ тест', 'Пробный тест', 'Mock test') : eraName(week[i])}</span>${ok ? '<b aria-hidden="true">✓</b>' : ''}</li>`;
      }).join('')}</ol></section>`;
  }

  function progressView(plan, today, results) {
    const from = C.addDays(plan.start || plan.created, -7), mine = results.filter(r => dayKey(r.t) >= from).slice(-12);
    const acc = C.accuracy(mine, answers(plan, today));
    return `<section class="ep-box ep-progress"><h2>${pick('Прогресс', 'Прогресс', 'Progress')}</h2>
      ${mine.length ? `<h3>${pick('Сынақ тесттер', 'Пробные тесты', 'Mock tests')}</h3><div class="ent-chart ep-chart" role="img" aria-label="${esc(pick('Сынақ тесттердің нәтижелері', 'Результаты пробных тестов', 'Mock test scores'))}">
        ${mine.map(r => `<span title="${r.score}/${r.total}"><i style="height:${Math.max(4, Math.round(r.score / r.total * 100))}%"></i><b>${r.score}</b><small>${dayKey(r.t).slice(8)}.${dayKey(r.t).slice(5, 7)}</small></span>`).join('')}</div>` : ''}
      <h3>${pick('Кезеңдер', 'Периоды', 'Periods')}</h3><div class="ep-eras">${C.ERAS.map(era => {
        const {ok, n} = acc[era], pct = n ? Math.round(ok / n * 100) : null;
        return `<div class="ep-era-row"><span>${eraName(era)}</span><span class="ent-bar">${pct === null ? '' : `<i class="ep-${C.level(ok / n)}" style="width:${Math.max(3, pct)}%"></i>`}</span><b>${pct === null ? `<small class="ep-none">${pick('әлі жоқ', 'пока нет', 'none yet')}</small>` : pct + '%'}</b></div>`;
      }).join('')}</div>
      <p class="ep-legend"><span class="ep-good">● 75%+</span> <span class="ep-mid">● 50–74%</span> <span class="ep-low">● ${pick('50%-дан төмен', 'ниже 50%', 'below 50%')}</span></p></section>`;
  }

  const settings = (plan, today) => `<details class="ep-settings"><summary>${pick('Жоспарды өзгерту', 'Изменить план', 'Change the plan')}</summary>
    <form class="ep-edit" novalidate>${examFields(plan, today)}<div class="ep-nav"><button type="submit" class="btn">${pick('Сақтау', 'Сохранить', 'Save')}</button>
    <button type="button" class="outline-btn ep-danger" data-act="reset">${pick('Жоспарды өшіру', 'Удалить план', 'Delete the plan')}</button></div><p class="ep-msg" role="status"></p></form></details>`;

  /* ---------- page ---------- */
  function render(_, ctx) {
    const {ic, crumbs} = ctx, main = document.getElementById('main');
    const title = pick('ҰБТ жоспары', 'План к ЕНТ', 'UNT plan');
    let alive = true, st = null;

    function body(today) {
      if (!ready) return `<p class="ep-loading">${pick('Жүктеліп жатыр…', 'Загрузка…', 'Loading…')}</p>`;
      if (!plusOn()) return preview(!!window.SANA_AUTH?.user);
      const plan = validPlan(load(KEY, null));
      if (!plan) return startForm(today);
      const results = load(RESULTS_KEY, []);
      st = prepare(plan, today, Array.isArray(results) ? results : [], deep);
      save(KEY, plan);
      if (st.kind === 'over') return `<section class="ep-over"><h2>${pick('ҰБТ күні келді', 'День ЕНТ настал', 'UNT day is here')}</h2>
        <p>${pick('Сәттілік! Тағы дайындалсаң — жаңа жоспар жаса.', 'Удачи! Если готовишься снова — создай новый план.', 'Good luck! Preparing again? Make a new plan.')}</p>
        <div class="ep-nav"><button type="button" class="btn" data-act="reset">${pick('Жаңа жоспар', 'Новый план', 'New plan')}</button></div></section>`;
      const head = leftText(st.left, plan.exam, plan.minutes);
      let card;
      if (st.kind === 'diag') card = `<section class="ep-diag ep-card"><h2>${pick('Алдымен — диагностикалық сынақ тест', 'Сначала — диагностический пробный тест', 'First, a diagnostic mock test')}</h2>
        <p>${pick('20 сұрақ, шамамен 25 минут. Ол қай кезеңдер әлсіз екенін көрсетеді, жоспар соған қарай құрылады.', '20 вопросов, около 25 минут. Он покажет слабые периоды, и план построится по ним.', '20 questions, about 25 minutes. It shows the weak periods, and the plan is built around them.')}</p>
        <div class="ep-nav"><button type="button" class="btn" data-act="mock">${pick('Тестті бастау', 'Начать тест', 'Start the test')}</button></div></section>`;
      else if (st.kind === 'mock') card = `<section class="ep-mock ep-card${st.done ? ' ep-day-done' : ''}"><h2>${pick('Бүгін — апталық сынақ тест', 'Сегодня — недельный пробный тест', 'Today: the weekly mock test')}</h2>
        <p>${pick('20 сұрақ. Нәтижесіне қарай келесі аптаның жоспары қайта құрылады.', '20 вопросов. По результату план следующей недели перестроится.', '20 questions. Next week’s plan is rebuilt from the result.')}</p>
        ${st.done ? `<p class="ep-done-text">✓ ${pick(`Бүгін тапсырдың: ${st.done.score} / ${st.done.total}`, `Сегодня сдан: ${st.done.score} из ${st.done.total}`, `Taken today: ${st.done.score} / ${st.done.total}`)}</p>` : ''}
        <div class="ep-nav"><button type="button" class="${st.done ? 'outline-btn' : 'btn'}" data-act="mock">${st.done ? pick('Тағы тапсыру', 'Пройти ещё раз', 'Take it again') : pick('Тестті бастау', 'Начать тест', 'Start the test')}</button></div></section>`;
      else card = stepsView(st);
      return head + card + (st.kind === 'diag' ? '' : weekView(plan, st, today, results) + progressView(plan, today, results)) + settings(plan, today);
    }

    function draw() {
      if (!alive) return;
      const today = dayKey(Date.now());
      main.innerHTML = `<div class="shell inner ep-page" data-i18n-skip>${crumbs([[pick('ҰБТ', 'ЕНТ', 'UNT'), '#ent'], [title]])}
        <div class="eyebrow">${ic('award')} ${pick('ҰБТ · SANA Плюс', 'ЕНТ · SANA Плюс', 'UNT · SANA Plus')}</div><h1 class="page-title">${pick('ҰБТ-ға жеке жоспар', 'Личный план к ЕНТ', 'Personal UNT plan')}</h1>${body(today)}</div>`;
    }

    function setMsg(form, text) { const m = form.querySelector('.ep-msg'); if (m) m.textContent = text; }
    function readForm(form, today) {
      const exam = form.querySelector('[name="exam"]').value, minutes = +(form.querySelector('[name="minutes"]:checked')?.value || 0);
      const bad = C.validStart({exam, minutes, today});
      if (bad === 'date') { setMsg(form, pick('ҰБТ күнін бүгіннен кемінде 7 күн, ең көбі бір жыл кейін таңда.', 'Выбери дату ЕНТ не раньше чем через 7 дней и не позже чем через год.', 'Pick a UNT date at least 7 days and at most a year from today.')); return null; }
      if (bad) { setMsg(form, pick('Күніне қанша уақыт бөлетініңді таңда.', 'Выбери, сколько времени в день.', 'Pick how much time a day.')); return null; }
      return {exam, minutes};
    }
    function onSubmit(e) {
      const form = e.target.closest('form');
      if (!form?.matches('.ep-form, .ep-edit')) return;
      e.preventDefault();
      const today = dayKey(Date.now()), got = readForm(form, today);
      if (!got) return;
      if (form.matches('.ep-form')) save(KEY, blank(got.exam, got.minutes, today));
      else { const plan = validPlan(load(KEY, null)); if (!plan) return; plan.exam = got.exam; plan.minutes = got.minutes; save(KEY, plan); }
      draw(); scrollTo(0, 0);
    }
    function onClick(e) {
      const el = e.target.closest('[data-act]');
      if (!el || !main.contains(el)) return;
      const act = el.dataset.act;
      if (act === 'mock') { if (window.SANA_ENT?.start) window.SANA_ENT.start(); else location.hash = '#ent/test'; return; }
      if (act === 'reset') {
        if (st?.kind !== 'over' && !confirm(pick('Жоспарды өшіру керек пе? Тест нәтижелері мен қателер дәптері сақталады.', 'Удалить план? Результаты тестов и тетрадь ошибок сохранятся.', 'Delete the plan? Test results and the mistakes notebook stay.'))) return;
        try { localStorage.removeItem(KEY); } catch {}
        draw(); scrollTo(0, 0);
      }
    }

    main.addEventListener('click', onClick);
    main.addEventListener('submit', onSubmit);
    const onAuth = () => draw();
    addEventListener('sana:authchange', onAuth);
    draw();
    settle().then(draw);
    return {title, dispose: () => { alive = false; main.removeEventListener('click', onClick); main.removeEventListener('submit', onSubmit); removeEventListener('sana:authchange', onAuth); }};
  }
  P.register('ent-plan', {nav: 'ent', render});
  /* ---------- for the plan of the day (homework.js) ---------- */
  /* today of the plan: null without one, undefined until sign-in and the list of «Терең» lessons are known («sana:entplan» follows) */
  function day() {
    const plan = validPlan(load(KEY, null));
    if (!plan) return null;
    if (!ready) { settle().then(() => dispatchEvent(new CustomEvent('sana:entplan'))); return undefined; }
    if (!plusOn()) return null;
    const results = load(RESULTS_KEY, []), before = JSON.stringify(plan), st = prepare(plan, dayKey(Date.now()), Array.isArray(results) ? results : [], deep);
    if (JSON.stringify(plan) !== before) save(KEY, plan);
    if (st.kind === 'over') return null;
    if (st.kind !== 'study') return {kind: st.kind, left: st.left};
    const {lesson, qs, ds, qa = {}, da = {}, done = {}} = st.rec;
    return {kind: 'study', left: st.left, era: st.era, eraName: p(DATA.ERAS[st.era]), lesson, deep: deep.includes(lesson), qs, ds, read: !!done.lesson,
      answers: Object.fromEntries([...Object.entries(qa).map(([id, ok]) => ['ent:' + id, ok === 1]), ...Object.entries(da).map(([id, ok]) => ['date:' + id, ok === 1])])};
  }
  /* what was done in the plan of the day: note('lesson', id), note('q', id, right), note('d', id, right);
     note('teacher'): today the teacher's homework takes the place of the lesson, which stays unread for another day */
  function note(step, id, right) {
    const plan = plusOn() && validPlan(load(KEY, null)), rec = plan && plan.days?.[dayKey(Date.now())];
    if (!rec) return;
    rec.done ||= {}; rec.qa ||= {}; rec.da ||= {};
    if (step === 'teacher') {
      if (!rec.lesson || rec.done.lesson) return;
      rec.lesson = null;
    } else if (step === 'lesson') {
      if (rec.lesson !== id || rec.done.lesson) return;
      rec.done.lesson = 1;
      if (!plan.read.includes(id)) plan.read = [...plan.read, id].slice(-100);
    } else {
      const ids = step === 'q' ? rec.qs : rec.ds, got = step === 'q' ? rec.qa : rec.da;
      if (!ids.includes(id)) return;
      got[id] = right ? 1 : 0;
      if (step === 'd') { const m = load(DATES_KEY, {}); m[id] = right ? Math.min(3, (m[id] || 0) + 1) : 0; save(DATES_KEY, m); }
      if (ids.every(i => i in got)) rec.done[step] = 1;
    }
    save(KEY, plan);
  }
  const mockToday = () => { const results = load(RESULTS_KEY, []); return Array.isArray(results) && results.some(r => dayKey(r.t) === dayKey(Date.now())); };
  window.SANA_ENT_PLAN = {day, note, dateQuestion, mockToday};
})();
