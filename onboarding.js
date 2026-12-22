'use strict';

/* First visit: choose a language, then the site opens as a demo (access.js). «Тіркелу» opens sign-in: Google, or a
   class code for students. After a first Google sign-in a short questionnaire (server/users.mjs) completes the
   registration and opens all the material. Then a short guide to the menu. Flags live in sana-onboard (synced with
   the account), the class membership in sana-auth-class (class.js, never synced). Replay the guide from the user menu. */
(() => {
  const KEY = 'sana-onboard';
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const write = patch => { try { localStorage.setItem(KEY, JSON.stringify({...read(), ...patch})); } catch {} };
  const needsProfile = () => Boolean(window.SANA_AUTH?.user && !window.SANA_AUTH.user.profile);
  const needsConsent = () => window.SANA_AUTH?.user?.consent === false;
  let gate = null, authKnown = false, authOpen = false;

  const LANGS = [['kk', 'Қазақша', 'Сәлем!'], ['ru', 'Русский', 'Привет!'], ['en', 'English', 'Hello!']];
  const GOOGLE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

  function lock(on) {
    for (const id of ['mast', 'main', 'foot']) { const el = document.getElementById(id); if (el) on ? el.setAttribute('inert', '') : el.removeAttribute('inert'); }
    document.documentElement.classList.toggle('ob-locked', on);
  }
  function shell(inner) {
    if (!gate) {
      gate = document.createElement('div');
      gate.className = 'ob-gate';
      gate.setAttribute('role', 'dialog');
      gate.setAttribute('aria-modal', 'true');
      gate.setAttribute('data-i18n-skip', '');
      document.body.append(gate);
      lock(true);
    }
    gate.innerHTML = `<img class="ob-art" src="assets/${matchMedia('(max-width: 820px)').matches ? 'sm/' : ''}home-night.webp" alt=""><div class="ob-shade"></div>
      <div class="ob-card"><div class="ob-brand"><img src="assets/mark.svg" alt=""><span>SANA History</span></div>${inner}</div>`;
    gate.setAttribute('aria-label', gate.querySelector('h1')?.textContent || 'SANA History');
    gate.querySelector('button, input, a')?.focus({preventScroll: true});
  }
  function closeGate() { gate?.remove(); gate = null; authOpen = false; lock(false); }

  function languageStep() {
    shell(`<h1>Тілді таңдаңыз<small>Выберите язык · Choose a language</small></h1>
      <div class="ob-langs">${LANGS.map(([code, name, hi]) => `<button type="button" class="ob-lang${window.SANA_I18N?.lang === code ? ' is-current' : ''}" data-lang="${code}" lang="${code}"><strong>${name}</strong><small>${hi}</small></button>`).join('')}</div>`);
    gate.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => {
      window.SANA_I18N?.setLang(b.dataset.lang); window.SANA_I18N?.mount();
      write({lang: 1}); next();
    });
  }
  function authStep(fromLock) {
    authOpen = true;
    shell(`<h1>${fromLock ? pick('Бұл тіркелгеннен кейін ашылады', 'Это откроется после регистрации', 'This opens after you register') : pick('Тіркелу', 'Регистрация', 'Register')}<small>${pick('Google арқылы кіріп, қысқа сауалнаманы толтырыңыз — сайттың барлық материалы ашылады. Прогресің аккаунтта сақталады.', 'Войдите через Google и ответьте на короткую анкету — откроется весь материал сайта. Прогресс сохранится в аккаунте.', 'Sign in with Google and answer a short questionnaire to open all the material. Your progress is saved to your account.')}</small></h1>
      <button type="button" class="auth-google ob-google">${GOOGLE}${pick('Google арқылы кіру', 'Войти через Google', 'Sign in with Google')}</button>
      <p class="ob-privacy">${pick('Google бізге атыңызды, поштаңызды және суретіңізді береді.', 'Google передаст нам ваше имя, почту и фото.', 'Google gives us your name, email and picture.')} <a href="#privacy">${pick('Деректерді қорғау', 'Защита данных', 'Data protection')}</a></p>
      <div class="ob-or"><span>${pick('немесе', 'или', 'or')}</span></div>
      <div class="ob-class"><b>${pick('Мен оқушымын — мұғалімнен сынып коды бар', 'Я ученик — у меня есть код класса от учителя', 'I’m a student with a class code from my teacher')}</b>
        <form class="cls-join ob-join"><input name="code" maxlength="6" autocomplete="off" spellcheck="false" placeholder="${pick('Сынып коды', 'Код класса', 'Class code')}" aria-label="${pick('Сынып коды', 'Код класса', 'Class code')}" required>
          <input name="student" maxlength="40" autocomplete="off" placeholder="${pick('Атың және тегіңнің бірінші әрпі', 'Имя и первая буква фамилии', 'First name and last initial')}" aria-label="${pick('Атың', 'Твоё имя', 'Your name')}" required>
          ${window.SANA_CLASS?.agree?.() || ''}<button class="btn">${pick('Сыныпқа кіру', 'Войти в класс', 'Join the class')}</button></form><p class="cls-msg" role="status"></p></div>
      <button type="button" class="ob-back">← ${pick('Демоға оралу', 'Вернуться к демо', 'Back to the demo')}</button>`);
    gate.querySelector('.ob-google').addEventListener('click', () => window.SANA_AUTH.signIn());
    gate.querySelector('.ob-back').onclick = () => { closeGate(); maybeTour(); };
  }

  /* consent, once per account, before anything but the Google name and email is kept (server/privacy.mjs) */
  function consentStep() {
    shell(`<h1>${pick('Деректеріңіз туралы', 'О ваших данных', 'About your data')}<small>${pick('Бір рет сұраймыз.', 'Спрашиваем один раз.', 'We ask this once.')}</small></h1>
      <form class="ob-consent"><ul><li>${pick('Сақтаймыз: атыңыз, поштаңыз, сынып, мақсат және оқу прогресі.', 'Храним: имя, почту, класс, цель и прогресс в учёбе.', 'We keep: your name, email, grade, goal and learning progress.')}</li>
        <li>${pick('Деректер Қазақстаннан тыс Cloudflare серверлерінде тұрады. Оларды сатпаймыз, жарнама жоқ.', 'Данные лежат на серверах Cloudflare за пределами Казахстана. Мы их не продаём, рекламы нет.', 'The data is on Cloudflare servers outside Kazakhstan. We do not sell it and show no ads.')}</li>
        <li>${pick('Бәрін кез келген уақытта өзіңіз өшіре аласыз.', 'Всё можно удалить самому в любой момент.', 'You can delete everything yourself at any time.')}</li></ul>
        <label class="ob-by"><input type="radio" name="by" value="self"><span>${pick('Маған 18 толды, келісемін', 'Мне есть 18, я согласен', 'I am 18 or older and I agree')}</span></label>
        <label class="ob-by"><input type="radio" name="by" value="parent"><span>${pick('Маған 18 толған жоқ: ата-анам немесе қамқоршым оқып, келісті', 'Мне нет 18: родитель или опекун прочитал и согласен', 'I am under 18: my parent or guardian has read this and agrees')}</span></label>
        <p class="ob-links"><a href="#privacy">${pick('Толық оқу', 'Прочитать полностью', 'Read in full')}</a><a href="#privacy/parent">${pick('Ата-анаға арналған парақ', 'Лист для родителя', 'Sheet for a parent')}</a></p>
        <button class="btn">${pick('Жалғастыру', 'Продолжить', 'Continue')}</button><p class="ob-msg" role="status"></p></form>
      <button type="button" class="ob-back">${pick('Келіспеймін', 'Не согласен', 'I do not agree')}</button>`);
    const form = gate.querySelector('.ob-consent'), msg = gate.querySelector('.ob-msg'), button = form.querySelector('.btn');
    form.onsubmit = async e => {
      e.preventDefault();
      const by = form.elements.namedItem('by').value;
      if (!by) { msg.textContent = pick('Екеуінің бірін таңдаңыз.', 'Выберите один из двух вариантов.', 'Choose one of the two.'); return; }
      button.disabled = true; msg.textContent = '…';
      if (await window.SANA_AUTH.consent(by)) return;
      button.disabled = false; msg.textContent = pick('Сақталмады. Интернетті тексеріп, қайталап көріңіз.', 'Не сохранилось. Проверьте интернет и попробуйте снова.', 'Not saved. Check your connection and try again.');
    };
    /* a new account that says no is erased at once; an older one is only signed out and can be deleted on #privacy */
    gate.querySelector('.ob-back').onclick = async () => {
      if (window.SANA_AUTH.user?.profile || !await window.SANA_AUTH.erase({keepLocal: true})) await window.SANA_AUTH.signOut();
      closeGate();
    };
  }

  /* the short questionnaire: fixed choices only, nothing typed in */
  const Q = () => ({
    role: [pick('Кім боласыз?', 'Кто вы?', 'Who are you?'), [['student', pick('Оқушы', 'Ученик', 'School student')], ['teacher', pick('Мұғалім', 'Учитель', 'Teacher')], ['university', pick('Студент', 'Студент', 'University student')], ['parent', pick('Ата-ана', 'Родитель', 'Parent')], ['other', pick('Басқа', 'Другое', 'Other')]]],
    grade: [pick('Қай сыныпта оқисыз?', 'В каком вы классе?', 'Which grade are you in?'), ['5', '6', '7', '8', '9', '10', '11'].map(g => [g, g])],
    goal: [pick('Сайт не үшін керек?', 'Для чего вам сайт?', 'What do you need the site for?'), [['ent', pick('ҰБТ-ға дайындық', 'Подготовка к ЕНТ', 'UNT preparation')], ['school', pick('Мектеп сабағына көмек', 'Помощь со школьными уроками', 'Help with school lessons')], ['interest', pick('Тарихқа қызығамын', 'Интерес к истории', 'Interest in history')], ['teaching', pick('Сабақ беремін', 'Веду уроки', 'Teaching')]]]
  });
  function profileStep() {
    const q = Q(), name = (window.SANA_AUTH.user.name || '').split(' ')[0];
    const chips = (field, list) => `<div class="ob-chips" role="radiogroup">${list.map(([v, t]) => `<label class="ob-chip"><input type="radio" name="${field}" value="${v}"><span>${t}</span></label>`).join('')}</div>`;
    const field = (f, body, hidden) => `<fieldset class="ob-field" data-f="${f}" ${hidden ? 'hidden' : ''}><legend>${q[f][0]}</legend>${body}</fieldset>`;
    shell(`<h1>${pick(`Сәлем${name ? ', ' + window.SANA_I18N.escape(name) : ''}!`, `Здравствуйте${name ? ', ' + window.SANA_I18N.escape(name) : ''}!`, `Hello${name ? ', ' + window.SANA_I18N.escape(name) : ''}!`)}<small>${pick('Тіркелуді аяқтау үшін қысқа сұрақтарға жауап беріңіз. Жауаптар тек платформаны жақсарту үшін қолданылады.', 'Чтобы завершить регистрацию, ответьте на короткие вопросы. Ответы нужны только для улучшения платформы.', 'Answer 4 short questions to finish registering. The answers are used only to improve the platform.')}</small></h1>
      <form class="ob-profile">${field('role', chips('role', q.role[1]))}${field('grade', chips('grade', q.grade[1]), true)}${field('goal', chips('goal', q.goal[1]))}
        <button class="btn ob-save">${pick('Тіркелуді аяқтау', 'Завершить регистрацию', 'Finish registration')}</button><p class="ob-msg" role="status"></p></form>
      <button type="button" class="ob-back">${pick('Басқа аккаунтпен кіру', 'Войти другим аккаунтом', 'Use another account')}</button>`);
    const form = gate.querySelector('.ob-profile'), msg = gate.querySelector('.ob-msg');
    form.addEventListener('change', () => { gate.querySelector('[data-f="grade"]').hidden = form.elements.role.value !== 'student'; });
    form.onsubmit = async e => {
      e.preventDefault();
      const v = n => form.elements[n]?.value || '';
      const body = {role: v('role'), goal: v('goal'), grade: v('role') === 'student' ? v('grade') : undefined};
      if (!body.role || !body.goal || (body.role === 'student' && !body.grade)) { msg.textContent = pick('Барлық міндетті сұраққа жауап беріңіз.', 'Ответьте на все обязательные вопросы.', 'Please answer all the required questions.'); return; }
      form.querySelector('.ob-save').disabled = true; msg.textContent = '…';
      try {
        const r = await fetch('/api/profile', {method: 'PUT', headers: {'content-type': 'application/json'}, body: JSON.stringify(body), cache: 'no-store'});
        if (!r.ok) throw new Error(String(r.status));
        try { localStorage.setItem('sana-deep-default', body.goal === 'ent' ? 'deep' : 'light'); } catch {}
        closeGate(); window.SANA_AUTH.setProfile(body.role); maybeTour();
        window.TARIH_PLAY?.announce?.(pick('Тіркелу аяқталды. Барлық материал ашық.', 'Регистрация завершена. Весь материал открыт.', 'Registration complete. All the material is open.'));
      } catch {
        msg.textContent = pick('Сақталмады. Интернетті тексеріп, қайталап көріңіз.', 'Не сохранилось. Проверьте интернет и попробуйте снова.', 'Not saved. Check your connection and try again.');
        form.querySelector('.ob-save').disabled = false;
      }
    };
    gate.querySelector('.ob-back').onclick = async () => { await window.SANA_AUTH.signOut(); closeGate(); };
  }

  /* the data page can be read before answering */
  const reading = () => /^#privacy\b/.test(location.hash);
  function next() {
    if (!read().lang) return languageStep();
    if (!authKnown) return shell(`<p class="ob-wait">…</p>`);
    if (needsConsent()) return reading() ? closeGate() : consentStep();
    if (needsProfile()) return profileStep();
    if (authOpen && !window.SANA_ACCESS?.full()) return;
    closeGate(); maybeTour();
  }
  function openAuth(fromLock) {
    if (window.SANA_ACCESS?.full()) return;
    if (needsConsent()) return consentStep();
    if (needsProfile()) return profileStep();
    if (!window.SANA_AUTH?.enabled) return;
    authStep(fromLock);
  }

  /* ---------- guide: one card per menu group ---------- */
  const STEPS = () => [
    {sel: null, title: pick('Қош келдің!', 'Добро пожаловать!', 'Welcome!'),
      text: pick('Сайт қалай құрылғанын бір минутта көрсетейік. Жоғарғы мәзір бес бөлімге топталған.', 'За минуту покажем, как устроен сайт. Верхнее меню собрано в пять разделов.', 'Here is how the site works, in a minute. The top menu is grouped into five sections.')},
    {sel: '[data-nav="learn"]', open: 'learn', title: pick('1. Оқу', '1. Учёба', '1. Learn'),
      text: pick('Оқу жолы — деңгейлер мен сабақтар, әр деңгейдің соңында сынақ. Жаттығу алаңы ең әлсіз дағдыңды ұсынады. ҰБТ — сынақ тест пен қателер дәптері.', 'Путь обучения — уровни и уроки, в конце каждого уровня проверка. Тренировка подбирает самый слабый навык. ЕНТ — пробный тест и тетрадь ошибок.', 'The learning path has levels and lessons with a checkpoint after each level. Practice picks your weakest skill. UNT has a mock test and a mistake notebook.')},
    {sel: '[data-nav="library"]', open: 'library', title: pick('2. Кітапхана', '2. Библиотека', '2. Library'),
      text: pick('Атлас бөлімдері, 100 тұлғаның өмірбаяны, 141 карта, уақыт таспасы, бейнелер мен комикстер — бәрі осында.', 'Разделы атласа, биографии 100 личностей, 141 карта, лента времени, видео и комиксы — всё здесь.', 'Atlas sections, 100 biographies, 141 maps, the timeline, videos and comics are all here.')},
    {sel: '[data-nav="games"]', title: pick('3. Ойындар', '3. Игры', '3. Games'),
      text: pick('Тарихи ойындар: шахмат, бекіністер, квест, сайыс және басқалары. Ойнап жүріп тарихты қайталайсың.', 'Исторические игры: шахматы, крепости, квест, дуэль и другие. Играешь — и повторяешь историю.', 'History games: chess, fortresses, a quest, duels and more. You review history as you play.')},
    {sel: '[data-nav="worlds"]', title: pick('4. 3D әлемдер', '4. 3D-миры', '4. 3D worlds'),
      text: pick('Ежелгі қалаларды 3D-де аралап, дәуірді ауыстырып көр. Мұражайлардың 3D-турлары да осында.', 'Гуляй по древним городам в 3D и переключай эпохи. Здесь же 3D-туры по музеям.', 'Walk through ancient cities in 3D and switch between periods. Museum 3D tours are here too.')},
    {sel: '[data-nav="ask"]', title: pick('5. ЖИ-сұхбат', '5. ИИ-беседа', '5. AI chat'),
      text: pick('Тарихи тұлғаға өз сөзіңмен сұрақ қой. Атлас кітапханашысы жауапты дереккөзімен көрсетеді.', 'Задай вопрос исторической личности своими словами. Библиотекарь атласа покажет ответ вместе с источником.', 'Ask a historical figure in your own words. The atlas librarian shows each answer with its source.')},
    {sel: '.user-wrap', title: pick('Сенің парақшаң', 'Твоя страница', 'Your page'),
      text: pick('Ұпайлар, жинақ, шеберхана, сынып және аккаунт осында. Бұл нұсқаулықты да осы жерден қайта ашасың.', 'Здесь очки, коллекция, мастерская, класс и аккаунт. Отсюда же можно снова открыть эти подсказки.', 'Points, collection, workshop, class and account live here. You can replay this guide from here too.')},
    {sel: '.sana-language', title: pick('Тіл', 'Язык', 'Language'),
      text: pick('Тілді кез келген уақытта осы жерден ауыстыра аласың. Сәтті оқу!', 'Язык можно сменить здесь в любой момент. Удачной учёбы!', 'Switch the language here at any time. Enjoy learning!')}
  ];
  /* on a phone (≤650px) the top menu is hidden: the steps point at the bottom bar, and what is not on it is in «Мәзір» */
  const onPhone = () => matchMedia('(max-width:650px)').matches;
  const TAB = {learn: 'learn', library: 'menu', games: 'games', worlds: 'menu', ask: 'menu', '.sana-language': 'menu'};
  function phoneStep(step) {
    const id = /data-nav="(\w+)"/.exec(step.sel || '')?.[1] || step.sel;
    let tab = TAB[id];
    if (tab && !document.querySelector(`#tabbar [data-tab="${tab}"]`)) tab = 'menu'; // a teacher's bar has other tabs
    if (!step.sel) return {...step, text: pick('Сайт қалай құрылғанын бір минутта көрсетейік. Негізгі бөлімдер төменгі панельде, қалғаны — «Мәзір» ішінде.', 'За минуту покажем, как устроен сайт. Главные разделы — на нижней панели, остальное — в «Меню».', 'Here is how the site works, in a minute. The main sections are on the bottom bar, the rest is in “Menu”.')};
    if (!tab) return step;
    const more = id === '.sana-language' ? pick('Тілді «Мәзір» ішінен кез келген уақытта ауыстыра аласың. Сәтті оқу!', 'Язык можно сменить в «Меню» в любой момент. Удачной учёбы!', 'Switch the language in “Menu” at any time. Enjoy learning!')
      : tab === 'menu' ? step.text + ' ' + pick('Ол «Мәзір» ішінде.', 'Это в «Меню».', 'It is in “Menu”.') : step.text;
    return {...step, sel: null, open: null, tab, text: more};
  }
  const targetOf = step => step.tab ? document.querySelector(`#tabbar [data-tab="${step.tab}"]`) : step.sel && document.querySelector('#mast ' + step.sel);
  let layer = null, steps = [], at = 0, ticker = 0;
  function rectOf(step) {
    const target = targetOf(step);
    if (!target || !target.getClientRects().length) return null;
    const rs = [target.getBoundingClientRect()];
    const menu = step.open && target.querySelector('.nav-menu:not([hidden])');
    if (menu) rs.push(menu.getBoundingClientRect());
    const l = Math.min(...rs.map(r => r.left)), t = Math.min(...rs.map(r => r.top));
    return {left: l, top: t, width: Math.max(...rs.map(r => r.right)) - l, height: Math.max(...rs.map(r => r.bottom)) - t};
  }
  function place() {
    if (!layer) return;
    const hole = layer.querySelector('.pl-tour-hole'), card = layer.querySelector('.pl-tour-card');
    const cw = Math.min(380, innerWidth - 32), ch = card.offsetHeight || 220, r = rectOf(steps[at]);
    if (!r) { hole.style.cssText = `left:50%;top:45%;width:0;height:0`; card.style.cssText = `left:${(innerWidth - cw) / 2}px;top:${Math.max(16, (innerHeight - ch) / 2)}px;width:${cw}px`; return; }
    const pad = 6;
    hole.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
    let x, y;
    if (r.left + r.width + cw + 40 < innerWidth && r.height > 200) { x = r.left + r.width + 24; y = r.top; }
    else { x = Math.min(Math.max(16, r.left), innerWidth - cw - 16); y = r.top + r.height + 20; if (y + ch > innerHeight - 12) y = Math.max(12, r.top - ch - 20); }
    card.style.cssText = `left:${x}px;top:${Math.min(Math.max(12, y), innerHeight - ch - 12)}px;width:${cw}px`;
  }
  function show(n) {
    if (n >= steps.length) return endTour();
    at = Math.max(0, n);
    const step = steps[at];
    window.SANA_NAV?.close();
    const target = targetOf(step);
    target?.scrollIntoView({block: 'nearest', inline: 'center', behavior: 'instant'});
    if (step.open) setTimeout(() => { if (layer && steps[at] === step) { window.SANA_NAV?.open(step.open); place(); } }, 80);
    const last = at === steps.length - 1;
    layer.querySelector('.pl-tour-card').innerHTML = `<div class="pl-tour-step">${at + 1} / ${steps.length}</div><h2>${step.title}</h2><p>${step.text}</p>
      <div class="pl-row"><button type="button" class="outline-btn pl-small" data-t="prev" ${at ? '' : 'disabled'}>${pick('Артқа', 'Назад', 'Back')}</button><button type="button" class="btn pl-small" data-t="next">${last ? pick('Бастау', 'Начать', 'Start') : pick('Келесі', 'Далее', 'Next')}</button><button type="button" class="pl-tour-x" data-t="close" aria-label="${pick('Нұсқаулықты жабу', 'Закрыть подсказки', 'Close the guide')}">×</button></div>`;
    layer.querySelectorAll('[data-t]').forEach(b => b.onclick = () => b.dataset.t === 'next' ? show(at + 1) : b.dataset.t === 'prev' ? show(at - 1) : endTour());
    place();
    layer.querySelector('[data-t="next"]').focus({preventScroll: true});
  }
  function keys(e) {
    if (!layer) return;
    if (e.key === 'Escape') { e.stopPropagation(); endTour(); }
    else if (e.key === 'ArrowRight') show(at + 1);
    else if (e.key === 'ArrowLeft') show(at - 1);
  }
  function endTour() {
    if (!layer) return;
    layer.remove(); layer = null; clearInterval(ticker);
    window.SANA_NAV?.close();
    removeEventListener('resize', place); document.removeEventListener('keydown', keys, true);
    write({tour: 1});
  }
  function tour() {
    endTour();
    if (location.hash && !/^#(home)?$/.test(location.hash)) location.hash = '#home';
    window.scrollTo({top: 0, behavior: 'instant'});
    steps = onPhone() ? STEPS().map(phoneStep) : STEPS();
    layer = document.createElement('div');
    layer.className = 'pl-tour ob-tour';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-label', pick('Сайт нұсқаулығы', 'Подсказки по сайту', 'Site guide'));
    layer.setAttribute('data-i18n-skip', '');
    layer.innerHTML = '<div class="pl-tour-hole"></div><div class="pl-tour-card" tabindex="-1"></div>';
    document.body.append(layer);
    addEventListener('resize', place); document.addEventListener('keydown', keys, true);
    ticker = setInterval(place, 150);
    setTimeout(() => layer && show(0), 60);
  }
  function maybeTour() { if (!read().tour && !layer && !reading()) setTimeout(tour, 250); }

  addEventListener('sana:authchange', () => { if (authKnown && read().lang && (needsConsent() || needsProfile() || gate)) next(); });
  addEventListener('hashchange', () => {
    if (gate && reading() && read().lang) closeGate();
    else if (authKnown && read().lang && needsConsent() && !gate) next();
  });
  addEventListener('hashchange', () => { if (gate && authOpen && window.SANA_ACCESS?.full()) { closeGate(); maybeTour(); } });
  addEventListener('sana:languagechange', () => { if (layer) { steps = STEPS(); show(at); } else if (gate && read().lang && authKnown && !authOpen) next(); });

  window.SANA_ONBOARD = {tour, openAuth, choices: Q, reset: () => { try { localStorage.removeItem(KEY); } catch {} next(); }};
  next();
  Promise.resolve(window.SANA_AUTH?.ready).catch(() => {}).then(() => { authKnown = true; next(); });
})();
