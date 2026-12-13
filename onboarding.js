'use strict';

/* First visit: choose a language, then sign in (Google, or a class code for students), then a short guide to the menu.
   The site stays behind this screen until both steps are done. Flags live in sana-onboard (synced with the account),
   the class membership in sana-auth-class (class.js, never synced). Replay the guide from the user menu. */
(() => {
  const KEY = 'sana-onboard';
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const write = patch => { try { localStorage.setItem(KEY, JSON.stringify({...read(), ...patch})); } catch {} };
  const signedIn = () => Boolean(window.SANA_AUTH?.user || window.SANA_CLASS?.joined());
  const authNeeded = () => Boolean(window.SANA_AUTH?.enabled) && !signedIn();
  let gate = null, authKnown = false;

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
    gate.innerHTML = `<img class="ob-art" src="assets/auyl-panorama.webp" alt=""><div class="ob-shade"></div>
      <div class="ob-card"><div class="ob-brand"><img src="assets/mark.svg" alt=""><span>SANA History</span></div>${inner}</div>`;
    gate.setAttribute('aria-label', gate.querySelector('h1')?.textContent || 'SANA History');
    gate.querySelector('button, input, a')?.focus({preventScroll: true});
  }
  function closeGate() { gate?.remove(); gate = null; lock(false); }

  function languageStep() {
    shell(`<div class="ob-step">1 / 2</div><h1>Тілді таңдаңыз<small>Выберите язык · Choose a language</small></h1>
      <div class="ob-langs">${LANGS.map(([code, name, hi]) => `<button type="button" class="ob-lang${window.SANA_I18N?.lang === code ? ' is-current' : ''}" data-lang="${code}" lang="${code}"><strong>${name}</strong><small>${hi}</small></button>`).join('')}</div>`);
    gate.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => {
      window.SANA_I18N?.setLang(b.dataset.lang); window.SANA_I18N?.mount();
      write({lang: 1}); next();
    });
  }
  function authStep() {
    const enabled = window.SANA_AUTH?.enabled;
    shell(`<div class="ob-step">2 / 2</div><h1>${pick('Сайтқа кіру', 'Вход на сайт', 'Sign in')}<small>${pick('Прогресің аккаунтта сақталып, кез келген құрылғыда ашылады.', 'Прогресс сохранится в аккаунте и откроется на любом устройстве.', 'Your progress is saved to your account and opens on any device.')}</small></h1>
      ${enabled ? `<button type="button" class="auth-google ob-google">${GOOGLE}${pick('Google арқылы кіру', 'Войти через Google', 'Sign in with Google')}</button>
      <div class="ob-or"><span>${pick('немесе', 'или', 'or')}</span></div>
      <div class="ob-class"><b>${pick('Мен оқушымын — мұғалімнен сынып коды бар', 'Я ученик — у меня есть код класса от учителя', 'I’m a student with a class code from my teacher')}</b>
        <form class="cls-join ob-join"><input name="code" maxlength="6" autocomplete="off" spellcheck="false" placeholder="${pick('Сынып коды', 'Код класса', 'Class code')}" aria-label="${pick('Сынып коды', 'Код класса', 'Class code')}" required>
          <input name="student" maxlength="40" autocomplete="off" placeholder="${pick('Атың және тегіңнің бірінші әрпі', 'Имя и первая буква фамилии', 'First name and last initial')}" aria-label="${pick('Атың', 'Твоё имя', 'Your name')}" required>
          <button class="btn">${pick('Сыныпқа кіру', 'Войти в класс', 'Join the class')}</button></form><p class="cls-msg" role="status"></p></div>`
        : `<p class="ob-note">${pick('Кіру бұл серверде қосылмаған.', 'Вход на этом сервере не настроен.', 'Sign-in is not set up on this server.')}</p><button type="button" class="btn ob-go">${pick('Жалғастыру', 'Продолжить', 'Continue')}</button>`}
      <button type="button" class="ob-back">← ${pick('Тілді өзгерту', 'Сменить язык', 'Change language')}</button>`);
    gate.querySelector('.ob-google')?.addEventListener('click', () => window.SANA_AUTH.signIn());
    gate.querySelector('.ob-go')?.addEventListener('click', () => { closeGate(); maybeTour(); });
    gate.querySelector('.ob-back').onclick = () => { write({lang: 0}); languageStep(); };
  }

  function next() {
    if (!read().lang) return languageStep();
    if (!authKnown) return shell(`<p class="ob-wait">…</p>`);
    if (authNeeded()) return authStep();
    closeGate(); maybeTour();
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
  let layer = null, steps = [], at = 0, ticker = 0;
  function rectOf(step) {
    const target = step.sel && document.querySelector('#mast ' + step.sel);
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
    const target = step.sel && document.querySelector('#mast ' + step.sel);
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
    steps = STEPS();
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
  function maybeTour() { if (!read().tour && !layer) setTimeout(tour, 250); }

  addEventListener('sana:authchange', () => { if (authNeeded()) next(); });
  addEventListener('hashchange', () => { if (gate && authKnown && read().lang && !authNeeded()) next(); });
  addEventListener('sana:languagechange', () => { if (layer) { steps = STEPS(); show(at); } else if (gate && read().lang && authKnown) next(); });

  window.SANA_ONBOARD = {tour, reset: () => { try { localStorage.removeItem(KEY); } catch {} next(); }};
  next();
  Promise.resolve(window.SANA_AUTH?.ready).catch(() => {}).then(() => { authKnown = true; next(); });
})();
