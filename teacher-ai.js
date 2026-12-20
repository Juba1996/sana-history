'use strict';

/* «ИИ көмекші» (#teacher-ai) — the teacher's AI helpers (server/teacher-ai.mjs): a lesson plan, a simpler text and ten new
   questions, written from our own lesson text. A teacher checked by the admin spends weekly teacher coins; the coins come back
   when the AI fails. What the AI wrote is shown as plain text, marked as AI-made, and the last 10 results stay in the browser. */
(() => {
  const P = window.TARIH_PLAY;
  if (!P) return;
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const KEY = 'sana-teacher-ai-v1', KEEP = 10;
  const TOOLS = {
    plan: [['ҚМЖ жобасы', 'Черновик КСП', 'Lesson plan draft'], ['Мақсат, дескриптор, кезеңдер мен сұрақтар — 45 минутқа.', 'Цели, дескрипторы, этапы и вопросы — на 45 минут.', 'Objectives, descriptors, stages and questions for 45 minutes.']],
    simple: [['Жеңілдетілген мәтін', 'Упрощённый текст', 'Simpler text'], ['Сабақ мәтіні қысқа сөйлеммен, қиын сөздер түсіндірілген.', 'Текст урока короткими фразами, трудные слова объяснены.', 'The lesson in short sentences, hard words explained.']],
    quiz: [['10 жаңа сұрақ', '10 новых вопросов', '10 new questions'], ['Төрт нұсқа, дұрыс жауап және түсіндірме.', 'Четыре варианта, верный ответ и пояснение.', 'Four options, the right answer and why.']]
  };
  const ERRORS = {
    not_enough: ['Осы аптаның монетасы жетпейді. Дүйсенбіде қайта 200 болады.', 'На этой неделе монет не хватает. В понедельник снова будет 200.', 'Not enough coins this week. Monday brings 200 again.'],
    rate_limited: ['Тым жиі сұрадыңыз. Бір минуттан кейін қайталаңыз.', 'Слишком часто. Попробуйте через минуту.', 'Too often. Try again in a minute.'],
    not_configured: ['ИИ әлі қосылмаған.', 'ИИ ещё не подключён.', 'The AI is not connected yet.'],
    not_teacher: ['Сіз әлі тексерілген мұғалім емессіз.', 'Вы пока не проверенный учитель.', 'You are not a checked teacher yet.'],
    signed_out: ['Алдымен Google арқылы кіріңіз.', 'Сначала войдите через Google.', 'Sign in with Google first.']
  };
  const failed = ['ИИ жауап бере алмады. Монеталар қайтарылды — кейінірек қайталап көріңіз.', 'ИИ не смог ответить. Монеты возвращены — попробуйте позже.', 'The AI could not answer. Your coins came back — try again later.'];
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return []; } };
  const newId = () => window.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);

  function lessons() {
    const c = window.TARIH_COURSE;
    if (!c) return [];
    return c.units.map(u => ({name: u.name, lessons: u.lessons.filter(l => c.lessonLocation.has(l.id)).map(l => ({id: l.id, title: l.title}))})).filter(g => g.lessons.length);
  }
  const titleOf = id => lessons().flatMap(g => g.lessons).find(l => l.id === id)?.title || id;

  /* what the AI wrote, drawn from its checked shape: every string goes through esc() */
  function bodyHtml(tool, r) {
    const ul = list => `<ul>${list.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    if (tool === 'plan') return `<h3>${pick('Сабақ мақсаттары', 'Цели урока', 'Objectives')}</h3>${ul(r.goals)}
      <h3>${pick('Бағалау критерийлері (дескрипторлар)', 'Критерии оценивания (дескрипторы)', 'Assessment criteria')}</h3>${ul(r.criteria)}
      <h3>${pick('Сабақ барысы', 'Ход урока', 'Lesson stages')}</h3><div class="tai-table-wrap"><table class="tai-table"><thead><tr><th>${pick('Кезең', 'Этап', 'Stage')}</th><th>${pick('Мин', 'Мин', 'Min')}</th><th>${pick('Мұғалім', 'Учитель', 'Teacher')}</th><th>${pick('Оқушылар', 'Ученики', 'Students')}</th></tr></thead>
      <tbody>${r.stages.map(s => `<tr><td>${esc(s.name)}</td><td>${s.minutes}</td><td>${esc(s.teacher)}</td><td>${esc(s.students)}</td></tr>`).join('')}</tbody></table></div>
      <h3>${pick('Талқылау сұрақтары', 'Вопросы для обсуждения', 'Discussion questions')}</h3>${ul(r.questions)}
      <h3>${pick('Үй тапсырмасы', 'Домашнее задание', 'Homework')}</h3><p>${esc(r.homework)}</p>`;
    if (tool === 'simple') return `<h3>${esc(r.title)}</h3>${r.paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}
      ${r.words.length ? `<h3>${pick('Сөздік', 'Словарик', 'Words')}</h3><dl class="tai-words">${r.words.map(w => `<dt>${esc(w.word)}</dt><dd>${esc(w.meaning)}</dd>`).join('')}</dl>` : ''}`;
    return `<ol class="tai-quiz">${r.questions.map(q => `<li><p>${esc(q.q)}</p><ol type="A">${q.options.map((o, i) => `<li${i === q.answer ? ' class="tai-right"' : ''}>${esc(o)}${i === q.answer ? ' ✓' : ''}</li>`).join('')}</ol><p class="tai-explain">${esc(q.explain)}</p></li>`).join('')}</ol>`;
  }
  function plainText(item) {
    const r = item.result, out = [`${pick(...TOOLS[item.tool][0])}: ${titleOf(item.lesson)}`, pick('ИИ жасаған — тексеріп барып қолданыңыз.', 'Сделано ИИ — проверьте перед использованием.', 'Made by AI — check it before use.'), ''];
    if (item.tool === 'plan') {
      out.push(pick('Сабақ мақсаттары', 'Цели урока', 'Objectives') + ':', ...r.goals.map(x => '— ' + x), '', pick('Бағалау критерийлері', 'Критерии оценивания', 'Criteria') + ':', ...r.criteria.map(x => '— ' + x), '');
      out.push(pick('Сабақ барысы', 'Ход урока', 'Stages') + ':', ...r.stages.map(s => `${s.name} (${s.minutes} мин). ${pick('Мұғалім', 'Учитель', 'Teacher')}: ${s.teacher} ${pick('Оқушылар', 'Ученики', 'Students')}: ${s.students}`), '');
      out.push(pick('Сұрақтар', 'Вопросы', 'Questions') + ':', ...r.questions.map(x => '— ' + x), '', pick('Үй тапсырмасы', 'Домашнее задание', 'Homework') + ': ' + r.homework);
    } else if (item.tool === 'simple') {
      out.push(r.title, '', ...r.paragraphs.flatMap(p => [p, '']), ...r.words.map(w => `${w.word} — ${w.meaning}`));
    } else r.questions.forEach((q, n) => out.push(`${n + 1}. ${q.q}`, ...q.options.map((o, i) => `   ${'ABCD'[i]}) ${o}${i === q.answer ? ' ✓' : ''}`), '   ' + q.explain, ''));
    return out.join('\n');
  }
  function resultHtml(item, ic) {
    return `<article class="tai-result"><header><div><span class="eyebrow">${esc(pick(...TOOLS[item.tool][0]))}</span><h2>${esc(titleOf(item.lesson))}</h2></div>
      <div class="tai-actions"><button type="button" class="outline-btn tai-copy">${pick('Көшіру', 'Копировать', 'Copy')}</button>
      <button type="button" class="outline-btn tai-print">${pick('Басып шығару', 'Печать', 'Print')}</button></div></header>
      <p class="tai-ai-mark">${pick('ИИ жасаған — тексеріп барып қолданыңыз. Мазмұны тек сайттағы сабақ мәтініне сүйенеді.', 'Сделано ИИ — проверьте перед использованием. Опирается только на текст урока на сайте.', 'Made by AI — check it before use. It uses only the lesson text on this site.')}</p>
      <div class="tai-body">${bodyHtml(item.tool, item.result)}</div></article>`;
  }

  function render(id, ctx) {
    const {ic, crumbs} = ctx;
    const main = document.getElementById('main');
    const title = pick('ИИ көмекші', 'ИИ-помощник', 'AI helper');
    let status = null, busy = '', message = '', shown = read()[0] || null, alive = true;
    const groups = lessons();
    let lesson = groups[0]?.lessons[0]?.id || '', language = window.SANA_I18N?.lang === 'ru' ? 'ru' : 'kk';

    function note() {
      if (status === 401) return pick('Алдымен Google арқылы кіріңіз. Көмекшілер тексерілген мұғалімге ашық.', 'Сначала войдите через Google. Помощники открыты проверенным учителям.', 'Sign in with Google first. The helpers are open to checked teachers.');
      if (!status) return pick('Жүктеліп жатыр…', 'Загрузка…', 'Loading…');
      if (status.error) return pick('Қазір байланыс жоқ. Кейінірек қайталаңыз.', 'Нет связи. Попробуйте позже.', 'No connection right now. Try again later.');
      if (!status.verified) return pick('Сіз әлі тексерілген мұғалім емессіз. Сауалнамада «Мұғалім» деп белгілеңіз — сайт әкімшісі тексеріп, белгі қояды. Содан кейін апта сайын 200 мұғалім монетасы беріледі.',
        'Вы пока не проверенный учитель. Укажите в анкете «Учитель» — администратор сайта проверит и поставит отметку. После этого каждую неделю даётся 200 монет учителя.',
        'You are not a checked teacher yet. Choose “Teacher” in the questionnaire — the site admin will check and mark you. Then you get 200 teacher coins every week.');
      if (!status.configured) return pick('ИИ әлі қосылмаған. Сайт иесі ИИ кілтін қосқанда, батырмалар жұмыс істейді.', 'ИИ ещё не подключён. Кнопки заработают, когда владелец сайта добавит ключ ИИ.', 'The AI is not connected yet. The buttons will work once the site owner adds an AI key.');
      return '';
    }
    function draw() {
      if (!alive) return;
      const ready = status && !status.error && status !== 401 && status.verified && status.configured;
      const costs = status?.costs || {plan: 20, simple: 10, quiz: 15}, balance = status?.balance ?? 0, recent = read();
      const n = note();
      main.innerHTML = `<div class="shell inner tai-page" data-i18n-skip>${crumbs([[pick('Мұғалім кабинеті', 'Кабинет учителя', 'Teacher dashboard'), '#class'], [title]])}
        <header class="shop-head"><div><div class="eyebrow">${ic('spark')} ${pick('Мұғалімге', 'Учителю', 'For teachers')}</div><h1 class="page-title">${title}</h1>
          <p>${pick('Сабақты таңдаңыз — ИИ тек сол сабақтың сайттағы мәтіні бойынша жоба жасайды. Нәтижені міндетті түрде тексеріңіз.',
            'Выберите урок — ИИ сделает черновик только по тексту этого урока на сайте. Результат обязательно проверьте.',
            'Pick a lesson — the AI drafts only from that lesson’s text on this site. Always check the result.')}</p></div>
          <div class="shop-wallet tai-wallet"><strong>${balance}</strong><span>${pick('мұғалім монетасы', 'монет учителя', 'teacher coins')}</span>
            <small>${pick('Дүйсенбіде қайта 200', 'В понедельник снова 200', '200 again on Monday')}</small></div></header>
        ${n ? `<p class="tai-note">${esc(n)}</p>` : ''}
        <div class="tai-form">
          <label><span>${pick('Сабақ', 'Урок', 'Lesson')}</span><select id="tai-lesson">${groups.map(g => `<optgroup label="${esc(g.name)}">${g.lessons.map(l => `<option value="${esc(l.id)}"${l.id === lesson ? ' selected' : ''}>${esc(l.title)}</option>`).join('')}</optgroup>`).join('')}</select></label>
          <label><span>${pick('Жауап тілі', 'Язык ответа', 'Language')}</span><select id="tai-lang"><option value="kk"${language === 'kk' ? ' selected' : ''}>Қазақша</option><option value="ru"${language === 'ru' ? ' selected' : ''}>Русский</option></select></label>
        </div>
        <div class="tai-tools">${Object.entries(TOOLS).map(([tool, [name, text]]) => `<button type="button" class="tai-tool" data-tool="${tool}" ${!ready || busy || balance < costs[tool] ? 'disabled' : ''}>
          <b>${esc(pick(...name))}</b><span>${esc(pick(...text))}</span><em>${costs[tool]} ${pick('монета', 'монет', 'coins')}</em></button>`).join('')}</div>
        <p class="tai-status" role="status" aria-live="polite">${esc(busy ? pick('ИИ жазып жатыр… бір минутқа дейін күтіңіз.', 'ИИ пишет… подождите до минуты.', 'The AI is writing… up to a minute.') : message)}</p>
        ${shown ? resultHtml(shown, ic) : ''}
        ${recent.length ? `<section class="tai-recent"><h2>${pick('Соңғы нәтижелер', 'Последние результаты', 'Recent results')}</h2><div>${recent.map((r, i) =>
          `<button type="button" class="outline-btn" data-recent="${i}">${esc(pick(...TOOLS[r.tool][0]))} · ${esc(titleOf(r.lesson))}</button>`).join('')}</div></section>` : ''}</div>`;
      main.querySelector('#tai-lesson').onchange = e => { lesson = e.target.value; };
      main.querySelector('#tai-lang').onchange = e => { language = e.target.value; };
      main.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => run(b.dataset.tool));
      main.querySelectorAll('[data-recent]').forEach(b => b.onclick = () => { shown = read()[Number(b.dataset.recent)] || null; message = ''; draw(); main.querySelector('.tai-result')?.scrollIntoView({block: 'start'}); });
      main.querySelector('.tai-copy')?.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(plainText(shown)); message = pick('Көшірілді.', 'Скопировано.', 'Copied.'); } catch { message = pick('Көшіру мүмкін болмады.', 'Не удалось скопировать.', 'Could not copy.'); }
        main.querySelector('.tai-status').textContent = message;
      });
      main.querySelector('.tai-print')?.addEventListener('click', () => { document.body.classList.add('tai-printing'); window.print(); });
    }
    async function load() {
      try {
        const r = await fetch('/api/teacher-ai', {cache: 'no-store'});
        status = r.status === 401 ? 401 : r.ok ? await r.json() : {error: true};
      } catch { status = {error: true}; }
      draw();
    }
    async function run(tool) {
      if (busy) return;
      busy = tool; message = ''; draw();
      let r = null, data = null;
      try {
        r = await fetch('/api/teacher-ai', {method: 'POST', cache: 'no-store', headers: {'content-type': 'application/json'}, body: JSON.stringify({tool, lesson, language, id: newId()})});
        data = await r.json();
      } catch {}
      busy = '';
      if (r?.ok && data?.result) {
        const item = {tool, lesson, language, at: Date.now(), result: data.result};
        try { localStorage.setItem(KEY, JSON.stringify([item, ...read()].slice(0, KEEP))); } catch {}
        shown = item; status = {...status, balance: data.balance};
        message = pick('Дайын. Тексеріп барып қолданыңыз.', 'Готово. Проверьте перед использованием.', 'Done. Check it before use.');
      } else {
        const e = data?.error;
        message = ERRORS[e] ? pick(...ERRORS[e]) : pick(...failed);
        if (e === 'not_teacher' || e === 'not_configured' || e === 'signed_out' || e === 'not_enough') { draw(); return load(); }
      }
      draw();
      if (shown && r?.ok) main.querySelector('.tai-result')?.scrollIntoView({block: 'start', behavior: 'smooth'});
    }
    const afterPrint = () => document.body.classList.remove('tai-printing');
    addEventListener('afterprint', afterPrint);
    const onAuth = () => load();
    addEventListener('sana:authchange', onAuth);
    draw(); load();
    return {title, dispose: () => { alive = false; removeEventListener('afterprint', afterPrint); removeEventListener('sana:authchange', onAuth); afterPrint(); }};
  }

  P.register('teacher-ai', {nav: 'ent', render});
})();
