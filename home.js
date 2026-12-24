'use strict';

/* The home page: a newcomer, a student and a teacher each see their own (docs/superpowers/specs/2026-12-22-home-design.md).
   app.js gives the next lesson and draws the page through render(); homework.js fills the card of a student, battle.js the banner.
   A student sees one thing to do today and the snow leopard; everything else has its own place in the menu. */
(() => {
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const p = arr => pick(...arr);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const WHO = 'sana-auth-home'; // what the last sign-in check said, so that the page does not jump; never synced (auth.js)
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const firstName = s => String(s || '').trim().split(/\s+/)[0].slice(0, 24);
  const ruCount = (n, one, few, many) => { const d = n % 10, h = n % 100; return `${n} ${d === 1 && h !== 11 ? one : d > 1 && d < 5 && (h < 12 || h > 14) ? few : many}`; };
  const students = n => pick(`${n} оқушы`, ruCount(n, 'ученик', 'ученика', 'учеников'), `${n} student${n === 1 ? '' : 's'}`);

  /* who is looking: {kind: 'newcomer' | 'student' | 'teacher', name, guest} */
  function view(state) {
    const A = window.SANA_AUTH, member = window.SANA_CLASS?.member?.();
    let who = read(WHO, null);
    if (A?.known && A.enabled) {
      const name = firstName(A.user?.name);
      who = A.user ? {role: A.user.role || 'student', name, goal: A.user.goal || (who?.name === name && who.goal) || ''} : null;
      try { who ? localStorage.setItem(WHO, JSON.stringify(who)) : localStorage.removeItem(WHO); } catch {}
    }
    if (who) return {kind: who.role === 'teacher' ? 'teacher' : 'student', name: firstName(who.name), guest: false};
    if (member) return {kind: 'student', name: firstName(member.name), guest: true};
    return {kind: state.completed.length ? 'student' : 'newcomer', name: '', guest: true};
  }

  /* what the student needs the site for: 'ent', 'school', 'interest'…, '' when nobody asked (a guest); undefined while sign-in is being checked */
  function goal() {
    view({completed: []});
    const who = read(WHO, null);
    return who?.goal || (window.SANA_AUTH && !window.SANA_AUTH.known ? undefined : '');
  }

  const STAR = 'M12 0c1.2 7.4 4.6 10.8 12 12-7.4 1.2-10.8 4.6-12 12-1.2-7.4-4.6-10.8-12-12 7.4-1.2 10.8-4.6 12-12z';
  const star = (cls = '', data = '') => `<svg class="hm-star${cls ? ' ' + cls : ''}" viewBox="-1 -1 26 26" aria-hidden="true"${data}><path d="${STAR}"/></svg>`;
  const mark = done => star(done ? 'is-done' : 'is-open');
  const btn = (href, label, cls = '') => `<a class="hm-btn${cls ? ' ' + cls : ''}" href="${href}">${label}</a>`;
  const band = '<div class="hm-band" aria-hidden="true"></div>';

  const lead = (label, title, rest) => `<section class="hm-paper hm-lead"><div><p class="hm-label">${label}</p><h2>${title}</h2></div>${rest}</section>`;

  /* the last mock test, known before ent.js has loaded */
  const lastTest = () => { const list = read('sana-ent-results', []), r = Array.isArray(list) && list.at(-1); return r && r.total ? r : null; };
  const testScore = r => pick(`${r.score}/${r.total}`, `${r.score} из ${r.total}`, `${r.score} of ${r.total}`);
  /* the other reason to come: one mock test is open before registration */
  function entHint() {
    const r = lastTest();
    return `<p class="hm-goal">${r ? `${pick('ҰБТ сынақ тестің', 'Твой пробный тест ЕНТ', 'Your UNT mock test')}: <a href="#ent">${testScore(r)}</a>`
      : `${pick('ҰБТ тапсырасың ба?', 'Сдаёшь ЕНТ?', 'Taking the UNT?')} <a href="#ent/test">${pick('Тіркелусіз сынақ тест', 'Пробный тест без регистрации', 'A mock test, no registration')}</a>`}</p>`;
  }
  function firstCard({next, lessonUrl}) {
    const l = window.SANA_I18N?.lesson ? window.SANA_I18N.lesson(next) : next;
    return lead(pick('Алғашқы сабақ', 'Первый урок', 'First lesson'), esc(l.title),
      `<p>${pick('Қысқа әңгімені оқып, сұрақтарға жауап бер. Әзірге тіркелу керек емес.', 'Прочитай короткую историю и ответь на вопросы. Регистрация пока не нужна.', 'Read a short story and answer the questions. No need to register yet.')}</p>` + btn(lessonUrl(next), pick('Алғашқы сабақты бастау', 'Начать первый урок', 'Start the first lesson'), 'is-wide') + entHint());
  }

  /* ---------- ЕНТ ---------- */
  function entCard() {
    const s = window.SANA_ENT?.summary?.(), plan = window.SANA_ENT_PLAN?.day();
    let line, label = pick('Сұрақ шешу', 'Решать вопросы', 'Answer questions'), href = '#ent';
    if (plan) {
      href = '#ent-plan'; label = pick('Прогресті көру', 'Посмотреть прогресс', 'See the progress');
      line = pick(`ҰБТ-ға ${plan.left} күн қалды. Бүгінгі сұрақтар күн жоспарында.`, `До ЕНТ осталось дней: ${plan.left}. Вопросы на сегодня в плане на день.`, `${plan.left} days to the UNT. Today’s questions are in the plan for today.`);
    } else if (s?.last) line = s.weak ? pick(`Ең әлсіз тақырыбың: ${s.weak}. Осыдан бастап қайтала.`, `Больше всего ошибок: ${s.weak}. Повтори эту тему.`, `Most mistakes: ${s.weak}. Review this topic.`)
      : pick('Нәтижең жақсы. Тағы бір тест шешіп көр.', 'Хороший результат. Попробуй ещё один тест.', 'A good result. Try another test.');
    else { line = pick('20 сұрақтық сынақ тест қай тақырыпты қайталау керегін көрсетеді.', 'Пробный тест из 20 вопросов покажет, какие темы повторить.', 'A mock test of 20 questions shows which topics to review.'); label = pick('Тестті бастау', 'Начать тест', 'Start the test'); }
    return `<h2>${entTitle()}</h2><p>${esc(line)}</p>
      ${s?.last ? `<p class="hm-score">${pick(`<b>${s.last.score}/${s.last.total}</b> соңғы сынақ тестте`, `<b>${s.last.score} из ${s.last.total}</b> в последнем пробном тесте`, `<b>${s.last.score} of ${s.last.total}</b> in the last mock test`)}</p>` : ''}${btn(href, label, 'is-navy')}
      ${window.SANA_AUTH?.user && goal() !== 'ent' && !plan ? `<p class="hm-goal" role="status"><button type="button" data-hm="ent">${pick('Күн жоспарына ҰБТ сұрақтарын қосу', 'Добавить вопросы ЕНТ в план на день', 'Add UNT questions to the plan for the day')}</button></p>` : ''}`;
  }

  /* the same choice as under the plan (homework.js); when it is saved, app.js draws the page again with the ЕНТ card */
  const wantEnt = box => box.querySelector('[data-hm="ent"]')?.addEventListener('click', async e => {
    e.target.disabled = true;
    if (await window.SANA_AUTH.setGoal('ent')) { document.querySelector('.hm-ent h2')?.setAttribute('tabindex', '-1'); document.querySelector('.hm-ent h2')?.focus({preventScroll: true}); }
    else if (box.querySelector('.hm-goal')) box.querySelector('.hm-goal').textContent = pick('Сақталмады. Интернетті тексеріп, қайталап көр.', 'Не сохранилось. Проверь интернет и попробуй ещё раз.', 'Not saved. Check your connection and try again.');
  });
  const entTitle = () => pick('ҰБТ-ға дайындық', 'Подготовка к ЕНТ', 'UNT preparation');

  /* a guest: one mock test is open; most of the site opens after registration, so after the test the card says so */
  const guest = () => !!window.SANA_AUTH?.known && !!window.SANA_ACCESS && !window.SANA_ACCESS.full();
  const guestCard = asked => lastTest() ? registerCard(asked, lastTest()) : `<h2>${entTitle()}</h2>
    <p>${pick('20 сұрақтық сынақ тест тіркелусіз ашық. Соңында — қателерді талдау.', 'Пробный тест из 20 вопросов открыт без регистрации. В конце — разбор ошибок.', 'A mock test of 20 questions is open without registration, with a review of your mistakes.')}</p>
    ${btn('#ent/test', pick('Тестті бастау', 'Начать тест', 'Start the test'), 'is-navy')}
    ${asked ? '' : `<p class="hm-goal"><button type="button" data-hm="login">${pick('Тіркелу: бәрі ашылады, тегін', 'Зарегистрироваться: откроется всё, бесплатно', 'Register: opens everything, free')}</button></p>`}`;
  const registerCard = (asked, r) => `<h2>${pick('Тіркелгеннен кейін бәрі ашылады', 'После регистрации откроется всё', 'Register to open everything')}</h2>
    <p>${pick('74 сабақ, ҰБТ-ның барлық сынақ тесті, 100 тұлға, карталар мен ойындар. Тегін, бір минут алады.', '74 урока, все пробные тесты ЕНТ, 100 личностей, карты и игры. Бесплатно, займёт минуту.', '74 lessons, all the UNT mock tests, 100 figures, maps and games. Free, takes a minute.')}</p>
    <p class="hm-score">${pick(`<b>${testScore(r)}</b> сынақ тестте`, `<b>${testScore(r)}</b> в пробном тесте`, `<b>${testScore(r)}</b> in the mock test`)}</p>
    ${asked ? '' : `<button type="button" class="hm-btn is-navy" data-hm="login">${pick('Тіркелу', 'Зарегистрироваться', 'Register')}</button>`}`;

  /* the ЕНТ card of «Жаттығу» (places.js) */
  function mountEnt(box) {
    box.innerHTML = `<h2>${entTitle()}</h2>`;
    const draw = () => { if (!box.isConnected) return; box.innerHTML = guest() ? guestCard(false) : entCard(); register(box); wantEnt(box); window.SANA_ACCESS?.decorate(box); };
    whenReady(() => { draw(); addEventListener('sana:entplan', draw, {once: true}); }); // the personal plan may be known a little later
  }

  /* ---------- the four doors ---------- */
  const DOORS = {
    lessons: ['home-lessons', null, ['Сабақтар', 'Уроки', 'Lessons'], ['Ретімен 74 сабақ', '74 урока по порядку', '74 lessons in order'], '40% 60%'],
    practice: ['home-games', '#practice', ['Жаттығу', 'Тренировка', 'Practice'], ['ҰБТ, даталар, ойындар', 'ЕНТ, даты, игры', 'UNT, dates, games'], '50% 20%'],
    games: ['home-games', '#games', ['Ойындар', 'Игры', 'Games'], ['Сайыс, шахмат, жұмбақ', 'Битвы, шахматы, загадки', 'Battles, chess, riddles'], '50% 20%'],
    cities: ['home-cities', '#worlds', ['3D қалалар', '3D-города', '3D cities'], ['Сауран және музейлер', 'Сауран и музеи', 'Sauran and museums'], '40% 50%'],
    atlas: ['home-library', '#library', ['Атлас', 'Атлас', 'Atlas'], ['141 карта, 100 тұлға', '141 карта, 100 личностей', '141 maps, 100 figures'], '50% 22%']};
  const tiles = (title, doors, {img, lessonsUrl}) => `<section class="hm-open" data-i18n-skip><h2>${title}</h2><div class="hm-tiles">${doors.map(d => DOORS[d]).map(([art, href, name, note, at]) =>
    `<a class="hm-tile" href="${href || lessonsUrl}"><img src="${img(art)}" alt="" loading="lazy" style="object-position:${at}"><span><b>${p(name)}</b><small>${p(note)}</small></span></a>`).join('')}</div></section>`;

  /* ---------- the snow leopard on the home page ---------- */
  let bars = null, mood = '';
  const LINES = {
    first: ['Мен Барыспын. Жүр, бірге барамыз!', 'Я Барс. Пойдём со мной!', 'I’m Bars. Come with me!'],
    lesson: ['Бүгін алға жүреміз!', 'Сегодня идём дальше!', 'Today we go further!'], check: ['Деңгейді тексеретін кез келді!', 'Пора проверить уровень!', 'Time for the level check!'],
    teacher: ['Мұғалім тапсырма берді.', 'Есть задание от учителя.', 'Your teacher has set homework.'], fix: ['Кел, қателерді түзетейік.', 'Давай исправим ошибки.', 'Let’s fix the mistakes.'],
    review: ['Кел, өткенді еске түсірейік.', 'Давай вспомним пройденное.', 'Let’s recall what you learned.'], ent: ['ҰБТ-ға тағы бір қадам.', 'Ещё один шаг к ЕНТ.', 'One more step to the UNT.'],
    login: ['Әрі қарай жүру үшін тіркел.', 'Чтобы идти дальше, зарегистрируйся.', 'Register to go on.'], done: ['Бүгінге бәрі бітті. Демаламыз!', 'На сегодня всё. Отдыхаем!', 'All done for today. Let’s rest!']};
  LINES.dates = LINES.mock = LINES.ent;
  /* what the leopard says about the step the card shows (homework.js) */
  function speak(step) {
    const line = document.querySelector('.hm-line'), box = document.querySelector('.hm-bars');
    if (!line || !box || !LINES[step]) return;
    const text = p(LINES[step]), pose = step === 'done' ? 'sleep' : 'hi';
    if (line.textContent !== text) line.textContent = text;
    if (pose !== mood) { mood = pose; bars?.pose(pose); }
  }
  function mountBars(step) {
    const box = document.querySelector('.hm-bars');
    mood = step === 'done' ? 'sleep' : 'hi';
    bars = window.SANA_BARS ? new window.SANA_BARS(box, mood) : null;
    box.onclick = () => { if (mood === 'hi') bars?.wave(); };
    speak(step);
  }
  const scene = title => `<div class="hm-scene"><div class="hm-bubble">${title}<p class="hm-line"></p></div><button type="button" class="hm-bars" aria-label="${pick('Барыс. Бассаң, қол бұлғайды', 'Барс. Нажми, и он помашет', 'The snow leopard. Press and it waves')}"></button></div>`;

  /* ---------- teacher ---------- */
  const SHOWN = 4; // classes on the home page; the rest are on #class
  const ICONS = {plus: 'M12 5v14M5 12h14', slides: 'M3 5h18v11H3zM12 16v4M8 20h8', ai: 'M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z', battle: 'M5 4l14 14M19 4L5 18M4 15l5 5M20 15l-5 5'};
  let teacher = null; // {email, classes: [{code, name, students, homework}], more} — stays in memory: these are other people's names
  async function loadTeacher() {
    const api = window.SANA_CLASS.api, list = await api('');
    if (!list.ok) throw new Error(String(list.status));
    const all = list.data.classes.slice().sort((a, b) => b.created - a.created);
    const full = await Promise.all(all.slice(0, SHOWN).map(c => api('/' + c.code)));
    return {email: window.SANA_AUTH.user?.email, more: all.length - SHOWN, classes: all.slice(0, SHOWN).map((c, i) => ({code: c.code, name: c.name, students: full[i].ok ? full[i].data.students : null, homework: full[i].data.homework || []}))};
  }
  /* a question of a homework: the teacher's own, or from the ЕНТ bank */
  function questionText(hw, id) {
    if (Array.isArray(hw.custom)) return hw.custom[hw.questions.indexOf(id)]?.q || '';
    const q = window.SANA_ENT_DATA?.QUESTIONS.find(x => x.id === id);
    return q ? p(q.q) : '';
  }
  function teacherLead(data) {
    const newest = data.classes.filter(c => c.students).flatMap(c => c.homework.map(hw => ({c, hw}))).sort((a, b) => (b.hw.created || 0) - (a.hw.created || 0))[0];
    if (!data.classes.length) return lead(pick('Алдымен', 'С чего начать', 'Start here'), pick('Сыныбыңызды жинаңыз', 'Соберите свой класс', 'Set up your class'),
      `<p>${pick('Сынып құрып, кодты оқушыларға беріңіз. Оқушыларға аккаунт керек емес.', 'Создайте класс и раздайте ученикам код. Аккаунт им не нужен.', 'Create a class and give your students the code. They need no account.')}</p>` + btn('#class', pick('Сынып құру', 'Создать класс', 'Create a class'), 'is-wide'));
    if (!newest) {
      const c = data.classes[0], empty = c.students && !c.students.length;
      return lead(esc(c.name), empty ? pick(`Сынып коды: ${c.code}`, `Код класса: ${c.code}`, `Class code: ${c.code}`) : pick('Алғашқы тапсырманы беріңіз', 'Дайте первое задание', 'Set the first homework'),
        `<p>${empty ? pick('Кодты оқушыларға айтыңыз, олар қосылған соң тапсырма бере аласыз.', 'Назовите код ученикам. Когда они войдут, дайте им задание.', 'Tell your students the code. Once they join, set them homework.')
          : pick('Сабақты таңдаңыз. Сұрақтарды сайт өзі қосады және өзі тексереді.', 'Выберите урок. Вопросы сайт добавит и проверит сам.', 'Choose a lesson. The site adds the questions and checks them.')}</p>` + btn(`#class/${c.code}${empty ? '' : '/homework'}`, empty ? pick('Сыныпты ашу', 'Открыть класс', 'Open the class') : pick('Тапсырма беру', 'Дать задание', 'Set homework'), 'is-wide'));
    }
    const {c, hw} = newest, r = globalThis.SANA_HOMEWORK_CORE.report(hw, c.students), total = c.students.length, missed = r.missed[0] && questionText(hw, r.missed[0].id);
    return lead(pick(`Үй тапсырмасы, ${esc(c.name)}`, `Домашнее задание, ${esc(c.name)}`, `Homework, ${esc(c.name)}`), pick(`${total} оқушыдан ${r.done} тапсырды`, `Сдали ${r.done} из ${total}`, `${r.done} of ${total} handed in`),
      `<div class="hm-bar" aria-hidden="true">${total <= 40 ? c.students.map((s, i) => `<i${i < r.done ? ' class="on"' : ''}></i>`).join('') : `<i class="on" style="flex-grow:${r.done}"></i><i style="flex-grow:${total - r.done}"></i>`}</div>
      ${missed ? `<p>${pick('Ең көп қате', 'Чаще всего ошибались', 'Most often wrong')}: ${esc(missed)}</p>` : ''}` + btn(`#class/${c.code}/homework`, pick('Жауаптарды көру', 'Посмотреть ответы', 'See the answers'), 'is-wide'));
  }
  const teacherWait = () => lead(pick('Үй тапсырмасы', 'Домашнее задание', 'Homework'), pick('Жүктелуде…', 'Загружаю…', 'Loading…'), '');
  const teacherError = () => lead(pick('Үй тапсырмасы', 'Домашнее задание', 'Homework'), pick('Сыныптар жүктелмеді', 'Классы не загрузились', 'The classes did not load'),
    `<p>${pick('Интернетті тексеріп, қайталап көріңіз.', 'Проверьте интернет и попробуйте ещё раз.', 'Check your connection and try again.')}</p><button type="button" class="hm-btn is-wide" data-hm="again">${pick('Қайталау', 'Повторить', 'Try again')}</button>`);
  function actions(data) {
    const one = data?.classes.length === 1 && data.classes[0].code; // the battle lives in a class: one class opens at once, of several the teacher chooses
    const act = (icon, href, title, note) => `<a class="hm-act" href="${href}"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[icon]}"/></svg></span><span><b>${title}</b><small>${note}</small></span></a>`;
    return act('plus', '#class/-/homework', pick('Тапсырма беру', 'Дать задание', 'Set homework'), pick('Сынып пен сабақты таңдаңыз', 'Выберите класс и урок', 'Choose a class and a lesson'))
      + act('slides', '#class/-/slides', pick('Сабаққа презентация', 'Презентация к уроку', 'Slides for a lesson'), pick('Сабақ мәтінінен өзі жиналады', 'Соберётся сама по тексту урока', 'Built from the lesson text'))
      + act('battle', one ? `#class/${one}/battle` : '#class', pick('Сынып сайысы', 'Битва класса', 'Class battle'), pick('Бүкіл экрандағы викторина', 'Викторина на весь экран', 'A quiz on the big screen'))
      + act('ai', '#teacher-ai', pick('ИИ көмекші', 'ИИ-помощник', 'AI helper'), pick('Сабақ жоспары мен сұрақтар', 'План урока и вопросы', 'A lesson plan and questions'));
  }
  const classRows = data => `<h2>${pick('Менің сыныптарым', 'Мои классы', 'My classes')}</h2>${data.classes.map(c => `<a class="hm-class" href="#class/${c.code}"><b>${esc(c.name)}</b><span>${c.students ? students(c.students.length) : c.code}</span></a>`).join('')}
    ${data.more > 0 ? `<a class="hm-class-all" href="#class">${pick(`Тағы ${data.more} сынып`, `Ещё классов: ${data.more}`, `${data.more} more`)}</a>` : ''}`;
  function mountTeacher(root) {
    const box = root.querySelector('.hm-lead-box'), acts = root.querySelector('.hm-acts'), list = root.querySelector('.hm-classes');
    const draw = () => { box.innerHTML = teacherLead(teacher); acts.innerHTML = actions(teacher); list.hidden = !teacher.classes.length; list.innerHTML = classRows(teacher); };
    const load = () => loadTeacher().then(data => { teacher = data; if (box.isConnected) draw(); }, () => {
      if (!box.isConnected || teacher) return;
      box.innerHTML = teacherError();
      box.querySelector('[data-hm="again"]').onclick = () => { box.innerHTML = teacherWait(); load(); };
    });
    if (!window.SANA_AUTH?.user) return; // the sign-in check draws the page again
    if (teacher?.email !== window.SANA_AUTH.user.email) teacher = null;
    if (teacher) draw();
    load();
  }

  /* ---------- the page ---------- */
  function render(ctx) {
    const {state} = ctx, who = view(state), main = document.getElementById('main'), kind = who.kind;
    const greet = kind === 'newcomer' ? pick('Қазақстан тарихы', 'История Казахстана', 'History of Kazakhstan')
      : kind === 'teacher' ? (who.name ? pick(`Сәлеметсіз бе, ${esc(who.name)}!`, `Здравствуйте, ${esc(who.name)}!`, `Hello, ${esc(who.name)}!`) : pick('Сәлеметсіз бе!', 'Здравствуйте!', 'Hello!'))
      : who.name ? pick(`Сәлем, ${esc(who.name)}!`, `Привет, ${esc(who.name)}!`, `Hi, ${esc(who.name)}!`) : pick('Сәлем!', 'Привет!', 'Hi!');
    const top = {
      teacher: () => `<h1>${greet}</h1><div class="hm-lead-box">${teacherWait()}</div>`,
      newcomer: () => `<h1>${greet}</h1>${scene('')}${firstCard(ctx)}`,
      /* one thing to do today; the rest of the plan is a few quiet lines under it */
      student: () => `${scene(`<h1>${greet}</h1>`)}<div id="homework-card" class="hm-today">${window.SANA_HOMEWORK.cardHtml(null, state)}</div>`}[kind]();
    const doors = (title, list) => band + tiles(title, list, ctx);
    const rest = {
      teacher: () => `<div class="hm-row"><section class="hm-blue hm-acts" data-i18n-skip>${actions(null)}</section><section class="hm-paper hm-classes" data-i18n-skip hidden></section></div>${doors(pick('Сайт материалдары', 'Материалы сайта', 'Site materials'), ['lessons', 'games', 'cities', 'atlas'])}`,
      newcomer: () => `${doors(pick('Мұнда не бар', 'Что здесь есть', 'What is here'), ['lessons', 'practice', 'cities', 'atlas'])}<section class="hm-blue hm-teach" data-i18n-skip><h2>${pick('Мұғалімсіз бе?', 'Вы учитель?', 'Are you a teacher?')}</h2><p>${pick('Сынып жинап, тапсырма беріңіз, дайын презентация көрсетіңіз.', 'Соберите класс, давайте задания и показывайте готовые презентации.', 'Set up a class, give homework and show ready-made slides.')}</p>${btn('#class/-/teacher', pick('Сынып құру', 'Создать класс', 'Create a class'), 'is-line')}</section>`,
      student: () => ''}[kind]();
    document.documentElement.dataset.home = kind;
    main.innerHTML = `<div class="hm is-${kind}"><section class="hm-hero" data-i18n-skip><div class="hm-hero-in">${top}${kind === 'student' ? '<div id="classbattle-banner"></div>' : ''}</div>${kind === 'student' ? '' : band}</section>${rest ? `<div class="hm-body">${rest}</div>` : ''}</div>`;
    motion();
    login();
    window.SANA_LIVING?.start(main.querySelector('.hm-hero'));
    register(main);
    if (kind !== 'teacher') mountBars(kind === 'newcomer' ? 'first' : window.SANA_HOMEWORK.stepNow(null, state));
    if (kind === 'teacher') whenReady(() => { if (main.querySelector('.hm-acts')) mountTeacher(main); });
    if (kind === 'student') whenReady(() => {
      const card = document.getElementById('homework-card');
      if (!card) return;
      window.SANA_HOMEWORK?.mountCard(card, ctx);
      window.SANA_BATTLE?.mountBanner(document.getElementById('classbattle-banner'));
    });
  }
  /* the ЕНТ questions come with the later files (later.js) */
  const whenReady = f => window.SANA_LATER ? window.SANA_LATER.whenReady(f) : f();

  /* the header: coins for a student on every page (app.js), «Кіру» for a guest on the home page */
  function coins(state) {
    if (view(state).kind !== 'student') return;
    document.querySelector('#mast .user-wrap')?.insertAdjacentHTML('beforebegin', `<a class="hm-coins" href="#shop" data-i18n-skip aria-label="${pick('Сана-коиндер, дүкен', 'Сана-коины, магазин', 'Sana-coins, shop')}">${star()}<b data-coins>${window.SANA_COINS?.view().balance || 0}</b></a>`);
  }
  /* the switch of the living picture (living.js); the choice stays on this device */
  function motion() {
    const wrap = document.querySelector('#mast .user-wrap');
    if (!wrap || document.querySelector('#mast .hm-motion')) return;
    let saved = null; try { saved = localStorage.getItem('living-picture'); } catch {}
    const on = saved ? saved === 'on' : window.SANA_LIVING ? window.SANA_LIVING.wanted() : !matchMedia('(prefers-reduced-motion: reduce)').matches, name = pick('Анимация', 'Анимация', 'Animation');
    (document.querySelector('#mast .hm-coins') || wrap).insertAdjacentHTML('beforebegin', `<button type="button" class="hm-motion" role="switch" aria-checked="${on}" aria-label="${name}" title="${name}" data-i18n-skip><i>${star()}</i></button>`);
    const button = document.querySelector('#mast .hm-motion');
    button.onclick = () => whenReady(() => {
      const next = button.getAttribute('aria-checked') !== 'true';
      window.SANA_LIVING.set(next);
      document.querySelector('.hm-say')?.remove();
      button.insertAdjacentHTML('afterend', `<span class="hm-say" role="status" data-i18n-skip>${next && !window.SANA_LIVING.wanted() ? pick('Бұл құрылғы анимацияны көрсете алмайды', 'Это устройство не может показать анимацию', 'This device cannot show the animation') : next ? pick('Анимация қосылды', 'Анимация включена', 'Animation is on') : pick('Анимация өшірілді', 'Анимация выключена', 'Animation is off')}</span>`);
      const say = button.nextElementSibling; setTimeout(() => say.remove(), 1800);
    });
  }
  const register = root => root.querySelector('[data-hm="login"]')?.addEventListener('click', () => window.SANA_ONBOARD?.openAuth(false));
  function login() {
    const wrap = document.querySelector('#mast .user-wrap');
    if (!wrap || !window.SANA_AUTH?.known || !window.SANA_AUTH.enabled || window.SANA_ACCESS?.full()) return;
    wrap.insertAdjacentHTML('beforebegin', `<button type="button" class="hm-login" data-i18n-skip>${pick('Кіру', 'Войти', 'Sign in')}</button>`);
    document.querySelector('#mast .hm-login').onclick = () => window.SANA_ONBOARD?.openAuth(false);
  }

  window.SANA_HOME = {view, goal, render, mark, star, coins, register, speak, mountEnt, entHint, guest};
})();
