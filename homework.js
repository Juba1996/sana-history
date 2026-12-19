'use strict';
/* «Бүгінгі тапсырма» — the daily homework from the site: the next lesson and five review questions,
   the student's own mistakes first. A card on the home page and the #homework page.
   Done → 15 Sana-coins once a day; a fixed mistake → 3 (the rules live in coin-rules.js). */
(() => {
  const KEY = 'sana-homework-v1', ENT_KEY = 'sana-ent-mistakes';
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
      lessonMistakes: window.SANA_MISTAKES?.lessonKeys() || [], entMistakes: Object.keys(read(ENT_KEY, {})),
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
  /* pays once when everything is done; a failed claim is tried again next time */
  function pay(hw, state) {
    if (hw.paid || !progress(hw, state).done || hw.day !== dayNow()) return Promise.resolve(false);
    if (paying) return paying;
    paying = (async () => {
      if (!await authReady()) return false;
      const r = await window.SANA_COINS?.earn('homework', hw.day);
      if (!r) return false;
      /* already paid (another device, another tab): it is paid all the same */
      const added = r.already ? undefined : r.added;
      const saved = read(KEY, null);
      if (saved?.day === hw.day) write(KEY, {...saved, paid: true, added});
      hw.paid = true; hw.added = added;
      return true;
    })().finally(() => { paying = null; });
    return paying;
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
    const q = entById(item.ref);
    if (!q) return null;
    const order = core().shuffle(q.a.map((_, i) => i), core().seeded(day + item.key));
    return {text: pick(...q.q), options: order.map(i => ({text: pick(...q.a[i]), i})), correct: 0,
      explanation: q.x ? pick(...q.x) : '', from: pick('ҰБТ', 'ЕНТ', 'UNT'), link: ''};
  }
  const isMistake = item => item.kind === 'lesson' || Object.prototype.hasOwnProperty.call(read(ENT_KEY, {}), item.ref);

  function keep(hw, item, right) {
    hw.answers[item.key] = right;
    const saved = read(KEY, null);
    if (saved?.day === hw.day) write(KEY, {...saved, answers: {...(saved.answers || {}), [item.key]: right}});
  }
  function record(hw, item, right) {
    const mistake = isMistake(item);
    keep(hw, item, right);
    if (right && mistake) { window.SANA_MISTAKES?.remove(item.key); authReady().then(ok => ok && window.SANA_COINS?.earn('mistake', item.key)); }
    if (!right && item.kind === 'ent') { const all = read(ENT_KEY, {}); all[item.ref] = (Number(all[item.ref]) || 0) + 1; write(ENT_KEY, all); }
  }

  const answered = hw => hw.items.filter(i => Object.prototype.hasOwnProperty.call(hw.answers, i.key)).length;
  const doneLine = hw => `${pick('Бүгін орындалды', 'Сегодня выполнено', 'Done for today')} · +${hw.added ?? 15} Сана-коин`;
  const lockedLine = () => pick('Келесі сабақ тіркелгеннен кейін ашылады', 'Следующий урок откроется после регистрации', 'The next lesson opens after you register');
  const lessonTitle = id => { const l = lessons().get(id); return l ? (window.SANA_I18N?.lesson ? window.SANA_I18N.lesson(l) : l).title : ''; };

  function cardHtml(hw, state) {
    const p = progress(hw, state), n = answered(hw), closed = locked(hw.lesson);
    const mark = ok => `<span class="hw-mark${ok ? ' hw-ok' : ''}" aria-hidden="true">${ok ? '✓' : '○'}</span>`;
    return `<section class="hw-card${p.done ? ' hw-card-done' : ''}" aria-labelledby="hw-card-title">
      <div class="hw-card-text"><div class="eyebrow">${pick('Күн сайын', 'Каждый день', 'Every day')} · +15 Сана-коин</div>
        <h2 id="hw-card-title">${pick('Бүгінгі тапсырма', 'Задание на сегодня', "Today's homework")}</h2>
        <ul class="hw-card-steps">
          ${hw.lesson && !closed ? `<li>${mark(p.lessonDone)}${pick('Жаңа сабақ', 'Новый урок', 'New lesson')}: ${esc(lessonTitle(hw.lesson))}</li>` : ''}
          <li>${mark(p.questionsDone)}${pick('Қайталау', 'Повтор', 'Review')}: ${n}/${hw.items.length}</li>
        </ul>
        ${closed ? `<p class="hw-locked">${lockedLine()}</p>` : ''}</div>
      <div class="hw-card-action">${p.done && hw.paid ? `<p class="hw-done">${doneLine(hw)}</p>` : ''}
        <a class="${p.done ? 'outline-btn' : 'btn'}" href="#homework">${p.done ? pick('Қарау', 'Посмотреть', 'View')
          : n || p.lessonDone && hw.lesson ? pick('Жалғастыру', 'Продолжить', 'Continue') : pick('Бастау', 'Начать', 'Start')}</a></div>
    </section>`;
  }
  function mountCard(box, ctx, nextLesson) {
    if (!box || !core() || !course()) return;
    const hw = today(ctx.state, nextLesson);
    const draw = () => { box.innerHTML = cardHtml(hw, ctx.state); };
    draw();
    pay(hw, ctx.state).then(paid => { if (paid && box.isConnected) draw(); });
  }

  function render(id, ctx) {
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
    const quiz = main.querySelector('#hw-quiz'), status = main.querySelector('#hw-status');

    const showStatus = () => {
      const p = progress(hw, state);
      status.textContent = p.done ? (hw.paid ? doneLine(hw) : pick('Орындалды', 'Выполнено', 'Done'))
        : p.questionsDone ? pick('Сұрақтар дайын. Енді сабақты аяқта.', 'Вопросы готовы. Осталось пройти урок.', 'Questions done. Now finish the lesson.') : '';
    };
    const settle = () => { showStatus(); pay(hw, state).then(paid => { if (paid && main.contains(status)) showStatus(); }); };

    function drawQuiz() {
      const k = hw.items.findIndex(i => !Object.prototype.hasOwnProperty.call(hw.answers, i.key));
      if (k < 0) {
        const right = hw.items.filter(i => hw.answers[i.key] === true).length;
        quiz.innerHTML = `<p class="hw-summary">${pick('Дұрыс жауап', 'Верных ответов', 'Correct answers')}: <b>${right}/${hw.items.length}</b></p>`;
        settle();
        return;
      }
      const item = hw.items[k], q = question(item, hw.day);
      if (!q) { keep(hw, item, true); drawQuiz(); return; } // gone from the course: nothing to ask
      const mine = isMistake(item);
      quiz.innerHTML = `<div class="hw-q"><div class="hw-q-meta"><span>${pick('Сұрақ', 'Вопрос', 'Question')} ${k + 1}/${hw.items.length}</span>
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
        record(hw, item, right);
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
          <button type="button" class="btn" id="hw-next">${k + 1 < hw.items.length ? pick('Келесі', 'Дальше', 'Next') : pick('Аяқтау', 'Завершить', 'Finish')}</button>`;
        res.querySelector('#hw-next').onclick = drawQuiz;
        res.querySelector('#hw-next').focus();
        settle();
      };
    }
    drawQuiz();
    return {title};
  }

  window.TARIH_PLAY?.register('homework', {nav: 'home', render});
  window.SANA_HOMEWORK = {today, mountCard};
})();
