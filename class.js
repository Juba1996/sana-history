'use strict';

/* Teacher and student mode.
   Student: joins a class with the teacher's code and a name (no account needed); UNT mock-test results are sent
   to the teacher. The membership token stays in this browser only (the sana-auth- prefix is never synced).
   Teacher: signs in with Google, creates classes and sees each student's results, the class's weak periods and
   the questions the class gets wrong most often. Route: #class (list) and #class/CODE (one class). */
(() => {
  const P = window.TARIH_PLAY;
  if (!P) return;
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const p = arr => pick(...arr);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const KEY = 'sana-auth-class', PENDING = 'sana-auth-class-pending';
  /* homework from the teacher: the class's list as last seen, and results still to be sent (both stay in this browser) */
  const HW_KEY = 'sana-auth-class-hw', HW_PENDING = 'sana-auth-class-hw-pending';
  const read = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } };
  const write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const member = () => read(KEY, null);
  const api = async (path, method = 'GET', body) => {
    const r = await fetch('/api/class' + path, {method, credentials: 'same-origin', headers: body ? {'content-type': 'application/json'} : {}, body: body ? JSON.stringify(body) : undefined});
    let data = null; try { data = await r.json(); } catch {}
    return {status: r.status, ok: r.ok, data: data || {}};
  };
  const rerender = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
  /* the browser has no Kazakh month names, so the day is written by homework-core.js when it is there */
  const fmtDate = t => globalThis.SANA_HOMEWORK_CORE?.dayText
    ? globalThis.SANA_HOMEWORK_CORE.dayText(new Date(t + 5 * 3600e3).toISOString().slice(0, 10), window.SANA_I18N?.lang)
    : new Date(t).toLocaleDateString({kk: 'kk-KZ', ru: 'ru-RU', en: 'en-GB'}[window.SANA_I18N?.lang] || 'ru-RU', {day: 'numeric', month: 'short'});
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

  /* ---------- student ---------- */
  async function flush() {
    const m = member(), queue = read(PENDING, []);
    if (!m || !queue.length) return;
    const rest = [];
    for (const result of queue) {
      try {
        const r = await api(`/${m.code}/result`, 'POST', {studentId: m.studentId, token: m.token, result});
        if (r.status === 403) { write(KEY, null); write(PENDING, null); return; }
        if (!r.ok && r.status !== 400) rest.push(result);
      } catch { rest.push(result); }
    }
    write(PENDING, rest.length ? rest.slice(-20) : null);
  }
  /* ---------- student: homework from the teacher ---------- */
  function homework() {
    const m = member(), data = read(HW_KEY, null);
    return m && data && data.code === m.code && Array.isArray(data.list) ? data : null;
  }
  function forget() { write(KEY, null); write(PENDING, null); write(HW_KEY, null); write(HW_PENDING, null); }
  async function refreshHomework() {
    const m = member();
    if (!m) return;
    try {
      const r = await api(`/${m.code}/me`, 'POST', {studentId: m.studentId, token: m.token});
      /* 403: removed from the class; 404: the teacher deleted the class */
      if (r.status === 403 || r.status === 404) { forget(); window.dispatchEvent(new CustomEvent('sana:classhomework')); return; }
      if (!r.ok) return;
      write(HW_KEY, {code: m.code, at: Date.now(), list: Array.isArray(r.data.homework) ? r.data.homework : [], mine: r.data.mine || {},
        daybattles: Array.isArray(r.data.daybattles) ? r.data.daybattles : [], battles: r.data.battles || {}, live: r.data.live === true});
      window.dispatchEvent(new CustomEvent('sana:classhomework'));
    } catch {}
  }
  let sending = null;
  async function flushHomework() {
    if (sending) return sending;
    sending = (async () => {
      const m = member(), queue = read(HW_PENDING, []);
      if (!m || !queue.length) return;
      const settled = new Set(); // sent, or refused for good (the homework was removed or the result is not valid)
      for (const item of queue) {
        try {
          const r = await api(`/${m.code}/homework/${item.id}/result`, 'POST', {studentId: m.studentId, token: m.token, result: item.result});
          if (r.status === 403) { forget(); return; }
          if (r.ok || r.status === 400 || r.status === 404) {
            settled.add(JSON.stringify(item));
            /* remember what the teacher now has (a refused result too), so it is not sent again before the next refresh */
            const data = read(HW_KEY, null);
            if (data && data.code === m.code) { data.mine = {...(data.mine || {}), [item.id]: {first: data.mine?.[item.id]?.first || Date.now(), t: Date.now(), ...item.result}}; write(HW_KEY, data); }
          }
        } catch {}
      }
      /* results queued while sending stay for the next time */
      const left = read(HW_PENDING, []).filter(i => !settled.has(JSON.stringify(i)));
      write(HW_PENDING, left.length ? left.slice(-20) : null);
    })().finally(() => { sending = null; });
    return sending;
  }
  /* «Күн сайысы» (battle.js): the class's daily battles and this student's results, as last seen */
  function battles() {
    const data = homework();
    return data ? {list: Array.isArray(data.daybattles) ? data.daybattles : [], mine: data.battles || {}, live: data.live === true} : null;
  }
  function markBattle(id, result) {
    const data = homework();
    if (data) { data.battles = {...(data.battles || {}), [id]: result}; write(HW_KEY, data); window.dispatchEvent(new CustomEvent('sana:classhomework')); }
  }
  function sendHomework(id, result) {
    if (!member()) return;
    write(HW_PENDING, [...read(HW_PENDING, []).filter(i => i.id !== id), {id, result}]);
    /* a send already on its way took its list before this result: go again once it is over */
    return sending ? sending.then(() => flushHomework()) : flushHomework();
  }

  function submit(result) {
    if (!member()) return;
    write(PENDING, [...read(PENDING, []), result]);
    flush();
  }
  /* a tick under every join form: a child's name and results go to the teacher (#privacy) */
  const agree = () => `<label class="cls-agree"><input type="checkbox" name="agree" required><span>${pick('Атым мен нәтижелерім мұғалімге көрінетініне келісемін. 18-ге толмасам, ата-анам да келісті.', 'Согласен, что учитель увидит моё имя и результаты. Если мне нет 18, родители тоже согласны.', 'I agree that the teacher sees my name and results. If I am under 18, my parents agree too.')} <a href="#privacy">${pick('Толығырақ', 'Подробнее', 'More')}</a></span></label>`;
  async function leave() {
    const m = member();
    if (!m) return;
    try { await api(`/${m.code}/leave`, 'POST', {studentId: m.studentId, token: m.token}); } catch {}
    forget();
  }
  const joinForm = () => `<form class="cls-join"><input name="code" maxlength="6" autocomplete="off" spellcheck="false" placeholder="${pick('Код', 'Код', 'Code')}" aria-label="${pick('Сынып коды', 'Код класса', 'Class code')}" required>
          <input name="student" maxlength="40" autocomplete="off" placeholder="${pick('Атың және тегіңнің бірінші әрпі', 'Имя и первая буква фамилии', 'First name and last initial')}" aria-label="${pick('Атың', 'Твоё имя', 'Your name')}" required>
          ${agree()}<button class="btn">${pick('Сыныпқа кіру', 'Войти в класс', 'Join')}</button></form><p class="cls-msg" role="status"></p>`;

  /* ---------- «Менің сыныбым»: the student's side of #class ---------- */
  function myClass(ctx) {
    const {ic} = ctx, m = member();
    if (!m) return `<section class="cls-role cls-enter"><h2>${ic('people')} ${pick('Мұғалімнің коды бар ма?', 'Есть код от учителя?', 'Have a code from your teacher?')}</h2>
        <p>${pick('Кодты енгіз. Мұғалімнің тапсырмалары мен сынып сайысы осында шығады, ал мұғалім нәтижелеріңді көреді.', 'Введи код. Здесь появятся задания учителя и битвы класса, а учитель увидит твои результаты.', 'Enter the code. Homework and class battles will appear here, and your teacher will see your results.')}</p>
        ${joinForm()}</section>
      <p class="cls-teach">${pick('Мұғалімсіз бе?', 'Вы учитель?', 'Are you a teacher?')} <a class="text-link" href="#class/-/teacher">${pick('Мұғалім кабинетін ашу', 'Открыть кабинет учителя', 'Open the teacher dashboard')}</a></p>`;
    const battles = window.SANA_BATTLE?.bannerHtml() || '', list = window.SANA_HOMEWORK?.classList?.(ctx.state) || '';
    return `<section class="cls-role cls-me"><h2>${ic('people')} ${esc(m.className)}</h2>
        <p>${pick(`Мұғалім: ${esc(m.teacher || '—')}. Сенің атың: ${esc(m.name)}.`, `Учитель: ${esc(m.teacher || '—')}. Твоё имя: ${esc(m.name)}.`, `Teacher: ${esc(m.teacher || '—')}. Your name: ${esc(m.name)}.`)}</p>
        <p>${pick('Мұғалім тапсырмаларыңның, ҰБТ сынақ тесттерінің және сынып сайыстарының нәтижесін көреді.', 'Учитель видит результаты твоих заданий, пробных тестов ЕНТ и битв класса.', 'Your teacher sees the results of your homework, UNT mock tests and class battles.')}</p></section>
      ${battles}
      <section class="cls-role cls-tasks"><h2>${ic('check')} ${pick('Мұғалімнің тапсырмалары', 'Задания учителя', 'Homework from your teacher')}</h2>
        ${list || `<p>${pick('Әзірге тапсырма жоқ. Мұғалім бергенде, осында және басты бетте шығады.', 'Пока заданий нет. Когда учитель их даст, они появятся здесь и на главной.', 'No homework yet. When your teacher sets some, it appears here and on the home page.')}</p>`}</section>
      <p class="cls-teach"><button type="button" class="text-link" data-class-act="leave">${pick('Сыныптан шығу', 'Выйти из класса', 'Leave the class')}</button></p>`;
  }
  function myPage(ctx) {
    const main = document.getElementById('main'), title = pick('Менің сыныбым', 'Мой класс', 'My class');
    main.innerHTML = `<div class="shell inner cls-page" data-i18n-skip>${ctx.crumbs([[title]])}<h1 class="page-title">${title}</h1><div class="cls-out"></div></div>`;
    const out = main.querySelector('.cls-out');
    const draw = () => { if (out.isConnected) out.innerHTML = myClass(ctx); else removeEventListener('sana:classhomework', draw); };
    draw();
    if (member()) { addEventListener('sana:classhomework', draw); refreshHomework(); flushHomework(); }
    /* somebody who already has classes is a teacher, whatever the questionnaire says */
    else if (window.SANA_AUTH?.user) api('').then(r => { if (out.isConnected && r.ok && r.data?.classes?.length) location.replace('#class/-/teacher'); }).catch(() => {});
    return {title};
  }
  /* one line on the ЕНТ page: who sees the mock tests, or where to enter the code */
  function entLine(ic) {
    const m = member();
    if (!m && window.SANA_AUTH?.user?.role === 'teacher') return '';
    return `<a class="ent-plan-strip" href="#class" data-i18n-skip><span class="ent-mode-icon">${ic('people')}</span><span><strong>${m ? pick('Менің сыныбым', 'Мой класс', 'My class') + ': ' + esc(m.className) : pick('Мұғалімнің коды бар ма?', 'Есть код от учителя?', 'Have a code from your teacher?')}</strong>
      <small>${m ? pick('Сынақ тесттерінің нәтижесін мұғалім көреді.', 'Результаты пробных тестов видит учитель.', 'Your teacher sees your mock-test results.') : pick('Сыныпқа қосыл — мұғалім сынақ тесттеріңді көреді.', 'Войди в класс — учитель увидит твои пробные тесты.', 'Join the class so your teacher can see your mock tests.')}</small></span><span class="text-link">${pick('Ашу', 'Открыть', 'Open')}</span></a>`;
  }
  document.addEventListener('submit', async e => {
    const form = e.target.closest?.('.cls-join');
    if (!form) return;
    e.preventDefault();
    const msg = form.parentElement.querySelector('.cls-msg'), code = form.elements.namedItem('code').value.trim().toUpperCase(), name = form.elements.namedItem('student').value.trim();
    if (!/^[A-Z0-9]{6}$/.test(code)) { msg.textContent = pick('Код 6 таңбадан тұрады.', 'Код состоит из 6 символов.', 'The code has 6 characters.'); return; }
    if (!form.elements.namedItem('agree')?.checked) { msg.textContent = pick('Алдымен келісім белгісін қойыңыз.', 'Сначала поставьте галочку согласия.', 'Please tick the consent box first.'); return; }
    form.querySelector('button').disabled = true; msg.textContent = '…';
    try {
      const r = await api(`/${code}/join`, 'POST', {name, consent: true});
      if (r.ok) { write(KEY, {code, studentId: r.data.studentId, token: r.data.token, name, className: r.data.class.name, teacher: r.data.class.teacher}); rerender(); refreshHomework(); return; }
      msg.textContent = r.status === 404 ? pick('Мұндай сынып табылмады. Кодты тексер.', 'Класс не найден. Проверь код.', 'Class not found. Check the code.')
        : r.status === 409 ? pick('Сынып толы.', 'Класс заполнен.', 'The class is full.')
        : r.status === 503 ? pick('Сыныптар жарияланған сайтта жұмыс істейді.', 'Классы работают на опубликованном сайте.', 'Classes work on the published site.')
        : pick('Қате шықты. Кейінірек қайталап көр.', 'Что-то пошло не так. Попробуй позже.', 'Something went wrong. Try again later.');
    } catch { msg.textContent = pick('Интернет байланысын тексер.', 'Проверь подключение к интернету.', 'Check your internet connection.'); }
    form.querySelector('button').disabled = false;
  });
  document.addEventListener('click', async e => {
    const btn = e.target.closest?.('[data-class-act]');
    if (!btn) return;
    const act = btn.dataset.classAct;
    if (act === 'leave') {
      const m = member();
      if (!m || !confirm(pick('Сыныптан шығасың ба? Мұғалім жаңа нәтижелеріңді көрмейді.', 'Выйти из класса? Учитель перестанет видеть новые результаты.', 'Leave the class? Your teacher will stop seeing new results.'))) return;
      await leave(); rerender();
    }
    if (act === 'signin') window.SANA_AUTH?.signIn();
    if (act === 'remove') {
      if (!confirm(pick(`«${btn.dataset.name}» оқушысын сыныптан шығару керек пе?`, `Удалить ученика «${btn.dataset.name}» из класса?`, `Remove “${btn.dataset.name}” from the class?`))) return;
      await api(`/${btn.dataset.code}/student/${btn.dataset.id}`, 'DELETE'); rerender();
    }
    if (act === 'delete-class') {
      if (!confirm(pick('Сыныпты және оның барлық нәтижелерін өшіру керек пе?', 'Удалить класс и все его результаты?', 'Delete the class and all its results?'))) return;
      await api(`/${btn.dataset.code}`, 'DELETE'); location.hash = '#class/-/teacher';
    }
    if (act === 'delete-hw') {
      if (!confirm(pick('Тапсырманы өшіру керек пе? Оқушылар оны енді көрмейді.', 'Удалить задание? Ученики перестанут его видеть.', 'Delete this homework? Students will no longer see it.'))) return;
      await api(`/${btn.dataset.code}/homework/${btn.dataset.id}`, 'DELETE'); rerender();
    }
    if (act === 'copy') { try { await navigator.clipboard.writeText(btn.dataset.code); btn.textContent = pick('Көшірілді', 'Скопировано', 'Copied'); } catch {} }
    if (act === 'refresh') rerender();
  });

  /* ---------- teacher ---------- */
  function stats(students) {
    const D = window.SANA_ENT_DATA, byId = new Map((D?.QUESTIONS || []).map(q => [q.id, q]));
    const eras = {}, missed = {};
    let tests = 0, points = 0, total = 0, last = 0;
    for (const s of students) for (const r of s.results) {
      tests++; points += r.score; total += r.total; last = Math.max(last, r.t);
      for (const [era, [ok, n]] of Object.entries(r.eras || {})) { eras[era] ||= [0, 0]; eras[era][0] += ok; eras[era][1] += n; }
      for (const id of r.wrong || []) if (byId.has(id)) missed[id] = (missed[id] || 0) + 1;
    }
    const top = Object.entries(missed).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, n]) => ({q: byId.get(id), n}));
    return {tests, avg: pct(points, total), last, eras, top};
  }

  /* ---------- teacher: homework ---------- */
  const HWC = () => globalThis.SANA_HOMEWORK_CORE;
  const dayAt = offset => window.SANA_COIN_RULES.dayKey(Date.now() + offset * 86400e3);
  const lessonName = l => (window.SANA_I18N?.lesson ? window.SANA_I18N.lesson(l) : l).title;
  const unitName = u => (window.SANA_I18N?.ui ? window.SANA_I18N.ui(u.name) : u.name);
  const lessonById = id => window.TARIH_COURSE?.units.flatMap(u => u.lessons).find(l => l.id === id);
  function lessonSelect(required) {
    const units = window.TARIH_COURSE?.units || [];
    return `<select name="lesson" ${required ? 'required' : ''} aria-label="${pick('Сабақ', 'Урок', 'Lesson')}">
      <option value="">${required ? pick('Сабақты таңдаңыз', 'Выберите урок', 'Choose a lesson') : pick('— тағы бір сабақ (міндетті емес)', '— ещё урок (не обязательно)', '— another lesson (optional)')}</option>
      ${units.map(u => `<optgroup label="${esc(unitName(u))}">${u.lessons.map(l => `<option value="${esc(l.id)}">${esc(lessonName(l))}</option>`).join('')}</optgroup>`).join('')}</select>`;
  }
  function homeworkView(c, students, list) {
    const D = window.SANA_ENT_DATA, byId = new Map((D?.QUESTIONS || []).map(q => [q.id, q]));
    const STATE = {done: ['Орындады', 'Сделал', 'Done'], questions: ['Тек сұрақтар', 'Только вопросы', 'Questions only'], none: ['Бастамады', 'Не начал', 'Not started']};
    /* a missed question with its right answer: from the ЕНТ bank, or the teacher's own (hw.custom) */
    const missedLine = (hw, id, n) => {
      const own = Array.isArray(hw.custom) ? hw.custom[hw.questions.indexOf(id)] : null, q = own ? null : byId.get(id);
      if (!own && !q) return '';
      const [text, right] = own ? [own.q, own.options[own.answer]] : [p(q.q), p(q.a[0])];
      return `<li><b>${esc(text)}</b><span>✓ ${esc(right)}</span><small>${pick(`${n} рет қате`, `ошибок: ${n}`, `${n} wrong`)}</small></li>`;
    };
    const item = hw => {
      const r = HWC().report(hw, students);
      return `<article class="cls-hw-item"><header><div><h3>${hw.lessons.map(id => esc(lessonById(id) ? lessonName(lessonById(id)) : id)).join(' · ')}</h3>
          <small>${pick('Мерзімі', 'Срок', 'Due')}: ${fmtDate(Date.parse(hw.due + 'T12:00:00Z'))} · ${hw.questions.length} ${pick('сұрақ', 'вопросов', 'questions')}${hw.custom ? ` · <span class="cls-ai-tag">${pick('ИИ сұрақтары', 'Вопросы ИИ', 'AI questions')}</span>` : ''}</small></div>
          <p class="cls-hw-done"><b>${r.done}/${students.length}</b> ${pick('орындады', 'сделали', 'done')}</p></header>
        ${students.length ? `<div class="cls-table-wrap"><table class="cls-table"><thead><tr><th>${pick('Оқушы', 'Ученик', 'Student')}</th><th>${pick('Күйі', 'Статус', 'Status')}</th><th>${pick('Нәтиже', 'Результат', 'Score')}</th></tr></thead>
          <tbody>${r.rows.map(x => `<tr class="cls-hw-${x.state}"><th scope="row">${esc(x.name)}</th><td>${p(STATE[x.state])}${x.late ? ` <span class="cls-late">${pick('кеш тапсырды', 'сдал после срока', 'late')}</span>` : ''}</td>
            <td>${x.score === null ? '—' : `${x.score}/${x.total}`}</td></tr>`).join('')}</tbody></table></div>` : ''}
        ${r.missed.length ? `<h4>${pick('Жиі қате жіберілген сұрақтар', 'Чаще всего ошибались', 'Most often wrong')}</h4><ol class="cls-missed">${r.missed.map(({id, n}) => missedLine(hw, id, n)).join('')}</ol>` : ''}
        <p class="cls-hw-actions"><button type="button" class="outline-btn" data-class-act="delete-hw" data-code="${c.code}" data-id="${esc(hw.id)}">${pick('Тапсырманы өшіру', 'Удалить задание', 'Delete the homework')}</button></p></article>`;
    };
    return `<section class="cls-box cls-hw"><h2>${pick('Үй тапсырмасы', 'Домашнее задание', 'Homework')}</h2>
      <form class="cls-hw-new"><p>${pick('1–3 сабақ таңдаңыз. Сұрақтарды сайт осы сабақтардың дәуірлерінен ҰБТ банкінен өзі алады және өзі тексереді.',
        'Выберите 1–3 урока. Вопросы сайт сам возьмёт из банка ЕНТ по эпохам этих уроков и сам проверит.',
        'Choose 1–3 lessons. The site picks the questions from the UNT bank for the periods of these lessons and checks them itself.')}</p>
        <div class="cls-hw-fields">${lessonSelect(true)}${lessonSelect(false)}${lessonSelect(false)}
          <label>${pick('Сұрақ саны', 'Вопросов', 'Questions')} <select name="count"><option>5</option><option selected>10</option><option>20</option></select></label>
          <label>${pick('Мерзімі', 'Срок', 'Due')} <input type="date" name="due" value="${dayAt(7)}" min="${dayAt(0)}" max="${dayAt(60)}" required></label></div>
        <button type="submit" class="btn">${pick('Тапсырма беру', 'Задать', 'Set homework')}</button><p class="cls-msg" role="status"></p></form>
      ${list.length ? list.map(item).join('') : `<p class="cls-empty">${pick('Әзірге тапсырма берілген жоқ.', 'Пока заданий нет.', 'No homework yet.')}</p>`}</section>`;
  }
  function bindHomework(out, code) {
    const form = out.querySelector('.cls-hw-new');
    if (!form) return;
    form.onsubmit = async e => {
      e.preventDefault();
      const msg = form.querySelector('.cls-msg');
      const lessons = [...new Set([...form.querySelectorAll('select[name="lesson"]')].map(s => s.value).filter(Boolean))];
      if (!lessons.length) { msg.textContent = pick('Сабақты таңдаңыз.', 'Выберите урок.', 'Choose a lesson.'); return; }
      const questions = HWC().pickQuestions({lessons, count: Number(form.elements.namedItem('count').value),
        unitOfLesson: id => window.TARIH_COURSE.lessonLocation.get(id)?.unit.id || null,
        entQuestions: (window.SANA_ENT_DATA?.QUESTIONS || []).map(({id, era}) => ({id, era})), rand: Math.random});
      form.querySelector('button').disabled = true; msg.textContent = '…';
      try {
        const r = await api(`/${code}/homework`, 'POST', {lessons, questions, due: form.elements.namedItem('due').value});
        if (r.ok) { rerender(); return; }
        msg.textContent = r.status === 409 ? pick('Тапсырма саны шегіне жетті (30). Ескілерін өшіріңіз.', 'Достигнут лимит заданий (30). Удалите старые.', 'Homework limit reached (30). Delete old ones.')
          : r.status === 400 ? pick('Мерзімі бүгіннен 60 күнге дейін болуы керек.', 'Срок — от сегодня до 60 дней вперёд.', 'The due date must be from today to 60 days ahead.')
          : pick('Тапсырма берілмеді. Кейінірек қайталаңыз.', 'Не удалось задать. Попробуйте позже.', 'Could not set it. Try again later.');
      } catch { msg.textContent = pick('Интернет байланысын тексеріңіз.', 'Проверьте подключение к интернету.', 'Check your internet connection.'); }
      form.querySelector('button').disabled = false;
    };
  }

  function classView(data, ic) {
    const {class: c, students} = data, s = stats(students), D = window.SANA_ENT_DATA;
    const studentRow = st => {
      const rs = st.results, scores = rs.map(r => pct(r.score, r.total));
      const own = {}; rs.forEach(r => Object.entries(r.eras || {}).forEach(([era, [ok, n]]) => { own[era] ||= [0, 0]; own[era][0] += ok; own[era][1] += n; }));
      const weak = Object.entries(own).filter(([, [, n]]) => n >= 2).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0];
      const lastR = rs.at(-1);
      return `<tr><th scope="row">${esc(st.name)}<small>${pick('қосылды', 'с', 'joined')} ${fmtDate(st.joined)}</small></th><td>${rs.length}</td>
        <td>${lastR ? `<b>${lastR.score}/${lastR.total}</b><small>${fmtDate(lastR.t)}</small>` : '—'}</td>
        <td>${rs.length ? Math.max(...rs.map(r => r.score)) + '/' + rs[0].total : '—'}</td>
        <td>${rs.length ? `<span class="cls-spark">${scores.slice(-6).map(v => `<i style="height:${Math.max(8, v)}%" title="${v}%"></i>`).join('')}</span>` : '—'}</td>
        <td>${weak && D ? esc(p(D.ERAS[weak[0]])) + ` <small>${pct(...weak[1])}%</small>` : '—'}</td>
        <td><button type="button" class="cls-x" data-class-act="remove" data-code="${c.code}" data-id="${st.id}" data-name="${esc(st.name)}" aria-label="${pick('Шығару', 'Удалить', 'Remove')}">×</button></td></tr>`;
    };
    return `<section class="cls-code-card"><div><span class="eyebrow">${pick('Сынып коды', 'Код класса', 'Class code')}</span><strong>${c.code}</strong>
        <p>${pick('Оқушылар: «Мәзір» → «Менің сыныбым» → осы код және аты.', 'Ученикам: «Меню» → «Мой класс» → этот код и имя.', 'Students: “Menu” → “My class” → this code and their name.')}</p></div>
        <div class="cls-code-actions"><button type="button" class="outline-btn" data-class-act="copy" data-code="${c.code}">${pick('Кодты көшіру', 'Скопировать код', 'Copy code')}</button><button type="button" class="outline-btn" data-class-act="refresh">${pick('Жаңарту', 'Обновить', 'Refresh')}</button></div></section>
      <div class="cls-tiles"><div><strong>${students.length}</strong><span>${pick('оқушы', 'учеников', 'students')}</span></div><div><strong>${s.tests}</strong><span>${pick('тест тапсырылды', 'тестов пройдено', 'tests taken')}</span></div>
        <div><strong>${s.tests ? s.avg + '%' : '—'}</strong><span>${pick('орташа нәтиже', 'средний результат', 'average score')}</span></div><div><strong>${s.last ? fmtDate(s.last) : '—'}</strong><span>${pick('соңғы белсенділік', 'последняя активность', 'last activity')}</span></div></div>
      ${s.tests && D ? `<div class="cls-grid"><section class="cls-box"><h2>${pick('Кезеңдер бойынша сынып', 'Класс по периодам', 'The class by period')}</h2>
          ${Object.keys(D.ERAS).filter(e => s.eras[e]).map(e => { const v = pct(...s.eras[e]); return `<div class="ent-era-row"><span>${esc(p(D.ERAS[e]))}</span><span class="ent-bar"><i class="${v < 50 ? 'low' : ''}" style="width:${v}%"></i></span><b>${v}%</b></div>`; }).join('')}</section>
        <section class="cls-box"><h2>${pick('Жиі қате жіберілетін сұрақтар', 'Чаще всего ошибаются', 'Most often answered wrongly')}</h2>
          ${s.top.length ? `<ol class="cls-missed">${s.top.map(({q, n}) => `<li><b>${esc(p(q.q))}</b><span>✓ ${esc(p(q.a[0]))}</span><small>${pick(`${n} рет қате`, `ошибок: ${n}`, `${n} wrong`)}</small></li>`).join('')}</ol>` : `<p>${pick('Әзірге қате жоқ.', 'Пока ошибок нет.', 'No mistakes yet.')}</p>`}
          <p class="cls-tip">${pick('Осы сұрақтарды сабақта бірге талдауға болады.', 'Эти вопросы стоит разобрать вместе на занятии.', 'Go through these questions together in class.')}</p></section></div>` : ''}
      ${HWC()?.report ? homeworkView(c, students, data.homework || []) : ''}
      ${window.SANA_BATTLE?.teacherSection(c, students, data.daybattles || [], data.livebattles || []) || ''}
      <section class="cls-box"><h2>${pick('Оқушылар', 'Ученики', 'Students')}</h2>
        ${students.length ? `<div class="cls-table-wrap"><table class="cls-table"><thead><tr><th>${pick('Оқушы', 'Ученик', 'Student')}</th><th>${pick('Тест', 'Тестов', 'Tests')}</th><th>${pick('Соңғы', 'Последний', 'Last')}</th><th>${pick('Үздік', 'Лучший', 'Best')}</th><th>${pick('Динамика', 'Динамика', 'Trend')}</th><th>${pick('Әлсіз тақырып', 'Слабая тема', 'Weak topic')}</th><th></th></tr></thead>
          <tbody>${students.map(studentRow).join('')}</tbody></table></div>` : `<p class="cls-empty">${pick('Әзірге ешкім қосылған жоқ. Кодты оқушыларға беріңіз.', 'Пока никто не присоединился. Раздайте код ученикам.', 'Nobody has joined yet. Give the code to your students.')}</p>`}</section>
      <p class="cls-danger"><button type="button" class="outline-btn" data-class-act="delete-class" data-code="${c.code}">${pick('Сыныпты өшіру', 'Удалить класс', 'Delete the class')}</button></p>`;
  }

  async function load(id, ic, out) {
    const signin = `<div class="cls-box cls-signin"><h2>${pick('Google арқылы кіріңіз', 'Войдите через Google', 'Sign in with Google')}</h2>
      <p>${pick('Мұғалім кабинеті Google аккаунтымен ашылады. Оқушыларға аккаунт керек емес — олар тек код енгізеді.', 'Кабинет учителя открывается через Google-аккаунт. Ученикам аккаунт не нужен — они вводят только код.', 'The teacher dashboard uses a Google account. Students need no account: they only enter the code.')}</p>
      <button type="button" class="btn" data-class-act="signin">${pick('Google арқылы кіру', 'Войти через Google', 'Sign in with Google')}</button></div>`;
    const down = `<div class="cls-box"><p>${pick('Мұғалім кабинеті жарияланған сайтта жұмыс істейді.', 'Кабинет учителя работает на опубликованном сайте.', 'The teacher dashboard works on the published site.')}</p></div>`;
    let r;
    try { r = await api(id ? '/' + id : ''); } catch { out.innerHTML = down; return; }
    if (r.status === 401) { out.innerHTML = signin; return; }
    if (r.status === 503 || r.status === 404 && !id) { out.innerHTML = down; return; }
    if (!r.ok) { out.innerHTML = `<div class="cls-box"><p>${pick('Сынып табылмады.', 'Класс не найден.', 'Class not found.')}</p><a class="outline-btn" href="#class/-/teacher">${pick('Сыныптар', 'Классы', 'Classes')}</a></div>`; return; }
    if (id) { out.innerHTML = classView(r.data, ic); bindHomework(out, id); window.SANA_BATTLE?.bindTeacher(out, id); document.querySelector('.cls-page h1').textContent = r.data.class.name; return; }
    if (location.hash === '#class/-/homework' && r.data.classes.length === 1) { location.replace(`#class/${r.data.classes[0].code}/homework`); return; }
    out.innerHTML = `<section class="cls-box"><h2>${pick('Менің сыныптарым', 'Мои классы', 'My classes')}</h2>
      ${r.data.classes.length ? `<div class="cls-list">${r.data.classes.map(c => `<a class="cls-card" href="#class/${c.code}"><b>${esc(c.name)}</b><span>${pick('Код', 'Код', 'Code')}: <code>${c.code}</code></span><small>${fmtDate(c.created)}</small></a>`).join('')}</div>` : `<p class="cls-empty">${pick('Әзірге сынып жоқ.', 'Классов пока нет.', 'No classes yet.')}</p>`}
      <form class="cls-new"><input name="title" maxlength="60" required placeholder="${pick('Мысалы: 11 «А» немесе ҰБТ тобы №3', 'Например: 11 «А» или группа ЕНТ №3', 'e.g. Grade 11A or UNT group 3')}" aria-label="${pick('Сынып атауы', 'Название класса', 'Class name')}"><button class="btn">${pick('Сынып құру', 'Создать класс', 'Create a class')}</button></form>
      <p class="prv-note">${pick('18-ге толмаған оқушылардың ата-анасынан келісім алыңыз:', 'Возьмите согласие родителей учеников младше 18 лет:', 'Get consent from the parents of students under 18:')} <a class="text-link" href="#privacy/parent">${pick('басып шығаратын парақ', 'лист для печати', 'a sheet to print')}</a></p></section>`;
    out.insertAdjacentHTML('beforeend', `<section class="cls-box"><h2>${pick('ИИ көмекші', 'ИИ-помощник', 'AI helper')}</h2><p>${pick('ҚМЖ жобасы, жеңілдетілген мәтін және жаңа сұрақтар — сайттағы сабақ мәтіні бойынша.', 'Черновик КСП, упрощённый текст и новые вопросы — по тексту урока на сайте.', 'A lesson plan draft, a simpler text and new questions — from the lesson text on this site.')}</p><a class="btn" href="#teacher-ai">${pick('Ашу', 'Открыть', 'Open')}</a></section>`);
    out.insertAdjacentHTML('beforeend', slidesView());
    bindSlides(out);
    out.querySelector('.cls-new').onsubmit = async e => {
      e.preventDefault();
      const made = await api('', 'POST', {name: e.target.elements.namedItem('title').value});
      if (made.ok) location.hash = '#class/' + made.data.code;
      else alert(made.status === 409 ? pick('Сынып саны шегіне жетті.', 'Достигнут лимит классов.', 'Class limit reached.') : pick('Сынып құрылмады.', 'Не удалось создать класс.', 'Could not create the class.'));
    };
  }

  /* ---------- teacher: slides from 1–3 lessons (slides.js shows them, slides-pptx.js makes the file) ---------- */
  function slidesView() {
    if (!window.SANA_SLIDES) return '';
    const lang = window.SANA_I18N?.lang || 'kk';
    return `<section class="cls-box cls-slides"><h2>${pick('Презентация', 'Презентация', 'Slides')}</h2>
      <form class="cls-slides-new"><p>${pick('1–3 сабақ таңдаңыз — сайт сабақ мәтінінен, «Терең» бөлімінен және сұрақтардан слайдтар жинайды. Сыныпта экраннан көрсетуге немесе PowerPoint файлын жүктеп, өзгертуге болады.',
        'Выберите 1–3 урока — сайт соберёт слайды из текста урока, раздела «Терең» и вопросов. Их можно показать классу с экрана или скачать файлом PowerPoint и поправить.',
        'Choose 1–3 lessons: the site builds slides from the lesson text, the «Терең» section and the questions. Show them to the class or download a PowerPoint file to edit.')}</p>
        <div class="cls-hw-fields">${lessonSelect(true)}${lessonSelect(false)}${lessonSelect(false)}
          <label>${pick('Тіл', 'Язык', 'Language')} <select name="lang">${[['kk', 'Қазақша'], ['ru', 'Русский'], ['en', 'English']].map(([c, n]) => `<option value="${c}"${c === lang ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
        <div class="cls-slides-actions"><button type="submit" class="btn">${pick('Көрсету', 'Показать', 'Show')}</button>
          <button type="button" class="outline-btn" data-slides-download ${window.SANA_SLIDES_PPTX ? '' : 'hidden'}>${pick('PowerPoint жүктеу', 'Скачать PowerPoint', 'Download PowerPoint')}</button></div>
        <p class="cls-msg" role="status"></p></form></section>`;
  }
  function bindSlides(out) {
    const form = out.querySelector('.cls-slides-new');
    if (!form) return;
    const chosen = () => [...new Set([...form.querySelectorAll('select[name="lesson"]')].map(x => x.value).filter(Boolean))];
    const lang = () => form.elements.namedItem('lang').value;
    form.onsubmit = e => { e.preventDefault(); if (chosen().length) location.hash = window.SANA_SLIDES.href(chosen(), lang()); };
    const dl = form.querySelector('[data-slides-download]');
    if (dl) dl.onclick = () => { if (!form.reportValidity()) return; window.SANA_SLIDES_PPTX?.fromLessons(chosen(), lang(), dl, form.querySelector('.cls-msg')); };
  }

  /* #class opens the side of the person: a teacher's classes or the student's own class; #class/-/<part> is always the teacher's */
  function render(id, ctx) {
    const code = /^[A-Za-z0-9]{6}$/.test(id || '') ? id.toUpperCase() : '';
    if (!code && !location.hash.split('/')[2] && window.SANA_HOME.view(ctx.state).kind !== 'teacher') return myPage(ctx);
    const {ic, crumbs} = ctx, main = document.getElementById('main');
    const title = pick('Мұғалім кабинеті', 'Кабинет учителя', 'Teacher dashboard');
    main.innerHTML = `<div class="shell inner cls-page" data-i18n-skip>${crumbs(code ? [[title, '#class/-/teacher'], [code]] : [[title]])}
      <div class="eyebrow">${ic('people')} ${pick('Мұғалім режимі', 'Режим учителя', 'Teacher mode')}</div><h1 class="page-title">${code || title}</h1>
      <div class="cls-out"><p class="cls-loading">${pick('Жүктелуде…', 'Загрузка…', 'Loading…')}</p></div></div>`;
    /* #class/<code>/homework, #class/<code>/battle and #class/-/slides open the page at that part */
    const part = {homework: '.cls-hw', battle: '.cb-teacher', slides: '.cls-slides'}[location.hash.split('/')[2]];
    load(code, ic, main.querySelector('.cls-out')).then(() => { if (part && main.isConnected) main.querySelector(part)?.scrollIntoView({block: 'start', behavior: 'instant'}); });
    return {title};
  }
  P.register('class', {nav: 'class', render});
  window.SANA_CLASS = {submit, joinForm, entLine, agree, leave, joined: () => Boolean(member()), flush, homework, refreshHomework, sendHomework, flushHomework,
    member, api, battles, markBattle, rerender};
  setTimeout(flush, 3000);
  if (member()) { refreshHomework(); flushHomework(); }
})();
