'use strict';
/* «Сынып сайысы» — the class battle. This file: «Күн сайысы», the daily battle, and the routes; the live battle is battle-live.js.
   Teacher (class page, class.js): picks eras and a number of UNT questions, due today or tomorrow; sees the table and the hardest questions.
   Student (a class member, class.js keeps the membership): a banner on the home page and the class panel, then #classbattle/day/<id>:
   the questions one by one, 20 seconds each, played once; the server (server/classes.mjs) scores the answers with battle-core.js
   and returns the class table. Wrong answers go to the UNT notebook (sana-ent-mistakes), as in the mock test. */
(() => {
  const P = window.TARIH_PLAY;
  if (!P) return;
  const B = () => globalThis.SANA_BATTLE_CORE;
  const C = () => window.SANA_CLASS;
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const p = arr => pick(...arr);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const ent = () => window.SANA_ENT_DATA;
  const byId = () => new Map((ent()?.QUESTIONS || []).map(q => [q.id, q]));
  const today = () => window.SANA_COIN_RULES.dayKey(Date.now());
  const tomorrow = () => window.SANA_COIN_RULES.dayKey(Date.now() + 86400e3);
  const SHAPES = ['▲', '◆', '●', '■'];
  const NOTEBOOK = 'sana-ent-mistakes';
  const dueText = due => due === today() ? pick('бүгін 23:59 дейін', 'до 23:59 сегодня', 'until 23:59 today')
    : due === tomorrow() ? pick('ертең 23:59 дейін', 'до 23:59 завтра', 'until 23:59 tomorrow') : pick('мерзімі өтті', 'срок прошёл', 'closed');
  const qWord = n => pick(`${n} сұрақ`, `${n} вопр.`, `${n} questions`);
  const secText = s => `${Math.round(s)} ${pick('сек', 'сек', 's')}`;

  /* ---------- the student's banner ---------- */
  function bannerHtml() {
    const d = C()?.battles?.(), m = C()?.member?.();
    if (!d) return '';
    const open = d.list.filter(b => b.due >= today()).slice().reverse();
    const now = d.live && m ? `<a class="cb-banner is-live" href="#classbattle/live/${esc(m.code)}"><span class="cb-banner-mark" aria-hidden="true">⚔</span>
      <span><b>${pick('Сыныпта сайыс жүріп жатыр', 'В классе идёт битва', 'A class battle is on')}</b><small>${pick('Мұғалім тірі сайысты ашты', 'Учитель открыл живую битву', 'Your teacher opened a live battle')}</small></span>
      <span class="btn">${pick('Кіру', 'Войти', 'Join')}</span></a>` : '';
    if (!open.length && !now) return '';
    return `<div class="cb-banners">${now}${open.map(b => {
      const mine = d.mine[b.id];
      return `<a class="cb-banner${mine ? ' is-played' : ''}" href="#classbattle/day/${esc(b.id)}"><span class="cb-banner-mark" aria-hidden="true">⚔</span>
        <span><b>${pick('Күн сайысы', 'Битва дня', 'Battle of the day')}</b><small>${qWord(b.questions.length)} · ${mine ? `${pick('нәтижең', 'твой результат', 'your score')}: ${mine.score}/${mine.total}` : dueText(b.due)}</small></span>
        <span class="${mine ? 'outline-btn' : 'btn'}">${mine ? pick('Кесте', 'Таблица', 'Table') : pick('Ойнау', 'Играть', 'Play')}</span></a>`;
    }).join('')}</div>`;
  }
  function mountBanner(box) {
    if (!box) return;
    const draw = () => { if (box.isConnected) box.innerHTML = bannerHtml(); else removeEventListener('sana:classhomework', draw); };
    draw();
    addEventListener('sana:classhomework', draw);
  }

  /* ---------- the teacher's section ---------- */
  function tableHtml(rows, total) {
    if (!rows.length) return `<p class="cls-empty">${pick('Әзірге ешкім ойнаған жоқ.', 'Пока никто не сыграл.', 'Nobody has played yet.')}</p>`;
    return `<div class="cls-table-wrap"><table class="cls-table cb-table"><thead><tr><th>#</th><th>${pick('Оқушы', 'Ученик', 'Student')}</th><th>${pick('Дұрыс', 'Верно', 'Right')}</th><th>${pick('Уақыт', 'Время', 'Time')}</th></tr></thead>
      <tbody>${rows.map(r => `<tr${r.me ? ' class="is-me"' : ''}><td>${r.place}</td><th scope="row">${esc(r.name)}</th><td>${r.score}/${r.total || total}</td><td>${secText(r.sec)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function hardestHtml(list) {
    const Q = byId(), items = list.filter(h => Q.has(h.id));
    if (!items.length) return '';
    return `<h4>${pick('Сынып қиналған сұрақтар', 'Где класс ошибся', 'Where the class went wrong')}</h4><ol class="cls-missed">${items.map(({id, wrong}) => { const q = Q.get(id);
      return `<li><b>${esc(p(q.q))}</b><span>✓ ${esc(p(q.a[0]))}</span><small>${pick(`${wrong} рет қате`, `ошибок: ${wrong}`, `${wrong} wrong`)}</small></li>`; }).join('')}</ol>`;
  }
  function liveBlock(c, history) {
    const item = h => `<article class="cbl-past"><header><b>${esc(new Date(h.t).toLocaleDateString(undefined, {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}))}</b>
        <small>${pick(`${h.players} оқушы`, `учеников: ${h.players}`, `${h.players} students`)} · ${qWord(h.total)}</small></header>
      <ol class="cbl-mini">${(h.rows || []).slice(0, 3).map(r => `<li>${esc(r.name)} <small>${r.score} · ${r.right}/${h.total}</small></li>`).join('')}</ol>${hardestHtml(h.hardest || [])}</article>`;
    return `<div class="cbl-teacher"><h3>${pick('Тірі сайыс', 'Живая битва', 'Live battle')}</h3>
      <p>${pick('Сабақта: сұрақ тақтада, оқушылар телефоннан бір мезгілде жауап береді, әр сұрақтан кейін — үздік бестік. Бетті проекторда ашыңыз.',
        'На уроке: вопрос на доске, ученики отвечают с телефонов одновременно, после каждого вопроса — лучшие пять. Откройте страницу на проекторе.',
        'In class: the question on the board, students answer from their phones at once, the top five after each question. Open it on the projector.')}</p>
      <a class="btn cbl-open" href="#classbattle/host/${c.code}">${pick('Тірі сайысты ашу', 'Открыть живую битву', 'Open the live battle')}</a>
      ${history.length ? `<div class="cbl-history"><h4>${pick('Өткен сайыстар', 'Прошедшие битвы', 'Past battles')}</h4>${history.slice(0, 5).map(item).join('')}</div>` : ''}</div>`;
  }
  function teacherSection(c, students, list, history = []) {
    if (!B() || !ent()) return '';
    const D = ent();
    const item = b => {
      const results = students.filter(s => s.battles?.[b.id]).map(s => ({name: s.name, ...s.battles[b.id]}));
      return `<article class="cls-hw-item cb-item"><header><div><h3>${pick('Күн сайысы', 'Битва дня', 'Battle of the day')} · ${qWord(b.questions.length)}</h3>
          <small>${esc(b.due)} · ${dueText(b.due)}</small></div><p class="cls-hw-done"><b>${results.length}/${students.length}</b> ${pick('ойнады', 'сыграли', 'played')}</p></header>
        ${tableHtml(B().rank(results), b.questions.length)}${hardestHtml(B().hardest(b.questions, results))}
        <p class="cls-hw-actions"><button type="button" class="outline-btn" data-battle-act="delete" data-code="${c.code}" data-id="${esc(b.id)}">${pick('Сайысты өшіру', 'Удалить битву', 'Delete the battle')}</button></p></article>`;
    };
    return `<section class="cls-box cb-teacher"><h2>${pick('Сынып сайысы', 'Битва класса', 'Class battle')}</h2>${liveBlock(c, history)}
      <h3>${pick('Күн сайысы', 'Битва дня', 'Battle of the day')}</h3>
      <form class="cb-new"><p>${pick('Күн сайысы: оқушылар сұрақтарға бір рет, әрқайсысына 20 секунд ішінде жауап береді. Кім көп және жылдам жауап берсе, сол жоғары.',
        'Битва дня: ученики отвечают на вопросы один раз, по 20 секунд на каждый. Выше тот, кто ответил верно больше и быстрее.',
        'Battle of the day: students answer once, 20 seconds a question. More right answers, then speed, decide the table.')}</p>
        <fieldset class="cb-eras"><legend>${pick('Дәуірлер (ешқайсысы таңдалмаса — барлығы)', 'Эпохи (если не выбрать — все)', 'Periods (none chosen means all)')}</legend>
          ${B().ERAS.map(e => `<label><input type="checkbox" name="era" value="${e}"> ${esc(p(D.ERAS[e]))}</label>`).join('')}</fieldset>
        <div class="cls-hw-fields"><label>${pick('Сұрақ саны', 'Вопросов', 'Questions')} <select name="count"><option>5</option><option selected>10</option><option>15</option></select></label>
          <label>${pick('Мерзімі', 'Срок', 'Due')} <select name="due"><option value="${today()}">${pick('бүгін', 'сегодня', 'today')}</option><option value="${tomorrow()}">${pick('ертең', 'завтра', 'tomorrow')}</option></select></label></div>
        <button type="submit" class="btn">${pick('Күн сайысын бастау', 'Начать битву дня', 'Start the battle of the day')}</button><p class="cls-msg" role="status"></p></form>
      ${list.map(item).join('')}</section>`;
  }
  function bindTeacher(out, code) {
    const form = out.querySelector('.cb-new');
    if (!form) return;
    form.onsubmit = async e => {
      e.preventDefault();
      const msg = form.querySelector('.cls-msg');
      const eras = [...form.querySelectorAll('input[name="era"]:checked')].map(x => x.value);
      const questions = B().pick({eras, count: Number(form.elements.namedItem('count').value), bank: ent().QUESTIONS.map(({id, era}) => ({id, era}))});
      if (questions.length < 5) { msg.textContent = pick('Бұл дәуірлерде сұрақ аз. Тағы бір дәуір қосыңыз.', 'В этих эпохах мало вопросов. Добавьте эпоху.', 'Too few questions in these periods. Add one.'); return; }
      const sizes = [15, 10, 5].find(n => n <= questions.length);
      form.querySelector('button').disabled = true; msg.textContent = '…';
      try {
        const r = await C().api(`/${code}/daybattle`, 'POST', {questions: questions.slice(0, sizes), due: form.elements.namedItem('due').value});
        if (r.ok) { C().rerender(); return; }
        msg.textContent = r.status === 409 ? pick('Сайыс саны шегіне жетті (30). Ескілерін өшіріңіз.', 'Достигнут лимит битв (30). Удалите старые.', 'Battle limit reached (30). Delete old ones.')
          : pick('Сайыс басталмады. Кейінірек қайталаңыз.', 'Не удалось начать. Попробуйте позже.', 'Could not start it. Try again later.');
      } catch { msg.textContent = pick('Интернет байланысын тексеріңіз.', 'Проверьте подключение к интернету.', 'Check your internet connection.'); }
      form.querySelector('button').disabled = false;
    };
    out.querySelectorAll('[data-battle-act="delete"]').forEach(btn => btn.onclick = async () => {
      if (!confirm(pick('Сайысты өшіру керек пе? Оның кестесі де өшеді.', 'Удалить битву? Её таблица тоже удалится.', 'Delete the battle and its table?'))) return;
      await C().api(`/${btn.dataset.code}/daybattle/${btn.dataset.id}`, 'DELETE'); C().rerender();
    });
  }

  /* ---------- playing a daily battle ---------- */
  function keepMistakes(questions, wrong) {
    let book = {};
    try { book = JSON.parse(localStorage.getItem(NOTEBOOK) || '{}') || {}; } catch {}
    for (const q of questions) { if (wrong.includes(q.id)) book[q.id] = (book[q.id] || 0) + 1; else delete book[q.id]; }
    try { localStorage.setItem(NOTEBOOK, JSON.stringify(book)); } catch {}
  }
  function playDay(id, box) {
    let alive = true, timer = 0;
    const stop = () => { alive = false; clearInterval(timer); };
    const m = C()?.member?.();
    const shell = inner => { if (alive) box.innerHTML = `<div class="cb-play">${inner}</div>`; };
    const back = `<a class="outline-btn" href="#ent">${pick('Сыныпқа оралу', 'К классу', 'Back to the class')}</a>`;
    if (!m) { shell(`<h2>${pick('Сайыс — сынып оқушыларына', 'Битва — для учеников класса', 'The battle is for class members')}</h2><p>${pick('Алдымен мұғалім берген кодпен сыныпқа кір.', 'Сначала войди в класс по коду учителя.', 'Join the class with your teacher’s code first.')}</p><a class="btn" href="#ent">${pick('Сыныпқа кіру', 'Войти в класс', 'Join the class')}</a>`); return stop; }

    async function showTable(head = '') {
      shell(`${head}<p class="cls-loading">…</p>`);
      try {
        const r = await C().api(`/${m.code}/daybattle/${id}/table`, 'POST', {studentId: m.studentId, token: m.token});
        if (!alive) return;
        if (!r.ok) { shell(`${head}<p>${pick('Кесте ашылмады.', 'Таблица не открылась.', 'The table did not open.')}</p>${back}`); return; }
        shell(`${head}<h3>${pick('Сынып кестесі', 'Таблица класса', 'Class table')}</h3>${tableHtml(r.data.rows || [], 0)}${back}`);
      } catch { shell(`${head}<p>${pick('Интернет байланысын тексер.', 'Проверь подключение к интернету.', 'Check your internet connection.')}</p>${back}`); }
    }
    const start = battle => {
      const Q = byId(), questions = battle.questions.filter(q => Q.has(q.id));
      if (questions.length !== battle.questions.length) { shell(`<p>${pick('Бұл сайыстың сұрақтары сайтта жоқ. Бетті жаңартып көр.', 'Вопросов этой битвы нет на сайте. Обнови страницу.', 'This battle’s questions are missing. Reload the page.')}</p>${back}`); return; }
      const answers = [];
      const ask = k => {
        if (!alive) return;
        if (k === questions.length) return send();
        const q = questions[k], item = Q.get(q.id), began = Date.now(), right = B().rightAt(q.order);
        shell(`<div class="cb-top"><span>${pick('Сұрақ', 'Вопрос', 'Question')} ${k + 1} / ${questions.length}</span><span class="cb-clock">${B().SECONDS}</span></div>
          <div class="cb-bar"><i></i></div><h2 class="cb-q">${esc(p(item.q))}</h2>
          <div class="cb-options">${q.order.map((o, pos) => `<button type="button" class="cb-option cb-o${pos}" data-pos="${pos}"><span aria-hidden="true">${SHAPES[pos]}</span>${esc(p(item.a[o]))}</button>`).join('')}</div>`);
        const bar = box.querySelector('.cb-bar i'), clock = box.querySelector('.cb-clock');
        let done = false;
        const answer = choice => {
          if (done || !alive) return;
          done = true; clearInterval(timer);
          answers.push({choice, sec: Math.min(B().SECONDS, Math.round((Date.now() - began) / 100) / 10)});
          box.querySelectorAll('.cb-option').forEach(b => {
            b.disabled = true;
            const pos = Number(b.dataset.pos);
            if (pos === right) b.classList.add('is-right'); else if (pos === choice) b.classList.add('is-wrong');
          });
          setTimeout(() => ask(k + 1), 1200);
        };
        box.querySelectorAll('.cb-option').forEach(b => b.onclick = () => answer(Number(b.dataset.pos)));
        timer = setInterval(() => {
          const left = Math.max(0, B().SECONDS - (Date.now() - began) / 1000);
          bar.style.width = `${100 * left / B().SECONDS}%`;
          clock.textContent = Math.ceil(left);
          if (!left) answer(-1);
        }, 100);
      };
      async function send() {
        shell(`<p class="cls-loading">${pick('Нәтиже жіберілуде…', 'Отправляем результат…', 'Sending your result…')}</p>`);
        let r;
        try { r = await C().api(`/${m.code}/daybattle/${id}/answers`, 'POST', {studentId: m.studentId, token: m.token, answers}); }
        catch { r = null; }
        if (!alive) return;
        if (!r || r.status >= 500) {
          shell(`<p>${pick('Нәтиже жіберілмеді. Интернетті тексеріп, қайтала.', 'Результат не отправился. Проверь интернет и повтори.', 'The result was not sent. Check the internet and retry.')}</p>
            <button type="button" class="btn cb-retry">${pick('Қайталау', 'Повторить', 'Retry')}</button>`);
          box.querySelector('.cb-retry').onclick = send;
          return;
        }
        if (r.status === 409) return showTable(`<p>${pick('Бұл сайысты бұрын ойнағансың.', 'Ты уже играл в эту битву.', 'You have already played this battle.')}</p>`);
        if (r.status === 410) return showTable(`<p>${pick('Сайыстың мерзімі өтті.', 'Срок битвы прошёл.', 'The battle is closed.')}</p>`);
        if (r.status === 404) { shell(`<p>${pick('Мұғалім бұл сайысты өшірді.', 'Учитель удалил эту битву.', 'The teacher deleted this battle.')}</p>${back}`); return; }
        if (!r.ok) { shell(`<p>${pick('Нәтиже қабылданбады.', 'Результат не принят.', 'The result was not accepted.')}</p>${back}`); return; }
        const res = r.data.result;
        keepMistakes(questions, res.wrong || []);
        C().markBattle(id, {...res, t: Date.now()});
        window.SANA_COINS?.earn('game', 'battle-day');
        showTable(`<div class="cb-done"><span class="cb-done-mark" aria-hidden="true">⚔</span><h2>${pick('Дұрыс жауап', 'Верных ответов', 'Right answers')}: ${res.score} / ${res.total}</h2>
          <p>${pick('Уақыт', 'Время', 'Time')}: ${secText(res.sec)}${res.wrong?.length ? ` · ${pick('қателер ҰБТ дәптеріне түсті', 'ошибки добавлены в тетрадь ЕНТ', 'mistakes went to your UNT notebook')}` : ''}</p></div>`);
      }
      ask(0);
    };

    const find = () => C().battles()?.list.find(b => b.id === id);
    const intro = battle => {
      const mine = C().battles()?.mine[battle.id];
      if (mine) return showTable(`<div class="cb-done"><h2>${pick('Сенің нәтижең', 'Твой результат', 'Your score')}: ${mine.score} / ${mine.total}</h2></div>`);
      if (battle.due < today()) return showTable(`<p>${pick('Сайыстың мерзімі өтті.', 'Срок битвы прошёл.', 'The battle is closed.')}</p>`);
      shell(`<span class="cb-big" aria-hidden="true">⚔</span><h2>${pick('Күн сайысы', 'Битва дня', 'Battle of the day')}</h2>
        <p>${pick(`${battle.questions.length} сұрақ, әрқайсысына 20 секунд. Бір рет қана ойнайсың — жауап таңдағанда өзгертуге болмайды.`,
          `${battle.questions.length} вопросов, по 20 секунд на каждый. Играешь один раз — ответ изменить нельзя.`,
          `${battle.questions.length} questions, 20 seconds each. You play once; an answer cannot be changed.`)}</p>
        <p class="cb-due">${dueText(battle.due)}</p><button type="button" class="btn cb-start">${pick('Бастау', 'Начать', 'Start')}</button>`);
      box.querySelector('.cb-start').onclick = () => start(battle);
    };
    const battle = find();
    if (battle) intro(battle);
    else {
      shell(`<p class="cls-loading">…</p>`);
      Promise.resolve(C().refreshHomework()).then(() => {
        if (!alive) return;
        const b = find();
        if (b) intro(b); else shell(`<p>${pick('Сайыс табылмады: мұғалім оны өшірген болуы мүмкін.', 'Битва не найдена: возможно, учитель её удалил.', 'Battle not found: the teacher may have deleted it.')}</p>${back}`);
      });
    }
    return stop;
  }

  function render(id, ctx) {
    const main = document.getElementById('main'), [, battleId] = location.hash.slice(1).split('/').slice(1);
    const title = pick('Сынып сайысы', 'Битва класса', 'Class battle');
    const code = String(battleId || '').toUpperCase(), live = (id === 'host' || id === 'live') && /^[A-HJ-NP-Z2-9]{6}$/.test(code);
    const crumbs = id === 'host' && live ? [[pick('ҰБТ', 'ЕНТ', 'UNT'), '#ent'], [pick('Мұғалім кабинеті', 'Кабинет учителя', 'Teacher dashboard'), '#class/' + code], [title]] : [[pick('ҰБТ', 'ЕНТ', 'UNT'), '#ent'], [title]];
    main.innerHTML = `<div class="shell inner cb-page${id === 'host' ? ' cbl-wide' : ''}" data-i18n-skip>${ctx.crumbs(crumbs)}<div class="cb-out"></div></div>`;
    const out = main.querySelector('.cb-out');
    if (live && window.SANA_BATTLE_LIVE) return {title, dispose: window.SANA_BATTLE_LIVE[id === 'host' ? 'host' : 'play'](code, out)};
    if (id === 'day' && /^[a-f0-9]{16}$/.test(battleId || '')) return {title, dispose: playDay(battleId, out)};
    out.innerHTML = `<p>${pick('Сайыс табылмады.', 'Битва не найдена.', 'Battle not found.')}</p>`;
    return {title};
  }
  P.register('classbattle', {nav: 'ent', render});
  window.SANA_BATTLE = {bannerHtml, mountBanner, teacherSection, bindTeacher};
})();
