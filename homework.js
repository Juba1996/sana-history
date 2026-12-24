'use strict';
/* «Күн жоспары» — the plan for the day (docs/superpowers/specs/2026-12-23-day-plan-design.md): the lesson, the student's own
   mistakes, then ЕНТ questions or a short review, by the goal (2026-12-23-plan-by-goal-design.md); with SANA Плюс the personal ЕНТ plan fills it (ent-plan.js). The main card of the home page and #homework.
   While the teacher's homework is open it takes the place of the lesson; it has its own page, #homework/<id>, and its result goes
   to the teacher through class.js. Done → 15 Sana-coins once a day, whichever was finished first;
   a fixed mistake → 3 (the rules live in coin-rules.js). */
(() => {
  const KEY = 'sana-homework-v1', ENT_KEY = 'sana-ent-mistakes', TEACHER_KEY = 'sana-class-homework-v1';
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const ui = s => (window.SANA_I18N?.ui ? window.SANA_I18N.ui(s) : s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const core = () => globalThis.SANA_HOMEWORK_CORE;
  const course = () => window.TARIH_COURSE;
  const read = (k, fallback) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : fallback; } catch { return fallback; } };
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const dayNow = () => window.SANA_COIN_RULES.dayKey(Date.now());
  let lessonMap = null;
  const lessons = () => lessonMap || (lessonMap = new Map(course().units.flatMap(u => u.lessons).map(l => [l.id, l])));
  const entById = id => (window.SANA_ENT_DATA?.QUESTIONS || []).find(q => q.id === id);

  /* the next lesson, or the check of a chapter whose lessons are all done */
  function nextOf(state) {
    const unit = course().planUnit(state);
    const lesson = unit.lessons.find(l => !state.completed.includes(l.id));
    return {lesson: lesson?.id || null, check: !lesson && !state.passedUnits.includes(unit.id) ? unit.id : null};
  }
  const saved = () => { const hw = read(KEY, null); return hw && hw.day === dayNow() && Array.isArray(hw.items) ? {...hw, answers: {...(hw.answers || {})}} : null; };
  /* Today's plan: the saved one, or a new one on a new day and when the personal ЕНТ plan gives something else to do.
     null while the goal or the ЕНТ plan is not known yet: «sana:authchange» or «sana:entplan» follows. */
  function today(state) {
    const plan = window.SANA_ENT_PLAN ? window.SANA_ENT_PLAN.day() : null;
    let old = saved();
    const goal = window.SANA_HOME.goal(), ent = goal === 'ent';
    if (plan === undefined || (!plan && goal === undefined)) return old;
    /* a lesson of today that is not open (route.js) gives way to the next one */
    if (old?.lesson && !old.src && !course().lessonOpen(old.lesson, state)) { replan(state); old = saved(); }
    let hw = old && (old.src || '') === core().sourceOf(plan) ? old : null;
    /* the goal is another one: a new plan with what was done today; a plan already paid stays until tomorrow */
    const changed = !!hw && !plan && !hw.paid && !!hw.review === ent;
    if (!hw || changed) {
      const next = changed && state.completed.includes(hw.lesson) ? {lesson: hw.lesson, check: null}
        : changed && hw.check && state.passedUnits.includes(hw.check) ? {lesson: null, check: hw.check} : nextOf(state);
      const known = {...old?.answers, ...plan?.answers};
      const waits = pre => id => !changed || !has(known, pre + id); // a mistake made or fixed today is not asked again today
      hw = core().build({day: dayNow(), nextLessonId: next.lesson, check: next.check, plan, ent, completed: state.completed,
        unitOfLesson: id => course().lessonLocation.get(id)?.unit.id || null,
        lessonMistakes: (window.SANA_MISTAKES?.lessonKeys() || []).filter(waits('')), entMistakes: Object.keys(read(ENT_KEY, {})).filter(waits('ent:')), termReady,
        lessons: lessons(), entQuestions: (window.SANA_ENT_DATA?.QUESTIONS || []).map(({id, era, link}) => ({id, era, link}))});
      if (changed) hw.answers = known;
      else for (const i of hw.items) if (has(known, i.key)) hw.answers[i.key] = known[i.key];
      if (plan?.read) hw.read = true;
      if (old?.paid) Object.assign(hw, {paid: true, added: old.added});
      if (old?.teacher) hw.teacher = old.teacher;
      write(KEY, hw);
    }
    /* the teacher's homework stays in the plan of the day it was done; one removed by the teacher goes away */
    const teacher = hw.teacher && teacherFind(hw.teacher) ? hw.teacher : teacherActive(state)?.id;
    if (teacher) window.SANA_ENT_PLAN?.note('teacher');
    if (teacher !== hw.teacher) { if (teacher) hw.teacher = teacher; else delete hw.teacher; write(KEY, hw); }
    return hw;
  }
  /* the student chose another track for the plan (route.js): a lesson or check of today that is not done gives way to the new one */
  function replan(state) {
    const hw = saved();
    if (!hw || hw.src || hw.paid || (hw.lesson && state.completed.includes(hw.lesson)) || (hw.check && state.passedUnits.includes(hw.check))) return;
    const {check: _, ...rest} = hw, next = nextOf(state);
    write(KEY, {...rest, lesson: next.lesson, ...(next.check ? {check: next.check} : {})});
  }
  /* A lesson closed to a guest is not a step: it opens after sign-in. Until sign-in is known it counts as open. */
  const locked = id => !!id && !!window.SANA_AUTH?.known && !!window.SANA_ACCESS && !window.SANA_ACCESS.allowed('lesson', id);
  function steps(hw, state) {
    const a = hw.teacher && teacherFind(hw.teacher);
    return core().steps(hw, {completed: state.completed, passed: state.passedUnits, locked: locked(hw.lesson),
      teacherDone: !!a && (tStatus(a, state).done || doneOnServer(a, window.SANA_CLASS.homework().mine)), mockDone: !!hw.mock && !!window.SANA_ENT_PLAN?.mockToday()});
  }
  const complete = (hw, state) => { const list = steps(hw, state); return !!list.length && list.every(s => s.done); };

  /* Claims wait until sign-in is known: before that a signed-in student would be paid into the guest wallet.
     false when the page is about to reload for the account's progress. */
  async function authReady() {
    const A = window.SANA_AUTH;
    if (!A) return true;
    await A.ready;
    return A.user ? (await A.synced) !== 'reload' : true;
  }
  let paying = null;
  /* the day's homework reward: null when it could not be claimed now (tried again next time);
     added is undefined when it had been claimed before (another device, another homework today) */
  function claimDay(day) {
    if (paying) return paying;
    paying = (async () => {
      if (!await authReady()) return null;
      const r = await window.SANA_COINS?.earn('homework', day);
      return r ? {added: r.already ? undefined : r.added} : null;
    })().finally(() => { paying = null; });
    return paying;
  }
  /* pays once when everything is done */
  async function pay(hw, state) {
    if (hw.src?.startsWith('study') && steps(hw, state).some(s => s.id === 'lesson' && s.done)) window.SANA_ENT_PLAN?.note('lesson', hw.lesson);
    if (hw.paid || !complete(hw, state) || hw.day !== dayNow()) return false;
    const r = await claimDay(hw.day);
    if (!r) return false;
    const saved = read(KEY, null);
    if (saved?.day === hw.day) write(KEY, {...saved, paid: true, added: r.added});
    hw.paid = true; hw.added = r.added;
    return true;
  }

  /* a term from the fact cards can be asked: not in English (Терең has none), the lesson is in the course and its terms were kept */
  const termLang = () => { const l = window.SANA_I18N?.lang || 'kk'; return l === 'en' ? null : l; };
  function termReady(key) {
    const m = /^term:([\w-]+):(\d{1,2})$/.exec(key), lang = termLang();
    return !!(m && lang && lessons().has(m[1]) && window.SANA_MISTAKES?.terms(m[1])?.[lang]?.[+m[2]]);
  }
  /* the question as the student sees it now; null when it is no longer in the course */
  function question(item, day) {
    if (item.kind === 'lesson') {
      const raw = lessons().get(item.ref);
      if (!raw) return null;
      const t = window.SANA_I18N?.lesson ? window.SANA_I18N.lesson(raw) : raw;
      const q = item.which === 'main' ? t : t.practice;
      if (!q?.options) return null;
      /* in the review the places change: it asks what the answer is, not where it stood */
      const options = q.options.map((o, i) => ({text: ui(o), i}));
      return {text: ui(q.question), options: item.step === 'review' ? core().shuffle(options, core().seeded(day + item.key)) : options, correct: q.correct,
        explanation: ui(q.explanation || ''), from: t.title, link: '#lesson/' + raw.id};
    }
    if (item.kind === 'term') {
      const lang = termLang(), raw = lessons().get(item.ref), terms = lang && window.SANA_MISTAKES?.terms(item.ref)?.[lang];
      const q = raw && terms && window.SANA_FORMATS_CORE?.termQuestion(terms, item.n, lang, core().seeded(day + item.key));
      if (!q) return null;
      return {...q, explanation: '', from: lessonTitle(item.ref), link: '#lesson/' + item.ref + '/cards'};
    }
    if (item.kind === 'date') return window.SANA_ENT_PLAN?.dateQuestion(item.ref, core().seeded(day + item.key)) || null;
    if (item.kind === 'custom') {
      /* the teacher's own question, in the language the teacher made it in */
      const c = item.q;
      if (!c || !Array.isArray(c.options)) return null;
      const order = core().shuffle(c.options.map((_, i) => i), core().seeded(day + item.key));
      return {text: c.q, options: order.map(i => ({text: c.options[i], i})), correct: c.answer, explanation: c.explain || '',
        from: pick('Мұғалім', 'Учитель', 'Teacher'), link: ''};
    }
    const q = entById(item.ref);
    if (!q) return null;
    const order = core().shuffle(q.a.map((_, i) => i), core().seeded(day + item.key));
    return {text: pick(...q.q), options: order.map(i => ({text: pick(...q.a[i]), i})), correct: 0,
      explanation: q.x ? pick(...q.x) : '', from: pick('ҰБТ', 'ЕНТ', 'UNT'), link: ''};
  }
  const isMistake = item => item.step === 'review' ? !!window.SANA_MISTAKES?.lessonKeys().includes(item.key) : item.kind !== 'custom' && item.kind !== 'date' && (item.kind === 'lesson' || item.kind === 'term' || Object.prototype.hasOwnProperty.call(read(ENT_KEY, {}), item.ref));

  function keep(hw, item, right) {
    hw.answers[item.key] = right;
    const saved = read(KEY, null);
    if (saved?.day === hw.day) write(KEY, {...saved, answers: {...(saved.answers || {}), [item.key]: right}});
    if (item.step === 'ent' || item.step === 'dates') window.SANA_ENT_PLAN?.note(item.step === 'ent' ? 'q' : 'd', item.ref, right);
  }
  /* what an answer does outside the homework: the mistake notebooks and the 3 coins for a fixed mistake */
  function effects(item, right, mistake) {
    if (right && mistake) { window.SANA_MISTAKES?.remove(item.key); authReady().then(ok => ok && window.SANA_COINS?.earn('mistake', item.key)); }
    if (!right && item.step === 'review') window.SANA_MISTAKES?.add(item.key);
    if (!right && item.kind === 'ent') { const all = read(ENT_KEY, {}); all[item.ref] = (Number(all[item.ref]) || 0) + 1; write(ENT_KEY, all); }
  }

  const doneLine = hw => `${pick('Бүгін орындалды', 'Сегодня выполнено', 'Done for today')} · +${hw.added ?? 15} ${pick('Сана-коин', 'Сана-коинов', 'Sana-coins')}`;
  const lockedLine = () => pick('Келесі сабақ тіркелгеннен кейін ашылады', 'Следующий урок откроется после регистрации', 'The next lesson opens after you register');
  const lessonTitle = id => { const l = lessons().get(id); return l ? (window.SANA_I18N?.lesson ? window.SANA_I18N.lesson(l) : l).title : ''; };

  /* ---------- homework from the teacher ---------- */
  const teacherStore = () => read(TEACHER_KEY, {});
  const teacherRec = id => ({answers: {}, ...(teacherStore()[id] || {})});
  function saveTeacher(id, patch) {
    const all = teacherStore();
    all[id] = {...teacherRec(id), ...patch};
    write(TEACHER_KEY, all);
  }
  const fmtDay = d => core().dayText(d, window.SANA_I18N?.lang);
  const tStatus = (a, state) => core().teacherStatus(a, teacherRec(a.id).answers, state.completed);
  const doneOnServer = (a, mine) => stageOf(a, mine?.[a.id]) === 2;
  /* the open homework from the teacher with the nearest due day; null outside a class or when all are done */
  function teacherActive(state) {
    const data = window.SANA_CLASS?.homework?.();
    if (!data || !core()?.teacherStatus) return null;
    const now = Date.now();
    return data.list.filter(a => now < core().dueEnd(a.due) + 30 * 86400e3 && !tStatus(a, state).done && !doneOnServer(a, data.mine))
      .sort((a, b) => a.due.localeCompare(b.due))[0] || null;
  }
  const teacherFind = id => window.SANA_CLASS?.homework?.()?.list.find(a => a.id === id) || null;
  /* how far the teacher's copy goes: 0 nothing, 1 the questions, 2 the questions and every lesson */
  const stageOf = (a, r) => !r ? 0 : a.lessons.every(id => (r.lessons || []).includes(id)) ? 2 : 1;
  /* Sends the result when this browser is ahead of what the teacher has (or of what is already waiting to be sent):
     the questions first, then again once the lessons are done — in either order, and again after rejoining. Then pays. */
  function teacherSync(a, state) {
    const st = tStatus(a, state), rec = teacherRec(a.id), data = window.SANA_CLASS?.homework?.();
    if (st.questionsDone && data) {
      const queued = read('sana-auth-class-hw-pending', []).find(i => i.id === a.id);
      if ((st.lessonsDone ? 2 : 1) > Math.max(stageOf(a, data.mine?.[a.id]), stageOf(a, queued?.result)))
        window.SANA_CLASS.sendHomework(a.id, {score: st.score, total: a.questions.length, wrong: st.wrong, lessons: a.lessons.filter(id => state.completed.includes(id))});
    }
    if (!st.done || rec.paid) return Promise.resolve(false);
    return claimDay(dayNow()).then(r => { if (!r) return false; saveTeacher(a.id, {paid: true, added: r.added}); return true; });
  }
  /* every homework of the class for «Менің сыныбым», the nearest due day first, the done ones last */
  function classList(state) {
    const data = window.SANA_CLASS?.homework?.();
    if (!data?.list?.length || !core()?.teacherStatus) return '';
    const rows = data.list.map(a => ({a, done: tStatus(a, state).done || doneOnServer(a, data.mine)})).sort((x, y) => x.done - y.done || (x.done ? y.a.due.localeCompare(x.a.due) : x.a.due.localeCompare(y.a.due)));
    return `<ul class="cls-mine">${rows.map(({a, done}) => { const late = !done && Date.now() > core().dueEnd(a.due); return `<li><a href="#homework/${esc(a.id)}">${window.SANA_HOME.mark(done)}<span><b>${a.lessons.map(id => esc(lessonTitle(id))).join(' · ')}</b>
      <small>${done ? pick('Орындалды', 'Сделано', 'Done') : late ? pick('Мерзімі өтті', 'Срок прошёл', 'Past due') + ': ' + fmtDay(a.due) : pick(`${fmtDay(a.due)} дейін`, `до ${fmtDay(a.due)}`, `due ${fmtDay(a.due)}`)}</small></span></a></li>`; }).join('')}</ul>`;
  }

  /* ---------- the plan: words and links of its steps ---------- */
  const dueText = a => { const late = Date.now() > core().dueEnd(a.due); return `${late ? pick('Мерзімі өтті', 'Срок прошёл', 'Past due') + ': ' : ''}${pick(`${fmtDay(a.due)} дейін`, `до ${fmtDay(a.due)}`, `due ${fmtDay(a.due)}`)}`; };
  function checkHref(id) { const C = course(), track = C.tracks.find(t => t.units.some(u => u.id === id)); return `#checkpoint/${track?.id}/${id}`; }
  const unitName = id => ui(course().units.find(u => u.id === id)?.name || '');
  function words(s, hw) {
    const a = s.id === 'teacher' ? teacherFind(hw.teacher) : null, count = `${s.n}/${s.total}`;
    return {
      teacher: () => ({title: pick('Мұғалімнің тапсырмасы', 'Задание от учителя', "Your teacher's homework"), note: a ? dueText(a) : '', href: '#homework/' + hw.teacher, go: pick('Тапсырманы орындау', 'Сделать задание', 'Do the homework')}),
      lesson: () => ({title: pick('Жаңа сабақ', 'Новый урок', 'New lesson'), note: lessonTitle(hw.lesson), href: '#lesson/' + hw.lesson, go: pick('Сабақты бастау', 'Начать урок', 'Start the lesson')}),
      check: () => ({title: pick('Деңгей сынағы', 'Проверка уровня', 'Level check'), note: unitName(hw.check), href: checkHref(hw.check), go: pick('Сынақтан өту', 'Пройти проверку', 'Take the check')}),
      fix: () => ({title: pick('Қатемен жұмыс', 'Повтор ошибок', 'Your mistakes'), note: count, href: '#homework', go: pick('Қателерді қайталау', 'Повторить ошибки', 'Practise mistakes')}),
      review: () => ({title: pick('Өткенді қайталау', 'Повторение пройденного', 'Review'), note: count, href: '#homework', go: pick('Қайталауды бастау', 'Начать повторение', 'Start the review')}),
      ent: () => ({title: pick('ҰБТ сұрақтары', 'Вопросы ЕНТ', 'UNT questions'), note: count, href: '#homework', go: pick('Сұрақтарға жауап беру', 'Ответить на вопросы', 'Answer the questions')}),
      dates: () => ({title: pick('Даталар', 'Даты', 'Dates'), note: count, href: '#homework', go: pick('Даталарды қайталау', 'Повторить даты', 'Practise dates')}),
      mock: () => ({title: pick('Сынақ тест', 'Пробный тест', 'Mock test'), note: pick('20 сұрақ', '20 вопросов', '20 questions'), href: '#homework', go: pick('Жоспарды ашу', 'Открыть план', 'Open the plan')})
    }[s.id]();
  }
  /* the main card of a student's home page: the first step that is left, then the other ones as quiet lines.
     hw null: the later files or the ЕНТ plan are on their way, the lesson is known already */
  function dayOf(hw, state) {
    hw ||= saved();
    const next = nextOf(state), plan = hw || {day: dayNow(), items: [], answers: {}, lesson: next.lesson, check: next.check};
    const list = steps(plan, state), left = list.find(s => !s.done), closed = !plan.teacher && locked(plan.lesson);
    return {plan, next, list, left, closed, done: Boolean(hw && list.length && !left)};
  }
  /* what the leopard speaks about (home.js) */
  const stepNow = (hw, state) => { const d = dayOf(hw, state); return d.closed ? 'login' : d.done || !d.left ? 'done' : d.left.id; };
  function cardHtml(hw, state) {
    const {plan, next, list, left, closed, done} = dayOf(hw, state), mark = window.SANA_HOME.mark, w = left && words(left, plan);
    const btn = (href, label, cls = '') => `<a class="hm-btn is-wide${cls}" href="${esc(href)}">${label}</a>`;
    const place = id => { const {track, unit, index} = course().lessonLocation.get(id), k = unit.lessons.findIndex(l => l.id === id) + 1, n = unit.lessons.length;
      return [ui(unit.name), pick(`${index + 1}-деңгей, ${k}-сабақ, барлығы ${n}`, `Уровень ${index + 1}, урок ${k} из ${n}`, `Level ${index + 1}, lesson ${k} of ${n}`)]; };
    const card = (label, title, note, button) => `<section class="hm-paper hm-lead"><div>${label ? `<p class="hm-label">${esc(label)}</p>` : ''}<h2>${esc(title)}</h2></div>${note ? `<p class="hm-chapter">${esc(note)}</p>` : ''}${button}</section>`;
    let top;
    if (closed) { const [unit, note] = place(plan.lesson); top = card(unit, lessonTitle(plan.lesson), note, `<p class="hw-locked">${lockedLine()}</p><button type="button" class="hm-btn is-wide" data-hm="login">${pick('Тіркелу', 'Зарегистрироваться', 'Register')}</button>`); }
    else if (done || !w) { const more = next.lesson && !locked(next.lesson) ? next.lesson : null;
      top = card('', pick('Бүгінгі жоспар орындалды', 'План на сегодня выполнен', 'Today’s plan is done'), done ? doneLine(plan) : '', (more ? btn('#lesson/' + more, pick('Тағы бір сабақ', 'Ещё один урок', 'One more lesson')) : '') + btn('#gallery', pick('Галереяны ашу', 'Открыть галерею', 'Open the gallery'), more ? ' is-quiet' : '')); }
    else if (left.id === 'lesson') { const [unit, note] = place(plan.lesson); top = card(unit, lessonTitle(plan.lesson), note, btn(w.href, w.go)); }
    else if (left.id === 'check') top = card(unitName(plan.check), w.title, pick('Деңгейдің барлық сабағы өтілді. Сынақ келесі деңгейді ашады.', 'Все уроки уровня пройдены. Проверка откроет следующий.', 'All lessons of the level are done. The check opens the next one.'), btn(w.href, w.go));
    else top = card('', w.title, left.total ? pick(`Орындалды: ${left.n}/${left.total}`, `Сделано: ${left.n} из ${left.total}`, `Done: ${left.n} of ${left.total}`) : w.note, btn(w.href, w.go));
    const others = list.filter(s => closed ? s.id !== 'lesson' : s !== left);
    return `${top}${others.length ? `<ul class="hw-plan" aria-label="${pick('Күн жоспары', 'План на день', 'Plan for today')}">${others.map(s => { const x = words(s, plan); return `<li${s.done ? ' class="is-done"' : ''}><a href="${esc(x.href)}">${mark(s.done)}<span><b>${x.title}</b><small>${esc(x.note)}</small></span></a></li>`; }).join('')}</ul>` : ''}
      ${done ? '' : `<p class="hw-reward">${pick('Бәрін орындасаң, 15 Сана-коин аласың', 'Сделай всё и получи 15 Сана-коинов', 'Do it all and get 15 Sana-coins')}</p>`}${window.SANA_HOME.guest() ? window.SANA_HOME.entHint() : ''}`;
  }
  function refreshClass() {
    const C = window.SANA_CLASS, data = C?.homework?.();
    if (data) { C.flushHomework(); if (!(Date.now() - (data.at || 0) < 5 * 60e3)) C.refreshHomework(); }
  }
  function mountCard(box, ctx) {
    if (!box || !core() || !course()) return;
    const C = window.SANA_CLASS;
    refreshClass();
    const show = hw => { box.innerHTML = cardHtml(hw, ctx.state); window.SANA_HOME.register(box); window.SANA_HOME.speak(stepNow(hw, ctx.state)); };
    const draw = () => {
      if (!box.isConnected) return;
      /* every homework of the class, not only the one on the card: lessons may have been finished after the questions */
      const list = C?.homework?.()?.list || [];
      Promise.all(list.map(x => teacherSync(x, ctx.state))).then(paid => { if (paid.some(Boolean)) draw(); });
      const hw = today(ctx.state);
      show(hw);
      if (hw) pay(hw, ctx.state).then(paid => { if (paid && box.isConnected) show(hw); });
    };
    draw();
    for (const name of ['sana:classhomework', 'sana:entplan']) {
      const again = () => { if (box.isConnected) draw(); else removeEventListener(name, again); };
      addEventListener(name, again);
    }
  }
  /* after a lesson (or the check of a level): where the rest of the plan is, '' when the lesson was not part of it or nothing is left */
  function restAfter(lessonId, state) {
    const hw = saved();
    if (!hw) return '';
    const a = hw.teacher && teacherFind(hw.teacher);
    if (a) return a.lessons.includes(lessonId) && !tStatus(a, state).done ? '#homework/' + a.id : '';
    return (hw.lesson === lessonId || hw.check === lessonId) && !complete(hw, state) ? '#homework' : '';
  }

  /* Questions one by one. task: {items, answers, seed, keep(item, right), after(), end()} — the same look for the plan and the teacher's homework. */
  function drawQuiz(quiz, task) {
    const k = task.items.findIndex(i => !Object.prototype.hasOwnProperty.call(task.answers, i.key));
    if (k < 0) {
      if (task.end) { task.end(); return; }
      const right = task.items.filter(i => task.answers[i.key] === true).length;
      quiz.innerHTML = `<p class="hw-summary">${pick('Дұрыс жауап', 'Верных ответов', 'Correct answers')}: <b>${right}/${task.items.length}</b></p>`;
      task.after();
      return;
    }
    const item = task.items[k], q = question(item, task.seed);
    if (!q) { task.keep(item, true); drawQuiz(quiz, task); return; } // gone from the course: nothing to ask
    const mine = isMistake(item);
    quiz.innerHTML = `<div class="hw-q"><div class="hw-q-meta"><span>${pick('Сұрақ', 'Вопрос', 'Question')} ${k + 1}/${task.items.length}</span>
        ${mine ? `<span class="hw-tag">${pick('Сенің қатең', 'Твоя ошибка', 'Your mistake')}</span>` : ''}<span class="hw-from">${esc(q.from)}</span></div>
      <h3>${esc(q.text)}</h3>
      <div class="hw-options">${q.options.map(o => `<button type="button" class="hw-option" data-i="${o.i}" aria-pressed="false">${esc(o.text)}</button>`).join('')}</div>
      <button type="button" class="btn" id="hw-check" disabled>${pick('Тексеру', 'Проверить', 'Check')}</button>
      <div class="hw-result" hidden></div></div>`;
    let chosen = null;
    quiz.querySelectorAll('.hw-option').forEach(b => b.onclick = () => {
      if (b.disabled) return;
      chosen = Number(b.dataset.i);
      quiz.querySelectorAll('.hw-option').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
      quiz.querySelector('#hw-check').disabled = false;
    });
    quiz.querySelector('#hw-check').onclick = () => {
      if (chosen === null) return;
      const right = chosen === q.correct;
      task.keep(item, right);
      effects(item, right, mine);
      quiz.querySelectorAll('.hw-option').forEach(o => {
        o.disabled = true;
        const i = Number(o.dataset.i);
        if (i === q.correct) o.classList.add('hw-right'); else if (i === chosen) o.classList.add('hw-wrong');
      });
      quiz.querySelector('#hw-check').remove();
      const res = quiz.querySelector('.hw-result');
      const rightText = q.options.find(o => o.i === q.correct)?.text || '';
      res.hidden = false;
      res.innerHTML = `<p class="${right ? 'hw-yes' : 'hw-no'}">${right ? `✓ ${pick('Дұрыс!', 'Верно!', 'Right!')}${mine ? pick(' +3 Сана-коин', ' +3 Сана-коина', ' +3 Sana-coins') : ''}`
        : `✗ ${pick('Дұрыс жауап', 'Верный ответ', 'The correct answer')}: <b>${esc(rightText)}</b>`}</p>
        ${q.explanation ? `<p>${esc(q.explanation)}</p>` : ''}${!right && q.link ? `<a class="text-link" href="${q.link}">${pick('Сабақты қайталау', 'Повторить урок', 'Revisit the lesson')}</a>` : ''}
        <button type="button" class="btn" id="hw-next">${k + 1 < task.items.length ? pick('Келесі', 'Дальше', 'Next') : pick('Аяқтау', 'Завершить', 'Finish')}</button>`;
      res.querySelector('#hw-next').onclick = () => drawQuiz(quiz, task);
      res.querySelector('#hw-next').focus();
      task.after();
    };
  }

  /* the goal under the plan: it decides what the plan asks. Kept in the account, so only for the signed in. */
  const GOALS = () => [['ent', pick('ҰБТ-ға дайындық', 'Подготовка к ЕНТ', 'The UNT')], ['school', pick('Мектеп сабағы', 'Уроки в школе', 'School lessons')], ['interest', pick('Өзіме қызық', 'Просто интересно', 'My own interest')]];
  const goalBlock = () => !window.SANA_AUTH?.user ? '' : `<section class="hw-goal"><h2 id="hw-goal">${pick('Мақсатың', 'Твоя цель', 'Your goal')}</h2>
    <div role="group" aria-labelledby="hw-goal">${GOALS().map(([id, name]) => `<button type="button" class="outline-btn" data-goal="${id}" aria-pressed="${id === window.SANA_HOME.goal()}">${name}</button>`).join('')}</div>
    <p class="hw-lead">${pick('ҰБТ-ға дайындалсаң, жоспарда күн сайын ҰБТ сұрақтары болады. Басқа мақсатта өткен сабақтарды қысқаша қайталайсың.', 'Если готовишься к ЕНТ, в плане каждый день вопросы ЕНТ. С другой целью ты коротко повторяешь пройденные уроки.', 'If you are preparing for the UNT, the plan has UNT questions every day. With another goal you briefly review the lessons you have done.')}</p>
    <p role="status" aria-live="polite"></p></section>`;
  async function chooseGoal(button) {
    const goal = button.dataset.goal, all = button.closest('.hw-goal');
    if (goal === window.SANA_HOME.goal()) return;
    all.querySelectorAll('button').forEach(b => { b.disabled = true; });
    const ok = await window.SANA_AUTH.setGoal(goal); // app.js has drawn the page again by now
    const now = document.querySelector('.hw-goal');
    if (!now) return;
    now.querySelectorAll('button').forEach(b => { b.disabled = false; });
    now.querySelector(`[data-goal="${goal}"]`).focus({preventScroll: true});
    now.querySelector('[role="status"]').textContent = !ok ? pick('Сақталмады. Интернетті тексеріп, қайталап көр.', 'Не сохранилось. Проверь интернет и попробуй ещё раз.', 'Not saved. Check your connection and try again.')
      : saved()?.paid ? pick('Дайын. Бүгінгі жоспар орындалған, жаңасы ертең болады.', 'Готово. Сегодняшний план уже выполнен, новый будет завтра.', 'Done. Today’s plan is finished, the new one comes tomorrow.')
      : pick('Дайын. Жоспар жаңарды.', 'Готово. План обновился.', 'Done. The plan has changed.');
  }

  const PLAN = () => pick('Күн жоспары', 'План на день', 'Plan for today');
  function renderTeacher(id, ctx) {
    const {state, crumbs, ic} = ctx;
    const main = document.getElementById('main');
    const title = pick('Мұғалімнің тапсырмасы', 'Задание от учителя', "Your teacher's homework");
    const a = teacherFind(id);
    if (!a) {
      main.innerHTML = `<div class="shell inner hw-page" data-i18n-skip>${crumbs([[PLAN(), '#homework'], [title]])}<h1 class="page-title">${title}</h1>
        <p class="hw-lead">${pick('Тапсырма табылмады: мұғалім оны өшірген болуы мүмкін.', 'Задание не найдено: возможно, учитель его удалил.', 'Homework not found: your teacher may have removed it.')}</p>
        <a class="btn" href="#homework">${PLAN()}</a></div>`;
      /* the class's list may still be loading (or older than the link): show it as soon as it arrives */
      if (window.SANA_CLASS?.joined()) {
        const again = () => { if (teacherFind(id) && location.hash === '#homework/' + id) dispatchEvent(new HashChangeEvent('hashchange')); };
        addEventListener('sana:classhomework', again, {once: true});
        window.SANA_CLASS.refreshHomework();
      }
      return {title};
    }
    /* the homework a student has opened is the one in today's plan, also when it is not the nearest */
    const plan = today(state);
    if (plan && plan.teacher !== a.id && !tStatus(a, state).done && !steps(plan, state).some(s => s.id === 'teacher' && s.done)) write(KEY, {...plan, teacher: a.id});
    const cls = read('sana-auth-class', {});
    const late = Date.now() > core().dueEnd(a.due);
    const lessonsHtml = () => a.lessons.map(lid => {
      const ok = state.completed.includes(lid);
      return `<li class="${ok ? 'hw-ok' : ''}"><span class="hw-mark${ok ? ' hw-ok' : ''}" aria-hidden="true">${ok ? '✓' : '○'}</span><a class="hw-lesson" href="#lesson/${esc(lid)}">${esc(lessonTitle(lid) || lid)}</a></li>`;
    }).join('');
    main.innerHTML = `<div class="shell inner hw-page" data-i18n-skip>${crumbs([[PLAN(), '#homework'], [title]])}
      <div class="eyebrow">${ic('people')} ${pick('Мұғалімнен', 'От учителя', 'From your teacher')}${cls.className ? ' · ' + esc(cls.className) : ''}${cls.teacher ? ' · ' + esc(cls.teacher) : ''}</div>
      <h1 class="page-title">${title}</h1>
      <p class="hw-due${late ? ' hw-late' : ''}">${late ? pick('Мерзімі өтті', 'Срок прошёл', 'Past due') + ': ' : ''}${pick(`${fmtDay(a.due)} дейін`, `до ${fmtDay(a.due)}`, `due ${fmtDay(a.due)}`)}</p>
      <p class="hw-lead">${pick('Сабақтарды оқып, сұрақтарға жауап бер. Нәтиже мұғалімге өзі жіберіледі. Орындасаң — 15 Сана-коин.',
        'Прочитай уроки и ответь на вопросы. Результат сам уйдёт учителю. За выполнение — 15 Сана-коинов.',
        'Read the lessons and answer the questions. Your result goes to your teacher by itself. Finish it for 15 Sana-coins.')}</p>
      <ol class="hw-steps">
        <li class="hw-step${tStatus(a, state).lessonsDone ? ' hw-step-done' : ''}" id="hw-step-lesson"><h2>${pick('Сабақтар', 'Уроки', 'Lessons')}</h2><ul class="hw-lessons">${lessonsHtml()}</ul></li>
        <li class="hw-step" id="hw-step-quiz"><h2>${pick('Сұрақтар', 'Вопросы', 'Questions')}</h2><div id="hw-quiz"></div></li>
      </ol>
      <p class="hw-status" id="hw-status" role="status" aria-live="polite"></p></div>`;
    const status = main.querySelector('#hw-status');
    const show = () => {
      const st = tStatus(a, state), rec = teacherRec(a.id);
      status.textContent = st.done ? `${pick('Орындалды, нәтиже мұғалімге жіберілді', 'Выполнено, результат отправлен учителю', 'Done, your result went to your teacher')}${rec.paid ? ` · +${rec.added ?? 15} Сана-коин` : ''}`
        : st.questionsDone ? pick('Сұрақтар дайын, нәтиже мұғалімге жіберілді. Енді сабақтарды аяқта.', 'Вопросы готовы, результат отправлен учителю. Осталось пройти уроки.', 'Questions done and sent to your teacher. Now finish the lessons.') : '';
    };
    const answers = {...teacherRec(a.id).answers};
    drawQuiz(main.querySelector('#hw-quiz'), {
      items: core().teacherItems(a), answers, seed: a.id,
      keep: (item, right) => { answers[item.key] = right; saveTeacher(a.id, {answers: {...teacherRec(a.id).answers, [item.key]: right}}); },
      after: () => { show(); teacherSync(a, state).then(paid => { if (paid && main.contains(status)) show(); }); }
    });
    return {title};
  }

  function render(id, ctx) {
    if (id) return renderTeacher(id, ctx);
    const {state, crumbs} = ctx, main = document.getElementById('main'), title = PLAN();
    let hw = null, alive = true;
    main.innerHTML = `<div class="shell inner hw-page" data-i18n-skip>${crumbs([[title]])}<h1 class="page-title">${title}</h1>
      <div id="hw-body"><p class="hw-lead">${pick('Жүктеліп жатыр…', 'Загрузка…', 'Loading…')}</p></div><p class="hw-status" id="hw-status" role="status" aria-live="polite"></p></div>`;
    const body = main.querySelector('#hw-body'), status = main.querySelector('#hw-status');
    const answers = n => `<p class="hw-summary">✓ ${pick('Дұрыс жауап', 'Верных ответов', 'Correct answers')}: <b>${n}</b></p>`;
    const finished = text => `<p class="hw-summary">✓ ${text}</p>`;

    /* the inside of a step; the first question step with something left to answer gets the quiz */
    function inside(s, open) {
      const x = words(s, hw);
      if (s.id === 'teacher') return `<a class="hw-lesson" href="${esc(x.href)}">${esc(teacherFind(hw.teacher).lessons.map(lessonTitle).join(' · ') || x.title)}</a>
        ${s.done ? finished(pick('Орындалды', 'Сделано', 'Done')) : `<p>${esc(x.note)}. ${pick('Нәтижені мұғалім көреді.', 'Результат увидит учитель.', 'Your teacher will see the result.')}</p><a class="btn" href="${esc(x.href)}">${x.go}</a>`}`;
      if (s.id === 'lesson') return `<a class="hw-lesson" href="${esc(x.href)}">${esc(x.note)}</a>${s.done ? finished(pick('Сабақ аяқталды', 'Урок пройден', 'Lesson finished'))
        : hw.again ? `<p>${pick('Бұл сабақты бұрын өткенсің. Қайта оқып шық, сосын белгіле.', 'Этот урок ты уже проходил(а). Прочитай ещё раз и отметь.', 'You have done this lesson before. Read it again, then tick it.')}</p><button type="button" class="outline-btn" data-hw="read">${pick('Оқыдым', 'Прочитал(а)', 'I read it')}</button>`
        : `<p>${pick('Сабақты оқып, екі тапсырманы орында.', 'Прочитай урок и выполни два задания.', 'Read the lesson and do its two tasks.')}</p><a class="btn" href="${esc(x.href)}">${x.go}</a>`}`;
      if (s.id === 'check') return `<a class="hw-lesson" href="${esc(x.href)}">${esc(x.note)}</a>${s.done ? finished(pick('Деңгей өтілді', 'Уровень пройден', 'Level passed'))
        : `<p>${pick('Деңгейдің барлық сабағы өтілді. Сұрақтардың 70 пайызына дұрыс жауап берсең, келесі деңгей ашылады.', 'Все уроки уровня пройдены. Ответь верно на 70% вопросов, и откроется следующий уровень.', 'All lessons of the level are done. Get 70% right to open the next one.')}</p><a class="btn" href="${esc(x.href)}">${x.go}</a>`}`;
      if (s.id === 'mock') return s.done ? finished(pick('Тест тапсырылды', 'Тест пройден', 'Test taken')) : `<p>${pick('20 сұрақ, шамамен 25 минут. Нәтижесіне қарай ҰБТ жоспары құрылады.', '20 вопросов, около 25 минут. По результату строится план к ЕНТ.', '20 questions, about 25 minutes. The UNT plan is built from the result.')}</p>
        <button type="button" class="btn" data-hw="mock">${pick('Тестті бастау', 'Начать тест', 'Start the test')}</button>`;
      if (s.done) return answers(`${s.right}/${s.total}`);
      return open ? '<div id="hw-quiz"></div>' : `<p>${pick('Сұрақтар', 'Вопросов', 'Questions')}: ${s.total}</p>`;
    }
    function draw(moved) {
      if (!alive || !body.isConnected) return;
      hw = today(state);
      if (!hw) return; // the ЕНТ plan is on its way
      const plan = window.SANA_ENT_PLAN?.day(), list = steps(hw, state), open = list.find(s => s.total && !s.done);
      const more = hw.teacher && list[0].done && teacherActive(state);
      body.innerHTML = `<p class="hw-lead">${pick('Бүкіл жоспар үшін 15 Сана-коин, әр түзетілген қате үшін 3.', 'За весь план 15 Сана-коинов, за исправленную ошибку 3.', 'The whole plan gives 15 Sana-coins, a fixed mistake 3.')}</p>
        ${plan ? `<p class="hw-lead">${pick(`ҰБТ-ға <b>${plan.left}</b> күн қалды.`, `До ЕНТ осталось дней: <b>${plan.left}</b>.`, `<b>${plan.left}</b> days to the UNT.`)}${plan.eraName ? ` ${pick('Бүгінгі кезең', 'Сегодня период', 'Period of the day')}: ${esc(plan.eraName)}.` : ''}</p><p class="hw-lead"><a class="text-link" href="#ent-plan">${pick('Прогресс пен баптау', 'Прогресс и настройки', 'Progress and settings')}</a></p>` : ''}
        <ol class="hw-steps">${list.map(s => `<li class="hw-step${s.done ? ' hw-step-done' : ''}" id="hw-step-${s.id}"><h2 tabindex="-1">${words(s, hw).title}</h2>${inside(s, s === open)}</li>`).join('')}</ol>
        ${!hw.teacher && locked(hw.lesson) ? `<p class="hw-locked">${lockedLine()}</p>` : ''}
        ${more ? `<p class="hw-more"><a class="text-link" href="#homework/${esc(more.id)}">${pick('Мұғалімнің тағы бір тапсырмасы', 'Ещё одно задание от учителя', 'Another homework from your teacher')}: ${esc(dueText(more))}</a></p>` : ''}${plan ? '' : goalBlock()}`;
      const showStatus = () => { const rest = steps(hw, state).filter(s => !s.done); status.textContent = !rest.length ? (hw.paid ? doneLine(hw) : pick('Орындалды', 'Выполнено', 'Done'))
        : rest.every(s => !s.total) ? pick('Сұрақтар дайын. Қалғаны', 'Вопросы готовы. Осталось', 'Questions done. Still to do') + ': ' + rest.map(s => words(s, hw).title.toLowerCase()).join(', ') + '.' : ''; };
      const after = () => { showStatus(); pay(hw, state).then(paid => { if (paid && alive) showStatus(); }); };
      const quiz = body.querySelector('#hw-quiz');
      if (quiz) drawQuiz(quiz, {items: hw.items.filter(i => core().stepOf(i) === open.id), answers: hw.answers, seed: hw.day, keep: (item, right) => keep(hw, item, right), after, end: () => draw(true)});
      after();
      if (moved) { const h = body.querySelector('.hw-step:not(.hw-step-done) h2'); if (h) { h.focus({preventScroll: true}); h.closest('.hw-step').scrollIntoView({block: 'nearest'}); } }
    }
    const onClick = e => {
      const goal = e.target.closest('[data-goal]');
      if (goal) { chooseGoal(goal); return; }
      const act = e.target.closest('[data-hw]')?.dataset.hw;
      if (act === 'read') { write(KEY, {...saved(), read: true}); draw(true); }
      else if (act === 'mock') { if (window.SANA_ENT?.start) window.SANA_ENT.start(); else location.hash = '#ent/test'; }
      else if (hw?.deep && e.target.closest('#hw-step-lesson a')) window.SANA_DEEP?.setMode('deep');
    };
    const onPlan = () => draw(), onList = () => { const before = hw?.teacher; if (hw && (teacherFind(before) ? before : teacherActive(state)?.id) !== before) draw(); };
    body.addEventListener('click', onClick);
    addEventListener('sana:entplan', onPlan);
    addEventListener('sana:classhomework', onList);
    refreshClass();
    draw();
    return {title, dispose: () => { alive = false; removeEventListener('sana:entplan', onPlan); removeEventListener('sana:classhomework', onList); }};
  }

  window.TARIH_PLAY?.register('homework', {nav: 'home', render});
  window.SANA_HOMEWORK = {today, replan, cardHtml, stepNow, mountCard, classList, restAfter};
})();
