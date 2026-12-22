'use strict';
/* «Бүгінгі тапсырма» — the daily homework from the site: the next lesson and five review questions,
   the student's own mistakes first. A card on the home page and the #homework page.
   A student in a class sees the teacher's homework instead (#homework/<id>) while one is open; its result goes
   to the teacher through class.js. Done → 15 Sana-coins once a day, whichever homework it was;
   a fixed mistake → 3 (the rules live in coin-rules.js). */
(() => {
  const KEY = 'sana-homework-v1', ENT_KEY = 'sana-ent-mistakes', TEACHER_KEY = 'sana-class-homework-v1';
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const ui = s => (window.SANA_I18N?.ui ? window.SANA_I18N.ui(s) : s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const core = () => globalThis.SANA_HOMEWORK_CORE;
  const course = () => window.TARIH_COURSE;
  const read = (k, fallback) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : fallback; } catch { return fallback; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const dayNow = () => window.SANA_COIN_RULES.dayKey(Date.now());
  let lessonMap = null;
  const lessons = () => lessonMap || (lessonMap = new Map(course().units.flatMap(u => u.lessons).map(l => [l.id, l])));
  const entById = id => (window.SANA_ENT_DATA?.QUESTIONS || []).find(q => q.id === id);

  function nextOf(state) {
    const track = course().tracks.find(t => t.id === state.lastTrack) || course().tracks[0];
    return course().nextIn(track, state);
  }
  /* today's homework: the saved one when it is from today, otherwise a new one */
  function today(state, nextLesson) {
    const day = dayNow(), saved = read(KEY, null);
    if (saved && saved.day === day && Array.isArray(saved.items)) return {...saved, answers: {...(saved.answers || {})}};
    const next = nextLesson || nextOf(state);
    const fresh = next && !state.completed.includes(next.id) ? next.id : null; // all finished, or a level test is next
    const hw = core().build({day, nextLessonId: fresh, lessonLocked: false, completed: state.completed,
      unitOfLesson: id => course().lessonLocation.get(id)?.unit.id || null,
      lessonMistakes: window.SANA_MISTAKES?.lessonKeys() || [], entMistakes: Object.keys(read(ENT_KEY, {})), termReady,
      lessons: lessons(), entQuestions: (window.SANA_ENT_DATA?.QUESTIONS || []).map(({id, era}) => ({id, era}))});
    write(KEY, hw);
    return hw;
  }
  /* A lesson closed to a guest is not a step: it opens after sign-in. Until sign-in is known it counts as open. */
  const locked = id => !!id && !!window.SANA_AUTH?.known && !!window.SANA_ACCESS && !window.SANA_ACCESS.allowed('lesson', id);
  const progress = (hw, state) => core().status(locked(hw.lesson) ? {...hw, lesson: null} : hw, state.completed);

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
    if (hw.paid || !progress(hw, state).done || hw.day !== dayNow()) return false;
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
      return {text: ui(q.question), options: q.options.map((o, i) => ({text: ui(o), i})), correct: q.correct,
        explanation: ui(q.explanation || ''), from: t.title, link: '#lesson/' + raw.id};
    }
    if (item.kind === 'term') {
      const lang = termLang(), raw = lessons().get(item.ref), terms = lang && window.SANA_MISTAKES?.terms(item.ref)?.[lang];
      const q = raw && terms && window.SANA_FORMATS_CORE?.termQuestion(terms, item.n, lang, core().seeded(day + item.key));
      if (!q) return null;
      return {...q, explanation: '', from: lessonTitle(item.ref), link: '#lesson/' + item.ref + '/cards'};
    }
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
  const isMistake = item => item.kind !== 'custom' && (item.kind === 'lesson' || item.kind === 'term' || Object.prototype.hasOwnProperty.call(read(ENT_KEY, {}), item.ref));

  function keep(hw, item, right) {
    hw.answers[item.key] = right;
    const saved = read(KEY, null);
    if (saved?.day === hw.day) write(KEY, {...saved, answers: {...(saved.answers || {}), [item.key]: right}});
  }
  /* what an answer does outside the homework: the mistake notebooks and the 3 coins for a fixed mistake */
  function effects(item, right, mistake) {
    if (right && mistake) { window.SANA_MISTAKES?.remove(item.key); authReady().then(ok => ok && window.SANA_COINS?.earn('mistake', item.key)); }
    if (!right && item.kind === 'ent') { const all = read(ENT_KEY, {}); all[item.ref] = (Number(all[item.ref]) || 0) + 1; write(ENT_KEY, all); }
  }

  const answered = hw => hw.items.filter(i => Object.prototype.hasOwnProperty.call(hw.answers, i.key)).length;
  const doneLine = hw => `${pick('Бүгін орындалды', 'Сегодня выполнено', 'Done for today')} · +${hw.added ?? 15} Сана-коин`;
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
  function teacherCardHtml(a, state) {
    const st = tStatus(a, state), rec = teacherRec(a.id), cls = read('sana-auth-class', {});
    const n = a.questions.filter(id => Object.prototype.hasOwnProperty.call(rec.answers, core().keyOf(a, id))).length;
    const lessonsDone = a.lessons.filter(id => state.completed.includes(id)).length;
    const mark = window.SANA_HOME.mark;
    const late = Date.now() > core().dueEnd(a.due);
    return `<section class="hw-card hw-card-teacher" aria-labelledby="hw-card-title">
      <div class="hw-card-text">
        <h2 id="hw-card-title">${pick('Мұғалімнің тапсырмасы', 'Задание от учителя', "Your teacher's homework")}</h2>
        <p class="hw-due${late ? ' hw-late' : ''}">${cls?.className ? esc(cls.className) + ', ' : ''}${late ? pick('Мерзімі өтті', 'Срок прошёл', 'Past due') + ': ' : ''}${pick(`${fmtDay(a.due)} дейін`, `до ${fmtDay(a.due)}`, `due ${fmtDay(a.due)}`)}</p>
        <ul class="hw-card-steps">
          <li>${mark(st.lessonsDone)}${pick('Сабақтар', 'Уроки', 'Lessons')}: ${lessonsDone}/${a.lessons.length}</li>
          <li>${mark(st.questionsDone)}${pick('Сұрақтар', 'Вопросы', 'Questions')}: ${n}/${a.questions.length}</li>
        </ul></div>
      <div class="hw-card-action"><a class="btn" href="#homework/${esc(a.id)}">${n || lessonsDone ? pick('Жалғастыру', 'Продолжить', 'Continue') : pick('Бастау', 'Начать', 'Start')}</a></div>
    </section>`;
  }

  /* every homework of the class for «Менің сыныбым», the nearest due day first, the done ones last */
  function classList(state) {
    const data = window.SANA_CLASS?.homework?.();
    if (!data?.list?.length || !core()?.teacherStatus) return '';
    const rows = data.list.map(a => ({a, done: tStatus(a, state).done || doneOnServer(a, data.mine)})).sort((x, y) => x.done - y.done || (x.done ? y.a.due.localeCompare(x.a.due) : x.a.due.localeCompare(y.a.due)));
    return `<ul class="cls-mine">${rows.map(({a, done}) => { const late = !done && Date.now() > core().dueEnd(a.due); return `<li><a href="#homework/${esc(a.id)}">${window.SANA_HOME.mark(done)}<span><b>${a.lessons.map(id => esc(lessonTitle(id))).join(' · ')}</b>
      <small>${done ? pick('Орындалды', 'Сделано', 'Done') : late ? pick('Мерзімі өтті', 'Срок прошёл', 'Past due') + ': ' + fmtDay(a.due) : pick(`${fmtDay(a.due)} дейін`, `до ${fmtDay(a.due)}`, `due ${fmtDay(a.due)}`)}</small></span></a></li>`; }).join('')}</ul>`;
  }
  function cardHtml(hw, state) {
    const p = progress(hw, state), n = answered(hw), closed = locked(hw.lesson);
    const mark = window.SANA_HOME.mark;
    return `<section class="hw-card${p.done ? ' hw-card-done' : ''}" aria-labelledby="hw-card-title">
      <div class="hw-card-text">
        <h2 id="hw-card-title">${pick('Бүгінгі тапсырма', 'На сегодня', 'For today')}</h2>
        ${p.done ? '' : `<p class="hw-due">${pick('Орындасаң, 15 Сана-коин аласың', 'Сделай всё и получи 15 Сана-коинов', 'Do it all and get 15 Sana-coins')}</p>`}
        <ul class="hw-card-steps">
          ${hw.lesson && !closed ? `<li>${mark(p.lessonDone)}${pick('Жаңа сабақ', 'Новый урок', 'New lesson')}: ${esc(lessonTitle(hw.lesson))}</li>` : ''}
          <li>${mark(p.questionsDone)}${pick('Қайталау', 'Вопросы на повторение', 'Review questions')}: ${n}/${hw.items.length}</li>
        </ul>
        ${closed ? `<p class="hw-locked">${lockedLine()}</p>` : ''}</div>
      <div class="hw-card-action">${p.done && hw.paid ? `<p class="hw-done">${doneLine(hw)}</p>` : ''}
        <a class="${p.done ? 'outline-btn' : 'btn'}" href="#homework">${p.done ? pick('Қарау', 'Посмотреть', 'View')
          : n || p.lessonDone && hw.lesson ? pick('Жалғастыру', 'Продолжить', 'Continue') : pick('Бастау', 'Начать', 'Start')}</a></div>
    </section>`;
  }
  function mountCard(box, ctx, nextLesson) {
    if (!box || !core() || !course()) return;
    const C = window.SANA_CLASS, data = C?.homework?.();
    if (data) { C.flushHomework(); if (!(Date.now() - (data.at || 0) < 5 * 60e3)) C.refreshHomework(); }
    const draw = () => {
      if (!box.isConnected) return;
      /* every homework of the class, not only the one on the card: lessons may have been finished after the questions */
      const list = C?.homework?.()?.list || [];
      Promise.all(list.map(x => teacherSync(x, ctx.state))).then(paid => { if (paid.some(Boolean)) draw(); });
      const a = teacherActive(ctx.state);
      if (a) { box.innerHTML = teacherCardHtml(a, ctx.state); return; }
      const hw = today(ctx.state, nextLesson);
      box.innerHTML = cardHtml(hw, ctx.state);
      pay(hw, ctx.state).then(paid => { if (paid && box.isConnected) box.innerHTML = cardHtml(hw, ctx.state); });
    };
    draw();
    const onList = () => { if (box.isConnected) draw(); else removeEventListener('sana:classhomework', onList); };
    addEventListener('sana:classhomework', onList);
  }

  /* Questions one by one. task: {items, answers, seed, keep(item, right), after()} — the same look for both homeworks. */
  function drawQuiz(quiz, task) {
    const k = task.items.findIndex(i => !Object.prototype.hasOwnProperty.call(task.answers, i.key));
    if (k < 0) {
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
      res.innerHTML = `<p class="${right ? 'hw-yes' : 'hw-no'}">${right ? `✓ ${pick('Дұрыс!', 'Верно!', 'Right!')}${mine ? ' +3 Сана-коин' : ''}`
        : `✗ ${pick('Дұрыс жауап', 'Верный ответ', 'The correct answer')}: <b>${esc(rightText)}</b>`}</p>
        ${q.explanation ? `<p>${esc(q.explanation)}</p>` : ''}${!right && q.link ? `<a class="text-link" href="${q.link}">${pick('Сабақты қайталау', 'Повторить урок', 'Revisit the lesson')}</a>` : ''}
        <button type="button" class="btn" id="hw-next">${k + 1 < task.items.length ? pick('Келесі', 'Дальше', 'Next') : pick('Аяқтау', 'Завершить', 'Finish')}</button>`;
      res.querySelector('#hw-next').onclick = () => drawQuiz(quiz, task);
      res.querySelector('#hw-next').focus();
      task.after();
    };
  }

  function renderTeacher(id, ctx) {
    const {state, crumbs, ic} = ctx;
    const main = document.getElementById('main');
    const title = pick('Мұғалімнің тапсырмасы', 'Задание от учителя', "Your teacher's homework");
    const a = teacherFind(id);
    if (!a) {
      main.innerHTML = `<div class="shell inner hw-page" data-i18n-skip>${crumbs([[title]])}<h1 class="page-title">${title}</h1>
        <p class="hw-lead">${pick('Тапсырма табылмады: мұғалім оны өшірген болуы мүмкін.', 'Задание не найдено: возможно, учитель его удалил.', 'Homework not found: your teacher may have removed it.')}</p>
        <a class="btn" href="#homework">${pick('Бүгінгі тапсырма', 'Задание на сегодня', "Today's homework")}</a></div>`;
      /* the class's list may still be loading (or older than the link): show it as soon as it arrives */
      if (window.SANA_CLASS?.joined()) {
        const again = () => { if (teacherFind(id) && location.hash === '#homework/' + id) dispatchEvent(new HashChangeEvent('hashchange')); };
        addEventListener('sana:classhomework', again, {once: true});
        window.SANA_CLASS.refreshHomework();
      }
      return {title};
    }
    const cls = read('sana-auth-class', {});
    const late = Date.now() > core().dueEnd(a.due);
    const lessonsHtml = () => a.lessons.map(lid => {
      const ok = state.completed.includes(lid);
      return `<li class="${ok ? 'hw-ok' : ''}"><span class="hw-mark${ok ? ' hw-ok' : ''}" aria-hidden="true">${ok ? '✓' : '○'}</span><a class="hw-lesson" href="#lesson/${esc(lid)}">${esc(lessonTitle(lid) || lid)}</a></li>`;
    }).join('');
    main.innerHTML = `<div class="shell inner hw-page" data-i18n-skip>${crumbs([[title]])}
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
    const {state, crumbs, ic} = ctx;
    const main = document.getElementById('main');
    const title = pick('Бүгінгі тапсырма', 'Задание на сегодня', "Today's homework");
    const hw = today(state);
    const closed = locked(hw.lesson), lessonDone = progress(hw, state).lessonDone;
    main.innerHTML = `<div class="shell inner hw-page" data-i18n-skip>${crumbs([[title]])}
      <div class="eyebrow">${ic('book')} ${pick('Күн сайын', 'Каждый день', 'Every day')}</div><h1 class="page-title">${title}</h1>
      <p class="hw-lead">${pick('Бір жаңа сабақ және бес қайталау сұрағы — алдымен өз қателерің. Орындасаң — 15 Сана-коин, түзетілген әр қате үшін тағы 3.',
        'Один новый урок и пять вопросов на повтор — сначала твои ошибки. За выполнение — 15 Сана-коинов, за каждую исправленную ошибку ещё 3.',
        'One new lesson and five review questions, your own mistakes first. Finish it for 15 Sana-coins, plus 3 for every mistake you fix.')}</p>
      <ol class="hw-steps">
        ${hw.lesson ? `<li class="hw-step${lessonDone && !closed ? ' hw-step-done' : ''}" id="hw-step-lesson"><h2>${pick('Жаңа сабақ', 'Новый урок', 'New lesson')}</h2>
          ${closed ? `<p class="hw-locked">${lockedLine()}</p>`
            : `<a class="hw-lesson" href="#lesson/${esc(hw.lesson)}">${esc(lessonTitle(hw.lesson))}</a>
               <p>${lessonDone ? `✓ ${pick('Сабақ аяқталды', 'Урок пройден', 'Lesson finished')}` : pick('Сабақты оқып, екі тапсырманы орында.', 'Прочитай урок и выполни два задания.', 'Read the lesson and do its two tasks.')}</p>`}</li>` : ''}
        <li class="hw-step" id="hw-step-quiz"><h2>${pick('Қайталау', 'Повтор', 'Review')}</h2><div id="hw-quiz"></div></li>
      </ol>
      <p class="hw-status" id="hw-status" role="status" aria-live="polite"></p></div>`;
    const status = main.querySelector('#hw-status');
    const showStatus = () => {
      const p = progress(hw, state);
      status.textContent = p.done ? (hw.paid ? doneLine(hw) : pick('Орындалды', 'Выполнено', 'Done'))
        : p.questionsDone ? pick('Сұрақтар дайын. Енді сабақты аяқта.', 'Вопросы готовы. Осталось пройти урок.', 'Questions done. Now finish the lesson.') : '';
    };
    drawQuiz(main.querySelector('#hw-quiz'), {items: hw.items, answers: hw.answers, seed: hw.day, keep: (item, right) => keep(hw, item, right),
      after: () => { showStatus(); pay(hw, state).then(paid => { if (paid && main.contains(status)) showStatus(); }); }});
    return {title};
  }

  window.TARIH_PLAY?.register('homework', {nav: 'home', render});
  window.SANA_HOMEWORK = {today, mountCard, classList, active: state => teacherActive(state)?.id || null};
})();
