'use strict';

/* Detailed review of mistakes in the end-of-lesson tasks (journey.js stays untouched) and in the level check (check.js).
   - On a wrong answer: a hint, the passage of the lesson that answers it (with «show it in the lesson»),
     the correct answer with its explanation on request, and an AI explanation.
   - When the lesson or level is finished: a list of every mistake made on the way, with the same help. */
(() => {
  const I = () => window.SANA_I18N;
  const pick = (kk, ru, en) => I()?.pick(kk, ru, en) || kk;
  const ui = s => (I()?.ui ? I().ui(s) : s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const norm = s => String(s ?? '').replace(/\s+/g, ' ').trim();
  /* Rough stems: drop the last letter (endings) and keep at most five, so «Керею» and «Керей» meet. */
  const words = s => new Set((String(s).toLowerCase().match(/[\p{L}\d]{4,}/gu) || []).map(w => w.slice(0, Math.min(w.length - 1, 5))));

  /* The question as the student sees it now (lesson translations applied when they exist). */
  function view(item) {
    const t = I()?.lesson ? I().lesson(item.lesson) : item.lesson;
    const q = item.which === 'main' ? t : t[item.which] || item.q;
    const raw = item.q;
    const tr = s => (s === undefined ? s : ui(s));
    return {
      question: tr(q.question), options: (q.options || []).map(tr), correct: q.correct, explanation: tr(q.explanation || ''),
      hint: tr(q.hint || ''), context: tr(q.context || ''), typed: Boolean(raw.type), lesson: t,
      texts: [raw.question, ui(raw.question), q.question].map(norm)
    };
  }
  function passage(v) {
    /* Words of the question count double; words found in every paragraph (the lesson's main names) count little. */
    const paras = v.lesson.paragraphs || [], sets = paras.map(words);
    const df = w => sets.filter(set => set.has(w)).length;
    const weights = new Map();
    words(v.question).forEach(w => weights.set(w, 2));
    words([v.options[v.correct] || '', v.explanation].join(' ')).forEach(w => weights.set(w, Math.max(weights.get(w) || 0, 1)));
    let best = '', score = 0;
    sets.forEach((set, i) => {
      let n = 0;
      weights.forEach((weight, w) => { if (set.has(w)) n += weight * Math.log(1 + paras.length / df(w)); });
      if (n > score) { score = n; best = paras[i]; }
    });
    return score >= 2 ? best : '';
  }
  function showInLesson(text) {
    const start = norm(text).slice(0, 50);
    const el = [...document.querySelectorAll('.reading-content p')].find(p => norm(p.textContent).startsWith(start));
    if (!el) return false;
    el.scrollIntoView({behavior: 'smooth', block: 'center'});
    el.classList.remove('lr-flash'); void el.offsetWidth; el.classList.add('lr-flash');
    return true;
  }

  /* hide: the check is not passed yet, so the answers are not given away */
  function helpHtml(v, entry, {exam, final, hide}) {
    const para = passage(v), inLesson = !exam && para && document.querySelector('.reading-content');
    const chosen = entry.chosen.at(-1);
    const right = v.typed ? '' : v.options[v.correct];
    const link = exam ? `#lesson/${v.lesson.id}` : '';
    const reveal = final || entry.chosen.length >= 2;
    return `<div class="lr-steps">
      ${v.hint && !final ? `<div class="lr-step"><h4>1 · ${pick('Кеңес', 'Подсказка', 'Hint')}</h4><p>${esc(v.hint)}</p></div>` : ''}
      ${para ? `<div class="lr-step"><h4>${final ? '' : (v.hint ? '2' : '1') + ' · '}${pick('Сабақтағы жауабы бар үзінді', 'Где ответ в уроке', 'Where the lesson answers it')}</h4><blockquote>${esc(para)}</blockquote>
        ${inLesson ? `<button type="button" class="outline-btn lr-show" data-para="${esc(norm(para).slice(0, 50))}">${pick('Сабақтан көрсету', 'Показать в уроке', 'Show it in the lesson')}</button>` : ''}
        ${link ? `<a class="outline-btn" href="${link}">${pick('Сабақты қайталау', 'Повторить урок', 'Revisit the lesson')}: ${esc(v.lesson.title)}</a>` : ''}</div>` : link ? `<div class="lr-step"><a class="outline-btn" href="${link}">${pick('Сабақты қайталау', 'Повторить урок', 'Revisit the lesson')}: ${esc(v.lesson.title)}</a></div>` : ''}
      ${!hide && (right || v.explanation) ? `<div class="lr-step lr-answer"${reveal ? '' : ' hidden'}><h4>${pick('Дұрыс жауап және түсіндірме', 'Верный ответ и объяснение', 'The correct answer and why')}</h4>${right ? `<p class="lr-right">✓ ${esc(right)}</p>` : ''}<p>${esc(v.explanation)}</p></div>
        ${reveal ? '' : `<button type="button" class="outline-btn lr-reveal">${pick('Дұрыс жауапты көрсету', 'Показать верный ответ', 'Show the correct answer')}</button>`}` : ''}
      ${window.SANA_EXPLAIN && !hide ? window.SANA_EXPLAIN.button(() => ({question: v.question, options: v.options, chosen: chosen === undefined ? '' : v.options[chosen], correct: right || v.explanation, explanation: v.explanation, context: v.context})) : ''}
    </div>`;
  }

  /* the mistakes with their help: [{item: {which, q, lesson}, chosen: [option numbers]}] */
  function list(entries, opts) {
    return `<h3>${pick('Қателеріңді талдау', 'Разбор твоих ошибок', 'Review of your mistakes')} <small>${entries.length}</small></h3>
      ${entries.map(entry => { const v = view(entry.item); return `<article class="lr-item"><h4>${esc(v.question)}</h4>
        ${entry.chosen.filter(c => c !== undefined).map(c => `<p class="lr-chosen">✗ ${esc(v.options[c])}</p>`).join('')}
        ${helpHtml(v, entry, {...opts, final: true})}</article>`; }).join('')}`;
  }
  const summary = (entries, opts = {}) => `<section class="lr-summary" data-i18n-skip>${list(entries, {...opts, exam: true})}</section>`;

  function attach(root, items, opts = {}) {
    if (!root || !items?.length) return;
    const mistakes = new Map();
    const current = () => {
      const legend = norm(root.querySelector('legend')?.textContent);
      return items.findIndex(item => view(item).texts.includes(legend));
    };
    root.addEventListener('submit', e => {
      const form = e.target, k = current();
      if (k < 0) return;
      const radio = form.querySelector('input[name="answer"]:checked');
      const picked = radio ? Number(radio.value) : undefined;
      setTimeout(() => {
        const feedback = root.querySelector('#feedback');
        const wrong = feedback && norm(feedback.textContent) && !root.querySelector('#result .task-correct') && !root.querySelector('.earned-screen');
        if (!wrong) return;
        const item = items[k];
        if (item.which === 'main' || item.which === 'practice') window.SANA_MISTAKES?.add('lesson:' + item.lesson.id + ':' + item.which);
        const entry = mistakes.get(k) || {chosen: []};
        if (picked !== undefined && !entry.chosen.includes(picked)) entry.chosen.push(picked); else if (picked === undefined) entry.chosen.push(undefined);
        mistakes.set(k, entry);
        const v = view(items[k]);
        let box = root.querySelector('.lr-help');
        if (!box) { box = document.createElement('div'); box.className = 'lr-help'; box.setAttribute('data-i18n-skip', ''); feedback.after(box); }
        box.innerHTML = `<h3>${pick('Қатені бірге талдайық', 'Разберём ошибку', "Let's look at the mistake")}</h3>
          ${picked !== undefined ? `<p class="lr-chosen">✗ ${pick('Сенің жауабың', 'Твой ответ', 'Your answer')}: <b>${esc(v.options[picked])}</b> — ${pick('бұл нұсқа сұраққа сәйкес келмейді.', 'этот вариант не отвечает на вопрос.', 'this option does not answer the question.')}</p>` : ''}
          ${helpHtml(v, entry, opts)}`;
      }, 0);
    }, true);
    root.addEventListener('click', e => {
      const reveal = e.target.closest('.lr-reveal');
      if (reveal) { reveal.previousElementSibling.hidden = false; reveal.remove(); return; }
      const show = e.target.closest('.lr-show');
      if (show) showInLesson(show.dataset.para);
    });
    /* When the screen of a finished lesson or level appears, add the list of mistakes. */
    new MutationObserver(() => {
      const win = root.querySelector('.earned-screen');
      if (!win || win.querySelector('.lr-summary')) return;
      const box = document.createElement('section');
      box.className = 'lr-summary'; box.setAttribute('data-i18n-skip', '');
      if (!mistakes.size) box.innerHTML = `<p class="lr-clean">✓ ${pick('Бірде-бір қатесіз орындадың!', 'Выполнено без единой ошибки!', 'Done without a single mistake!')}</p>`;
      else box.innerHTML = list([...mistakes].map(([k, entry]) => ({item: items[k], ...entry})), opts);
      const actions = win.querySelector('.win-actions');
      if (actions) actions.before(box); else win.append(box);
    }).observe(root, {childList: true});
  }

  window.SANA_LESSON_REVIEW = {attach, summary};
})();
