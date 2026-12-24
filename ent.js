'use strict';

/* «ҰБТ» — practice for the compulsory «History of Kazakhstan» block of the UNT (ЕНТ):
   a 20-question mock test with a review of mistakes and per-period results, and a dates trainer.
   Results stay in localStorage (sana-ent-*), so a signed-in student's progress syncs like the rest. */
(() => {
  const P = window.TARIH_PLAY, DATA = window.SANA_ENT_DATA;
  if (!P || !DATA) return;
  const {ERAS, QUESTIONS, DATES} = DATA;
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const p = arr => pick(...arr);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const LETTERS = ['A', 'B', 'C', 'D'];
  const RESULTS_KEY = 'sana-ent-results', DATES_KEY = 'sana-ent-dates', MISTAKES_KEY = 'sana-ent-mistakes';
  const byId = new Map(QUESTIONS.map((q, i) => [q.id, i]));
  const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

  /* 20 questions, like the History of Kazakhstan block; spread across the periods. */
  const TEST_SIZE = 20, PLAN = {ancient: 2, medieval: 3, khanate: 5, colonial: 4, soviet: 4, independent: 2};
  const ROUND = 10, LEARNED = 2;
  let test = null, drill = null, timer = 0;

  /* kind: 'mock' (a full test, saved and sent to the class), 'retry' (this test's mistakes), 'notebook' (all saved mistakes). */
  function newTest(kind = 'mock', qis) {
    const picked = qis || Object.entries(PLAN).flatMap(([era, n]) => shuffle(QUESTIONS.map((q, i) => i).filter(i => QUESTIONS[i].era === era)).slice(0, n));
    return {kind, items: shuffle(picked).slice(0, qis ? qis.length : TEST_SIZE).map(qi => ({qi, order: shuffle([0, 1, 2, 3])})), i: 0, answers: [], start: Date.now(), done: false, sec: 0};
  }
  /* before registration one whole mock test is open; the next ones, the notebook and the dates come after it (access.js) */
  const guest = () => !!window.SANA_AUTH?.known && !!window.SANA_ACCESS && !window.SANA_ACCESS.full();
  const guestDone = () => guest() && load(RESULTS_KEY, []).length > 0;
  const notebook = () => Object.keys(load(MISTAKES_KEY, {})).filter(id => byId.has(id)).map(id => byId.get(id));
  const fmtYear = y => y < 0 ? pick(`б.з.б. ${-y} ж.`, `${-y} г. до н. э.`, `${-y} BC`) : String(y);
  const fmtTime = sec => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  function yearOptions(d) {
    let pool = shuffle([...new Set(DATES.filter(x => x.era === d.era && x.y !== d.y).map(x => x.y))]);
    if (d.y < 0) pool = [d.y - 38, d.y + 46, d.y - 91];
    if (pool.length < 3) pool = pool.concat([...new Set(DATES.map(x => x.y))].filter(y => y !== d.y && !pool.includes(y)).sort((a, b) => Math.abs(a - d.y) - Math.abs(b - d.y)));
    return shuffle([d.y, ...pool.slice(0, 3)]);
  }
  function newDrill() {
    const mastery = load(DATES_KEY, {});
    const order = shuffle(DATES.map((d, i) => i)).sort((a, b) => (mastery[DATES[a].id] || 0) - (mastery[DATES[b].id] || 0));
    return {cards: order.slice(0, ROUND).map(di => ({di, options: yearOptions(DATES[di])})), i: 0, picked: [], done: false};
  }
  const learnedCount = () => { const m = load(DATES_KEY, {}); return DATES.filter(d => (m[d.id] || 0) >= LEARNED).length; };

  function finishTest() {
    test.done = true; test.sec = Math.round((Date.now() - test.start) / 1000);
    const eras = {};
    test.items.forEach((item, k) => { const era = QUESTIONS[item.qi].era; eras[era] ||= [0, 0]; eras[era][1]++; if (test.answers[k] === 0) eras[era][0]++; });
    const score = test.answers.filter(a => a === 0).length;
    const mistakes = load(MISTAKES_KEY, {}), wrong = [];
    test.items.forEach((item, k) => { const id = QUESTIONS[item.qi].id; if (test.answers[k] === 0) delete mistakes[id]; else { mistakes[id] = (mistakes[id] || 0) + 1; wrong.push(id); } });
    save(MISTAKES_KEY, mistakes);
    if (test.kind !== 'mock') return;
    const result = {t: Date.now(), score, total: test.items.length, sec: test.sec, eras, wrong};
    const results = load(RESULTS_KEY, []);
    results.push(result);
    save(RESULTS_KEY, results.slice(-30));
    window.SANA_CLASS?.submit(result);
  }
  /* Dates from the bank whose year appears in the explanation or the answer: a second way to remember it. */
  function relatedDates(q) {
    const years = new Set([...`${q.x[0]} ${q.a[0][0]} ${q.q[0]}`.matchAll(/(?<!\d)(\d{3,4})(?!\d)/g)].map(m => +m[1]));
    if (/б\.з\.б\./.test(q.x[0])) years.forEach(y => years.add(-y));
    const stems = text => new Set((text.toLowerCase().match(/[\p{L}]{4,}/gu) || []).map(w => w.slice(0, 5)));
    const context = stems(`${q.x[0]} ${q.a[0][0]} ${q.q[0]}`);
    return DATES.filter(d => years.has(d.y) && [...stems(d.e[0])].some(w => context.has(w))).slice(0, 3);
  }

  /* ---------- views ---------- */
  function home(ic) {
    const results = load(RESULTS_KEY, []), last = results.at(-1), best = results.reduce((m, r) => Math.max(m, r.score), 0);
    const totals = {};
    results.forEach(r => Object.entries(r.eras || {}).forEach(([era, [ok, n]]) => { totals[era] ||= [0, 0]; totals[era][0] += ok; totals[era][1] += n; }));
    const weak = Object.entries(totals).filter(([, [, n]]) => n >= 3).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0];
    const learned = learnedCount(), form = window.SANA_PRICING?.LEAD_FORM_URL;
    return `<p class="ent-lead">${pick('«Қазақстан тарихы» — ҰБТ-дағы міндетті пән: 120 тапсырманың 20-сы. Сынақ тест тапсырып, қателеріңді талда және маңызды даталарды жатта.', '«История Казахстана» — обязательный предмет ЕНТ: 20 заданий из 120. Пройди пробный тест, разбери ошибки и выучи ключевые даты.', 'History of Kazakhstan is a compulsory UNT subject: 20 of the 120 tasks. Take a mock test, review your mistakes and learn the key dates.')}</p>
      <div class="ent-modes">
        <a class="ent-mode" href="#ent/test" data-act="new-test"><span class="ent-mode-icon">${ic('scroll')}</span><h2>${pick('Сынақ тест', 'Пробный тест', 'Mock test')}</h2>
          <p>${pick(`${QUESTIONS.length} сұрақтық банктен ${TEST_SIZE} сұрақ, бір дұрыс жауап. Соңында — қателерді талдау және кезеңдер бойынша нәтиже.`, `${TEST_SIZE} вопросов из банка в ${QUESTIONS.length}, один верный ответ. В конце — разбор ошибок и результат по периодам.`, `${TEST_SIZE} questions from a bank of ${QUESTIONS.length}, one correct answer each. At the end: a review of mistakes and results by period.`)}</p>
          <span class="ent-mode-stat">${last ? pick(`Соңғы нәтиже: ${last.score}/${last.total} · үздік: ${best}`, `Последний результат: ${last.score}/${last.total} · лучший: ${best}`, `Last score: ${last.score}/${last.total} · best: ${best}`) : pick('Әлі тапсырылған жоқ', 'Ещё не пройден', 'Not taken yet')}</span>
          <span class="btn">${pick('Тестті бастау', 'Начать тест', 'Start the test')}</span></a>
        <a class="ent-mode" href="#ent/dates" data-act="new-drill"><span class="ent-mode-icon">${ic('history')}</span><h2>${pick('Даталар тренажёры', 'Тренажёр дат', 'Dates trainer')}</h2>
          <p>${pick(`Оқиға — жыл: ${DATES.length} негізгі дата. Әр раундта ${ROUND} карточка, алдымен әлі жатталмағандары.`, `Событие — год: ${DATES.length} ключевых дат. В раунде ${ROUND} карточек, сначала те, что ещё не выучены.`, `Event to year: ${DATES.length} key dates. ${ROUND} cards a round, the ones you haven't learned first.`)}</p>
          <span class="ent-mode-stat">${pick(`Жатталды: ${learned} / ${DATES.length}`, `Выучено: ${learned} из ${DATES.length}`, `Learned: ${learned} of ${DATES.length}`)}</span>
          <span class="ent-bar"><i style="width:${Math.round(learned / DATES.length * 100)}%"></i></span>
          <span class="btn">${pick('Жаттығуды бастау', 'Начать тренировку', 'Start training')}</span></a>
      </div>
      <a class="ent-plan-strip" href="#ent-plan"><span class="ent-mode-icon">${ic('award')}</span><span><strong>${pick('ҰБТ-ға жеке жоспар', 'Личный план к ЕНТ', 'Personal UNT plan')} <em>${pick('Плюс', 'Плюс', 'Plus')}</em></strong>
        <small>${pick('Күн сайын не оқу керегін сайт айтады; жоспар апта сайын әлсіз кезеңдерге қарай жаңарады.', 'Сайт говорит, что учить каждый день; план каждую неделю подстраивается под слабые периоды.', 'The site says what to study each day; every week the plan adapts to the weak periods.')}</small></span></a>
      ${notebook().length ? `<section class="ent-notebook"><div><h2>${pick('Қателер дәптері', 'Тетрадь ошибок', 'Mistakes notebook')}</h2>
        <p>${pick(`Қате жіберген ${notebook().length} сұрағың сақталды. Дұрыс жауап берген сұрақ дәптерден өшеді.`, `Сохранено вопросов с ошибками: ${notebook().length}. Вопрос пропадает из тетради, когда ответишь на него верно.`, `${notebook().length} questions you got wrong are saved. A question leaves the notebook once you answer it correctly.`)}</p></div>
        <button type="button" class="btn" data-act="notebook">${pick('Қателерді қайталау', 'Повторить ошибки', 'Practise mistakes')}</button></section>` : ''}
      ${window.SANA_CLASS ? window.SANA_CLASS.entLine(ic) : ''}
      ${results.length ? `<section class="ent-progress"><h2>${pick('Менің прогресім', 'Мой прогресс', 'My progress')}</h2>
        <div class="ent-chart" role="img" aria-label="${esc(pick('Соңғы тесттердің нәтижелері', 'Результаты последних тестов', 'Recent test scores'))}">${results.slice(-10).map(r => `<span title="${r.score}/${r.total}"><i style="height:${Math.max(4, Math.round(r.score / r.total * 100))}%"></i><b>${r.score}</b></span>`).join('')}</div>
        ${weak ? `<p>${pick('Көбірек қайталау керек:', 'Стоит повторить:', 'Worth revising:')} <strong>${esc(p(ERAS[weak[0]]))}</strong> (${Math.round(weak[1][0] / weak[1][1] * 100)}%)</p>` : ''}</section>` : ''}
      <section class="ent-centers"><div><h2>${pick('ҰБТ-ға дайындайтын оқу орталықтарына', 'Для учебных центров подготовки к ЕНТ', 'For UNT tutoring centres')}</h2>
        <p>${pick('Бұл режимді топпен қолдануға болады: оқушылар үйде жаттығады, ал сабақта қателерді бірге талдайсыз. Пилот — тегін.', 'Режим можно использовать с группой: ученики тренируются дома, а на занятии вы вместе разбираете ошибки. Пилот — бесплатно.', 'Use it with a group: students practise at home and you go through the mistakes together in class. The pilot is free.')}</p></div>
        <div class="ent-centers-actions"><a class="outline-btn" href="#pricing">${pick('Тарифтер', 'Тарифы', 'Plans')}</a>${form ? `<a class="btn" href="${esc(form)}" target="_blank" rel="noopener noreferrer">${pick('Пилотқа өтінім', 'Заявка на пилот', 'Apply for a pilot')}</a>` : ''}</div></section>
      ${sourceNote()}`;
  }

  const sourceNote = () => `<p class="ent-note">${pick('Сұрақтарды SANA History командасы мектеп бағдарламасы бойынша құрастырды. Бұл — ресми ҰТО тапсырмалары емес.', 'Вопросы составлены командой SANA History по школьной программе. Это не официальные задания НЦТ.', 'The questions were written by the SANA History team from the school curriculum. They are not official National Testing Centre tasks.')}</p>`;
  const eraRows = eras => Object.keys(ERAS).filter(era => eras?.[era]).map(era => { const [ok, n] = eras[era]; return `<div class="ent-era-row"><span>${esc(p(ERAS[era]))}</span><span class="ent-bar"><i class="${ok / n < .5 ? 'low' : ''}" style="width:${Math.round(ok / n * 100)}%"></i></span><b>${ok}/${n}</b></div>`; }).join('');
  /* what registering adds, for a guest: under the only card before the test, under the result after it */
  const guestBox = done => `<section class="ent-notebook ent-guest"><div><h2>${done ? pick('Дайындықты жалғастыр', 'Продолжай готовиться', 'Keep preparing') : pick('Тіркелгеннен кейін', 'После регистрации', 'After you register')}</h2>
      <p>${done ? pick('Тіркелсең, осы нәтиже аккаунтыңа сақталады.', 'Зарегистрируйся, и этот результат сохранится в аккаунте.', 'Register and this result is kept in your account.') + ' ' : ''}${pick(`Шексіз жаңа тест, қателер дәптері, ${DATES.length} датаның тренажёры және 74 сабақ ашылады. Тегін, бір минут алады.`, `Откроются новые тесты без ограничений, тетрадь ошибок, тренажёр на ${DATES.length} дат и 74 урока. Бесплатно, займёт минуту.`, `It opens unlimited new tests, a mistakes notebook, a trainer of ${DATES.length} dates and 74 lessons. Free, takes a minute.`)}</p></div>
      <button type="button" class="${done ? 'btn' : 'outline-btn'}" data-act="register">${pick('Тіркелу', 'Зарегистрироваться', 'Register')}</button></section>`;
  function guestHome(ic) {
    const last = load(RESULTS_KEY, []).at(-1);
    if (last) return `<section class="ent-score"><div class="ent-score-num"><strong>${last.score}</strong><span>/ ${last.total}</span></div>
        <div><h2>${pick('Сынақ тестің', 'Твой пробный тест', 'Your mock test')}</h2><p>${pick(`Уақыт: ${fmtTime(last.sec)}`, `Время: ${fmtTime(last.sec)}`, `Time: ${fmtTime(last.sec)}`)}</p></div></section>
      <section class="ent-eras"><h2>${pick('Кезеңдер бойынша', 'По периодам', 'By period')}</h2>${eraRows(last.eras)}</section>${guestBox(true)}${sourceNote()}`;
    return `<p class="ent-lead">${pick('«Қазақстан тарихы» — ҰБТ-дағы міндетті пән: 120 тапсырманың 20-сы. Дәл сондай тест тапсырып, қай кезеңді қайталау керегін біл.', '«История Казахстана» — обязательный предмет ЕНТ: 20 заданий из 120. Пройди такой же тест и узнай, какие периоды повторить.', 'History of Kazakhstan is compulsory in the UNT: 20 items of 120. Take a test of the same size and see which periods to review.')}</p>
      <div class="ent-modes"><a class="ent-mode" href="#ent/test" data-act="new-test"><span class="ent-mode-icon">${ic('scroll')}</span><h2>${pick('Сынақ тест', 'Пробный тест', 'Mock test')}</h2>
        <p>${pick(`${TEST_SIZE} сұрақ, бір дұрыс жауап. Соңында — қателерді талдау және кезеңдер бойынша нәтиже.`, `${TEST_SIZE} вопросов, один верный ответ. В конце — разбор ошибок и результат по периодам.`, `${TEST_SIZE} questions, one correct answer each. At the end: a review of mistakes and a result by period.`)}</p>
        <span class="ent-mode-stat">${pick('Тіркелудің керегі жоқ', 'Регистрация не нужна', 'No registration needed')}</span>
        <span class="btn">${pick('Тестті бастау', 'Начать тест', 'Start the test')}</span></a></div>
      ${guestBox(false)}${window.SANA_CLASS ? window.SANA_CLASS.entLine(ic) : ''}${sourceNote()}`;
  }

  function testView(ic) {
    if (test.done) return testResults(ic);
    const item = test.items[test.i], q = QUESTIONS[item.qi], chosen = test.answers[test.i], last = test.i === test.items.length - 1;
    const answered = test.answers.filter(a => a !== undefined).length;
    return `<div class="ent-test-head"><span>${pick(`Сұрақ ${test.i + 1} / ${test.items.length}`, `Вопрос ${test.i + 1} из ${test.items.length}`, `Question ${test.i + 1} of ${test.items.length}`)}</span>
        <span class="ent-era">${esc(p(ERAS[q.era]))}</span><span class="ent-timer" id="ent-timer">${fmtTime(Math.round((Date.now() - test.start) / 1000))}</span></div>
      <div class="ent-dots">${test.items.map((_, k) => `<button type="button" data-act="goto" data-k="${k}" class="${k === test.i ? 'current' : ''}${test.answers[k] !== undefined ? ' done' : ''}" aria-label="${k + 1}">${k + 1}</button>`).join('')}</div>
      <fieldset class="ent-question"><legend>${esc(p(q.q))}</legend>
        ${item.order.map((ai, k) => `<button type="button" class="ent-option${chosen === ai ? ' chosen' : ''}" data-act="answer" data-a="${ai}" aria-pressed="${chosen === ai}"><b>${LETTERS[k]}</b><span>${esc(p(q.a[ai]))}</span></button>`).join('')}</fieldset>
      <div class="ent-nav">
        <button type="button" class="outline-btn" data-act="prev" ${test.i ? '' : 'disabled'}>${pick('Артқа', 'Назад', 'Back')}</button>
        ${last ? '' : `<button type="button" class="outline-btn" data-act="next">${pick('Келесі', 'Далее', 'Next')}</button>`}
        <button type="button" class="btn" data-act="finish" ${answered ? '' : 'disabled'}>${pick(`Аяқтау (${answered}/${test.items.length})`, `Завершить (${answered}/${test.items.length})`, `Finish (${answered}/${test.items.length})`)}</button></div>`;
  }

  function review(q, a, n, ic) {
    const dates = relatedDates(q), wrongPick = a === undefined ? '' : p(q.a[a]);
    const linkLabel = q.link?.startsWith('#person/') ? pick('Тұлға туралы оқу', 'Читать о личности', 'Read about the person') : pick('Сабақты оқу', 'Читать урок', 'Read the lesson');
    return `<article class="ent-mistake"><h3><span>${n}</span>${esc(p(q.q))}</h3>
      <div class="ent-answers"><p class="ent-yours">${ic('lock')} ${a === undefined ? pick('Жауап берілмеді', 'Нет ответа', 'Not answered') : `${pick('Сенің жауабың', 'Твой ответ', 'Your answer')}: <b>${esc(wrongPick)}</b>`}</p>
        <p class="ent-right">${ic('check')} ${pick('Дұрыс жауап', 'Верный ответ', 'Correct answer')}: <b>${esc(p(q.a[0]))}</b></p></div>
      <div class="ent-why"><h4>${pick('Неге солай?', 'Почему так?', 'Why?')}</h4><p>${esc(p(q.x))}</p></div>
      ${dates.length ? `<div class="ent-remember"><h4>${pick('Есте сақта', 'Запомни', 'Remember')}</h4>${dates.map(d => `<span class="ent-date-chip"><b>${fmtYear(d.y)}</b> ${esc(p(d.e))}</span>`).join('')}</div>` : ''}
      <details class="ent-all"><summary>${pick('Барлық нұсқаларды салыстыру', 'Сравнить все варианты', 'Compare all options')}</summary><ul>${[0, 1, 2, 3].map(i => `<li class="${i === 0 ? 'ok' : i === a ? 'bad' : ''}">${i === 0 ? '✓' : i === a ? '✗' : '·'} ${esc(p(q.a[i]))}${i === 0 ? ` <small>${pick('дұрыс', 'верно', 'correct')}</small>` : i === a ? ` <small>${pick('сенің таңдауың', 'твой выбор', 'your choice')}</small>` : ''}</li>`).join('')}</ul></details>
      <div class="ent-mistake-actions">${q.link ? `<a class="outline-btn" href="${esc(q.link)}">${ic('book')} ${linkLabel}</a>` : ''}
        ${window.SANA_EXPLAIN && !guest() ? window.SANA_EXPLAIN.button(() => ({question: p(q.q), options: q.a.map(p), chosen: wrongPick, correct: p(q.a[0]), explanation: p(q.x)})) : ''}</div></article>`;
  }

  function testResults(ic) {
    const score = test.answers.filter(a => a === 0).length, total = test.items.length;
    const eras = {};
    test.items.forEach((item, k) => { const era = QUESTIONS[item.qi].era; eras[era] ||= [0, 0]; eras[era][1]++; if (test.answers[k] === 0) eras[era][0]++; });
    const wrong = test.items.map((item, k) => ({item, k})).filter(({k}) => test.answers[k] !== 0);
    const mock = test.kind === 'mock', left = notebook().length;
    return `<section class="ent-score"><div class="ent-score-num"><strong>${score}</strong><span>/ ${total}</span></div>
        <div><h2>${score === total ? pick('Тамаша нәтиже!', 'Отличный результат!', 'Excellent!') : score >= total * .85 ? pick('Тамаша нәтиже!', 'Отличный результат!', 'Excellent!') : score >= total * .6 ? pick('Жақсы, бірақ қайталайтын тақырыптар бар', 'Хорошо, но есть что повторить', 'Good, with a few topics to revise') : pick('Қайталауды бастайық', 'Давай повторим', 'Time to revise')}</h2>
        <p>${pick(`Уақыт: ${fmtTime(test.sec)}`, `Время: ${fmtTime(test.sec)}`, `Time: ${fmtTime(test.sec)}`)}${mock ? '' : ' · ' + pick('қателермен жұмыс', 'работа над ошибками', 'working on mistakes')}</p>
        ${mock && window.SANA_CLASS?.joined() ? `<p class="ent-sent">${ic('check')} ${pick('Нәтиже мұғалімге жіберілді', 'Результат отправлен учителю', 'Your result was sent to your teacher')}</p>` : ''}</div></section>
      ${mock ? `<section class="ent-eras"><h2>${pick('Кезеңдер бойынша', 'По периодам', 'By period')}</h2>
        ${eraRows(eras)}</section>` : ''}${guest() ? guestBox(true) : ''}
      ${wrong.length ? `<section class="ent-review"><h2>${pick('Қателерді талдау', 'Разбор ошибок', 'Review of mistakes')} <small>${wrong.length}</small></h2>
        <p class="ent-review-lead">${guest() ? pick('Әр қате үшін: дұрыс жауап, түсіндірме, есте сақтайтын даталар және барлық нұсқаларды салыстыру.', 'Для каждой ошибки: верный ответ, объяснение, даты для запоминания и сравнение всех вариантов.', 'For each mistake: the correct answer, an explanation, dates to remember and all options compared.') : pick('Әр қате үшін: дұрыс жауап, түсіндірме, есте сақтайтын даталар, барлық нұсқаларды салыстыру, сабаққа сілтеме және ЖИ түсіндіруі.', 'Для каждой ошибки: верный ответ, объяснение, даты для запоминания, сравнение всех вариантов, ссылка на урок и объяснение от ИИ.', 'For each mistake: the correct answer, an explanation, dates to remember, all options compared, a link to the lesson and an AI explanation.')}</p>
        ${wrong.map(({item, k}) => review(QUESTIONS[item.qi], test.answers[k], k + 1, ic)).join('')}</section>`
        : `<p class="ent-perfect">${pick('Бірде-бір қате жоқ!', 'Ни одной ошибки!', 'Not a single mistake!')}</p>`}
      <div class="ent-nav">${wrong.length ? `<button type="button" class="btn" data-act="retry">${pick(`Қателерді қайта шешу (${wrong.length})`, `Перерешать ошибки (${wrong.length})`, `Redo the mistakes (${wrong.length})`)}</button>` : ''}
        ${guest() ? '' : `<button type="button" class="${wrong.length ? 'outline-btn' : 'btn'}" data-act="new-test">${pick('Жаңа тест', 'Новый тест', 'New test')}</button>`}
        ${left && !wrong.length && !guest() ? `<button type="button" class="outline-btn" data-act="notebook">${pick(`Қателер дәптері (${left})`, `Тетрадь ошибок (${left})`, `Mistakes notebook (${left})`)}</button>` : ''}
        <a class="outline-btn" href="#ent">${pick('ҰБТ бетіне', 'К разделу ЕНТ', 'Back to UNT')}</a>
        ${mock && localStorage.getItem('sana-ent-plan-v1') ? `<a class="outline-btn" href="#homework">${pick('Жоспарға оралу', 'Вернуться к плану', 'Back to the plan')}</a>` : ''}</div>`;
  }

  function drillView() {
    if (drill.done) {
      const ok = drill.picked.filter((y, k) => y === DATES[drill.cards[k].di].y).length, learned = learnedCount();
      return `<section class="ent-score"><div class="ent-score-num"><strong>${ok}</strong><span>/ ${drill.cards.length}</span></div>
          <div><h2>${pick('Раунд аяқталды', 'Раунд завершён', 'Round complete')}</h2><p>${pick(`Жатталды: ${learned} / ${DATES.length}`, `Выучено: ${learned} из ${DATES.length}`, `Learned: ${learned} of ${DATES.length}`)}</p>
          <span class="ent-bar"><i style="width:${Math.round(learned / DATES.length * 100)}%"></i></span></div></section>
        <ul class="ent-date-list">${drill.cards.map((c, k) => { const d = DATES[c.di], right = drill.picked[k] === d.y; return `<li class="${right ? 'ok' : 'bad'}"><b>${fmtYear(d.y)}</b> ${esc(p(d.e))}</li>`; }).join('')}</ul>
        <div class="ent-nav"><button type="button" class="btn" data-act="new-drill">${pick('Келесі раунд', 'Следующий раунд', 'Next round')}</button><a class="outline-btn" href="#ent/test" data-act="new-test">${pick('Сынақ тест', 'Пробный тест', 'Mock test')}</a><a class="outline-btn" href="#ent">${pick('ҰБТ бетіне', 'К разделу ЕНТ', 'Back to UNT')}</a></div>`;
    }
    const card = drill.cards[drill.i], d = DATES[card.di], chosen = drill.picked[drill.i], shown = chosen !== undefined;
    return `<div class="ent-test-head"><span>${pick(`Карточка ${drill.i + 1} / ${drill.cards.length}`, `Карточка ${drill.i + 1} из ${drill.cards.length}`, `Card ${drill.i + 1} of ${drill.cards.length}`)}</span><span class="ent-era">${esc(p(ERAS[d.era]))}</span></div>
      <fieldset class="ent-question ent-card"><legend>${esc(p(d.e))}</legend><p class="ent-ask">${pick('Бұл қай жылы болды?', 'В каком году это произошло?', 'In which year did this happen?')}</p>
        <div class="ent-years">${card.options.map(y => `<button type="button" class="ent-option${shown && y === d.y ? ' right' : ''}${shown && y === chosen && y !== d.y ? ' wrong' : ''}" data-act="year" data-y="${y}" ${shown ? 'disabled' : ''}>${fmtYear(y)}</button>`).join('')}</div>
        ${shown ? `<p class="ent-feedback ${chosen === d.y ? 'ok' : 'bad'}" role="status">${chosen === d.y ? pick('Дұрыс!', 'Верно!', 'Correct!') : pick(`Дұрыс жауап: ${fmtYear(d.y)}`, `Верный ответ: ${fmtYear(d.y)}`, `Correct answer: ${fmtYear(d.y)}`)}</p>` : ''}</fieldset>
      <div class="ent-nav">${shown ? `<button type="button" class="btn" data-act="drill-next">${drill.i === drill.cards.length - 1 ? pick('Нәтиже', 'Результат', 'Results') : pick('Келесі', 'Далее', 'Next')}</button>` : ''}</div>`;
  }

  /* ---------- page ---------- */
  let ctxRef = null, view = '';
  function paint() {
    const {ic, crumbs} = ctxRef, main = document.getElementById('main');
    const title = pick('ҰБТ: Қазақстан тарихы', 'ЕНТ: История Казахстана', 'UNT: History of Kazakhstan');
    const sub = view === 'test' ? (test.kind === 'mock' ? pick('Сынақ тест', 'Пробный тест', 'Mock test') : test.kind === 'retry' ? pick('Қателермен жұмыс', 'Работа над ошибками', 'Working on mistakes') : pick('Қателер дәптері', 'Тетрадь ошибок', 'Mistakes notebook')) : view === 'dates' ? pick('Даталар тренажёры', 'Тренажёр дат', 'Dates trainer') : '';
    const body = view === 'test' ? testView(ic) : view === 'dates' ? drillView() : guest() ? guestHome(ic) : home(ic);
    main.innerHTML = `<div class="shell inner ent-page ent-${view || 'home'}" data-i18n-skip>${crumbs(sub ? [[pick('ҰБТ', 'ЕНТ', 'UNT'), '#ent'], [sub]] : [...(guest() ? [] : [[pick('Жаттығу', 'Практика', 'Practice'), '#practice']]), [pick('ҰБТ', 'ЕНТ', 'UNT')]])}
      <div class="eyebrow">${ic('award')} ${pick('ҰБТ · міндетті пән', 'ЕНТ · обязательный предмет', 'UNT · compulsory subject')}</div>
      <h1 class="page-title">${sub ? esc(sub) : title}</h1>${body}</div>`;
    main.querySelector('.ent-page').addEventListener('click', onClick);
    clearInterval(timer);
    if (view === 'test' && !test.done) timer = setInterval(() => { const el = document.getElementById('ent-timer'); if (!el) return clearInterval(timer); el.textContent = fmtTime(Math.round((Date.now() - test.start) / 1000)); }, 1000);
    return title;
  }
  function go(hash) { if (location.hash === hash) paint(); else location.hash = hash; }
  function onClick(e) {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'register') { window.SANA_ONBOARD?.openAuth(false); return; }
    if (act === 'new-test') { e.preventDefault(); test = newTest(); go('#ent/test'); return; }
    if (act === 'retry') { test = newTest('retry', test.items.filter((_, k) => test.answers[k] !== 0).map(item => item.qi)); go('#ent/test'); scrollTo(0, 0); return; }
    if (act === 'notebook') { e.preventDefault(); const qis = notebook(); if (!qis.length) return; test = newTest('notebook', qis.slice(0, TEST_SIZE)); go('#ent/test'); scrollTo(0, 0); return; }
    if (act === 'new-drill') { e.preventDefault(); drill = newDrill(); go('#ent/dates'); return; }
    if (act === 'answer') { test.answers[test.i] = +el.dataset.a; if (test.i < test.items.length - 1) test.i++; }
    else if (act === 'goto') test.i = +el.dataset.k;
    else if (act === 'prev') test.i = Math.max(0, test.i - 1);
    else if (act === 'next') test.i = Math.min(test.items.length - 1, test.i + 1);
    else if (act === 'finish') {
      const left = test.items.length - test.answers.filter(a => a !== undefined).length;
      if (left && !confirm(pick(`${left} сұраққа жауап берілмеді. Тестті аяқтау керек пе?`, `Без ответа осталось вопросов: ${left}. Завершить тест?`, `${left} questions are unanswered. Finish the test?`))) return;
      finishTest(); scrollTo(0, 0);
    } else if (act === 'year') {
      const y = +el.dataset.y, d = DATES[drill.cards[drill.i].di], m = load(DATES_KEY, {});
      drill.picked[drill.i] = y; m[d.id] = y === d.y ? Math.min(3, (m[d.id] || 0) + 1) : 0; save(DATES_KEY, m);
    } else if (act === 'drill-next') { if (drill.i < drill.cards.length - 1) drill.i++; else drill.done = true; }
    else return;
    paint();
    main().querySelector('.ent-option.chosen, .ent-option:not([disabled]), [data-act="drill-next"]')?.focus({preventScroll: true});
  }
  const main = () => document.getElementById('main');

  function render(id, ctx) {
    ctxRef = ctx; view = id === 'test' || id === 'dates' ? id : '';
    /* the free test is used: no new one, but the result just seen and work on its mistakes stay open */
    if (view === 'test' && guestDone() && (!test || !test.done && test.kind === 'mock')) { test = null; view = ''; }
    if (view === 'test' && !test) test = newTest();
    if (view === 'dates' && !drill) drill = newDrill();
    return {title: paint(), dispose: () => clearInterval(timer)};
  }
  P.register('ent', {nav: 'ent', render});
  /* a fresh mock test from another page (the ЕНТ plan) */
  const start = () => { test = newTest(); if (location.hash === '#ent/test' && ctxRef) paint(); else location.hash = '#ent/test'; };
  /* for the home page: the last mock test and the period with the lowest share of right answers in the last three */
  function summary() {
    const mocks = load(RESULTS_KEY, []), eras = {};
    if (!Array.isArray(mocks) || !mocks.length) return {last: null, weak: null};
    for (const r of mocks.slice(-3)) for (const [era, [ok, n]] of Object.entries(r.eras || {})) { eras[era] ||= [0, 0]; eras[era][0] += ok; eras[era][1] += n; }
    const low = Object.entries(eras).filter(([era, [ok, n]]) => ERAS[era] && n >= 2 && ok < n).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0];
    return {last: mocks.at(-1), weak: low ? p(ERAS[low[0]]) : null};
  }
  window.SANA_ENT = {summary, newTest, newDrill, start, TEST_SIZE};
})();
